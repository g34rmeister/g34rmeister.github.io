# Step 100, ticket W: widget text audit (research only, for agy)

The lessons' "Try it" widgets (`assets/js/widgets.js`) show captions, instructions, explanations and result messages. Any fact in that text (a number, a default, a name, a rule, a cause, "always/never/only") must agree with the lesson that shows the widget. Your job is to check that. You change no file except your output.

## Input
- `docs/handoff/step-100/widget-text.json`: `id`, `widget` (its `data-widget` name), `lessons` (pages that show it), `text` (one string from the widget's code; `\n` is a line break; text may be a code sample or a fragment joined to other strings at run time).
- `docs/handoff/step-100/text/<lesson>.txt`: each lesson as plain text, each line prefixed with its HTML line number. Read the lessons in `lessons` (ignore ids with no text file).

## For each string decide one verdict
- `ok`: no factual claim (an instruction such as "Move the slider", a label, a code sample that matches the lesson), or every fact in it is stated in one of its lessons.
- `unsupported`: it states a specific fact that none of its lessons states. Name that fact in `note`.
- `contradicts`: it disagrees with what a lesson says. Quote the lesson.
- `unclear`: a beginner would likely misread it.

## Evidence rules
- `quote`: for `contradicts`, and for `ok` strings that contain a number or a named standard, copy the supporting lesson sentence **verbatim** (without the line-number prefix), at most 50 words, with `lesson` and `line`. A script searches the text file for it.
- For anything other than `ok`, `note` says in one or two plain sentences what is wrong, and `suggest` gives replacement text that uses only the lesson's facts and keeps the same role (same length roughly, same placeholders such as `' + value + '` if any).
- Judge only by the lesson text, not by your own knowledge. Numbers that the widget computes from slider values are not claims; numbers in fixed text are.

## Output
Write only `docs/handoff/step-100/widget-audit.json`, a JSON list in id order:
```json
{"id": 12, "verdict": "contradicts", "lesson": "6-4", "line": 300, "quote": "...", "note": "...", "suggest": "..."}
```
For `ok` strings with no number or standard, give only `id` and `verdict`. End with a summary of at most 8 lines: counts per verdict and the most important problems. Do not run shell commands. Do not edit any other file.
