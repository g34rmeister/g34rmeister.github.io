# Step 74: polish (deeper Chapter 3, partial refs, site-wide audits)

Branch `iterate-74` off `main` (after PR #34). Gerald, 2026-11-29: "polish robotics site, burn my tokens for a good cause".

## Why these items
- Chapter 3 (how to contribute to open source) is the core of the platform direction. It is also the thinnest chapter: 1,450-2,000 words and 2-11 refs per lesson, while every other chapter has 8-50 refs per lesson.
- 38 claim checks are still `partial`: the source supports only part of the sentence that cites it.
- Nobody has re-read the step-73 rewrites (Ch6-11) for prose quality, quiz fit or stale cross-references. The gates only checked facts.

## Waves
| Wave | Work | Who |
|---|---|---|
| A | T-74a: deepen 3-1 to 3-5 from new checked sources | Sonnet subagents (one per lesson), Opus gates |
| A | T-74b: resolve the 38 `partial` checks (narrow the sentence to what the source says, or cite a source that supports all of it) | Opus |
| A | T-74c: audits: stale "Lesson X.Y"/"Chapter N" text references, accessibility (axe-core), near-duplicate sentences left by the rewrites, quiz questions vs lesson text, widget legibility at 320 px | Opus, scripts |
| B | Fixes from T-74c, then CI, tests, Playwright, widget renders | Opus |

## T-74a: Chapter 3 research and draft protocol
Same as `docs/handoff/step-72.md`, with these changes:
- Notes and checks go in `docs/handoff/step-74/notes-<lesson>.json` and `chk-<lesson>.json`.
- Save source text under `<scratchpad>/src74/<lesson>/`.
- Target about 400-700 more words per lesson (3-5: about 300), with at least 3 new refs, from primary sources: the project's own docs or repo, GitHub Docs, git-scm.com, OSI, REPs, docs.ros.org. Do not use blogs.
- Chapter 3 has no safety content, so the subagent edits the page itself. Additions only: never delete or reword existing sentences, citations, figures, widgets or the "Check your understanding" list.
- New commands or code (3-4 especially) must be run in a scratch Git repository first, and any output shown must be pasted exactly from that run.
- Cross-links to other lessons use the exact title from `assets/js/course-data.js`.
