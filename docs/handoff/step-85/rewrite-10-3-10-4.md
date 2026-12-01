# Step 85 ticket B: beginner-first rewrite of 10.3 and 10.4 (for agy)

Steps 83 and 84 checked every cited sentence in `robotics-10-3.html` and `robotics-10-4.html` against its source, so their facts are now settled. What they lack is the beginner-first pass the rest of the course had. The audit `docs/handoff/step-81/audits/jargon-ch9-11.md` lists the problems:
- about 40 undefined terms in 10.3, such as holonomic, non-holonomic, SE(2), A*, softmax, critic, lookahead and cusp;
- dense parameter talk;
- in 10.4: ticks, blackboard, ReactiveSequence and ReactiveFallback, preempt, and the lifecycle states.

## Task
Rewrite the prose of both lessons following `docs/handoff/step-69.md` (Rules 1-13):
- open each section in plain words with a concrete example from the lesson, such as the warehouse robot or the delivery trip;
- explain each term in everyday words at its first use;
- move parameter-level detail (YAML keys, default values, plugin class names, library internals) into `<details class="deeper"><summary>For the curious: ...</summary>...</details>` boxes at the end of the same section, keeping it all;
- split long sentences.

## Hard rules
1. **Every fact stays attached to its citation.** A sentence that carries `<sup>` may be reworded or split, but the cited claim must keep the same meaning and the same `<sup>` right after it. Do not drop any `<sup>`, and do not add new ones. If you move a cited sentence into a details box, move its `<sup>` with it.
2. **No new facts.** Explanations of terms may use only what the lesson or the glossary already says, or what the source quotes in `docs/handoff/step-83/nav2-cites.md` say. If a term needs more than that, explain it only as far as those allow.
3. Code blocks (`<pre>`), YAML, tables of values, formulas and parameter names stay byte-for-byte. Explain them in the prose around them.
4. Keep the `<h1>`, the section headings and their numbers, every `id`, the figures and the widgets. You may reword a heading's text, keeping its number.
5. Nothing gets shorter: each lesson must end up at least as long as it is now.
6. Edit only `robotics-10-3.html` and `robotics-10-4.html`. Do not run shell commands: they are blocked in this mode.

## Output
Write `docs/handoff/step-85/rewrite-notes.md`. For each section, list the terms you explained (with the place each explanation came from) and what moved into details boxes. Finish with a summary of at most 10 lines.
