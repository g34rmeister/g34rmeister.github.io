# Step 71: beginner-first Chapter 3, deeper 10-1/10-2 (Wave 3), risk-graph widget and rename follow-ups (Wave 4)

Branch `iterate-71` off `main` (after PR #31). Gerald, 2026-11-28: "chapter 3 rewrite yes, wave 3 yes, wave 4 no API because I want this website to be maintenance free for the most part".

## Who does what
| Task | Who | Files |
|---|---|---|
| T-71a..e: Ch3 beginner-first rewrite, one lesson each (3-1, 3-2, 3-3, 3-4, 3-5) | Gemini (agy), Claude gates | `robotics-3-<n>.html`, `docs/handoff/step-69/3-<n>-moved.md` |
| T-71f: deepen 10-1 and 10-2 | Claude finds, caches and checks the sources; Gemini drafts only from the verified notes in `docs/handoff/step-71/notes-10-<n>.md`; Claude cuts anything unsourced | `robotics-10-1.html`, `robotics-10-2.html` |
| T-71g: ISO 13849 risk-graph widget in 5-4 | Claude (safety content) | `assets/js/widgets.js`, `robotics-5-4.html` |
| T-71h: rename follow-ups (plan item 9): a hub line on the name, hub intro and `robotics-method.html` framed as a platform | Claude | `robotics.html`, `robotics-method.html` |
| Not done: PR bot with an API key (plan item 8). Gerald wants the site maintenance free. The existing `pr-explainer.yml` already works with no secrets and no AI, so it stays as it is. | | |

## T-71a..e: Chapter 3 (Gerald's prose, rewrite approved 2026-11-28)
Follow every rule in `docs/handoff/step-69.md` (plain first, standards and jargon in plain words, details folded into `<details class="deeper">` boxes, no new facts, nothing dropped, not shorter, code and command blocks byte-for-byte, friendlier headings that keep their numbers). Extra rules for Chapter 3:
- This chapter is about contributing to open source. The reader may never have used Git or GitHub. Say what a repository, fork, clone, branch, commit and pull request are in everyday words the first time each appears, using only what the lesson already says or a plain restatement of the term itself (no new facts about GitHub features).
- Keep every licence name, label name (`good first issue`, `first-timers-only`, `help wanted`), file name (README, CONTRIBUTING, CODE_OF_CONDUCT, LICENSE) and command exactly as written.
- Licence and DCO wording is legal text: quotes stay word for word, with an "In plain words" line before them.
- Chapter 3 has no "Open source in this lesson" box on purpose. Do not add one.
- Do not touch the "Check your understanding" section's widget or quiz markup.
- Use the exact titles of other lessons when you link them; read them from `assets/js/course-data.js`.

## T-71f: Wave 3 research protocol
1. Claude fetches each candidate page with `scripts/fetch_text.py --max 400000`, caches it under the scratchpad, and checks the status line.
2. Claude writes the verified facts with their source sentences to `docs/handoff/step-71/notes-10-<n>.md`.
3. The draft uses only those notes and the lesson's own text. Every new sentence carries a citation from the notes.
4. Claude records each new ref's claim check with `sources.py import`.

## Review gate (Claude)
- `gate71.py` (scratchpad): no refs lost, no numbers, quotes, code, tables, figures or widgets changed, not shorter.
- Sentence diff of every changed sentence; any fact not in the original is cut.
- The four CI checks, the test scripts, `test_playwright.js`, `test_widgets.js`, and 1280 px and 320 px screenshots of changed widgets.
