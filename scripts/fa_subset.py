#!/usr/bin/env python3
"""Serve only the Font Awesome icons this site uses.

The full Font Awesome Free 5.15.4 files (59 KB CSS, 168 KB of fonts) live in
scripts/vendor/fontawesome-5.15.4/. This script finds every `fa-<name>` used in the
root HTML pages, assets/js and scripts/site_manifest.json, and writes:
  assets/css/fontawesome-all.min.css   the full CSS minus the icon rules nobody uses
  assets/webfonts/fa-*.woff2           each font cut down to those icons' glyphs

Usage (from the repo root):
  python3 scripts/fa_subset.py           rebuild after using a new icon, then run site_sync.py
  python3 scripts/fa_subset.py --check   fail if a used icon has no rule or no glyph (check_site.py runs this)
Needs fontTools and brotli (pip install fonttools brotli) to rebuild; --check needs fontTools only.
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR = ROOT / 'scripts' / 'vendor' / 'fontawesome-5.15.4'
CSS = ROOT / 'assets' / 'css' / 'fontawesome-all.min.css'
FONTS = {'fas': 'fa-solid-900', 'far': 'fa-regular-400', 'fab': 'fa-brands-400'}
PREFIX = {'fa': 'fas', 'fas': 'fas', 'solid': 'fas', 'far': 'far', 'regular': 'far', 'fab': 'fab', 'brands': 'fab'}
ICON_RULE = re.compile(r'\.(fa-[a-z0-9-]+):before\{content:"\\([0-9a-f]+)"\}')
NOTE = '/* Subset for robOSStics: only the icons this site uses. Rebuild with scripts/fa_subset.py. */'


def sources():
    files = sorted(ROOT.glob('*.html')) + sorted((ROOT / 'assets' / 'js').rglob('*.js'))
    return files + [ROOT / 'scripts' / 'site_manifest.json']


def used_icons(icon_names):
    """{(prefix, icon)} from class lists, plus every fa-name mentioned anywhere."""
    names, pairs = set(), set()
    for f in sources():
        text = f.read_text(encoding='utf-8', errors='ignore')
        names |= set(re.findall(r'\bfa-[a-z0-9-]+', text)) & icon_names
        for m in re.finditer(r'\bclass(?:Name)?["\']?\s*[:=]\s*["\']([^"\']*\bfa-[a-z0-9-]+[^"\']*)["\']', text):
            cls = m.group(1).split()
            pre = next((PREFIX[c] for c in cls if c in PREFIX), None)
            for c in cls:
                if c in icon_names and pre:
                    pairs.add((pre, c, f.name))
    return names, pairs


def build():
    full = (VENDOR / 'fontawesome-all.min.css').read_text(encoding='utf-8')
    codes = {m.group(1): m.group(2) for m in ICON_RULE.finditer(full)}
    names, _ = used_icons(set(codes))
    head_end = full.index('*/') + 2
    body = ICON_RULE.sub(lambda m: m.group(0) if m.group(1) in names else '', full[head_end:])
    body = re.sub(r'\n{2,}', '\n', body).strip()
    CSS.write_text(full[:head_end] + '\n' + NOTE + '\n' + body + '\n', encoding='utf-8')
    unicodes = ','.join('U+' + codes[n] for n in sorted(names))
    for font in FONTS.values():
        subprocess.run([sys.executable, '-m', 'fontTools.subset', str(VENDOR / f'{font}.woff2'),
                        f'--unicodes={unicodes}', '--flavor=woff2', '--layout-features=*', '--no-hinting',
                        f'--output-file={ROOT / "assets" / "webfonts" / f"{font}.woff2"}'], check=True,
                       stderr=subprocess.DEVNULL)
    print(f'Kept {len(names)} of {len(codes)} icons: CSS {CSS.stat().st_size // 1024} KB.')


def check():
    """Problems as strings. The glyph part needs fontTools and is skipped without it (CI has no pip installs);
    the CSS-rule part is what catches a newly used icon, and rebuilding fixes both."""
    try:
        from fontTools.ttLib import TTFont
    except ImportError:
        TTFont = None
    full = (VENDOR / 'fontawesome-all.min.css').read_text(encoding='utf-8')
    all_icons = {m.group(1) for m in ICON_RULE.finditer(full)}
    served = {m.group(1): int(m.group(2), 16) for m in ICON_RULE.finditer(CSS.read_text(encoding='utf-8'))}
    names, pairs = used_icons(all_icons)
    problems = [f'{n}: no rule in {CSS.relative_to(ROOT)}' for n in sorted(names - set(served))]
    if TTFont:
        glyphs = {k: set(TTFont(ROOT / 'assets' / 'webfonts' / f'{v}.woff2').getBestCmap()) for k, v in FONTS.items()}
        problems += [f'{n} ({pre}, used in {where}): no glyph in {FONTS[pre]}.woff2'
                     for pre, n, where in sorted(pairs) if n in served and served[n] not in glyphs[pre]]
    return problems


if __name__ == '__main__':
    if '--check' in sys.argv:
        found = check()
        for p in found:
            print(p)
        print(f'{len(found)} icon problems; run python3 scripts/fa_subset.py' if found else 'OK: every icon used has a rule and a glyph.')
        sys.exit(1 if found else 0)
    build()
