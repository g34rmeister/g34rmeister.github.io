"""Build the lesson-layout prototype: real 1.3 article + robotics.css + the prototype shell."""
import re, sys
from pathlib import Path

REPO = Path('/home/gerald/Documents/vscode/g34rmeister.github.io')
HERE = Path(__file__).resolve().parent
SITE = 'https://g34rmeister.github.io/'

page = (REPO / 'robotics-1-3.html').read_text()
m = re.search(r'<article class="robotics-article-body">(.*?)</article>', page, re.S)
art = m.group(1)

art = re.sub(r'<i class="fa[^"]*"[^>]*></i>\s*', '', art)
names = {'robot-arm-3d': '3D robot arm', 'robot-configs-3d': '3D robot shapes explorer', 'agv-vs-amr': 'AGV vs AMR simulation'}
def stub(mo):
    return ('<div class="widget-stub"><b>%s</b>Interactive on the live lesson. Not loaded in this prototype.</div>'
            % names.get(mo.group(1), 'Interactive model'))
art, n = re.subn(r'<div data-widget="([^"]+)">.*?</div>', stub, art, flags=re.S)
assert n == 3, n
art = art.replace('src="assets/img/1-3/', 'src="img/')
art = re.sub(r'href="(?!https?:|#|mailto:)([^"]+)"', lambda mo: 'href="%s%s"' % (SITE, mo.group(1)), art)
assert 'data-widget' not in art and 'assets/' not in art

css = (REPO / 'assets/css/robotics.css').read_text() + '\n/* ===== Prototype ===== */\n' + (HERE / 'proto.css').read_text()
out = (HERE / 'shell.html').read_text()
out = out.replace('{{CSS}}', css).replace('{{ARTICLE}}', art).replace('{{JS}}', (HERE / 'proto.js').read_text())
(HERE / 'site').mkdir(exist_ok=True)
(HERE / 'site/index.html').write_text(out)
# Local preview copy with the skeleton the Artifact host adds
(HERE / 'site/preview.html').write_text('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>' + out + '</body></html>')
imgs = sorted(re.findall(r'src="img/([^"]+)"', art))
print(len(out), 'bytes;', len(imgs), 'photos:', ' '.join(imgs))
