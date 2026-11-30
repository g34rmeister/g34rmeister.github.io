# Step 81 handoff (2026-11-30)

Branch `iterate-81`. The audit reports are leads, not checked facts; they are in `docs/handoff/step-81/audits/`. Re-read the page and its source before changing anything. Safety wording (speeds, stops, enabling devices, standards' requirements) is changed only by Claude Opus, never by a delegate.

## Done in step 81
See the Step 81 entry in `CHANGELOG.agents.md`: the widget cap for all 360-400-unit canvases; static diagrams at widget scale with a phone Enlarge dialog; dated standards (R15.08-3, R15.06-2025, ISO 15066-1, Reg. 2026/1744 wording, the Machinery Regulation date via its corrigendum); consistency fixes; 10.3 costmap citations moved to Nav2 source code; the citation-form guard in `check_site.py`.

## Done after the handoff (step 82, agy; reviewed by Opus)
Quiz fixes and cue balancing, widget maths (pid, odometry, square-fsm, pinhole, edge-case, offs-vs-reltool and others), glossary apostrophes, consistency leads F5, F10, F11, F12 and F13, and glosses in 2-4, 2-8, 5-2, 6-5, 6-8, 7-3, 8-1, 9-2, 10-1 to 10-4 and 11-3. See the Step 82 entry in the changelog, including the Opus corrections.

## Still open, in priority order
1. **Nav2 chapter citations (10-3, 10-4, 10-5).** Earlier checks were one line per reference. 10-3 still cites the Inflation Layer Parameters page [3] for sentences it does not support:
   - line 230: "Robots use different sensors ... data formats" and "layered stack of plugins";
   - line 262: "A large value makes a sharp cliff ..." and "A smaller value spreads a wide buffer ... centerline of aisles" (probably the Nav2 Tuning Guide).

   Re-check every citing sentence with `python3 scripts/ref_claims.py 10-3` and `fetch_text.py`, re-cite or narrow, and import the records. Do this before rewriting.
2. **10-3 and 10-4 beginner-first rewrite**, following the `docs/handoff/step-69.md` rules (see `jargon-ch9-11.md`, top items). Do this after item 1.
3. **Key terms that never pop up**: about 25 key terms never appear in the lesson body in their exact form, for example "teleoperation" (the text says "teleoperated"), "reduced teach speed", and parenthetical terms such as "blending (zone)". See `jargon-ch1-2-5.md`, finding 1. Fix the spelling of the key term or the lesson text; the apostrophe case is already fixed in `learning.js`.
4. **Remaining jargon top-20 items** in lessons not yet glossed: Ch1, 2-3, 2-6, 5-4, 5-5, the rest of Ch6, 7-4, 8-4, 8-6, 9-4, 9-5, 10-5, 11-1, 11-2 and 11-4. Add no new facts, and keep each lesson at least as long as it was. Safety sentences are changed by Opus only.
5. **Consistency F15**: 1-3 gives the 2023 cobot share (10.5% of 541,302). Replace it with the 2025 figure if IFR's 2026 release gives one.

## Checks before every push
`python3 scripts/sources.py sync && python3 scripts/build_index.py && python3 scripts/site_sync.py`, then the four CI checks, `test_citations.py`, `test_course_data.py`, `test_hygiene.py`, and the browser tests (`test_playwright.js`, `test_widget_text.js "$PWD" 320` and `1280`).
