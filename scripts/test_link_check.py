"""Tests for link_check.py without the network: the 18 links the old checker reported in December 2026 (issue #56).

What GitHub's servers got and what the page really did were both written down that day: 14 opened normally, two were
gone, one gave a server error and one did not answer.
"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import link_check as lc

SEEN = {  # link: (what GitHub's servers got, what another service got)
    'harmonicdrive.net/6AxisPrimaryAxes.pdf': (404, 'gone'), 'github.com/wpilib-docs/encoders-software.rst': (404, 'gone'),
    'sick.com/blog-tgw-safe-entry-exit': (500, 'silent'), 'tams.informatik.uni-hamburg.de/robot_architectures.pdf': (0, 'silent'),
    'oeil.europarl.europa.eu/document-summary': (404, 'ok'), 'nij.ojp.gov/building-better-bomb-robot': (503, 'ok'),
    'search.abb.com/3HAC042340': (406, 'ok'), 'search.abb.com/3HAC066559': (503, 'ok'), 'search.abb.com/3HAC098577': (406, 'ok'),
    'hades.mech.northwestern.edu/MR-v2.pdf': (0, 'ok'), 'hades.mech.northwestern.edu/Modern_Robotics': (0, 'ok'),
    'cs.columbia.edu/jacobians.pdf': (0, 'ok'), 'nasdaq.com/teradyne': (0, 'ok'), 'kuka.com/smartpad': (0, 'ok'), 'kuka.com/kr-quantec-pa': (0, 'ok'),
    'kuka.com/pallettech': (0, 'ok'), 'kuka.com/lbr-iiwa': (0, 'ok'), 'kuka.com/palletizing': (0, 'ok'),
}
REALLY = {u for u, (_, truth) in SEEN.items() if truth != 'ok'}
results = {u: {'http': code} for u, (code, _) in SEEN.items()}
results['open.example/page'] = {'http': 200}
second = lambda u: SEEN[u][1]
copy = lambda u: 'https://web.archive.org/web/2024/' + u if 'harmonic' in u else None
errors = []


def check(ok, what):
    if not ok:
        errors.append(what)


week1, report1 = lc.judge(results, {}, second, copy)
check(not report1, 'the first week reports nothing')
check(set(week1) == REALLY, f'only the links that fail elsewhere too are remembered: {set(week1) ^ REALLY}')
week2, report2 = lc.judge(results, week1, second, copy)
check({r[0] for r in report2} == REALLY, f'the second week reports exactly those: {report2}')
check(dict((r[0], r[1]) for r in report2)['harmonicdrive.net/6AxisPrimaryAxes.pdf'] == 'The page is gone', 'a missing page is called gone')
check([r[2] for r in report2 if 'harmonic' in r[0]] == ['https://web.archive.org/web/2024/harmonicdrive.net/6AxisPrimaryAxes.pdf'], 'the archived copy comes with it')
text = lc.markdown(report2, {'harmonicdrive.net/6AxisPrimaryAxes.pdf': ['1-6#ref-10']})
check('| 1.6 | harmonicdrive.net/6AxisPrimaryAxes.pdf | The page is gone | [copy](' in text, 'the table names the lesson')
back = dict(results, **{'sick.com/blog-tgw-safe-entry-exit': {'http': 200}})
week3, report3 = lc.judge(back, week2, second, copy)
check('sick.com/blog-tgw-safe-entry-exit' not in week3, 'a link that works again is forgotten')
quiet, report4 = lc.judge(results, week1, lambda u: None, copy)
check(not report4 and quiet == week1, 'without a second opinion nothing is reported and nothing is forgotten')
check(lc.markdown([], {}) == '', 'nothing to report means an empty report')
check([lc.kind({'http': c}) for c in (200, 206, 403, 429, 404, 410, 0, 500)] == ['ok', 'ok', 'refused', 'refused', 'gone', 'gone', 'silent', 'silent'], 'the kinds of answers')
if errors:
    print('ERROR:', *errors, sep='\n  ')
    sys.exit(1)
print(f'OK: of the {len(SEEN)} links the old checker reported, the new one reports {len(REALLY)}, in their second week')
