#!/usr/bin/env python3
"""Weekly check of every cited link: names the sources that are really gone, and stays quiet about the rest.

  python3 scripts/link_check.py [--last OLD.json] [--state NEW.json] [--report report.md]

Many sites refuse GitHub's servers but open fine for readers: of the 18 links the first version of this check reported in
December 2026, 14 opened normally. So every link that fails here is tried again from somewhere else (Jina Reader, the
service fetch_text.py uses too), and it is reported only when it fails there as well, two weeks in a row:
  gone     the site says there is no such page (404, 410)
  silent   the site gives no answer, or a server error
Refusals (401, 403, 406, 429, 503, a robot check) say nothing about the page, so they are only counted.
A reported link comes with the Internet Archive's copy of it, if there is one.

--state keeps this week's failures for next week (.github/workflows/link-check.yml passes the file on as an artifact).
--report is empty when there is nothing to report. The counts are printed.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
import argparse
import json
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sources

REFUSALS = {401, 403, 406, 429, 503}


def kind(result):
    code = result.get('http') or 0
    if result.get('blocked') or code in REFUSALS:
        return 'refused'
    if code in (404, 410):
        return 'gone'
    if code == 0 or code >= 500:
        return 'silent'
    return 'refused' if code >= 400 else 'ok'


def ask(url, headers, waits=(3, 20, 60)):
    """The JSON a service answers with, {} when it says no, None when it cannot be reached."""
    for wait in waits:
        try:
            with urlopen(Request(url, headers={'User-Agent': 'course-link-check/1.0', **headers}), timeout=90) as r:
                return json.load(r)
        except HTTPError as e:
            if e.code == 422:  # the reader could not open the page
                return {}
            time.sleep(wait)
        except (OSError, ValueError):
            time.sleep(wait)
    return None


def elsewhere(url):
    """What another service gets for the page: 'ok', 'gone' or 'silent'. None when that service does not answer."""
    answer = ask('https://r.jina.ai/' + url, {'Accept': 'application/json', 'X-Return-Format': 'text'})
    if answer is None:
        return None
    page = answer.get('data') or {}
    code = page.get('httpStatus') or (page.get('metadata') or {}).get('status') or 0
    return 'gone' if code in (404, 410) else 'silent' if not code or code >= 500 else 'ok'


def archived(url):
    """The address of the Internet Archive's newest copy, or None."""
    answer = ask('https://archive.org/wayback/available?' + urlencode({'url': url}), {}) or {}
    copy = answer.get('archived_snapshots', {}).get('closest') or {}
    good = copy.get('available') and str(copy.get('status', '')).startswith('2')
    return copy['url'].replace('http://web.archive.org/', 'https://web.archive.org/') if good else None


def judge(results, last, second=elsewhere, archive=archived):
    """(state for next week, [(url, what happened, archived copy)]) from this week's results and last week's state."""
    state, report = {}, []
    for url, result in sorted(results.items()):
        if kind(result) not in ('gone', 'silent'):
            continue
        what = second(url)
        if what == 'ok':
            continue  # it opens for others, so it only refuses this check
        before = last.get(url, {}).get('weeks', 0)
        if what is None:  # no second opinion this week: wait for one
            if before:
                state[url] = last[url]
            continue
        state[url] = {'kind': what, 'weeks': before + 1}
        if before:
            report.append((url, 'The page is gone' if what == 'gone' else f'No page for {before + 1} weeks', archive(url)))
    return state, report


def markdown(report, cited):
    if not report:
        return ''
    rows = [f'| {", ".join(sorted({c.split("#")[0].replace("-", ".") for c in cited.get(url, [])}))} | {url} | {what} | {f"[copy]({copy})" if copy else "none"} |' for url, what, copy in report]
    return '\n'.join(['<!-- robosstics-link-check -->', '### Sources that no longer open', '',
                      'Each of these failed two weeks in a row. Give the reference a new address, the archived copy, or another source, '
                      'check it with `scripts/fetch_text.py`, and record it with `sources.py import`. This list is rewritten every week, and the issue closes itself when it is empty.',
                      '', '| Lessons | Source | What happened | Internet Archive |', '|---|---|---|---|', *rows, ''])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--last'), ap.add_argument('--state'), ap.add_argument('--report')
    args = ap.parse_args()
    entries = {u: e for u, e in sources.load()['sources'].items() if u.startswith('http')}
    with ThreadPoolExecutor(max_workers=12) as pool:
        results = dict(zip(entries, pool.map(sources.fetch, entries)))
    again = [u for u, r in results.items() if kind(r) in ('gone', 'silent')]
    if again:
        time.sleep(90)  # a site that is down for a moment gets a second chance
        with ThreadPoolExecutor(max_workers=4) as pool:
            results.update(zip(again, pool.map(sources.fetch, again)))
    last = json.loads(Path(args.last).read_text()) if args.last and Path(args.last).exists() else {}
    state, report = judge(results, last)
    if args.state:
        Path(args.state).write_text(json.dumps(state, indent=1))
    if args.report:
        Path(args.report).write_text(markdown(report, {u: e.get('citedBy', []) for u, e in entries.items()}), encoding='utf-8')
    count = {k: sum(kind(r) == k for r in results.values()) for k in ('ok', 'refused', 'silent', 'gone')}
    print(f'{len(results)} cited links: {count["ok"]} opened, {count["refused"]} refused this check, {count["silent"]} did not answer and {count["gone"]} said the page is gone. '
          f'Tried from elsewhere, {len(state)} still fail; {len(report)} of them for the second week or longer.')
    for url, s in state.items():
        print(f'- {s["kind"]}, week {s["weeks"]}: {url}')


if __name__ == '__main__':
    main()
