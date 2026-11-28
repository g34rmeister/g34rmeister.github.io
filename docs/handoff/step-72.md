# Step 72: deepen Chapter 9 and 8-4/8-5 (rest of Wave 3)

Branch `iterate-72` off `main` (after PR #32). Gerald approved Wave 3 on 2026-11-28. The thin lessons are 8-4, 8-5 and 9-1 to 9-5 (each 6-8 min, 4-7 refs). The goal is about 350-600 more words per lesson, from new checked sources (at least 3 new refs per lesson), in the beginner-first style of `docs/handoff/step-69.md`.

## Who does what
| Lesson | Research and notes | Draft |
|---|---|---|
| 8-5, 9-1, 9-3, 9-4, 9-5 | Sonnet subagent | Sonnet subagent, gated by Opus |
| 8-4 (network safety), 9-2 (lockout/tagout) | Sonnet subagent (notes only) | Opus (safety content) |

## Research protocol (every lesson)
1. Fetch each candidate source with `python3 scripts/fetch_text.py URL --max 400000 > $SAVE/<name>.txt` and check that the text is the real page (not a bot wall, 404 or empty).
   - Prefer primary sources: vendor manuals, standards bodies' own pages, OSHA, project docs.
   - Do not use blogs or SEO pages when a primary source exists.
2. Write `docs/handoff/step-72/notes-<lesson>.json` in this shape:
   `{"sources": {"<url>": "<saved txt path>"}, "facts": [{"url", "quote", "used_in"}]}`
   - `quote` is copied character for character from the saved text: one or two sentences.
   - `used_in` is the new lesson sentence that relies on it.
   - Opus checks every quote with a script, so a quote that is not in the saved text fails the gate.
3. New lesson sentences say only what a quote says, in plainer words. Do not add numbers, limits or steps that are not in a quote.
4. Do not edit `docs/sources.json` and do not run `site_sync.py`. Instead, write the claim checks as `docs/handoff/step-72/chk-<lesson>.json`, a list of `{ref, status: "verified", claim, evidence, note}`; Opus imports them.

## Draft rules
- Add to the lesson. Never delete or reword existing sentences, citations, tables, figures, widgets, quizzes or code.
- New paragraphs go inside existing sections, or in a new `<h2>` section placed before "Check your understanding". Number it to fit, and renumber the section numbers after it, plus any `href="#…"` anchors that point to them.
- Plain words come first. Clause numbers, edition detail and vendor-specific fine print go in a `<details class="deeper"><summary>For the curious: …</summary>…</details>` box.
- Citations:
  - Cite inline as `<sup><a href="#ref-N">[N]</a></sup>` and add `<li id="ref-N">` to the References list, in the same format as the existing entries.
  - Then run `python3 scripts/renumber_refs.py robotics-<lesson>.html`.
  - Then run `python3 scripts/check_site.py`.
- Safety (lockout, stops, safety functions, voltages, PL/SIL):
  - Only a sentence that restates a quote exactly in meaning: keep the numbers, the units and must/should exactly as the source has them.
  - In 8-4 and 9-2, the subagent writes notes only and does not edit the page.

## Gate (Opus)
- `quotes72.py` passes for every notes file.
- The sentence diff shows only additions, and each added sentence matches a note.
- The four CI checks, the tests, Playwright and the widget renders all pass.
