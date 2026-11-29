# Step 73: beginner-first Chapters 6-11, deeper 8-1/9-4/11-4, OSS map rows, more widgets

Branch `iterate-73` off `main` (after PR #33). Gerald, 2026-11-28: "do them all" (the list after step 72).

## Waves
| Wave | Work | Who |
|---|---|---|
| A | T-73a: beginner-first rewrite of Ch6, Ch7 and Ch10 (one lesson per job) | Gemini (agy), Claude gates |
| A | T-73b: deepen 8-1, 9-4 (second pass) and 11-4, using the step-72 research protocol | Sonnet subagents, Claude gates |
| A | T-73c: research the deferred OSS map rows (repo URL, licence from the repo's LICENSE file) | Sonnet subagent, JSON only |
| A | T-73d: check UR's advice on backing up `.urcontrol` (9-5) | Claude |
| B | T-73a continued: Ch8, Ch9, Ch11, after the Wave A additions are in | Gemini, Claude gates |
| C | T-73e: widgets for 8-4 (black channel checks), 9-1 (maintenance strategy picker), 9-5 (revolution counter and battery), 10-3/10-4 (Nav2) | Claude specs, Gemini or Sonnet builds, Claude gates at 320 px and 1280 px |
| C | Apply the OSS rows to `scripts/site_manifest.json`, then one `site_sync.py` run | Claude |

## T-73a: rules for the rewrite
- Follow every rule in `docs/handoff/step-69.md`.
- Log what moved in `docs/handoff/step-69/<lesson>-moved.md`.
- **Do not touch these sections:** 6-1 §07, 11-1 §07, 9-2 §01-03, and all of 8-4. Opus already rewrote their safety wording (steps 70 and 72).
- Anywhere else, a sentence about a safety rule, stop, speed, voltage hazard, lockout or safety function stays word for word (step-69 rule 8). You may add a plain lead-in sentence before it.
- **Labs** (6-x labs, 9-6, 10-5): code, commands, expected output and step order stay byte for byte. Only the prose around them may change.
- **Capstones (Ch11):** keep every requirement, rubric line and deliverable exactly as written.
- Keep the "Open source in this lesson" box and other generated blocks as they are, since `site_sync.py` writes them.

## T-73b: research protocol
Same as `docs/handoff/step-72.md`:
- Save each source with `fetch_text.py`.
- Notes in `docs/handoff/step-73/notes-<lesson>.json` with exact quotes, checked by a script.
- Claim checks in `docs/handoff/step-73/chk-<lesson>.json`.
- Additions only.

## Gate (Claude)
- A sentence diff against the Wave A snapshot. Any new fact is cut.
- No ref, number, quote, code block, table, figure or widget is lost.
- No lesson gets shorter.
- The four CI checks, the tests, Playwright and the widget renders all pass.
