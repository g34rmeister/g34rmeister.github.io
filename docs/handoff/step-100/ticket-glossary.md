# Step 100, ticket G: glossary fact audit (research only, for agy)

Every glossary definition must agree with the lessons, and any specific fact in it (a number, a date, a default value, a name, a "first" or "only" claim) must be stated in a lesson. Your job is to check that. You change no file except your output.

## Input
- `docs/handoff/step-100/glossary-terms.json`: `id`, `term`, `definition`, `lessons` (the lessons that list the term as a key term).
- `docs/handoff/step-100/text/<lesson>.txt`: each lesson as plain text, each line prefixed with its HTML line number.

## For each term decide one verdict
- `ok`: the definition is general (no specific fact beyond what the term means) and agrees with the lessons, or every specific fact in it is stated in one of its `lessons`.
- `unsupported`: the definition contains a specific fact (number, default, date, name, "always/never/only") that none of its lessons states. Name that fact in `note`.
- `contradicts`: the definition disagrees with what a lesson says. Quote the lesson.
- `unclear`: a beginner would misread it (for example it defines the term with another undefined term), or it mixes two meanings without saying so.

## Evidence rules
- `quote`: for `ok` with specific facts, and for `contradicts`, copy the lesson sentence **verbatim** (without the line-number prefix), at most 50 words, and give `lesson` and `line`. A script searches the text file for it.
- For anything other than `ok`, `note` says in one or two plain sentences what is wrong, and `suggest` gives a corrected definition that uses only the lesson's facts (one or two sentences, plain words).
- Judge only by the lesson text, not by your own knowledge.

## Output
Write only `docs/handoff/step-100/glossary-audit.json`, a JSON list in id order:
```json
{"id": 4, "verdict": "unsupported", "lesson": "4-11", "line": 300, "quote": "", "note": "The lesson never gives ACT's parameter count.", "suggest": "..."}
```
For `ok` with no specific facts, give only `id` and `verdict`. End with a summary of at most 8 lines: counts per verdict and the most important problems. Do not run shell commands. Do not edit any other file.
