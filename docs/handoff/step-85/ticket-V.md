# Step 85 ticket V: check the 10.3 and 10.4 rewrite for new facts (for agy, read-only)

Ticket B (`rewrite-10-3-10-4.md`) rewrote `robotics-10-3.html` and `robotics-10-4.html` in plain words. Its log is `rewrite-notes.md`, and `diff-V.txt` is the word diff (`[-old-]{+new+}`). All of these files are in `docs/handoff/step-85/`. **Do not edit any lesson.** Write only the report.

## Task
For every phrase the diff adds (`{+...+}`), decide which of these it is:
- **OK**: it restates something in the lesson's old text, the glossary (`assets/js/glossary-data.js`), lessons 10.1 or 10.2, or a quote in `docs/handoff/step-83/nav2-cites.md`;
- **NEW FACT**: its claim is in none of those places. Say what the claim is;
- **CHANGED**: it rewrites a cited sentence so that its meaning, a number or a qualifier differs from the old words;
- **MOVED-CITE**: a `<sup>` now sits after a sentence that does not carry the claim it used to support.

Also check that each source given in `rewrite-notes.md` really says what the note says it does.

## Output
Write `docs/handoff/step-85/verify-V.md`, listing only the items that are NEW FACT, CHANGED or MOVED-CITE. For each, give: lesson | section | the added words | the class | the evidence (the old words, or "not found in X, Y, Z"). End the report with the counts per class and a summary of at most 10 lines.

End your run with: a summary of at most 10 lines. Do not paste file contents.
