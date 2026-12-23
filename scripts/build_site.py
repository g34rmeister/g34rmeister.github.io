#!/usr/bin/env python3
"""Builds the folder that GitHub Pages publishes.

Usage: python3 scripts/build_site.py OUT

Copies every file git knows (hidden ones excepted). On the course pages each link to a script or style sheet in assets/ gets a version:
assets/js/learning.js becomes assets/js/learning.js?v=1a2b3c4d, the start of the file's hash. A browser keeps a file for a while; under a
new address it fetches the changed one at once. Nothing else differs from the repository.

.github/workflows/publish.yml runs this on GitHub, after the checks. scripts/test_build_site.py checks the result.
"""
from functools import lru_cache
from pathlib import Path
import hashlib
import re
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
LINK = re.compile(r'(assets/(?:js|css)/[A-Za-z0-9_.-]+\.(?:js|css))(?:\?v=[^"\']*)?(["\'])')


def is_course_page(name):
    return name.startswith('robotics') and name.endswith('.html')


def version(data):
    return hashlib.sha1(data).hexdigest()[:8]


def stamp(text, read):
    """The page with a version on its links to assets/. read(path) gives a file's bytes."""
    return LINK.sub(lambda m: f'{m.group(1)}?v={version(read(m.group(1)))}{m.group(2)}', text)


def files():
    names = subprocess.run(['git', 'ls-files', '-z'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split('\0')
    return [n for n in names if n and not any(part.startswith('.') for part in n.split('/')) and (ROOT / n).is_file()]


def build(out):
    read = lru_cache(maxsize=None)(lambda path: (ROOT / path).read_bytes())
    names = files()
    for name in names:
        target = out / name
        target.parent.mkdir(parents=True, exist_ok=True)
        if is_course_page(name):
            target.write_bytes(stamp((ROOT / name).read_bytes().decode('utf-8'), read).encode('utf-8'))
        else:
            shutil.copyfile(ROOT / name, target)
    return names


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    folder = Path(sys.argv[1]).resolve()
    if folder.exists() and any(folder.iterdir()):
        sys.exit(f'{folder} is not empty')
    print(f'Built {len(build(folder))} files in {folder}')
