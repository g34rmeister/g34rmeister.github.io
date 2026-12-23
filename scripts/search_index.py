"""Build assets/search-index.json: which words are in which section of which lesson.

site_sync.py runs this on every write, so there is nothing to do by hand. `site_sync.py --check` only mentions an
old index and does not fail: after a small text fix search is still right, and a first pull request must not need it.
learning.js loads the file when someone opens search, ranks the sections, and reads the line it shows from the lesson page.

Format, chosen to stay small and readable:
  lessons  {"4-3": [["section-1", "Picking the right install method ..."], ...], ...}   sections are numbered in this order
  words    every word, sorted, one a line; the first character (base 36) says how many letters it shares with the word above
  where    for each word, the sections it is in: gaps in base 36, doubled, plus 1 when the section uses it three times or more
"""
from collections import Counter, defaultdict
from html import unescape
from pathlib import Path
import json
import re
import unicodedata

ROOT = Path(__file__).resolve().parent.parent
OUT = 'assets/search-index.json'
DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'
# Words nobody searches for. learning.js has its own list of filler words ("how", "to", "what"), which holds all of these.
SKIP = set('''a an and are as at be been but by can could did do does each else for from had has have how if in into is it its
just like may me might more most much my no not of off on one only or other our out over own per same should so some such than
that the their them then there these they this those through to too under until up use used uses using very was we were what
when where which while who why will with within without would you your also both any all about after again'''.split())


def base36(n):
    s = DIGITS[n % 36]
    while n >= 36:
        n //= 36
        s = DIGITS[n % 36] + s
    return s


def words(text):
    text = unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode().lower()
    # Long numbers stay, because standards are looked up by them (ISO 10218).
    return [w for w in re.findall(r'[a-z0-9+#]+', text) if len(w) > 1 and w not in SKIP and not (w.isdigit() and len(w) < 4)]


def plain(html):
    return unescape(re.sub(r'<[^>]+>', ' ', html))


def build(urls):
    """The index as text, for these lesson pages in reading order."""
    lessons, found, count = {}, defaultdict(list), 0
    for url in urls:
        page = (ROOT / url).read_text(encoding='utf-8')
        body = page[page.index('<article'):page.index('<!-- Footer Navigation -->')]
        body = re.sub(r'<!-- (page-top|goals|contents|oss-note|run) -->.*?<!-- /\1 -->', ' ', body, flags=re.S)
        body = re.sub(r'<svg.*?</svg>', lambda m: ' '.join(re.findall(r'aria-label="([^"]*)"', m.group(0))), body, flags=re.S)
        body = re.sub(r'<sup>.*?</sup>|<!--.*?-->|<span class="wp-credit">.*?</span></figcaption>|<div[^>]*data-widget=.*?</div>', ' ', body, flags=re.S)  # photo credits, "needs JavaScript"
        parts = re.split(r'<h2 class="article-section-title" id="([^"]+)">(.*?)</h2>', body, flags=re.S)
        sections = lessons.setdefault(url[len('robotics-'):-len('.html')], [])
        for anchor, title, text in zip(parts[1::3], parts[2::3], parts[3::3]):
            title = re.sub(r'\s+', ' ', plain(title)).strip()
            title = re.sub(r'^\d+\.\s*', '', title)
            if title in ('References', 'Check your understanding'):
                continue
            sections.append([anchor, title])
            for word, n in Counter(words(title + ' ' + plain(text))).items():
                found[word].append((count, n))
            count += 1
    listed, where, last = [], [], ''
    for word in sorted(found):
        same = 0
        while same < min(len(word), len(last), 35) and word[same] == last[same]:
            same += 1
        listed.append(DIGITS[same] + word[same:])
        last, at, gaps = word, -1, []
        for section, n in found[word]:
            gaps.append(base36((section - at) * 2 + (n > 2)))
            at = section
        where.append(' '.join(gaps))
    return json.dumps({'lessons': lessons, 'words': '\n'.join(listed), 'where': '\n'.join(where)}, ensure_ascii=False, separators=(',', ':')) + '\n'
