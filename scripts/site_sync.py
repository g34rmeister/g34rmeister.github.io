"""Regenerate every list of lessons on the site from one source.

Sources:
  assets/js/course-data.js   chapters, lesson ids, titles, minutes (read with node)
  scripts/site_manifest.json chapter navbar label and icon, one-line lesson summaries

Generated (only these regions are touched; everything else in a page is left alone):
  sitemap.xml                         one <url> per page (keeps existing lastmod/priority)
  .github/workflows/site-hygiene.yml  the chapter page names and the (chapter, lesson count) tuple in the page-set check
  robotics.html                       the line under its Start here button; lesson rows in each chapter's feed; a whole chapter block (header, featured
                                      card from the manifest, rows, quiz row) when a chapter has none
  chapter pages                       "Articles in this chapter" list and footer nav
  lesson pages                        prev/next footer nav, source-check line under References
                                      (counts from docs/sources.json)
  every robotics-* page               navbar and drawer links; no ?v= on assets/ links (build_site.py
                                      adds the versions when the site is published)
  assets/js/course-data.js            each lesson's "minutes" (reading time computed from the page) and
                                      "quizCounts" (questions per chapter, counted in assets/js/quiz/ch<N>.js)
  lesson pages                        a schema.org LearningResource JSON-LD block in <head>
  every robotics-* page               what shows before the first section: the tabs and "From ..." line under the title,
                                      the folded "About ..." line, a lesson's objectives, the section anchors and the
                                      contents list, and the small script that turns the layout on. In the page itself,
                                      so the text does not move when the scripts arrive
  robotics-glossary.html              every term, its definition and its lessons (from glossary-data.js)
  assets/search-index.json            the words of every section, for search (scripts/search_index.py; --check only mentions it)
  robotics-teaching.html              the per-chapter table (lessons, minutes, quiz questions)
  robotics-quiz.html                  the list of chapter quizzes
  robotics-start-here.html            the stops of the guided path, with each lesson's name and time (startPath in the manifest)
  lesson pages, robotics-oss-map.html the 'Open source in this lesson' box, and the map's anchors, 'Issues for
                                      newcomers' and 'Used in these lessons' lines (from ossProjects in the manifest)
  footer "last updated" fallback      the page's last commit month (written locally only, never
                                      checked in CI, because CI checkouts are shallow)

Usage (from the repo root):
  python3 scripts/site_sync.py          # rewrite out-of-date regions
  python3 scripts/site_sync.py --check  # CI: exit 1 and list files that would change

Adding a lesson: create robotics-<c>-<n>.html, add it to course-data.js and a summary to
site_manifest.json, then run this script.
"""
from datetime import date
from html import escape
from pathlib import Path
from urllib.parse import quote
import json
import re
import subprocess
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_site
import search_index

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://g34rmeister.github.io/'
SITE_PAGES = ['index.html', 'about.html', 'affiliations.html', 'portfolio.html', 'project-sample.html',
              'resume.html', 'contact.html']
EXTRA_COURSE_PAGES = ['robotics-quiz.html']
TRAILING_COURSE_PAGES = ['robotics-start-here.html', 'robotics-how-to-contribute.html', 'robotics-oss-map.html', 'robotics-teaching.html', 'robotics-method.html', 'robotics-glossary.html']
REPO_EDIT = 'https://github.com/g34rmeister/g34rmeister.github.io/edit/main/'  # 'Suggest an edit' link in each lesson
REPO_HISTORY = 'https://github.com/g34rmeister/g34rmeister.github.io/commits/main/'
# Pages about the course: the name of their own tab, the second tab, and the title of their "About" box (learning.js fills it).
REFERENCE_PAGES = {
    'robotics-start-here.html': ('Start', ('robotics-how-to-contribute.html', 'How to contribute'), 'About this path'),
    'robotics-how-to-contribute.html': ('Guide', ('robotics-oss-map.html', 'Map'), 'About this page'),
    'robotics-oss-map.html': ('Map', ('robotics-oss.html', 'Chapter 3'), 'About this map'),
    'robotics-method.html': ('Method', ('robotics-teaching.html', 'Using this in a class'), 'The course in numbers'),
    'robotics-teaching.html': ('For teachers', ('robotics-method.html', 'How it was made'), 'The course in numbers'),
}


def load_course():
    js = ("global.window={};require(process.argv[1]);"
          "process.stdout.write(JSON.stringify(window.RISE_COURSE.chapters))")
    out = subprocess.run(['node', '-e', js, str(ROOT / 'assets/js/course-data.js')],
                         capture_output=True, check=True, text=True, encoding="utf-8").stdout
    chapters = json.loads(out)
    manifest = json.loads((ROOT / 'scripts/site_manifest.json').read_text(encoding='utf-8'))['chapters']
    for ch in chapters:
        extra = manifest[str(ch['id'])]
        ch['nav'], ch['icon'], ch['canSkip'] = extra['nav'], extra['icon'], extra.get('canSkip', False)
        for key in ('featuredTitle', 'featuredDesc'):
            if key not in extra:
                sys.exit(f'scripts/site_manifest.json: chapter {ch["id"]} needs "{key}" (the featured card on robotics.html)')
        ch['featuredTitle'], ch['featuredDesc'] = extra['featuredTitle'], extra['featuredDesc']
        for lesson in ch['lessons']:
            lesson['url'] = f'robotics-{lesson["id"]}.html'
            lesson['label'] = f'{lesson["id"].replace("-", ".")} {lesson["title"]}'
            if lesson['id'] not in extra['blurbs']:
                sys.exit(f'scripts/site_manifest.json: add a summary for lesson {lesson["id"]}')
            lesson['blurb'] = extra['blurbs'][lesson['id']]
    return chapters


def load_quiz_counts():
    """Questions per chapter, and the lessons that have any, from assets/js/quiz/ch<N>.js (course-data.js holds only quizCounts)."""
    js = ("global.window={};const fs=require('fs'),path=require('path');require(process.argv[1]);"
          "const d=process.argv[2];for(const f of fs.readdirSync(d).sort())if(/^ch\\d+\\.js$/.test(f))require(path.join(d,f));"
          "const q=window.RISE_COURSE.quizzes,o={},l={};for(const k in q){o[k]=q[k].length;for(const x of q[k])l[x.lesson]=1}"
          "process.stdout.write(JSON.stringify([o,Object.keys(l)]))")
    out = subprocess.run(['node', '-e', js, str(ROOT / 'assets/js/course-data.js'), str(ROOT / 'assets/js/quiz')],
                         capture_output=True, check=True, text=True, encoding="utf-8").stdout
    return json.loads(out)


def reading_minutes(lesson_url):
    """Reading time of a lesson: prose at 200 words a minute, code at 100 (at least 3 minutes)."""
    text = (ROOT / lesson_url).read_text(encoding='utf-8')
    body = text[text.find('robotics-article-body'):]
    end = body.find('References</h2>')
    body = body[:end] if end > 0 else body
    body = re.sub(r'<!-- (oss-note|page-top|contents|run) -->.*?<!-- /\1 -->', ' ', body, flags=re.S)  # generated boxes, not lesson text
    body = re.sub(r'<details class="check-answer">.*?</details>', ' ', body, flags=re.S)  # self-check answers, not reading time
    code = sum(len(re.sub(r'<[^>]+>', ' ', c).split()) for c in re.findall(r'<pre[^>]*>(.*?)</pre>', body, re.S))
    prose = re.sub(r'<(pre|script|style|svg)[^>]*>.*?</\1>', ' ', body, flags=re.S)
    words = len(re.sub(r'<[^>]+>', ' ', prose).split())
    return max(3, round(words / 200 + code / 100))


def course_data(text):
    counts = ', '.join(f'{k}: {QUIZ_COUNTS[k]}' for k in sorted(QUIZ_COUNTS, key=int))
    if not re.search(r'quizCounts: \{[^}]*\}', text):
        sys.exit('assets/js/course-data.js: cannot find "quizCounts"')
    text = re.sub(r'quizCounts: \{[^}]*\}', lambda _: f'quizCounts: {{{counts}}}', text, count=1)
    stops = [stop for part in START_PATH for stop in part['stops']]
    goal = stops[-1]
    path = json.dumps({'stops': [s['lesson'] for s in stops if 'lesson' in s], 'goal': [goal['url'], goal['name']]}, ensure_ascii=False)
    text, n = re.subn(r'startPath: \{[^}]*\}', lambda _: 'startPath: ' + path, text, count=1)
    if not n:
        sys.exit('assets/js/course-data.js: cannot find "startPath"')
    for ch in CHAPTERS:
        for lesson in ch['lessons']:
            pat = r'(\{"id": "%s", "minutes": )\d+' % re.escape(lesson['id'])
            if not re.search(pat, text):
                sys.exit(f'assets/js/course-data.js: cannot find "minutes" for lesson {lesson["id"]}')
            text = re.sub(pat, lambda m: m.group(1) + str(MINUTES[lesson['id']]), text, count=1)
    return text


def lesson_jsonld(text, lesson, where):
    m = re.search(r'<meta name="description" content="([^"]*)"', text)
    data = {'@context': 'https://schema.org', '@type': 'LearningResource',
            'name': f'{lesson["id"].replace("-", ".")} {lesson["title"]}', 'url': SITE + lesson['url'],
            'description': m.group(1) if m else '', 'inLanguage': 'en', 'learningResourceType': 'Lesson',
            'educationalLevel': 'Beginner', 'timeRequired': f'PT{MINUTES[lesson["id"]]}M',
            'teaches': lesson.get('keyTerms', []),
            'isPartOf': {'@type': 'Course', 'name': 'robOSStics', 'url': SITE + 'robotics.html'},
            'author': {'@type': 'Person', 'name': 'Gerald Lê'},
            'license': 'https://creativecommons.org/licenses/by-sa/4.0/'}
    block = ('<script type="application/ld+json" id="lesson-ld">\n'
             + json.dumps(data, ensure_ascii=False, indent=4).replace('\n', '\n        ')
             + '\n        </script>')
    if 'id="lesson-ld"' in text:
        return re.sub(r'<script type="application/ld\+json" id="lesson-ld">.*?</script>', lambda _: block, text, count=1, flags=re.S)
    if '</head>' not in text:
        sys.exit(f'{where}: no </head>')
    return text.replace('</head>', '    ' + block + '\n    </head>', 1)


def pdf_url(ch):
    """Built by scripts/build_pdfs.js in .github/workflows/chapter-pdfs.yml, which keeps the files on the release "pdf"."""
    return f'https://github.com/g34rmeister/g34rmeister.github.io/releases/download/pdf/robosstics-chapter-{ch["id"]}.pdf'


def hours_of(minutes):
    """Halves go up, as in learning.js; Python's round() would turn 22.5 into 22."""
    return int(minutes / 60 + 0.5)


def teaching_page(text, where):
    text = reference_page(text, where)
    rows = []
    for ch in CHAPTERS:
        mins = sum(MINUTES[l['id']] for l in ch['lessons'])
        note = 'Can be skipped' if ch.get('canSkip') else ''
        pdf = f'<a href="{pdf_url(ch)}" aria-label="Chapter {ch["id"]} as a PDF">PDF</a>'
        rows.append(f'{" " * 36}<tr><td>{ch["id"]}</td><td><a href="{ch["url"]}">{ch["title"]}</a></td>'
                    f'<td>{len(ch["lessons"])}</td><td>{mins}</td><td>{QUIZ_COUNTS.get(str(ch["id"]), 0)}</td><td>{note}</td><td>{pdf}</td></tr>')
    text = re.sub(r'(<table class="article-table"[^>]*>\s*<thead>.*?</thead>\s*<tbody>)(.*?)(\s*</tbody>)',
                  lambda m: m.group(1) + '\n' + '\n'.join(rows) + m.group(3), text, count=1, flags=re.S)
    # Keep the two totals in the intro sentence current, if that wording is still there.
    total = sum(MINUTES.values())
    core = total - sum(MINUTES[l['id']] for ch in CHAPTERS if ch.get('canSkip') for l in ch['lessons'])
    text = re.sub(r'come to about \d+ minutes \(roughly \d+ hours\)', f'come to about {total} minutes (roughly {hours_of(total)} hours)', text)
    return re.sub(r'or about \d+ minutes \(roughly \d+ hours\) without', f'or about {core} minutes (roughly {hours_of(core)} hours) without', text)


def last_commit_month(path):
    out = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', path], cwd=ROOT,
                         capture_output=True, text=True).stdout.strip()
    return date.fromisoformat(out).strftime('%B %Y') if out else None



def card(href, direction, target, right=False, indent=32):
    pad = ' ' * indent
    style = ' style="text-align: right;"' if right else ''
    return (f'{pad}<a href="{href}" class="article-nav-card"{style}>\n'
            f'{pad}    <span class="article-nav-dir">{direction}</span>\n'
            f'{pad}    <span class="article-nav-target">{target}</span>\n'
            f'{pad}</a>\n')


def footer_nav(left, right):
    return ('<div class="article-footer-nav">\n' + card(*left) + card(*right, right=True)
            + ' ' * 28 + '</div>')


def lesson_header_nav(ch, i, left, right):
    """Breadcrumb (Course home > Chapter > this lesson) and a compact position line with previous/next near the top."""
    lessons = ch['lessons']
    crumbs = ('<nav class="article-breadcrumb-bar" aria-label="Breadcrumb">\n'
              '                                <a href="robotics.html" class="article-breadcrumb-link">Course Home</a>\n'
              '                                <span class="article-breadcrumb-divider" aria-hidden="true">/</span>\n'
              f'                                <a href="{ch["url"]}">Chapter {ch["id"]} &middot; {ch["title"]}</a>\n'
              '                                <span class="article-breadcrumb-divider" aria-hidden="true">/</span>\n'
              f'                                <span aria-current="page">{lessons[i]["id"].replace("-", ".")}</span>\n'
              '                            </nav>')
    prev = f'<a class="lesson-quicknav-prev" href="{left[0]}"><span aria-hidden="true">&larr;</span> Previous<span class="sr-only">: {left[2]}</span></a>'
    nxt = f'<a class="lesson-quicknav-next" href="{right[0]}">Next<span class="sr-only">: {right[2]}</span> <span aria-hidden="true">&rarr;</span></a>'
    quick = ('<nav class="lesson-quicknav" aria-label="Lesson position and previous or next lesson">\n'
             f'                                <span class="lesson-quicknav-pos">Chapter {ch["id"]}, lesson {i + 1} of {len(lessons)}</span>\n'
             f'                                {prev}\n                                {nxt}\n'
             '                            </nav>')
    return crumbs, quick


def replace_once(text, pattern, new, where):
    matches = list(re.finditer(pattern, text, re.S))
    if len(matches) != 1:
        sys.exit(f'{where}: expected one match for {pattern!r}, found {len(matches)}')
    m = matches[0]
    return text[:m.start(1)] + new + text[m.end(1):]


def chapter_title(ch):
    return f'Chapter {ch["id"]}: {ch["title"]}'


def nav_links(chapters, active, drawer):
    """Drawer: the full flat list. Desktop row: Course Home, one 'Chapters' <details> menu, Quizzes, Cite."""
    def link(href, icon, label, extra=''):
        cls = ' class="active" aria-current="page"' if href == active else ''
        return f'<a href="{href}"{cls}{extra}><i class="fas {icon}" aria-hidden="true"></i> {label}</a>'
    tail = [('robotics-quiz.html', 'fa-question-circle', 'Quizzes'),
            ('robotics.html#thesis-cite', 'fa-quote-right', 'Citation (BibTeX)' if drawer else 'Cite')]
    lines = []
    if drawer:
        items = [('robotics.html', 'fa-home', 'Course Home')]
        items += [(ch['url'], ch['icon'], ch['nav']) for ch in chapters]
        for href, icon, label in items + tail:
            lines.append(' ' * 20 + link(href, icon, label))
        lines.append(' ' * 20 + '<a href="index.html" class="drawer-return"><i class="fas fa-arrow-left" aria-hidden="true"></i> Return to Main Portfolio</a>')
        return '\n' + '\n'.join(lines) + '\n' + ' ' * 16
    pad = ' ' * 24
    lines.append(f'{pad}<li>{link("robotics.html", "fa-home", "Course Home")}</li>')
    in_chapter = any(ch['url'] == active for ch in chapters)
    cls = ' class="active"' if in_chapter else ''
    lines.append(f'{pad}<li class="nav-chapters">')
    lines.append(f'{pad}    <details class="nav-menu">')
    lines.append(f'{pad}        <summary{cls}>Chapters</summary>')
    lines.append(f'{pad}        <ul class="nav-menu-list">')
    for ch in chapters:
        cur = ' aria-current="page"' if ch['url'] == active else ''
        lines.append(f'{pad}            <li><a href="{ch["url"]}"{cur}><span class="nav-menu-num">{ch["id"]}</span> {ch["nav"]}</a></li>')
    lines.append(f'{pad}        </ul>')
    lines.append(f'{pad}    </details>')
    lines.append(f'{pad}</li>')
    for href, icon, label in tail:
        lines.append(f'{pad}<li>{link(href, icon, label)}</li>')
    return '\n' + '\n'.join(lines) + '\n' + ' ' * 20


def nav_search(kind):
    """The search control: 'nav' sits in the desktop navbar, 'drawer' at the top of the mobile drawer.
    Hidden until learning.js has the course data to search; it fills the list and announces the count."""
    pad = ' ' * (24 if kind == 'nav' else 16)
    cls = 'nav-search' + (' nav-search-drawer' if kind == 'drawer' else '')
    lines = [f'<!-- {kind}-search -->',
             f'<div class="{cls}" role="search" aria-label="{"Search the course (menu)" if kind == "drawer" else "Search the course"}" hidden>',
             f'    <label class="sr-only" for="{kind}-search-input">Search lessons and glossary terms (press / to focus)</label>',
             '    <i class="fas fa-search" aria-hidden="true"></i>',
             f'    <input type="search" id="{kind}-search-input" class="nav-search-input" placeholder="Search" autocomplete="off" '
             f'role="combobox" aria-expanded="false" aria-controls="{kind}-search-list" aria-autocomplete="list" aria-keyshortcuts="/">',
             f'    <ul class="nav-search-results" id="{kind}-search-list" role="listbox" aria-label="Search results" hidden></ul>',
             '    <p class="nav-search-status sr-only" role="status" aria-live="polite"></p>',
             '</div>',
             f'<!-- /{kind}-search -->']
    return '\n'.join((pad + l) if i else l for i, l in enumerate(lines))


def sync_block(text, kind, anchor, where):
    """Replace the marked search block, or insert it directly after (nav) / before (drawer) its anchor line."""
    block = nav_search(kind)
    pat = re.compile(rf'<!-- {kind}-search -->.*?<!-- /{kind}-search -->', re.S)
    if pat.search(text):
        return pat.sub(lambda _: block, text, count=1)
    m = list(re.finditer(anchor, text))
    if len(m) != 1:
        sys.exit(f'{where}: expected one anchor {anchor!r} for the {kind} search, found {len(m)}')
    pad = ' ' * (24 if kind == 'nav' else 16)
    if kind == 'nav':
        return text[:m[0].end()] + '\n' + pad + block + text[m[0].end():]
    return text[:m[0].start()] + block + '\n' + pad + text[m[0].start():]


CONTENTS_BUTTON = ('<!-- nav-contents --><button type="button" class="lay-hdr-btn lay-toc-btn" aria-label="Contents" aria-expanded="false" aria-controls="lesson-toc">'
                   + '<svg class="lay-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg></button><!-- /nav-contents -->')
APPEARANCE_BUTTON = ('<!-- nav-appearance --><button type="button" class="lay-hdr-btn lay-aa-btn" aria-label="Appearance: text size, width and colours" '
                     'aria-expanded="false" aria-controls="lesson-appearance"><span aria-hidden="true">Aa</span></button><!-- /nav-appearance -->')


def header_buttons(text, where):
    """Contents and Aa in the header (learning.js makes them work; the CSS shows them with the layout only)."""
    for name, button, anchor in (('nav-contents', CONTENTS_BUTTON, r'(<div class="thesis-navbar-inner">\n)([ \t]*)'),
                                 ('nav-appearance', APPEARANCE_BUTTON, r'()([ \t]*)(?=<button type="button" class="thesis-theme-toggle")')):
        text = re.sub(rf'[ \t]*<!-- {name} -->.*?<!-- /{name} -->\n', '', text)
        text, n = re.subn(anchor, lambda m: f'{m.group(1)}{m.group(2)}{button}\n{m.group(2)}', text, count=1)
        if n != 1:
            sys.exit(f'{where}: no place for the {name} button in the header')
    return text


def sync_navbars(text, active, where):
    text = header_buttons(text, where)
    text = replace_once(text, r'<ul class="thesis-nav-links">(.*?)</ul>(?=\s*<div class="thesis-nav-actions">)', nav_links(CHAPTERS, active, False), where)
    text = replace_once(text, r'<div class="thesis-drawer-links">(.*?)</div>', nav_links(CHAPTERS, active, True), where)
    text = sync_block(text, 'nav', r'<div class="thesis-nav-actions">', where)
    return sync_block(text, 'drawer', r'<div class="thesis-drawer-links">', where)


def load_source_status():
    """{lesson: (counts by status, latest check date)} from docs/sources.json, counting each ref once."""
    import sources
    reg = sources.load()
    latest = {}
    for entry in reg['sources'].values():
        for lesson, check in entry.get('checks', {}).items():
            latest[lesson] = max(latest.get(lesson, ''), check.get('checked', ''))
    return {lesson: (counts, latest.get(lesson, '')) for lesson, counts in sources.lesson_status(reg).items()}


def references_note(lesson_id, url=None):
    counts, checked = SOURCE_STATUS.get(lesson_id, ({}, ''))
    total = sum(counts.values())
    match = counts.get('verified', 0) + counts.get('fixed', 0)
    parts = [f'{match} of {total} references match their source text']
    if counts.get('partial'):
        n = counts['partial']
        parts.append(f'{n} supports only part of its sentence' if n == 1 else f'{n} support only part of their sentence')
    if counts.get('unreachable'):
        parts.append(f'{counts["unreachable"]} could not be opened (paywall, book or blocked site)')
    problems = sum(counts.get(s, 0) for s in ('dead', 'mismatch', 'unchecked'))
    if problems:
        parts.append(f'{problems} still need fixing')
    when = date.fromisoformat(checked).strftime('%B %Y') if checked else 'not yet'
    return (f'Source check ({when}): ' + '; '.join(parts) + '. How these sources were chosen and checked: '
            '<a href="robotics-method.html">How this course was made</a>.' + (
                f' Spot a mistake or know a better source? <a href="{REPO_EDIT}{url}" target="_blank" '
                'rel="noopener noreferrer">Suggest an edit on GitHub</a>.' if url else ''))


def issues_url(where):
    """GitHub's own list of a project's open issues for newcomers that nobody has taken. Always current, so nothing to maintain."""
    kind, name = where.split(':', 1)
    if kind == 'org':
        return 'https://github.com/search?type=issues&amp;q=' + quote(f'org:{name} is:issue is:open no:assignee archived:false label:"good first issue"', safe='')
    return f'https://github.com/{name}/issues?q=' + quote('is:issue is:open no:assignee label:"good first issue"', safe='')


def join_words(items):
    return items[0] if len(items) == 1 else ', '.join(items[:-1]) + ' and ' + items[-1]


OSS_NOTE = re.compile(r'[ \t]*<!-- oss-note -->.*?<!-- /oss-note -->\n\n', re.S)
OSS_NOTE_SKIP_CHAPTERS = {3}  # Chapter 3 is the contribution chapter itself (Gerald's prose)


def oss_note(text, lesson, where):
    """The 'Open source in this lesson' box before the References heading, from ossProjects in the manifest."""
    text = OSS_NOTE.sub('', text)
    used = [p for p in OSS_PROJECTS if lesson['id'] in p['lessons']]
    if not used or int(lesson['id'].split('-')[0]) in OSS_NOTE_SKIP_CHAPTERS:
        return text
    links = join_words([f'<a href="robotics-oss-map.html#{p["id"]}">{p["name"]}</a>' for p in used])
    ready = [f'<a href="{issues_url(p["issues"])}" target="_blank" rel="noopener noreferrer">{p["name"]}</a>' for p in used if p.get('issues')]
    first = f' Open issues for newcomers: {join_words(ready)}.' if ready else ''
    pad = ' ' * 28
    box = (f'{pad}<!-- oss-note -->\n{pad}<div class="article-callout oss-note">\n'
           f'{pad}    <div class="article-callout-header"><i class="fas fa-code-branch"></i> Open source in this lesson</div>\n'
           f'{pad}    <p>Projects used or discussed here: {links}. The <a href="robotics-oss-map.html">Robotics Open-Source Map</a> shows '
           f'{"its" if len(used) == 1 else "each project&rsquo;s"} license, where the code lives and how to make a first contribution.{first}</p>\n'
           f'{pad}</div>\n{pad}<!-- /oss-note -->\n\n')
    matches = list(re.finditer(r'[ \t]*<h2 class="article-section-title"(?: id="[^"]*")?>\d+\. References</h2>', text))
    if len(matches) != 1:
        sys.exit(f'{where}: expected one References heading, found {len(matches)}')
    return text[:matches[0].start()] + box + text[matches[0].start():]


LAY_ICON = '<svg class="lay-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{}</svg>'
EDIT_ICON = LAY_ICON.format('<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>')
HISTORY_ICON = LAY_ICON.format('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>')
LAYOUT_SCRIPT = re.compile(r"<script>[^<]*classList\.add\('lesson-layout'[^<]*</script>")


def put_block(text, name, lines, anchor, pad, where):
    """A generated block between <!-- name --> comments: replaced where it stands, or placed after `anchor` the first time."""
    pad = ' ' * pad
    block = '\n'.join([f'<!-- {name} -->'] + [pad + line for line in lines] + [f'{pad}<!-- /{name} -->'])
    old = re.compile(rf'<!-- {name} -->.*?<!-- /{name} -->', re.S)
    if old.search(text):
        return old.sub(lambda _: block, text, count=1)
    m = list(re.finditer(anchor, text, re.S))
    if len(m) != 1:
        sys.exit(f'{where}: expected one place for the {name} block, found {len(m)}')
    return text[:m[0].end()] + '\n' + pad + block + text[m[0].end():]


def first_screen(text, where, tab, second, box, meta, objectives=(), kind='page'):
    """Everything above the first section that learning.js used to add. Its classes are the ones learning.js looks for."""
    out = 'target="_blank" rel="noopener noreferrer"'
    title = f' title="{second[2]}"' if second and len(second) > 2 else ''
    other = f'<li><a href="{second[0]}"{title}>{second[1]}</a></li>' if second else ''
    tabs = ['<nav class="lay-tabs" aria-label="Page tabs">',
            f'    <ul><li><a href="#top" aria-current="page">{tab}</a></li>{other}</ul>',
            '    <ul class="lay-tabs-right">',
            f'        <li><a href="{REPO_EDIT}{where}" title="Opens this page in GitHub&rsquo;s editor (free account needed). Lesson 3.4 walks through it." {out}>'
            f'{EDIT_ICON}<span class="lay-tab-lbl">Edit on GitHub</span></a></li>',
            f'        <li><a href="{REPO_HISTORY}{where}" title="Every change to this page, on GitHub" {out}>{HISTORY_ICON}<span class="lay-tab-lbl">History</span></a></li>',
            '    </ul>', '</nav>']
    if kind != 'hub':
        tabs.append('<p class="lay-tagline">From robOSStics, the open course in industrial robotics, by Gerald L\u00ea</p>')
    text = put_block(text, 'page-tabs', tabs, r'<h1[^>]*>.*?</h1>', 28, where)
    text = re.sub(r'(<(?:header class="robotics-article-masthead"|section class="thesis-masthead"))(?: id="top")?', r'\1 id="top"', text, count=1)

    cls = 'lay-infobox is-foldable is-waiting' + (' is-hub' if kind == 'hub' else '')
    top = [f'<details class="{cls}" id="lesson-infobox"><summary><span class="lay-sum-title">{box}</span>'
           f'<span class="lay-sum-meta">{" \u00b7 ".join(meta)}</span></summary></details>']
    goals = ['    <ul>'] + [f'        <li>{escape(o, quote=False)}</li>' for o in objectives] + ['    </ul>', '</div>']
    if objectives and '<div class="article-callout start-here">' not in text: # a "Start here" box says in plain words what you will learn
        top += ['<div class="article-callout learning-objectives" role="note">',
                '    <div class="article-callout-header"><i class="fas fa-bullseye" aria-hidden="true"></i> In this lesson you will</div>'] + goals
    if kind == 'hub':
        text = put_block(text, 'page-top', top, r'<section class="thesis-masthead".*?</section>', 20, where)
    else:
        text = put_block(text, 'page-top', top, r'<article class="robotics-article-body">', 28, where)

    # The layout is on from the first paint. Sections that fold on phones start folded, except behind a link to one of them;
    # after 8 seconds without learning.js they open, so nothing stays hidden. A page opened at a section goes there without
    # the smooth scroll (.is-arriving), because holdPlace in learning.js still has to correct the place while the page is built.
    fold = " if (!location.hash) { b.classList.add('lay-prefold'); setTimeout(function () { b.classList.remove('lay-prefold'); }, 8000); }"
    arrive = " if (location.hash) document.documentElement.classList.add('is-arriving');"
    script = {'lesson': "b.classList.add('lesson-layout', 'has-bottom-bar');" + fold,
              'reference': "b.classList.add('lesson-layout', 'is-reference');" + fold,
              'quiz': "b.classList.add('lesson-layout'); if (/[?&]chapter=\\d/.test(location.search)) b.classList.add('quiz-open');",
              'hub': "b.classList.add('lesson-layout'); try { if (/\"q\":\\{\"/.test(localStorage.getItem('robosstics-review-v1'))) b.classList.add('hub-has-cards'); if (Object.keys(JSON.parse(localStorage.getItem('rise-progress-v1')).completed).length) b.classList.add('hub-started'); } catch (e) { /* new here, or a private window */ }",
              }.get(kind, "b.classList.add('lesson-layout');") + arrive
    if len(LAYOUT_SCRIPT.findall(text)) != 1:
        sys.exit(f'{where}: expected one inline script that adds .lesson-layout')
    return LAYOUT_SCRIPT.sub(lambda _: f'<script>(function (b) {{ {script} }})(document.body); /* written by scripts/site_sync.py */</script>', text)


SECTION = re.compile(r'<h2 class="article-section-title"(?: id="([^"]*)")?>(.*?)</h2>', re.S)
CONTENTS = re.compile(r'[ \t]*<!-- contents -->.*?<!-- /contents -->\n', re.S)


def contents(text, where, self_check=False):
    """An anchor on every section, and the list of them before the first one (robotics.js copies it to the left column).
    section-1, section-2, ... unless a heading has an id of its own. The self-check box comes from learning.js, just
    before the References, and has its line here already."""
    text, items = CONTENTS.sub('', text), []

    def anchor(m):
        own = m.group(1) if m.group(1) and not re.fullmatch(r'section-\d+', m.group(1)) else f'section-{len(items) + 1}'
        label = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', m.group(2))).strip()
        items.append((own, label))
        return f'<h2 class="article-section-title" id="{own}">{m.group(2)}</h2>'
    text = SECTION.sub(anchor, text)
    if len(items) < 2:
        sys.exit(f'{where}: expected at least two sections, found {len(items)}')
    if self_check:
        at = next((i for i, (_, label) in enumerate(items) if re.fullmatch(r'\d+\. References', label)), len(items))
        items.insert(at, ('check-yourself', 'Check yourself'))
    first = re.search(r'[ \t]*<h2 class="article-section-title"', text)
    pad = re.match(r'[ \t]*', first.group(0)).group(0)
    lines = ['<!-- contents -->', '<nav class="wp-toc" id="contents" aria-labelledby="wp-toc-title">',
             '    <div class="wp-toc-title" id="wp-toc-title">Contents</div>', '    <ol>',
             *(f'        <li><a href="#{i}">{label}</a></li>' for i, label in items), '    </ol>', '</nav>', '<!-- /contents -->']
    return text[:first.start()] + ''.join(f'{pad}{line}\n' for line in lines) + text[first.start():]


def course_totals():
    lessons = [l for ch in CHAPTERS for l in ch['lessons']]
    return len(CHAPTERS), len(lessons), hours_of(sum(l['minutes'] for l in lessons))


def load_glossary():
    """[(term, anchor, definition, [lesson ids])] in the page's order. Sorted by node, so it is the order browsers use."""
    js = ("global.window={};require(process.argv[1]);require(process.argv[2]);const g=window.RISE_GLOSSARY,w={};"
          "for(const c of window.RISE_COURSE.chapters)for(const l of c.lessons)for(const t of l.keyTerms||[])(w[t]=w[t]||[]).push(l.id);"
          "const slug=t=>'term-'+t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');"
          "process.stdout.write(JSON.stringify(Object.keys(g).sort((a,b)=>a.toLowerCase().localeCompare(b.toLowerCase(),'en')).map(t=>[t,slug(t),g[t],w[t]||[]])))")
    out = subprocess.run(['node', '-e', js, str(ROOT / 'assets/js/course-data.js'), str(ROOT / 'assets/js/glossary-data.js')],
                         capture_output=True, check=True, text=True, encoding='utf-8').stdout
    return json.loads(out)


def glossary_page(text, where):
    terms = load_glossary()
    letters, seen = [], set()
    for term, slug, _, _ in terms:
        c = term[0].upper()
        key = c if 'A' <= c <= 'Z' else '#'
        if key not in seen:
            seen.add(key)
            label = 'Terms that start with a symbol' if key == '#' else f'Terms starting with {key}'
            letters.append(f'<a href="#{slug}" aria-label="{label}">{key}</a>')
    lines = [f'<p>{len(terms)} terms used in the course. Each one links to the lessons that use it.</p>',
             '<input type="search" class="glossary-filter" placeholder="Filter terms" aria-label="Filter glossary terms" />',
             '<p class="map-filter-status" role="status"></p>',
             f'<nav class="glossary-letters" aria-label="Glossary letters">{"".join(letters)}</nav>',
             '<dl class="glossary-list">']
    for term, slug, definition, ids in terms:
        see = ', '.join(f'<a href="robotics-{i}.html">lesson {i.replace("-", ".")}</a>' for i in ids)
        see = f' See {see}.' if see else ''
        lines.append(f'    <dt id="{slug}">{escape(term, quote=False)}</dt><dd>{escape(definition, quote=False)}{see}</dd>')
    lines.append('</dl>')
    text = put_block(text, 'glossary', lines, r'<div id="rise-glossary">', 32, where)
    text = first_screen(text, where, 'Glossary', ('robotics-quiz.html', 'Quizzes'), 'About this glossary', [f'{len(terms)} terms'])
    return sync_navbars(text, None, where)


def reference_page(text, where):
    """The pages about the course: their opening lines. initReference in learning.js counts the same things."""
    tab, second, box = REFERENCE_PAGES[where]
    chapters, lessons, hours = course_totals()
    refs = len(re.findall(r'<li id="ref-', text))
    meta = [f'{chapters} chapters', f'{lessons} lessons', f'about {hours} h']
    if where == 'robotics-oss-map.html':
        meta = [f'{len(OSS_PROJECTS)} projects', f'{refs} references']
    elif where == 'robotics-how-to-contribute.html': # its steps are the sections before the comparison
        steps = len(re.findall(r'<h2 class="article-section-title"', text[:text.index('id="compare"')])) - 1
        projects = len(re.findall(r'<th role="rowheader"', text))
        meta = [f'{steps} steps', f'{projects} projects compared', f'{refs} references']
    elif where == 'robotics-start-here.html':
        stops = [LESSONS[s['lesson']] for part in START_PATH for s in part['stops'] if 'lesson' in s]
        meta = [f'{len(stops)} lessons', f'{sum(l["minutes"] for l in stops)} min', f'0 of {len(stops)} done']
    return sync_navbars(contents(first_screen(text, where, tab, second, box, meta, kind='reference'), where), None, where)


def start_page(text, where):
    """The guided path: the lessons in startPath (manifest), each with its time and what a reader can do after it.
    learning.js puts the done marks on them. The last stop is no lesson."""
    lines, n = [], 0
    for part in START_PATH:
        lines += [f'<h3>{part["part"]}</h3>', f'<ol class="path" start="{n + 1}">']
        for stop in part['stops']:
            n += 1
            if 'lesson' in stop:
                lesson = LESSONS.get(stop['lesson']) or sys.exit(f'scripts/site_manifest.json: startPath names lesson {stop["lesson"]}, which does not exist')
                lines += [f'    <li class="path-stop" data-lesson="{lesson["id"]}" data-stop="{n}"><a class="path-name" href="{lesson["url"]}">{lesson["label"]}</a> <span class="path-time">{lesson["minutes"]} min</span>',
                          f'        <p>After it, you can {stop["after"]}</p>']
            else:
                lines += [f'    <li class="path-stop is-goal" data-stop="{n}"><a class="path-name" href="{stop["url"]}">{stop["name"]}</a>', f'        <p>{stop["text"]}</p>']
            if stop.get('note'):
                lines.append(f'        <p class="path-note">{stop["note"]}</p>')
            lines.append('    </li>')
        lines.append('</ol>')
    text = put_block(text, 'path', lines, r'<h2 class="article-section-title" id="path">.*?</h2>', 28, where)
    first = LESSONS[START_PATH[0]['stops'][0]['lesson']]
    text = replace_once(text, r'(<div class="article-footer-nav">.*?</div>)', footer_nav(('robotics.html', '&larr; Course home', 'All chapters'), (first['url'], 'First stop &rarr;', first['label'])), where)
    return reference_page(text, where)


def quiz_page(text, where):
    """The chapter list on robotics-quiz.html: one link per chapter that has questions, in reading order."""
    items = ''.join(f'\n{" " * 36}<li><a href="robotics-quiz.html?chapter={ch["id"]}">Chapter {ch["id"]} quiz: {ch["title"]}</a>'
                    f'<span class="quiz-row-count">{QUIZ_COUNTS[str(ch["id"])]} questions</span><span class="quiz-row-score">Not taken</span></li>'
                    for ch in CHAPTERS if QUIZ_COUNTS.get(str(ch['id'])))
    text = replace_once(text, r'<ul class="quiz-chapter-list">(.*?)</ul>', items + '\n' + ' ' * 32, where)
    # ?chapter=2 is that quiz: its title is set while the page is still being read, so a long one does not push the page down later
    text = put_block(text, 'quiz-title', ['<script>(function (m) { var a = m && document.querySelector(\'.quiz-chapter-list a[href$="=\' + m[1] + \'"]\');',
                                          "    if (a) document.querySelector('h1').textContent = a.textContent.replace(' quiz:', ' Quiz:'); })(location.search.match(/[?&]chapter=(\\d+)/));</script>"],
                     r'<ul class="quiz-chapter-list">.*?</ul>\s*</div>', 28, where)
    text = first_screen(text, where, 'Quizzes', None, 'Your quiz scores', [f'0 of {len(CHAPTERS)} taken'], kind='quiz')
    return sync_navbars(text, 'robotics-quiz.html', where)


def oss_map_page(text, where):
    """Anchors and 'Used in these lessons' lines on the Open-Source Map, from ossProjects in the manifest."""
    labels = {l['id']: l for ch in CHAPTERS for l in ch['lessons']}
    for p in OSS_PROJECTS:
        used = join_words([f'<a href="{labels[i]["url"]}">{labels[i]["label"]}</a>' for i in p['lessons']])
        pattern = (r'(<h2 class="article-section-title"(?: id="[^"]*")?>(?=\d+\. ' + re.escape(p['name']) + r'</h2>)'
                   r'.*?<strong>Used in these lessons:</strong> .*?)</p>')
        matches = list(re.finditer(pattern, text, re.S))
        if len(matches) != 1:
            sys.exit(f'{where}: expected one section for {p["name"]!r}, found {len(matches)}')
        m = matches[0]
        block = re.sub(r'^<h2 class="article-section-title"(?: id="[^"]*")?>',
                       f'<h2 class="article-section-title" id="{p["id"]}">', m.group(1))
        block = block[:block.index('<strong>Used in these lessons:</strong> ')] + f'<strong>Used in these lessons:</strong> {used}.'
        block = re.sub(r'<!-- oss-issues -->.*?<!-- /oss-issues -->\s*', '', block, flags=re.S)
        if p.get('issues'):
            line = (f'<!-- oss-issues --><p class="oss-issues" data-issues="{p["issues"]}"><strong>Issues for newcomers:</strong> <a href="{issues_url(p["issues"])}" '
                    'target="_blank" rel="noopener noreferrer">the open ones nobody has taken</a>, on GitHub.</p><!-- /oss-issues -->\n' + ' ' * 28)
            block = block.replace('<p><strong>Used in these lessons:', line + '<p><strong>Used in these lessons:')
        text = text[:m.start(1)] + block + text[m.end(1):]
    ready = sum(bool(p.get('issues')) for p in OSS_PROJECTS)
    first = ['<div class="article-callout first-issues" id="first-issues">',
             '    <div class="article-callout-header"><i class="fas fa-flag" aria-hidden="true"></i> Find your first issue</div>',
             f'    <p>{ready} of these projects mark issues that suit newcomers with the label <strong>good first issue</strong>. The button asks GitHub for the ones that are '
             'open and assigned to nobody. Somebody may still have claimed one in a comment, so read its thread first. <a href="robotics-3-2.html">Lesson 3.2</a> shows how to start on one.</p>',
             '    <p><button type="button" class="btn-read-case" id="first-issues-ask">Show the open issues</button></p>',
             '    <p class="first-issues-status" role="status"></p>', '    <div class="first-issues-list"></div>', '</div>']
    text = re.sub(r'[ \t]*<!-- first-issues -->.*?<!-- /first-issues -->\n', '', text, flags=re.S)
    ids = '|'.join(re.escape(p['id']) for p in OSS_PROJECTS)
    box = ('<!-- map-filter --><div class="map-filter"><label for="map-filter">Filter the projects</label>'
           '<input type="search" id="map-filter" class="glossary-filter" placeholder="e.g. Python, Apache, 6.4, simulator" autocomplete="off" />'
           '<p class="map-filter-status" role="status"></p></div><!-- /map-filter -->\n')
    text = re.sub(r'[ \t]*<!-- map-filter -->.*?<!-- /map-filter -->\n', '', text)
    text = re.sub(rf'([ \t]*)(?=<h2 class="article-section-title" id="(?:{ids})")',
                  lambda m: ''.join(m.group(1) + line + '\n' for line in ['<!-- first-issues -->', *first, '<!-- /first-issues -->']) + m.group(1) + box + m.group(1), text, count=1)
    return reference_page(text, where)


# Python programs a reader can run: <pre class="article-code" data-run="python" data-try="a question to play with">. The buttons
# are in the page, so nothing moves when the scripts arrive; assets/js/python.js and Python itself come with the first click.
RUN = re.compile(r'(?P<pre>(?P<pad>[ \t]*)<pre class="article-code" data-run="python"(?: data-try="(?P<try>[^"]*)")?>.*?</pre>)(?:\n[ \t]*<!-- run -->.*?<!-- /run -->)?', re.S)


def run_buttons(text):
    def row(m):
        hint = f' <span class="code-run-try">Try: {m["try"]}</span>' if m['try'] else ''
        return (m['pre'] + f'\n{m["pad"]}<!-- run --><div class="code-run" role="group" aria-label="Run this program">'
                '<button type="button" class="btn-read-case code-run-go"><i class="fas fa-play" aria-hidden="true"></i> <span>Run</span></button> '
                '<button type="button" class="btn-copy-bibtex code-run-edit">Edit</button> '
                f'<span class="code-run-note" role="status">Runs Python in your browser. The first run loads about 6 MB.</span>{hint}</div><!-- /run -->')
    text, programs = RUN.subn(row, text)
    return re.sub(r'( data-extras="assets/js/extras\.js[^"]*")(?: data-python="[^"]*")?', lambda m: m.group(1) + (' data-python="assets/js/python.js"' if programs else ''), text)


def lesson_page(text, ch, i, where):
    text = run_buttons(text)
    text = lesson_jsonld(text, ch['lessons'][i], where)
    text = oss_note(text, ch['lessons'][i], where)
    text = replace_once(text, r'<p class="references-note">(.*?)</p>', references_note(ch['lessons'][i]['id'], ch['lessons'][i]['url']), where)
    lessons = ch['lessons']
    if i == 0:
        left = (ch['url'], '&larr; Previous', f'Chapter {ch["id"]} overview')
    else:
        left = (lessons[i - 1]['url'], '&larr; Previous', lessons[i - 1]['label'])
    nxt = CHAPTERS[CHAPTERS.index(ch) + 1] if ch is not CHAPTERS[-1] else None
    if i + 1 < len(lessons):
        right = (lessons[i + 1]['url'], 'Next &rarr;', lessons[i + 1]['label'])
    elif nxt:
        right = (nxt['url'], 'Next chapter &rarr;', chapter_title(nxt))
    else:
        right = ('robotics.html', 'Finished &rarr;', 'Course home')
    text = replace_once(text, r'(<div class="article-footer-nav">.*?</div>)', footer_nav(left, right), where)
    crumbs, quick = lesson_header_nav(ch, i, left, right)
    text = replace_once(text, r'(<(?:div|nav) class="article-breadcrumb-bar"[^>]*>.*?</(?:div|nav)>)', crumbs, where)
    if '<nav class="lesson-quicknav"' in text:
        text = replace_once(text, r'(<nav class="lesson-quicknav".*?</nav>)', quick, where)
    else:
        if len(re.findall(r'\n([ \t]*)</header>', text)) != 1:
            sys.exit(f'{where}: expected one masthead </header>')
        text = re.sub(r'\n([ \t]*)</header>', lambda m: '\n' + m.group(1) + '    ' + quick + '\n' + m.group(1) + '</header>', text, count=1)
    lesson, refs = lessons[i], len(re.findall(r'<li id="ref-', text))
    meta = [f'Lesson {i + 1} of {len(lessons)}', f'{lesson["minutes"]} min'] + ([f'{refs} source{"" if refs == 1 else "s"}'] if refs else [])
    quiz = (f'robotics-quiz.html?chapter={ch["id"]}', 'Self-check', f'The chapter {ch["id"]} self-check quiz')
    text = first_screen(text, where, 'Lesson', quiz, 'About this lesson', meta, lesson.get('objectives', []), 'lesson')
    text = contents(text, where, lesson['id'] in QUIZ_LESSONS)
    return sync_navbars(text, ch['url'], where)


def chapter_page(text, ch, where):
    k = CHAPTERS.index(ch)
    left = (('robotics.html', '&larr; Course home', 'All chapters') if k == 0 else
            (CHAPTERS[k - 1]['url'], '&larr; Previous chapter', chapter_title(CHAPTERS[k - 1])))
    first = ch['lessons'][0]
    text = replace_once(text, r'(<div class="article-footer-nav">.*?</div>)',
                        footer_nav(left, (first['url'], 'Start reading &rarr;', first['label'])), where)
    items = ''.join(f'\n{" " * 32}<li><a href="{l["url"]}">{l["label"]}</a>: {l["blurb"]}</li>' for l in ch['lessons'])
    text = replace_once(text, r'Articles in this chapter</h2>\s*<ol class="article-spec-list">(.*?)</ol>',
                        items + '\n' + ' ' * 28, where)
    text = put_block(text, 'chapter-pdf', [
        f'<p>To read offline or print: <a href="{pdf_url(ch)}">Chapter {ch["id"]} as a PDF</a>, with every lesson, the quiz and its answers.</p>',
    ], r'Articles in this chapter</h2>\s*<ol class="article-spec-list">.*?</ol>', 28, where)
    n, mins = len(ch['lessons']), sum(l['minutes'] for l in ch['lessons'])
    quiz = (f'robotics-quiz.html?chapter={ch["id"]}', 'Quiz', f'The chapter {ch["id"]} self-check quiz')
    text = first_screen(text, where, 'Chapter', quiz, 'About this chapter',
                        [f'Chapter {k + 1} of {len(CHAPTERS)}', f'{n} lessons', f'{mins} min', f'0 of {n} done'])
    text = contents(text, where)
    return sync_navbars(text, ch['url'], where)


def hub_block(ch):
    """A whole chapter block of the hub (header button, featured card, lesson rows, quiz row), for a chapter that has none yet."""
    n = ch['id']
    out = [f'<!-- Chapter {n}: {ch["title"]} -->',
           '<div class="hltv-chapter-block reveal-on-scroll">',
           f'    <button type="button" class="hltv-chapter-header" aria-expanded="true" aria-controls="chapter-{n}-feed" id="chapter-{n}-header">',
           f'        <h3 class="hltv-chapter-title"><i class="fas fa-chevron-down hltv-chapter-chevron" aria-hidden="true"></i> Chapter {n}</h3>',
           f'        <span class="hltv-chapter-kicker">{ch["title"]}</span>',
           '    </button>',
           f'    <div class="hltv-feed-list" id="chapter-{n}-feed" role="region" aria-labelledby="chapter-{n}-header">',
           f'        <a href="{ch["url"]}" class="hltv-featured-card">',
           '            <div class="hltv-featured-body">',
           f'                <h4 class="hltv-featured-title">{ch["featuredTitle"]}</h4>',
           f'                <p class="hltv-featured-desc">{ch["featuredDesc"]}</p>',
           '            </div>',
           '        </a>',
           ] + [l.rstrip() for l in hub_rows(ch, 8).split('\n') if l.strip()]
    if QUIZ_COUNTS.get(str(n)):
        out += [f'        <a href="robotics-quiz.html?chapter={n}" class="hltv-feed-row">',
                '            <span class="hltv-row-title">Chapter %d quiz</span>' % n,
                '            <div class="hltv-row-meta">',
                '                <span class="hltv-row-time">check your understanding</span>',
                '            </div>',
                '        </a>']
    out += ['    </div>', '</div>']
    return '\n'.join(('' if i == 0 else ' ' * 28) + l for i, l in enumerate(out))


def hub_add_missing_blocks(text, where):
    """Create the hub block of every chapter that has none, after the previous chapter's block (or the last one)."""
    for k, ch in enumerate(CHAPTERS):
        if f'id="chapter-{ch["id"]}-feed"' in text:
            continue
        if k == 0:
            sys.exit(f'{where}: Chapter {ch["id"]} has no block and no earlier chapter to place it after; add it by hand once')
        prev = CHAPTERS[k - 1]['id']
        m = re.search(rf'id="chapter-{prev}-feed".*?\n {{32}}</div>\n {{28}}</div>\n', text, re.S)
        if not m:
            sys.exit(f'{where}: cannot find the end of the Chapter {prev} block to place Chapter {ch["id"]} after')
        text = text[:m.end()] + '\n' + ' ' * 28 + hub_block(ch) + '\n' + text[m.end():]
    return text


def hub_rows(ch, indent=36):
    pad = ' ' * indent
    return ''.join(
        f'{pad}<a href="{l["url"]}" class="hltv-feed-row">\n'
        f'{pad}    <span class="hltv-row-title">{l["label"]}</span>\n'
        f'{pad}    <div class="hltv-row-meta">\n'
        f'{pad}        <span class="hltv-row-time">{l["minutes"]} min</span>\n'
        f'{pad}    </div>\n'
        f'{pad}</a>\n' for l in ch['lessons'])


def hub_page(text, where):
    text = hub_add_missing_blocks(text, where)
    for ch in CHAPTERS:
        pattern = (rf'id="chapter-{ch["id"]}-feed"[^>]*>.*?</a>\n'
                   rf'((?:\s*<a href="robotics-\d+-\d+\.html" class="hltv-feed-row">.*?</a>\n)+)')
        text = replace_once(text, pattern, hub_rows(ch), where)
    chapters, lessons, hours = course_totals()
    text = re.sub(r'The \d+ lessons are about \d+ hours of reading', f'The {lessons} lessons are about {hours} hours of reading', text)
    stops = [LESSONS[s['lesson']] for part in START_PATH for s in part['stops'] if 'lesson' in s] # the line under "Start here"
    text = replace_once(text, r'<p class="hub-resume-meta">(.*?)</p>', f'{len(stops)} lessons \u00b7 {sum(l["minutes"] for l in stops)} min of reading \u00b7 to your first issue', where)
    text = first_screen(text, where, 'Course', ('robotics-glossary.html', 'Glossary'), 'About robOSStics',
                        [f'{chapters} chapters', f'{lessons} lessons', f'about {hours} h', f'0 of {lessons} done'], kind='hub')
    return sync_navbars(text, 'robotics.html', where)


def sitemap(text):
    """Pages in reading order: the portfolio, the course hub, each chapter page followed by its lessons, then the extras."""
    old = {}
    for block in re.findall(r'<url>(.*?)</url>', text, re.S):
        loc = re.search(r'<loc>(.*?)</loc>', block).group(1)
        old[loc] = block
    groups = [('Portfolio', SITE_PAGES, None), ('robOSStics: course home', ['robotics.html'], None)]
    for ch in CHAPTERS:  # a chapter page ranks above its lessons
        groups.append((f'Chapter {ch["id"]}: {ch["title"]}', [ch['url']], '0.7'))
        groups.append((None, [l['url'] for l in ch['lessons']], '0.6'))
    groups.append(('Quizzes and reference pages', EXTRA_COURSE_PAGES + TRAILING_COURSE_PAGES, '0.6'))
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for title, pages, priority in groups:
        if title:
            out.append(f'    <!-- {title} -->')
        for page in pages:
            loc = SITE if page == 'index.html' else SITE + page
            block = old.get(loc) or (f'\n        <loc>{loc}</loc>\n        <lastmod>{date.today().isoformat()}</lastmod>\n'
                                     f'        <changefreq>monthly</changefreq>\n        <priority>{priority or "0.6"}</priority>\n    ')
            if priority:
                block = re.sub(r'<priority>[^<]*</priority>', f'<priority>{priority}</priority>', block)
            out.append(f'    <url>{block}</url>')
    return '\n'.join(out) + '\n</urlset>\n'


def hygiene_workflow(text, where):
    """The expected page set: the chapter page names, then the (chapter, lesson count) tuple, both from the course data."""
    names = [f"'{ch['url']}'," for ch in CHAPTERS]
    lines = [' '.join(names[i:i + 4]) for i in range(0, len(names), 4)]
    text = replace_once(text, r"'robotics\.html',\n {14}(.*?)(?=\s?'robotics-quiz\.html')", ('\n' + ' ' * 14).join(lines), where)
    counts = ', '.join(f'({ch["id"]}, {len(ch["lessons"])})' for ch in CHAPTERS)
    return replace_once(text, r'for c, count in \((.*?)\) for n in', counts, where)


def page_jobs():
    jobs = {'assets/js/course-data.js': course_data,
            'sitemap.xml': sitemap,
            '.github/workflows/site-hygiene.yml': lambda t: hygiene_workflow(t, 'site-hygiene.yml'),
            'robotics.html': lambda t: hub_page(t, 'robotics.html')}
    for ch in CHAPTERS:
        jobs[ch['url']] = lambda t, ch=ch: chapter_page(t, ch, ch['url'])
        for i, lesson in enumerate(ch['lessons']):
            jobs[lesson['url']] = lambda t, ch=ch, i=i, u=lesson['url']: lesson_page(t, ch, i, u)
    jobs['robotics-quiz.html'] = lambda t: quiz_page(t, 'robotics-quiz.html')
    jobs['robotics-glossary.html'] = lambda t: glossary_page(t, 'robotics-glossary.html')
    jobs['robotics-start-here.html'] = lambda t: start_page(t, 'robotics-start-here.html')
    jobs['robotics-how-to-contribute.html'] = lambda t: reference_page(t, 'robotics-how-to-contribute.html')
    jobs['robotics-method.html'] = lambda t: reference_page(t, 'robotics-method.html')
    jobs['robotics-teaching.html'] = lambda t: teaching_page(t, 'robotics-teaching.html')
    jobs['robotics-oss-map.html'] = lambda t: oss_map_page(t, 'robotics-oss-map.html')
    return jobs


def main(check):
    stale = []
    for name, job in page_jobs().items():
        path = ROOT / name
        if not path.exists():
            sys.exit(f'{name} is listed in course-data.js but the file does not exist')
        text = path.read_text(encoding='utf-8')
        new = job(text)
        if name.startswith('robotics') and name.endswith('.html'):
            new = build_site.LINK.sub(r'\1\2', new)  # links to assets/ get their version when the site is published (build_site.py)
            if not check:
                month = last_commit_month(name)
                if month:
                    new = re.sub(r'(<span data-build-date>)[^<]*(</span>)', lambda m: m.group(1) + month + m.group(2), new)
        if new != text:
            stale.append(name)
            if not check:
                path.write_text(new, encoding='utf-8')
    index = ROOT / search_index.OUT
    fresh = search_index.build([l['url'] for ch in CHAPTERS for l in ch['lessons']])
    if not index.exists() or index.read_text(encoding='utf-8') != fresh:
        if check:
            print('Note: the search index is older than the lessons. Fine for a small fix; site_sync.py refreshes it.')
        else:
            index.write_text(fresh, encoding='utf-8')
            stale.append(search_index.OUT)
    if check and stale:
        print('Out of sync with course-data.js / scripts/site_manifest.json. Run: python3 scripts/site_sync.py')
        for name in stale:
            print(f'  {name}')
        return 1
    print(f'{"Would update" if check else "Updated"} {len(stale)} files.' if stale else 'OK: all lesson lists and navigation are in sync.')
    return 0


CHAPTERS = load_course()
MANIFEST = json.loads((ROOT / 'scripts/site_manifest.json').read_text(encoding='utf-8'))
OSS_PROJECTS, START_PATH = MANIFEST['ossProjects'], MANIFEST['startPath']
LESSONS = {l['id']: l for ch in CHAPTERS for l in ch['lessons']}
SOURCE_STATUS = load_source_status()
QUIZ_COUNTS, QUIZ_LESSONS = load_quiz_counts()
MINUTES = {l['id']: reading_minutes(l['url']) for ch in CHAPTERS for l in ch['lessons']}
for _ch in CHAPTERS:  # pages built in this run use the new minutes, not the ones course-data.js had
    for _l in _ch['lessons']:
        _l['minutes'] = MINUTES[_l['id']]

if __name__ == '__main__':
    sys.exit(main('--check' in sys.argv))
