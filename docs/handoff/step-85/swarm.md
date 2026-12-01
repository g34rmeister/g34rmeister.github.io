# Step 85 swarm: dispatch sheet (2026-12-01, branch `iterate-81`)

## State
- Ticket B (`rewrite-10-3-10-4.md`, the 10.3/10.4 rewrite) is done. Its log is `rewrite-notes.md`.
- Ticket A (`jargon-rest.md`) stopped after 7-6 on 2026-11-30 at 15:32 and wrote no notes. It edited 29 lessons; 5-4 and Ch8-11 were never touched.
- A mechanical check (`python3 docs/handoff/step-85/supcheck.py`) passes on all 31 edited pages:
  - every `<sup>` and `<pre>` is unchanged (10.3 has the same 149 citations, reordered by its details boxes);
  - no page got shorter.

## Run in parallel
Every ticket touches its own files, so all seven can run at once.

| Ticket | Lessons | Mode | Model |
|---|---|---|---|
| C | 5-4, 8-2..8-6 | accept-edits | gemini-4-hydrogen-high |
| D | 9-1, 9-3..9-6 | accept-edits | gemini-4-hydrogen-high |
| E | 10-5, 11-1, 11-2, 11-4 | accept-edits | gemini-4-hydrogen-high |
| F | 1-1..1-7, 2-1, 2-2, 2-3, 2-5, 2-6, 2-7 (check the diff, then finish) | accept-edits | gemini-4-hydrogen-high |
| G | 5-1, 5-3, 5-5, 6-1..6-4 (check the diff, then finish) | accept-edits | gemini-4-hydrogen-high |
| H | 6-6, 6-7, 6-9, 6-10, 7-1, 7-2, 7-4, 7-5, 7-6 (check the diff, then finish) | accept-edits | gemini-4-hydrogen-high |
| V | 10-3, 10-4 (read-only report) | plan | gemini-4-hydrogen-high |

Use the repo root as the working folder for every ticket. Prompt (put the ticket's letter in place of X):

> Read `docs/handoff/step-85/rules.md` and `docs/handoff/step-85/ticket-X.md`, then do ticket X. Edit only the files the ticket names. Finish with a summary of at most 10 lines: files changed, anything unresolved. Do not paste file contents.

For V, replace the first sentence with: "Read `docs/handoff/step-85/ticket-V.md` and do it."

## After the swarm (Claude reviews)
1. `python3 docs/handoff/step-85/supcheck.py`: no `sup`, `pre changed` or `shorter` flags on any page.
2. `grep -rn '^<<<<<<<\|^>>>>>>>' *.html` prints nothing. `git diff --stat -- assets docs/sources.json assets/js/quiz` is empty.
3. Read the notes:
   - `notes-C.md` to `notes-H.md`: spot-check each "Changes" source against the glossary or lesson cited. Do the "Safety: for Opus" lists in Opus, and do "Needs a source" only with a checked source.
   - `verify-V.md`: fix every NEW FACT, CHANGED and MOVED-CITE in 10.3 and 10.4.
4. `python3 scripts/renumber_refs.py robotics-10-3.html` (its citations moved into details boxes), and the same for 10.4 if `check_site.py` flags it.
5. `python3 scripts/sources.py sync && python3 scripts/build_index.py && python3 scripts/site_sync.py`, then the four CI checks, `test_citations.py`, `test_hygiene.py`, Playwright and the glossary-popup test (594/594).
6. Add a Step 85 entry to the end of `CHANGELOG.agents.md`.
