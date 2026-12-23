"""Check the "Issues for newcomers" links of the Open-Source Map: does each project still use the label?

  python3 scripts/oss_issues.py      # one line per project that needs a look; says nothing else when all is well

Reads `issues` in scripts/site_manifest.json. Set GH_TOKEN to ask faster (GitHub allows 30 searches a minute with a
token and 10 without). The weekly link check runs this too.
"""
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen
import json
import os
import time

ROOT = Path(__file__).resolve().parent.parent
TOKEN = os.environ.get('GH_TOKEN', '')


def problem(where):
    """None when the project has ever used the label, else what is wrong."""
    url = 'https://api.github.com/search/issues?per_page=1&q=' + quote(f'is:issue label:"good first issue" {where}')
    headers = {'Accept': 'application/vnd.github+json', 'User-Agent': 'robosstics-label-check/1.0'}
    if TOKEN:
        headers['Authorization'] = f'Bearer {TOKEN}'
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers=headers), timeout=30) as r:
                return None if json.load(r)['total_count'] else 'no issue has the label "good first issue" any more'
        except HTTPError as e:
            if e.code == 422:
                return 'GitHub does not know this name any more (moved or deleted?)'
            time.sleep(60 if e.code in (403, 429) else 5)
        except URLError:
            time.sleep(5)
    return None  # GitHub did not answer; next week will do


def main():
    projects = [p for p in json.loads((ROOT / 'scripts/site_manifest.json').read_text(encoding='utf-8'))['ossProjects'] if p.get('issues')]
    bad = 0
    for p in projects:
        why = problem(p['issues'])
        if why:
            bad += 1
            print(f'- {p["name"]} (`{p["issues"]}` in scripts/site_manifest.json): {why}')
        time.sleep(2.2 if TOKEN else 6.5)
    if not bad:
        print(f'All {len(projects)} projects still mark issues for newcomers.')


if __name__ == '__main__':
    main()
