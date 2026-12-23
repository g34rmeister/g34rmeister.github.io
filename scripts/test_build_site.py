#!/usr/bin/env python3
"""What scripts/build_site.py publishes is the repository, with the right version on each link to assets/ of the course pages, and nothing else.
And publish.yml can neither hang for hours nor lose the newest version in the queue."""
from pathlib import Path
import re
import sys
import tempfile

import build_site

errors = []
with tempfile.TemporaryDirectory() as folder:
    out = Path(folder)
    names = build_site.build(out)
    made = {p.relative_to(out).as_posix() for p in out.rglob('*') if p.is_file()}
    pages = [n for n in names if build_site.is_course_page(n)]
    if made != set(names):
        errors.append(f'files missing or too many: {sorted(made ^ set(names))[:5]}')
    if len(pages) < 90 or not {'index.html', '404.html', 'sitemap.xml', 'robots.txt', 'assets/search-index.json'} <= made:
        errors.append(f'the site is not complete: {len(pages)} course pages')
    links = 0
    for name in names:
        before, after = (build_site.ROOT / name).read_bytes(), (out / name).read_bytes()
        if name not in pages:
            if before != after:
                errors.append(f'{name} changed, but only course pages should')
            continue
        plain = [re.sub(r'(assets/(?:js|css)/[^"\'?]+)\?v=[^"\']*', r'\1', t.decode('utf-8')) for t in (before, after)]
        if plain[0] != plain[1]:
            errors.append(f'{name}: more than the versions changed')
        for path, stamp in re.findall(r'["\'](assets/(?:js|css)/[^"\'?]+)(?:\?v=([^"\']*))?["\']', after.decode('utf-8')):
            links += 1
            if stamp != build_site.version((out / path).read_bytes()):
                errors.append(f'{name}: {path} has the version "{stamp}", which is not the file\'s')
flows = build_site.ROOT / '.github/workflows'
for name in ('publish.yml', 'site-hygiene.yml', 'site-sync.yml'):
    jobs = re.split(r'^  (?=[\w-]+:\n)', (flows / name).read_text(encoding='utf-8').split('\njobs:\n', 1)[1], flags=re.M)[1:]
    for job in jobs:
        if 'uses: ./' not in job and not re.search(r'^    timeout-minutes: \d+', job, re.M):
            errors.append(f'{name}: the job "{job.split(":")[0]}" has no timeout-minutes, so one that hangs would hold up publishing for six hours')
if 'queue: max' not in (flows / 'publish.yml').read_text(encoding='utf-8'):
    errors.append('publish.yml: without `queue: max` an older run that arrives late pushes the newest one out of the queue')
for e in errors[:20]:
    print(f'ERROR: {e}')
if errors:
    sys.exit(1)
print(f'OK: {len(names)} files; {links} links on {len(pages)} course pages carry the version of the file they point to.')
