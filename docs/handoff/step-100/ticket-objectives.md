# Step 100, ticket O: objectives audit (research only, for agy)

Each lesson opens with an "In this lesson you will" box listing objectives from `course-data.js`. Every objective must be something the lesson actually teaches, in its words and at its depth (a lesson that only mentions a topic in passing does not teach it). Your job is to check that. You change no file except your output.

## Input
- `docs/handoff/step-100/objectives.json`: `id` (lesson.index), `lesson`, `objective`.
- `docs/handoff/step-100/text/<lesson>.txt`: each lesson as plain text, each line prefixed with its HTML line number.

## For each objective decide one verdict
- `ok`: the lesson states it (possibly in other words), with nothing added.
- `overstated`: the objective promises more than the lesson teaches: a stronger word ("always", "only", "guarantees", "eliminates", "precise"), a number, a cause or a scope the lesson does not give.
- `contradicts`: the lesson says something different.
- `unsupported`: the lesson does not cover it at all.

## Evidence rules
- `quote`: the lesson sentence that shows the lesson teaches it (or contradicts it), copied **verbatim** without the line-number prefix, at most 50 words. A script searches the text file for it. `line`: the HTML line number.
- For anything other than `ok`, `note` says in one plain sentence what is wrong, and `suggest` gives a corrected objective in at most 25 words, starting with a verb that uses only the lesson's facts.
- Judge only by the lesson text, not by your own knowledge.

## Output
Write only `docs/handoff/step-100/objectives-audit.json`, a JSON list in id order:
```json
{"id": "6-4.2", "verdict": "overstated", "line": 300, "quote": "verbatim lesson sentence", "note": "", "suggest": ""}
```
End with a summary of at most 8 lines: counts per verdict and the most important problems. Do not run shell commands. Do not edit any other file.
