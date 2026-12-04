# Step 94 ticket W: four Try it widgets for Chapter 5 (for agy)

Gerald chose a polish pass on Chapter 5 (2026-12-03). Only 5.4 has interactive widgets. Each of 5.1, 5.2, 5.3 and 5.5 ends with a written "Try it" box. Your job: add one interactive widget to each of these four lessons that turns part of its Try it (or the section it points to) into something the learner clicks through. Read `CLAUDE.md` first.

## Files you may touch (nothing else)
- `assets/js/widgets.js`: add four init functions and register them in the `INIT` map (next to `'plr-risk-graph': initPlrRiskGraph`).
- `assets/css/robotics.css`: styles for the four widgets, appended at the end in one block headed `/* Ch5 widgets (step 94) */`.
- `robotics-5-1.html`, `robotics-5-2.html`, `robotics-5-3.html`, `robotics-5-5.html`: insert one `<div data-widget="NAME"><p class="widget-note">... needs JavaScript ...</p></div>` each, inside the article, just before the Try it callout. Change nothing else on the pages: no text, no references, no `?v=` hashes, no script tags (Claude runs `scripts/site_sync.py`, which handles those).

## Closed world: no new facts
Every fact, number, name, definition and explanation in a widget must already be on that lesson's page. Copy or closely restate the page's own words. If you need a fact the page does not have, leave it out. Do not add citations. Example scenarios may be invented when they only illustrate a definition the page gives (for example "a robot slows down as a worker walks closer"), never when they state a fact about the world.

## The four widgets
1. **`ai-code-review` in 5.5.** Show the AI-written URScript from the Try it box, line by line, exactly as on the page. The learner clicks (or presses Enter/Space on) every line they think is wrong, then presses "Check". Each wrong line then shows what is wrong and the fix, in the page's own words (the lesson explains the errors in its sections on dangerous mistakes and in its checklist; find them). Also show any lines the learner wrongly flagged. A "Reset" button starts again. Do not reveal the answers before Check.
2. **`dual-channel` in 5.2**, for the section "Safety controllers that check themselves". A small diagram (inline SVG or HTML) of an emergency stop with two channels (A and B) into a safety controller, and three buttons: "Press the emergency stop", "Break the wire on channel A", "Reset". Show what the controller sees on each channel and what it does, using only what the section says (both channels open means stop; channels that disagree mean a fault the controller detects; what reset requires). If the page does not say something, do not show it.
3. **`collab-modes` in 5.1**, for the section "Four ways people and robots can share space". Four or five short scenario cards; for each, the learner picks one of the four collaborative methods the page names. Feedback after each pick quotes or restates the page's definition of the right method. A score line at the end.
4. **`task-framework` in 5.3**, for the section "How automation removes, grows, and creates tasks". A factory upgrade with six task cards; the learner sorts each into the page's categories (displacement, the tasks that grow, reinstatement: use the page's exact names). Check button, feedback per card from the page's definitions, Reset.

## Look and behaviour (copy the patterns of existing widgets such as `initPlrRiskGraph`)
- Wikipedia theme: the colour variables in `robotics.css` (`--wp-text`, `--wp-bg-subtle`, `--wp-border`, `--wp-link` and so on), so dark mode works. No new fonts, no images, no external libraries.
- Fits a 320 px wide phone: no fixed widths over 300 px, text wraps, nothing overflows its box. Touch targets at least 24 px high.
- Keyboard: every control is a real `<button>` (or radio input) with a visible focus style; feedback goes in an element with `aria-live="polite"`. Clicked lines and cards use `aria-pressed`.
- The widget's first line is a one-sentence instruction. Plain words; the course is beginner-first.
- No `innerHTML` with text taken from the page unless it is escaped; build elements with `document.createElement`.

## Earlier mistakes to avoid
Invented facts or numbers; text that runs out of its box on phones; buttons that only work with a mouse; changing lesson text or references "while you were there".

Finish with a summary of at most 10 lines: files changed, the page sections each widget uses, anything unresolved. Do not paste file contents.
