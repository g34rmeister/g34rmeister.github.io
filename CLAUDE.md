# CLAUDE.md

Static GitHub Pages site (no build step) for Gerald's honors thesis, **robOSStics**: an industrial robotics course. Read `CHANGELOG.agents.md` first instead of re-exploring the repo, and append an entry to it in every PR (at the end; older entries live in `docs/changelog-archive.md`, which you grep instead of reading).

## Direction (2026-10-27)
The site is becoming an open-source platform for robotics newcomers (renamed robOSStics in PR #20), slightly less academic. Plan and open decisions: `docs/handoff/robosstics-plan.md`.
- Point learners to real OSS robotics projects and how to contribute; contribution is a first-class path.
- Lighter academics: short plain objectives, quizzes as optional self-checks, shorter lessons are fine, project docs/READMEs count as primary sources, no syllabus or Bloom-verb work unless asked.
- Still strict: every claim traces to a checked source (`sources.py check` stays), safety content stays exact, lab code is run before publishing.

## Layout
- Course pages are root-level HTML: `robotics.html` (hub), chapter pages `robotics-intro|programming|ros|ethics|control|capstone|oss|vision|networks|maintenance|mobile.html`, lessons `robotics-<chapter>-<n>.html`.
- Current lessons: Ch1 1-1..1-7, Ch2 2-1..2-9, Ch3 (how to contribute to open source) 3-1..3-5, Ch4 (ROS) 4-1..4-11, Ch5 (ethics and safety) 5-1..5-5, Ch6 (electronics and control; can be skipped, except 6-5..6-7 before Ch10) 6-1..6-10, Ch7 (machine vision) 7-1..7-6, Ch8 (industrial networks) 8-1..8-6, Ch9 (maintenance and troubleshooting) 9-1..9-6, Ch10 (mobile robots and navigation, Nav2; lab 10-5) 10-1..10-5, Ch11 (capstones, always the last chapter) 11-1..11-4. Chapters 3-6 were renumbered on 2026-10-27 (old free URLs redirect via `404.html`), and the capstones and mobile robots swapped numbers on 2026-11-10 at Gerald's request (`learning.js` migrates saved progress, `migrated: 3`). Reading order is the order of `chapters` in `course-data.js`; keep it numerical (Gerald, 2026-11-09).
- Extras: `robotics-quiz.html`, `robotics-glossary.html`, `robotics-method.html` (how the course was made; update its sources/AI table if the process changes).
- Data and scripts: `assets/js/course-data.js` (objectives, keyTerms, minutes, generated `quizCounts`), `assets/js/quiz/ch<N>.js` (each chapter's quiz questions, loaded on demand by `learning.js`; bump `version` in course-data.js when questions change), `assets/js/glossary-data.js`, `assets/search-index.json` (the words of every section, written by `site_sync.py` through `scripts/search_index.py`; `--check` only mentions an old one), `assets/js/learning.js`, `assets/js/extras.js` (daily review and moving progress to another device; `learning.js` loads it when asked), `assets/js/widgets-core.js` (what all widgets share, loaded first by every lesson with a widget), `assets/js/widgets.js` (the 2D simulators), `assets/js/widgets-3d.js` (the eight 3D widgets and their renderer), `assets/js/widgets-practice.js` (four decide-and-find-out widgets); a lesson loads only the files whose widgets it has (`check_site.py` checks this), `assets/css/robotics.css`.
- Non-course pages (index, about, resume, portfolio, etc.) are the original HTML5 UP site.

## Rules
- Keep the Wikipedia-style theming already live. Do not reuse the abandoned "sketchbook" redesign.
- Every lesson needs a References list. Cite inline with `<sup><a href="#ref-N">[N]</a></sup>` pointing to `<li id="ref-N">`, numbered by first use (after editing citations run `python3 scripts/renumber_refs.py robotics-X-Y.html`). Never copy unchecked statistics or citations from Gerald's Gemini-drafted material.
- Append new lessons; never renumber (URLs must stay stable).
- Adding a lesson (`scripts/new_lesson.py` does the first three steps as stubs): create `robotics-<c>-<n>.html`, add it to `course-data.js`, a one-line summary to `scripts/site_manifest.json` and glossary definitions for new key terms, then run `python3 scripts/site_sync.py`. That regenerates `sitemap.xml`, hub rows, the chapter list, prev/next links, navbars, the page set in `site-hygiene.yml`, each lesson's `minutes` (reading time from the page), the `?v=` hash on every `assets/` link, lesson JSON-LD, the teaching-page table, and the open-source links (each lesson's "Open source in this lesson" box and the map's anchors and "Used in these lessons" lines, from `ossProjects` in the manifest) the chapter list on `robotics-quiz.html`, the navbar search markup, everything above the first section (tabs, the folded "About" line, objectives, section ids, contents list, the inline layout script), every term on `robotics-glossary.html`, and a new chapter's hub block and CI page names (a new chapter needs `nav`, `icon`, `featuredTitle` and `featuredDesc` in the manifest); never edit those by hand (no more manual `?v=` bumps).
- Each page needs exactly one `<h1>`, the shared head tags (canonical, og:title, twitter:card, color-scheme), the skip link, `data-build-date`, the HTML5 UP footer credit and the licence line (course text CC BY-SA 4.0, code Apache 2.0; see README).

## Agent tools (read these instead of the pages)
- `docs/lessons-index.md`: every lesson's objectives, key terms, sections, ref count and source-check status. It is 80 KB, so query it instead of reading it: `python3 scripts/build_index.py 4-4` (one lesson), `--chapter 4`, or `--find lidar` (where a topic lives).
- `python3 scripts/lesson_text.py 4-4 [-s 3] [--refs] [--outline]`: a lesson's article as plain text with the HTML line numbers, about a third of the page's size. Read this, then Edit the page at those lines.
- `python3 scripts/new_lesson.py <chapter> "Title" "Summary"`: scaffolds the next lesson (page shell, course-data entry, manifest summary) and prints the remaining steps. Ask Gerald before adding a lesson.
- `docs/sources.json`: every cited source with link status and per-lesson claim checks. `python3 scripts/sources.py report 4-4` lists one lesson's unverified or wrong refs. After checking claims, record them (`sources.py import FILE LESSON`) so nobody re-checks. CI (`sources.py check`) fails if any cited ref has no recorded check, so every new citation must be checked before it is pushed.
- `python3 scripts/ref_claims.py 4-4 [N ...]`: each ref with the exact text that cites it.
- `python3 scripts/fetch_text.py URL --grep word`: a source as plain text (handles PDFs, github.com via raw, bot walls via Chromium).
- `node scripts/build_pdfs.js OUTDIR [chapter ...]` (needs Playwright): one PDF per chapter, all lessons plus the quiz and its answers. `chapter-pdfs.yml` runs it on every course change and puts the files on the GitHub release `pdf`, where the chapter pages link to them. After changing print styles, build one chapter and look at it.
- `python3 scripts/fa_subset.py`: pages load a Font Awesome subset (87 of 1458 icons; full files in `scripts/vendor/fontawesome-5.15.4/`). After using an icon the site has not used before, run it, then `site_sync.py`; `check_site.py` fails until you do.
- `python3 scripts/photos.py check PROPOSAL.json --out DIR` / `install DIR/checked.json --ids 1,2`: lesson photos from Wikimedia Commons (licence and AI checks, contact sheet, then figure + `docs/images.json` entry). Real, freely licensed photos only (Gerald, 2026-12-01); screenshots of open-source software are allowed too, and may carry the software's own licence (GPL, Apache, BSD, MIT, MPL; never NC/ND or GFDL-only; Gerald, 2026-12-07); `check_site.py` checks every photo against the ledger.

## Checks
Two workflows run on PRs and pushes to main. `site-hygiene.yml`: internal links, sitemap/page set, shared head/footer, browser layout tests. `site-sync.yml`: `site_sync.py --check`, `check_site.py` (citation numbering, anchors, assets, course data and glossary), `sources.py check`, `build_index.py --check`, `test_course_data.py` and `test_link_check.py`. `link-check.yml` tries every cited link once a week and keeps the "Broken source links" issue (`scripts/link_check.py`). Run them all locally before pushing:
`python3 scripts/site_sync.py --check && python3 scripts/check_site.py && python3 scripts/sources.py check && python3 scripts/build_index.py --check`
After changing a lesson or `sources.json`, run `python3 scripts/sources.py sync && python3 scripts/build_index.py && python3 scripts/site_sync.py` (each lesson shows a source-check line generated from `sources.json`).

## Agentic workflow
Bulk lesson drafting is delegated to Gemini via Antigravity and reviewed by Claude; see `docs/agentic-workflow.md` before starting multi-lesson work.

## Token budget
Gerald's budget is tight. Prefer the changelog, this file and the project's `reports/` and `research_notes/` over re-auditing pages; read only the files you change.
