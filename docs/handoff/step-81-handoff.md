# Step 81 handoff (2026-11-30)

Branch `iterate-81`. The audit reports are leads, not checked facts; they are in `docs/handoff/step-81/audits/`. Re-read the page and its source before changing anything. Safety wording (speeds, stops, enabling devices, standards' requirements) is changed only by Claude Opus, never by a delegate.

## Done in step 81
See the Step 81 entry in `CHANGELOG.agents.md`: the widget cap for all 360-400-unit canvases; static diagrams at widget scale with a phone Enlarge dialog; dated standards (R15.08-3, R15.06-2025, ISO 15066-1, Reg. 2026/1744 wording, the Machinery Regulation date via its corrigendum); consistency fixes; 10.3 costmap citations moved to Nav2 source code; the citation-form guard in `check_site.py`.

## Still open, in priority order
1. **Nav2 chapter citations (10-3, 10-4, 10-5).** Earlier checks were one line per reference. Sentences in 10-3 still cite the Inflation Layer Parameters page [3] for things it does not say: line 230 "Robots use different sensors ... data formats" and "layered stack of plugins", and line 262 "A large value makes a sharp cliff ..." and "A smaller value spreads a wide buffer ... centerline of aisles" (probably the Nav2 Tuning Guide). Re-check every citing sentence with `python3 scripts/ref_claims.py 10-3` and `fetch_text.py`, re-cite or narrow, and import the records. Do this before any rewrite of 10-3/10-4.
2. **Quizzes** (`quiz-ch1-2.md`, `quiz-ch3-4.md`, `quiz-ch5-7.md`, `quiz-ch8-11.md`). No answer key is wrong. About 40 explanations add facts the lesson lacks, or have wording problems. `ch6.js:39` must follow the new 6.6 sentence (1 degree vs a 1% distance error). Then balance the cues: index 1 is correct in about half the questions, and the correct choice is the longest in 60-95% per chapter (ch11: 18 of 19). Saved progress stores only scores, so reordering choices is safe; keep numeric choices in ascending order. Bump `version` in `course-data.js`.
3. **Widget maths** (`widget-math.md`). Confirm each in a browser first.
   - `pid` (6-4) cannot reach sustained oscillation, so the Ziegler-Nichols exercise is impossible, and its load is fixed at 0.6.
   - The `odometry` note (widgets.js ~653) states the two error cases the opposite way to the plot.
   - `square-fsm` hard-codes "~1.7° per corner" (~3267); the real value is 1.7-8.0° depending on the slider.
   - Smaller items: pinhole readout rounding, the offs-vs-reltool sign, and the edge-case classifier's CNC highlight.
4. **Glossary popups.** Curly apostrophes stop the matcher for "Ohm's law" (1-4) and "Grübler's formula" (1-6). About 25 key terms never appear in their exact form (`jargon-ch1-2-5.md`, finding 1). Normalise ’ to ' in `learning.js` matching, then fix key-term spellings.
5. **Jargon glosses.** Work through the top-20 lists in the three `jargon-*.md` reports, following the `docs/handoff/step-69.md` rules (no new facts; not shorter). 10-3 and 10-4 need a beginner-first rewrite after item 1. Add pointers to optional Chapter 6 in 11-3, 10-1 and 10-4.
6. **Consistency leads** (`consistency.md`):
   - F5: the UR models that need a 3PE pendant differ between 1-7 and 5-4 (safety, Opus only).
   - F10: stale lesson ranges in `robotics-method.html`.
   - F11: the oss-map "kilted" branch example.
   - F12: the glossary entry for "industrial robot".
   - F13: the glossary entry for "protective stop".
   - F15: 1-3 still gives the 2023 cobot share.

## Checks before every push
`python3 scripts/sources.py sync && python3 scripts/build_index.py && python3 scripts/site_sync.py`, then the four CI checks, `test_citations.py`, `test_course_data.py`, `test_hygiene.py`, and the browser tests (`test_playwright.js`, `test_widget_text.js "$PWD" 320` and `1280`).
