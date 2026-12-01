# Step 85 ticket A: remaining beginner-jargon fixes (for agy)

The jargon audits in `docs/handoff/step-81/audits/` (`jargon-ch1-2-5.md`, `jargon-ch6-8.md`, `jargon-ch9-11.md`) list terms a newcomer meets before they are explained, unexpanded acronyms, dense passages, and forward or wrong cross-references. Each entry has `file:LINE`, the verbatim text and a suggested rewrite. Step 82 already did 2-4, 2-8, 5-2, 6-5, 6-8, 7-3, 8-1, 9-2, 10-1 to 10-4 and 11-3, and step 83 named every key term once in the text. Line numbers have moved, so find each passage by its words. If an entry was already fixed, skip it.

## Lessons for this ticket
1-1, 1-2, 1-3, 1-4, 1-5, 1-6, 1-7, 2-1, 2-2, 2-3, 2-5, 2-6, 2-7, 5-1, 5-3, 5-4, 5-5, 6-1, 6-2, 6-3, 6-4, 6-6, 6-7, 6-9, 6-10, 7-1, 7-2, 7-4, 7-5, 7-6, 8-2, 8-3, 8-4, 8-5, 8-6, 9-1, 9-3, 9-4, 9-5, 9-6, 10-5, 11-1, 11-2, 11-4.

## Task
For each audit entry in those lessons, apply the suggested fix or a better one:
- expand the acronym at its first use in the lesson;
- add a short plain-words explanation in brackets or a short extra sentence;
- point to the lesson that explains the term (use a link `<a href="robotics-X-Y.html">X.Y Title</a>` only where that lesson really explains it; check by reading it);
- fix a wrong cross-reference;
- split a sentence of more than 35 words.

Work through the top-20 lists first, then the per-lesson lists.

## Rules
Follow `docs/handoff/step-69.md` (Rules 1-13), plus:
1. **No new facts.** An explanation may only restate what this lesson, an earlier lesson, or the glossary (`assets/js/glossary-data.js`) already says. In your notes, give the place you took it from. If an entry would need a new fact, skip it and list it under "Needs a source".
2. **Safety sentences stay exactly as they are.** That covers enabling devices, speeds, stops, guarding, lockout/tagout, risk assessment, safety distances, and standards' requirements. List those entries under "Safety: for Opus" instead.
3. Never move, remove or add a `<sup>` citation, and never change the words a citation supports. Code blocks (`<pre>`), tables of numbers, quotes and formulas stay byte-for-byte.
4. Do not edit `assets/`, `docs/sources.json`, the quiz files, or any page not listed above. Do not run shell commands: they are blocked in this mode.
5. Nothing gets shorter.

## Output
Write `docs/handoff/step-85/jargon-rest-notes.md` with one line per change: the lesson, the first words of the passage, the old words and the new words, and the source of the explanation. Then add the lists "Skipped (already fixed)", "Needs a source" and "Safety: for Opus". Finish with a summary of at most 10 lines.
