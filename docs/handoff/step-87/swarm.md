# Step 87 swarm: dispatch sheet (2026-12-01, branch `iterate-81`)

Lesson 1.3 has eight photos (step 86 part 2, approved style). These six tickets look for photos for every other lesson. Each one is **research only**: it writes one JSON proposal file and edits nothing else, so all six can run at once.

| Ticket | Lessons | Mode | Model |
|---|---|---|---|
| A | Ch1 (not 1-3) | plan | gemini-4-hydrogen-high |
| B | Ch2, Ch5 | plan | gemini-4-hydrogen-high |
| C | Ch6 | plan | gemini-4-hydrogen-high |
| D | Ch7, Ch8 | plan | gemini-4-hydrogen-high |
| E | Ch9, Ch10, Ch11 | plan | gemini-4-hydrogen-high |
| F | Ch3, Ch4 (few expected) | plan | gemini-4-hydrogen-high |

Use the repo root as the working folder. The agents need web access to read Wikipedia and Wikimedia Commons. Prompt (put the ticket's letter in place of X):

> Read `docs/handoff/step-87/rules.md` and `docs/handoff/step-87/ticket-X.md`, then do ticket X. Write only `docs/handoff/step-87/photos-X.json`. Finish with a summary of at most 10 lines: proposals per lesson, lessons with none, anything unsure. Do not paste the JSON.

## After the swarm (Claude)
1. **Check the proposals:** `python3 scripts/photos.py check docs/handoff/step-87/photos-*.json --out <scratchpad>/step87`.
   - This reads each file's licence, size and categories from Commons, applies the hard rules (AI, NC/ND, personality rights, trademarks, caption words, section heading) and writes `sheet.html` and `checked.json`.
   - It waits 3 s between requests, so 100 proposals take about 10 minutes.
2. **Look at `sheet.html`:**
   - Reject renders, diagrams, people or logos as the subject, unsafe practice, and poor fits.
   - Check every `translation`.
   - Where a rank-1 and a rank-2 photo were proposed for the same section, keep at most one.
3. **Show Gerald a short list per chapter** if he wants to approve photos before they go in.
4. **Install:** `python3 scripts/photos.py install <scratchpad>/step87/checked.json --ids 1,4,...`. It writes the resized JPEG, the figure and the ledger entry.
5. **Then:**
   - Run `python3 scripts/site_sync.py`, `python3 scripts/build_index.py` and the four CI checks. `check_site.py` checks every photo against `docs/images.json`.
   - Run Playwright and the text-spill tests.
   - Take screenshots of two or three lessons at 390, 1100 and 1440 px.
   - Add a changelog entry.
