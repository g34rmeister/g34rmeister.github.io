# Step 100, ticket K: key points audit (research only, for agy)

Each lesson ends with a "Key points" box: short takeaways from `course-data.js`. Every key point must say only what its lesson says. Your job is to check that. You change no file except your output.

## Input
- `docs/handoff/step-100/keypoints.json`: `id` (lesson.index), `lesson`, `point`.
- `docs/handoff/step-100/text/<lesson>.txt`: each lesson as plain text, each line prefixed with its HTML line number.

## For each key point decide one verdict
- `ok`: the lesson states it (possibly in other words), with nothing added.
- `overstated`: the point says more than the lesson: a stronger word ("always", "only", "guarantees", "eliminates", "precise"), a number, a cause or a scope the lesson does not give.
- `contradicts`: the lesson says something different.
- `unsupported`: the lesson does not cover it at all.

## Evidence rules
- `quote`: the lesson sentence that supports (or contradicts) the point, copied **verbatim** without the line-number prefix, at most 50 words. A script searches the text file for it. `line`: the HTML line number.
- For anything other than `ok`, `note` says in one plain sentence what is wrong, and `suggest` gives a corrected key point in at most 22 everyday words that uses only the lesson's facts.
- Judge only by the lesson text, not by your own knowledge.

## Output
Write only `docs/handoff/step-100/keypoints-audit.json`, a JSON list in id order:
```json
{"id": "6-4.2", "verdict": "overstated", "line": 300, "quote": "verbatim lesson sentence", "note": "", "suggest": ""}
```
End with a summary of at most 8 lines: counts per verdict and the most important problems. Do not run shell commands. Do not edit any other file.
