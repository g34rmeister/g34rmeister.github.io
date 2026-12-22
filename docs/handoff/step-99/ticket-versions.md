# Step 99, ticket V: version and date check (research only, for agy)

Today is 2026-12-07. Lessons name software releases, product versions, standards editions and yearly statistics. Some may be out of date. Your job is to find which ones, with evidence. You change no lesson.

## Input
`docs/handoff/step-99/version-claims.json`: 383 sentences from the lessons (`id`, `lesson`, `line`, `text`). Many are not time-sensitive (for example "ROS 2 does not replace vendor languages like RAPID or PolyScope"). Open `robotics-<lesson>.html` near the line if you need the context.

## For each claim, decide one status
- `not-time-sensitive`: nothing in it can go out of date. No evidence needed.
- `current`: still true today. Give the evidence.
- `outdated`: something newer exists or the statement is no longer true (a newer release, an end-of-life date passed, a newer edition of a standard, a newer yearly figure from the same publisher). Give the evidence and say in `newer` what is true now.
- `unsure`: you could not find a primary source. Say what you looked for.

## Evidence rules
- Use primary sources only: the project's own docs, GitHub releases or repository files, REP 2000 and `ros2/ros2_documentation` on GitHub (docs.ros.org blocks bots, so use the GitHub copy), PyPI, the vendor's own release notes, ISO's own page, IFR's own press releases. No blogs, no forums, no Wikipedia.
- `quote` must be copied **verbatim** from the page at `url` (a script searches for it). Keep it under 40 words.
- Dated statements that are true as dated ("IFR reports ... grew 24% in 2025") are `current` unless the same publisher has since published a newer figure for a later year; then `outdated`, with the newer figure.
- Do not guess version numbers. If a page does not show it, mark `unsure`.

## Output
Write only `docs/handoff/step-99/versions.json`, a JSON list with one object per claim id, in id order:
```json
{"id": 12, "status": "outdated", "newer": "Nav2 1.5.3 is the latest lyrical release.", "url": "https://github.com/...", "quote": "verbatim text", "note": ""}
```
For `not-time-sensitive`, give only `id` and `status`. End with a summary of at most 10 lines: counts per status and the most important outdated items. Do not run shell commands. Do not edit any other file.
