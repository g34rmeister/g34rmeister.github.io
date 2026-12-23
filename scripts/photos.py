"""Check and install lesson photos from Wikimedia Commons (step 86/87).

  python3 scripts/photos.py check PROPOSAL.json [...] --out DIR
      For every proposed photo: read its licence, author, date, description, size and categories from the Commons API,
      apply the hard rules below, download a 400 px preview, and write DIR/sheet.html (a contact sheet to look at)
      and DIR/checked.json (proposals plus metadata and a verdict). Nothing in the repo changes.
  python3 scripts/photos.py install DIR/checked.json --ids 1,4,7
      Install the approved photos (ids from the contact sheet): a resized JPEG in assets/img/<lesson>/, a figure.wp-thumb
      right after the section heading, and an entry in docs/images.json. Run site_sync.py and check_site.py after.

Proposal file: a JSON list of {"lesson": "1-2", "section": "<exact h2 text>", "file": "File:Name.jpg",
"caption": "...", "alt": "...", "upright": false, "why": "...", "translation": "<English translation of a non-English
Commons description, or empty>"}. A reviewer checks every translation on the contact sheet.

Hard rules (a photo failing any of them is REJECTED): JPEG photo at least 760 px wide (a proposal with
"kind": "screenshot" may be PNG, saved as JPEG quality 90: a screenshot of open-source software, allowed since step 99, which may also carry
the software's own licence: GPL, LGPL, Apache, BSD, MIT or MPL); licence is public domain, CC0,
CC BY or CC BY-SA (no NC/ND/fair use/GFDL-only); no AI-generated, personality-rights or trademark category; the caption
uses only words found in the Commons file title or description (ignoring small words), so it adds no facts.
Rules a person checks on the contact sheet: a real photograph (no render, diagram or screenshot), not centred on a
person or a logo, and it shows what the section is about. Wikimedia's API asks clients to go slowly; this script waits
3 s between requests.
"""
import argparse, html, io, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UA = 'robosstics-course-tools/1.0 (open-source course; image licence check)'
API = 'https://commons.wikimedia.org/w/api.php'
GOOD_LICENCE = re.compile(r'^(public domain|pd\b|cc0|cc by(-sa)? \d\.\d)', re.I)
# Screenshots of open-source software usually carry the software's licence (Gerald, 2026-12-07). GFDL-only stays out:
# it asks every copy to carry the full licence text.
SOFTWARE_LICENCE = re.compile(r'^(L?GPL|GNU (Lesser )?General Public|Apache|BSD|MIT|Expat|MPL|Mozilla Public)', re.I)
BAD_CATEGORY = re.compile(r'AI[- ]generated|Midjourney|DALL|Stable Diffusion|ChatGPT|personality rights|trademark', re.I)
SMALL = set('a an the and or of in on at to for with by from its it is are was be as this that these those into over'.split())


def get(url, data=False):
    for wait in (3, 10, 30, 60):
        time.sleep(wait)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r:
                return r.read() if data else json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
    raise RuntimeError('Commons kept answering 429 (too many requests); try again later')


def clean(s):
    return html.unescape(re.sub(r'<[^>]+>', ' ', s or '')).strip()


def stem(w):
    for end in ('ing', 'ed', 'es', 's'):
        if len(w) > len(end) + 2 and w.endswith(end):
            return w[:-len(end)]
    return w


def heading(section, page):
    """The section headings with this text (site_sync.py gives each one an id)."""
    return re.findall(r'<h2 class="article-section-title"[^>]*>' + re.escape(section) + '</h2>', page)


def words(s):
    return {stem(w) for w in re.findall(r"[a-z0-9]+", s.lower()) if w not in SMALL}


def metadata(files):
    out = {}
    for i in range(0, len(files), 40):
        batch = files[i:i + 40]
        q = {'action': 'query', 'format': 'json', 'formatversion': '2', 'titles': '|'.join(batch), 'prop': 'imageinfo|categories',
             'cllimit': 'max', 'iiprop': 'extmetadata|size|url|mime', 'iiurlwidth': 400}
        d = get(API + '?' + urllib.parse.urlencode(q))
        norm = {n['to']: n['from'] for n in d['query'].get('normalized', [])}
        for p in d['query']['pages']:
            out[norm.get(p['title'], p['title'])] = p
    return out


def check(args):
    props = []
    for f in args.proposals:
        for p in json.load(open(f, encoding='utf-8')):
            p['proposal'] = f
            p['file'] = 'File:' + re.sub(r'^(File|Image):', '', p['file'].strip())
            props.append(p)
    meta = metadata(sorted({p['file'] for p in props}))
    out = Path(args.out); (out / 'prev').mkdir(parents=True, exist_ok=True)
    cells = []
    for i, p in enumerate(props, 1):
        p['id'] = i
        pg = meta.get(p['file'], {})
        ii = (pg.get('imageinfo') or [{}])[0]
        m = ii.get('extmetadata', {})
        g = lambda k: clean(m.get(k, {}).get('value'))
        cats = [c['title'][9:] for c in pg.get('categories', [])]
        p['meta'] = {'page': ii.get('descriptionurl', ''), 'licence': g('LicenseShortName'), 'licence_url': g('LicenseUrl'),
                     'artist': g('Artist'), 'description': g('ImageDescription'), 'date': g('DateTimeOriginal'),
                     'size': [ii.get('width'), ii.get('height')], 'mime': ii.get('mime'), 'thumb': ii.get('thumburl')}
        why = []
        if 'missing' in pg or not ii:
            why.append('file not found on Commons')
        else:
            shot = p.get('kind') == 'screenshot'
            if ii.get('mime') not in (('image/jpeg', 'image/png') if shot else ('image/jpeg',)):
                why.append('not a JPEG photo' if not shot else 'not a PNG or JPEG screenshot')
            if (ii.get('width') or 0) < 760: why.append('narrower than 760 px')
            lic_ok = GOOD_LICENCE.match(p['meta']['licence']) or (shot and SOFTWARE_LICENCE.match(p['meta']['licence']))
            if not lic_ok or re.search(r'\bNC\b|\bND\b', p['meta']['licence']):
                why.append('licence ' + repr(p['meta']['licence']))
            bad = [c for c in cats if BAD_CATEGORY.search(c)]
            if bad: why.append('category ' + '; '.join(bad))
            extra = words(p.get('caption', '')) - words(p['file'][5:] + ' ' + p['meta']['description'] + ' ' + p.get('translation', ''))
            if extra: why.append('caption words not on Commons: ' + ', '.join(sorted(extra)))
            # Some authors put credit instructions in the Artist field (step 87: Potrowl, Caré); the credit line needs a name.
            if not p.get('credit') and (len(p['meta']['artist']) > 60 or '\n' in p['meta']['artist'] or re.search(r'(?i)please|credit', p['meta']['artist'])):
                why.append('author field is not a plain name; add "credit" to the proposal (read the file page for the wording the author asks for)')
            page = ROOT / f'robotics-{p["lesson"]}.html'
            if not page.exists() or len(heading(p['section'], page.read_text(encoding='utf-8'))) == 0:
                why.append('section heading not found in the lesson')
        p['verdict'] = 'REJECTED: ' + '; '.join(why) if why else 'ok'
        if ii.get('thumburl'):
            prev = out / 'prev' / f'{i:03d}.jpg'
            if not prev.exists():
                prev.write_bytes(get(ii['thumburl'], data=True))
            img = f'<img src="prev/{i:03d}.jpg">'
        else:
            img = '<div class="none">no preview</div>'
        colour = '#2a7' if p['verdict'] == 'ok' else '#c33'
        cells.append(f'<div class="c">{img}<div><b>{i}</b> {html.escape(p["lesson"])} &middot; {html.escape(p["section"][:40])}</div>'
                     f'<div>{html.escape(p.get("caption", ""))}</div><div class="s">Commons: {html.escape(p["meta"]["description"][:140])}'
                     f'{" | translation: " + html.escape(p["translation"]) if p.get("translation") else ""}</div><div style="color:{colour}">{html.escape(p["verdict"])}</div>'
                     f'<div class="s">{html.escape(p["meta"]["licence"])} &middot; {html.escape(p["meta"]["artist"][:40])} &middot; '
                     f'{html.escape(p["meta"]["date"][:10])}</div></div>')
        print(f'{i:3d} {p["lesson"]:5s} {p["verdict"][:110]}')
    (out / 'sheet.html').write_text('<!doctype html><meta charset="utf-8"><style>body{margin:8px;font:13px sans-serif}'
        '.g{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.c img,.none{width:100%;height:200px;object-fit:contain;background:#eee}'
        '.s{color:#666;font-size:12px}</style><div class="g">' + ''.join(cells) + '</div>', encoding='utf-8')
    (out / 'checked.json').write_text(json.dumps(props, indent=1, ensure_ascii=False), encoding='utf-8')
    print(f'{sum(p["verdict"] == "ok" for p in props)} of {len(props)} pass the hard rules; look at {out / "sheet.html"}')


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:40]


def install(args):
    from PIL import Image
    props = json.load(open(args.checked, encoding='utf-8'))
    ids = {int(x) for x in args.ids.split(',') if x.strip()}
    ledger_path = ROOT / 'docs' / 'images.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8')) if ledger_path.exists() else {}
    for p in props:
        if p['id'] not in ids:
            continue
        if p['verdict'] != 'ok':
            sys.exit(f'id {p["id"]} failed the hard rules: {p["verdict"]}')
        m = p['meta']
        name = slug(re.sub(r'\.\w+$', '', p['file'][5:]))
        shot = p.get('kind') == 'screenshot'
        rel = f'assets/img/{p["lesson"]}/{name}.jpg'
        page_path = ROOT / f'robotics-{p["lesson"]}.html'
        page = page_path.read_text(encoding='utf-8')
        if rel in page or any(v.get('commons_file') == p['file'] and v.get('lesson') == p['lesson'] for v in ledger.values()):
            print(f'already installed in {p["lesson"]}: {p["file"]}'); continue
        q = {'action': 'query', 'format': 'json', 'formatversion': '2', 'titles': p['file'], 'prop': 'imageinfo', 'iiprop': 'url', 'iiurlwidth': 960}
        url = get(API + '?' + urllib.parse.urlencode(q))['query']['pages'][0]['imageinfo'][0]['thumburl']
        im = Image.open(io.BytesIO(get(url, data=True))).convert('RGB')
        upright = bool(p.get('upright')) or im.height > im.width * 1.2
        im.thumbnail((520 if upright else 760, 4000), Image.LANCZOS)
        (ROOT / rel).parent.mkdir(parents=True, exist_ok=True)
        # Screenshots keep sharp text at quality 90 and stay under 50 KB at 760 px (PNG was 150-215 KB; step 99).
        im.save(ROOT / rel, 'JPEG', quality=90 if shot else 82, optimize=True, progressive=True)
        who = p.get('credit') or m['artist'] or 'unknown author'
        lic = (f'<a href="{html.escape(m["licence_url"])}">{html.escape(m["licence"])}</a>' if m['licence_url'] else html.escape(m['licence']))
        fig = (f'<figure class="wp-thumb{" wp-thumb-upright" if upright else ""}"><a href="{html.escape(m["page"])}">'
               f'<img src="{rel}" width="{im.width}" height="{im.height}" alt="{html.escape(p["alt"])}" loading="lazy" decoding="async"></a>'
               f'<figcaption>{html.escape(p["caption"])}<span class="wp-credit">{"Screenshot" if shot else "Photo"}: {html.escape(who)}, {lic}, via '
               f'<a href="{html.escape(m["page"])}">Wikimedia Commons</a>, resized</span></figcaption></figure>')
        tags = heading(p['section'], page)
        if len(tags) != 1:
            sys.exit(f'id {p["id"]}: heading not found once in {page_path.name}')
        tag = tags[0]
        page_path.write_text(page.replace(tag, tag + '\n                            ' + fig, 1), encoding='utf-8')
        ledger[rel] = {'lesson': p['lesson'], 'section': p['section'], 'caption': p['caption'], 'alt': p['alt'], 'source': m['page'],
                       'commons_file': p['file'], 'author': m['artist'], 'credited_as': who, 'licence': m['licence'],
                       'licence_url': m['licence_url'], 'commons_description': m['description'], 'date': m['date'],
                       'changes': f'resized to {im.width}x{im.height} px and re-encoded as JPEG (quality ' + ('90' if shot else '82') + '); not cropped; credit line says "resized"',
                       'kind': 'screenshot' if shot else 'photo',
                       'caption_check': 'caption uses only the words of the Commons file title and description'
                                        + (f' (translated: {p["translation"]})' if p.get('translation') else ''),
                       'proposed_by': p.get('proposal', ''), 'checked': time.strftime('%Y-%m-%d')}
        print(f'installed {rel} ({im.width}x{im.height}) in {page_path.name}')
    ledger_path.write_text(json.dumps(ledger, indent=1, ensure_ascii=False), encoding='utf-8')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    c = sub.add_parser('check'); c.add_argument('proposals', nargs='+'); c.add_argument('--out', required=True)
    i = sub.add_parser('install'); i.add_argument('checked'); i.add_argument('--ids', required=True)
    a = ap.parse_args()
    check(a) if a.cmd == 'check' else install(a)
