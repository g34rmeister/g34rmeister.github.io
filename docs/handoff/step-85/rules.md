# Step 85 swarm: rules for every ticket (for agy)

Read `CLAUDE.md` and `docs/handoff/step-69.md` (Rules 1-13) first. Branch `iterate-81`. You cannot run shell commands: read and write files only.

## Where the audit entries are
`docs/handoff/step-81/audits/`:
- `jargon-ch1-2-5.md`: Ch1, Ch2, Ch5
- `jargon-ch6-8.md`: Ch6, Ch7, Ch8
- `jargon-ch9-11.md`: Ch9, Ch10, Ch11

Each file has a top-20 list, a per-lesson list, and end lists: cross-references, unexpanded acronyms, sentences over 35 words, and safety notes. Your lessons' entries can be in any of these, so search each file for every lesson number in your ticket (for example `8-2`, `8.2` and `robotics-8-2`). Line numbers have moved. Find each passage by its words.

## Rules
1. **No new facts.** An explanation may only restate what this lesson, an earlier lesson, or the glossary (`assets/js/glossary-data.js`) already says. In your notes, give the place you took it from (file and a few words). If an entry needs a fact from anywhere else, skip it and list it under "Needs a source". Never explain from your own general knowledge. This is the mistake earlier runs made most often.
2. **Safety sentences stay exactly as they are.** This covers enabling devices, speeds, stops, guarding, light curtains, interlocks, lockout/tagout, risk assessment, safety distances, Performance Levels and standards' requirements. Do not reword them, and do not add words inside them. List the entry under "Safety: for Opus" instead. You may add a plain lead-in sentence before one only if it states no safety fact.
3. Never move, remove or add a `<sup>` citation, and never change the words a citation supports. Code blocks (`<pre>`), tables of numbers, quotes and formulas stay byte-for-byte.
4. Keep qualifiers ("about", "most", "usually", "can") when you simplify.
5. A link `<a href="robotics-X-Y.html">X.Y Title</a>` goes only to a lesson that really explains the term. Open that lesson and check first. Take the title from the lesson's `<h1>`.
6. Edit only the lesson pages your ticket names, inside the `<article>` body. Do not touch the head, navbar, Start-here box, References list, footer, generated blocks between `<!-- ... -->` markers, `assets/`, `docs/sources.json` or the quiz files. Never leave conflict markers.
7. **Nothing gets shorter.** Each lesson must end up at least as long as it is now.
8. Split a body sentence over 35 words into two. Expand each acronym at its first use in the lesson.

## Notes format
Write your ticket's notes file (named in the ticket):
- `## Changes`: one line per change, in the form `lesson | first words of the passage | old words -> new words | source of the explanation`
- `## Skipped (already fixed)`
- `## Needs a source`
- `## Safety: for Opus`: the entry, with its lesson and first words
- `## Summary`: at most 10 lines

End your run with: a summary of at most 10 lines: files changed, anything unresolved. Do not paste file contents.
