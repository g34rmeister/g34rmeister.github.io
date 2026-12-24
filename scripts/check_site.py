"""Site checks that catch the mistakes agent reviews used to catch by hand.

  python3 scripts/check_site.py

Runs in CI (.github/workflows/site-sync.yml). Checks:
  citations   every lesson, the Open-Source Map, the guide to contributing and Start Here have a References list; each [N] points to a ref-N that exists,
              every ref is cited, refs are numbered by first use, no duplicate ids
  anchors     every href="#id" and href="page.html#id" points to an id that exists
  assets      every local src/href (images, css, js) points to a file that exists
  photos      every figure.wp-thumb photo is in docs/images.json and credited (author, licence, source, "resized")
  externals   links in References open in a new tab with rel="noopener noreferrer"
  icons       every Font Awesome icon a page or script uses is in the subset CSS (scripts/fa_subset.py)
  widgets     each lesson loads widgets-core.js first and then only the widget files it needs
  course      course-data.js + assets/js/quiz/ch<N>.js: quiz answers in range, quiz lessons exist, quizCounts, every key term
              has a glossary definition, every lesson page is listed and vice versa
Exit code 1 lists every failure.
"""
from html import unescape
from pathlib import Path
import ast
import json
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
ID_RE = re.compile(r'\sid="([^"]+)"')
CITE_RE = re.compile(r'<sup><a href="#ref-(\d+)">\[(\d+)\]</a></sup>')
failures = []


def fail(msg):
    failures.append(msg)


def lesson_key(p):
    return [int(x) if x.isdigit() else x for x in re.split(r'(\d+)', p.name)]


def pages():
    return sorted(ROOT.glob('*.html'), key=lesson_key)


def check_citations(page, text):
    refs_at = text.find('<li id="ref-1">')
    if refs_at < 0:
        fail(f'{page.name}: no References list (<li id="ref-1">)')
        return
    declared = re.findall(r'<li id="ref-(\d+)">', text)
    if declared != [str(i) for i in range(1, len(declared) + 1)]:
        fail(f'{page.name}: References are not numbered 1..{len(declared)} in order')
    # Every link to a ref must be a standard one-citation <sup>: grouped forms such as
    # <sup>[2], [3]</sup> escape this check and renumber_refs.py, and then point at the wrong source.
    links = len(re.findall(r'href="#ref-\d+"', text[:refs_at]))
    standard = len(CITE_RE.findall(text[:refs_at]))
    if links != standard:
        fail(f'{page.name}: {links - standard} citation links are not in the form '
             '<sup><a href="#ref-N">[N]</a></sup> (one citation per <sup>)')
    order = []
    for href_n, label_n in CITE_RE.findall(text[:refs_at]):
        if href_n != label_n:
            fail(f'{page.name}: citation label [{label_n}] links to #ref-{href_n}')
        if href_n not in order:
            order.append(href_n)
    missing = sorted(set(order) - set(declared), key=int)
    uncited = sorted(set(declared) - set(order), key=int)
    if missing:
        fail(f'{page.name}: cited but not in References: {missing}')
    if uncited:
        fail(f'{page.name}: in References but never cited: {uncited}')
    if not missing and order != sorted(order, key=int):
        first_bad = next(n for i, n in enumerate(order) if int(n) != i + 1)
        fail(f'{page.name}: refs not numbered by first use (first out of order: [{first_bad}])')
    for num, body in re.findall(r'<li id="ref-(\d+)">(.*?)</li>', text, re.S):
        for a in re.findall(r'<a [^>]*href="https?://[^"]+"[^>]*>', body):
            if 'target="_blank"' not in a or 'rel="noopener noreferrer"' not in a:
                fail(f'{page.name}: ref-{num} external link needs target="_blank" rel="noopener noreferrer"')


def check_ids_and_links(all_pages):
    ids = {}
    texts = {}
    for page in all_pages:
        text = page.read_text(encoding='utf-8')
        texts[page.name] = text
        found = ID_RE.findall(re.sub(r'(?is)<script.*?</script>', '', text))
        dupes = sorted({i for i in found if found.count(i) > 1})
        if dupes:
            fail(f'{page.name}: duplicate ids {dupes[:5]}')
        ids[page.name] = set(found)
    for name, text in texts.items():
        body = re.sub(r'(?is)<script.*?</script>', '', text)
        for href in re.findall(r'href="([^"]+)"', body):
            href = unescape(href)
            if href.startswith(('http://', 'https://', 'mailto:', 'tel:', 'javascript:', 'data:')) or href in ('#', ''):
                continue
            target, _, anchor = href.partition('#')
            target = target.split('?')[0]
            if target and not (ROOT / target).exists():
                fail(f'{name}: link to missing file {target}')
                continue
            if anchor == 'check-yourself':  # the self-check box, which learning.js adds once the quiz file is there
                continue
            if anchor and (target or name).endswith('.html') and anchor not in ids.get(target or name, set()):
                fail(f'{name}: link to missing anchor {href}')
        for src in re.findall(r'\ssrc="([^"]+)"', body):
            if not src.startswith(('http://', 'https://', 'data:', '//')) and not (ROOT / src.split('?')[0]).exists():
                fail(f'{name}: missing file {src}')


def check_course(lesson_pages):
    js = ("global.window={};const fs=require('fs'),path=require('path');require(process.argv[1]);require(process.argv[2]);"
          "const d=process.argv[3];for(const f of fs.readdirSync(d).sort())if(/^ch\\d+\\.js$/.test(f))require(path.join(d,f));"
          "process.stdout.write(JSON.stringify({c: window.RISE_COURSE, g: Object.keys(window.RISE_GLOSSARY)}))")
    data = json.loads(subprocess.run(['node', '-e', js, str(ROOT / 'assets/js/course-data.js'),
                                      str(ROOT / 'assets/js/glossary-data.js'), str(ROOT / 'assets/js/quiz')],
                                     capture_output=True, check=True, text=True, encoding="utf-8").stdout)
    course, glossary = data['c'], set(data['g'])
    lessons = {l['id']: l for ch in course['chapters'] for l in ch['lessons']}
    on_disk = {p.stem.replace('robotics-', '') for p in lesson_pages}
    for lid in sorted(set(lessons) - on_disk):
        fail(f'course-data.js: lesson {lid} has no robotics-{lid}.html')
    for lid in sorted(on_disk - set(lessons)):
        fail(f'robotics-{lid}.html is not in course-data.js')
    for lid, lesson in lessons.items():
        for term in lesson['keyTerms']:
            if term not in glossary:
                fail(f'glossary-data.js: no definition for key term "{term}" (lesson {lid})')
        if not lesson.get('objectives'):
            fail(f'course-data.js: lesson {lid} has no objectives')
        page = (ROOT / f'robotics-{lid}.html').read_text(encoding='utf-8') if lid in on_disk else ''
        if page and len(re.findall(r'<div class="(?:article-callout )?learning-objectives"', page)) != 1 or 'article-callout start-here' in page and 'article-callout learning-objectives' in page:
            fail(f'robotics-{lid}.html: a lesson opens with one box and lists its objectives once (site_sync.py writes them)')
    for ch in course['chapters']:
        page = (ROOT / ch['url']).read_text(encoding='utf-8')
        want = f"Chapter {ch['id']}: {ch['title']}"
        if f'<h1 class="robotics-article-headline">{want}</h1>' not in page or f'<title>{want} ' not in page or f'og:title" content="{want} ' not in page:
            fail(f"{ch['url']}: its <h1>, <title> and og:title must start with \"{want}\" (the title in course-data.js)")
    bars = re.findall(r'<span class="hltv-chapter-kicker">(.*?)</span>', (ROOT / 'robotics.html').read_text(encoding='utf-8'))
    if bars != [ch['title'] for ch in course['chapters']]:
        fail(f'robotics.html: the chapter bars say {[b for b, ch in zip(bars, course["chapters"]) if b != ch["title"]]}, not what course-data.js says')
    counts = {str(k): v for k, v in course.get('quizCounts', {}).items()}
    actual = {k: len(v) for k, v in course['quizzes'].items()}
    if counts != actual:
        fail(f'course-data.js quizCounts {counts} does not match the questions in assets/js/quiz/ch<N>.js {actual}; run site_sync.py')
    for chapter, questions in course['quizzes'].items():
        if not any(str(ch['id']) == chapter for ch in course['chapters']):
            fail(f'assets/js/quiz/ch{chapter}.js: no chapter {chapter} in course-data.js')
        for i, q in enumerate(questions):
            where = f'assets/js/quiz/ch{chapter}.js question {i + 1}'
            if q['lesson'] not in lessons:
                fail(f'{where}: unknown lesson {q["lesson"]}')
            elif not q['lesson'].startswith(f'{chapter}-'):
                fail(f'{where}: lesson {q["lesson"]} is not in chapter {chapter}')
            if not 0 <= q['answer'] < len(q['choices']):
                fail(f'{where}: answer index out of range')


def check_stray_backrefs(all_pages):
    """A regex backreference such as \\1 left in page text by a scripted edit (it once hid a hub sentence)."""
    for page in all_pages:
        text = page.read_text(encoding='utf-8')
        text = re.sub(r'<(pre|code|script|style)[^>]*>.*?</\1>', ' ', text, flags=re.S)
        m = re.search(r'\\[1-9]', text)
        if m:
            fail(f'{page.name}: stray backreference {m.group(0)!r} in page text: ...{text[max(0, m.start() - 40):m.end() + 40]!r}')


def check_photos(all_pages):
    """Every photo (figure.wp-thumb) is in docs/images.json, and the page credits it the way the ledger says.

    The image has alt text, width and height; the caption is the ledger caption; the credit names the author,
    the licence and the Commons page and says "resized"; no NC/ND licence. Every file in assets/img/ is
    listed in the ledger, and every ledger entry is used by some page."""
    ledger_path = ROOT / 'docs' / 'images.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8')) if ledger_path.exists() else {}
    used = set()
    for page in all_pages:
        text = page.read_text(encoding='utf-8')
        for m in re.finditer(r'<figure class="wp-thumb[^"]*">(.*?)</figure>', text, re.S):
            fig = m.group(1)
            src = re.search(r'<img src="([^"?]+)', fig)
            if not src:
                fail(f'{page.name}: wp-thumb without an <img>'); continue
            path = src.group(1)
            used.add(path)
            rec = ledger.get(path)
            if not rec:
                fail(f'{page.name}: photo {path} is not in docs/images.json'); continue
            if not re.search(r'\salt="[^"]{10,}"', fig) or not re.search(r'\swidth="\d+"', fig) or not re.search(r'\sheight="\d+"', fig):
                fail(f'{page.name}: photo {path} needs alt text (10+ characters), width and height')
            cap = re.search(r'<figcaption>(.*?)<span class="wp-credit">(.*?)</span></figcaption>', fig, re.S)
            if not cap:
                fail(f'{page.name}: photo {path} needs <figcaption>caption<span class="wp-credit">credit</span></figcaption>'); continue
            if unescape(re.sub(r'<[^>]+>', '', cap.group(1))).strip() != rec.get('caption'):
                fail(f'{page.name}: caption of {path} differs from docs/images.json')
            credit = unescape(cap.group(2))
            for need in (rec.get('credited_as', ''), rec.get('licence', ''), rec.get('source', ''), 'resized'):
                if need and need not in credit:
                    fail(f'{page.name}: credit of {path} lacks {need!r}')
            if re.search(r'\b(NC|ND)\b|fair use|non-commercial|no deriv', rec.get('licence', ''), re.I):
                fail(f'{path}: licence {rec.get("licence")!r} is not free to reuse')
    for path in ledger:
        if path not in used:
            fail(f'docs/images.json: {path} is listed but no page uses it')
    for f in sorted((ROOT / 'assets' / 'img').rglob('*')) if (ROOT / 'assets' / 'img').exists() else []:
        rel = f.relative_to(ROOT).as_posix()
        if f.is_file() and rel not in ledger:
            fail(f'{rel}: photo file has no entry in docs/images.json')


def check_answers(page, text):
    """Every self-check answer (details.check-answer) is non-empty and names its lesson section."""
    for m in re.finditer(r'<details class="check-answer">(.*?)</details>', text, re.S):
        a = re.search(r'<p>(.*?)<span class="check-answer-src">\(Sections? \d', m.group(1), re.S)
        if not a or len(re.sub(r'<[^>]+>', '', a.group(1)).strip()) < 10:
            fail(f'{page.name}: check-answer without an answer or a "(Section NN)" marker: {m.group(1)[:60]!r}')


def check_icons():
    sys.path.insert(0, str(ROOT / 'scripts'))
    import fa_subset
    for problem in fa_subset.check():
        fail(f'icons: {problem} (run python3 scripts/fa_subset.py)')


def check_widget_scripts(lesson_pages):
    has = {}  # file -> the names of its widgets
    for name, start in (('widgets.js', 'var INIT = {'), ('widgets-3d.js', 'K.start({'), ('widgets-practice.js', 'K.start({')):
        js = (ROOT / 'assets/js' / name).read_text(encoding='utf-8')
        has[name] = set(re.findall(r"^\t+'?([\w-]+)'?: \w+,?$", js[js.rindex(start):], re.M))
        if not has[name]:
            fail(f'{name}: cannot read its list of widgets')
    for page in lesson_pages:
        text = page.read_text(encoding='utf-8')
        used = set(re.findall(r'data-widget="([\w-]+)"', text))
        loaded = re.findall(r'<script src="assets/js/(widgets[\w-]*\.js)', text)
        needed = [name for name in has if used & has[name]]
        for name in sorted(used - set().union(*has.values())):
            fail(f'{page.name}: no script has a widget called "{name}"')
        if loaded != (['widgets-core.js'] + needed if needed else []):
            fail(f'{page.name}: its widgets need {["widgets-core.js"] + needed if needed else "no widget script"}, but it loads {loaded or "none"}')


def check_programs(lesson_pages):
    """Programs with a Run button (<pre data-run="python">): valid Python, only modules that are in the reader's browser, and Python itself is there."""
    for p in lesson_pages:
        for program in re.findall(r'<pre class="article-code" data-run="python"[^>]*><code>(.*?)</code></pre>', p.read_text(encoding='utf-8'), re.S):
            try:
                tree = ast.parse(unescape(re.sub(r'<[^>]+>', '', program)))
            except SyntaxError as e:
                fail(f'{p.name}: a program with a Run button is not valid Python: {e}')
                continue
            names = {a.name for n in ast.walk(tree) if isinstance(n, ast.Import) for a in n.names} | {n.module or '' for n in ast.walk(tree) if isinstance(n, ast.ImportFrom)}
            for name in sorted(names):
                if name.split('.')[0] not in sys.stdlib_module_names:
                    fail(f'{p.name}: a program with a Run button imports {name}, which is not in assets/vendor/pyodide-*')
    runner = (ROOT / 'assets/js/python.js').read_text(encoding='utf-8')
    home = ROOT / 'assets/vendor' / re.search(r"'\.\./vendor/([^/']+)/'", runner).group(1)
    needed = ('pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json', 'pyodide.mjs', 'pyodide.asm.mjs', 'LICENSE', 'LICENSE-python.txt')
    missing = [f for f in needed if not (home / f).is_file()]
    for f in missing:
        fail(f'assets/js/python.js needs {home.relative_to(ROOT)}/{f}, which is missing')
    if not missing:
        said, real = int(re.search(r'\bSIZE = (\d+);', runner).group(1)), sum((home / f).stat().st_size for f in needed[:3])
        if said != real:
            fail(f'assets/js/python.js: SIZE says {said} bytes, but {", ".join(needed[:3])} have {real}. The percentage while Python loads would be wrong')


def main():
    all_pages = pages()
    lesson_pages = [p for p in all_pages if re.fullmatch(r'robotics-\d+-\d+\.html', p.name)]
    for page in lesson_pages:
        check_citations(page, page.read_text(encoding='utf-8'))
        check_answers(page, page.read_text(encoding='utf-8'))
    for name in ('robotics-oss-map.html', 'robotics-how-to-contribute.html', 'robotics-start-here.html'):
        check_citations(ROOT / name, (ROOT / name).read_text(encoding='utf-8'))
    check_ids_and_links(all_pages)
    check_course(lesson_pages)
    check_stray_backrefs(all_pages)
    check_photos(all_pages)
    check_icons()
    check_widget_scripts(lesson_pages)
    check_programs(lesson_pages)
    if failures:
        print(f'{len(failures)} problems:')
        for f in failures:
            print(f'  {f}')
        return 1
    print(f'OK: {len(all_pages)} pages, {len(lesson_pages)} lessons: citations, anchors, assets, photos, icons and course data check out.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
