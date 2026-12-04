# Step 95: draft a new lesson from checked evidence (for agy)

Gerald approved two new lessons on 2026-12-03: **4.11 Robot Learning with LeRobot** and **2.9 Palletizing**. Each run of this ticket drafts ONE of them (the prompt says which). Read `CLAUDE.md` first, then the style rules in `docs/handoff/step-69.md` (the "Rules" list: plain first, standards in plain words, "For the curious" boxes, short sentences, acronyms expanded on first use).

## Files you may touch (nothing else)
- The lesson page: `robotics-4-11.html` or `robotics-2-9.html`. It already exists as an empty shell (`scripts/new_lesson.py` made it). Fill only the `<article class="robotics-article-body">`. Do not touch the head, navbar, footer, scripts or `?v=` hashes.
- A sidecar: `docs/handoff/step-95/4-11-data.json` or `docs/handoff/step-95/2-9-data.json` (format below). Do NOT edit `assets/js/course-data.js`, `glossary-data.js` or the quiz files: Claude merges the sidecar.

## Closed world (the most important rule)
Your only source of facts is the evidence file: `research_notes/new-lessons/4-11-lerobot-evidence.md` or `research_notes/new-lessons/2-9-palletizing-evidence.md`. Every fact, number, name, date and command in the lesson must come from a `fetched` line in it.
- Lines under "Single-source numbers" may be used only with attribution in the sentence ("the ACT paper reports ...").
- Anything under "Could not verify" must NOT be stated as fact. Leave it out, or write around it.
- If the lesson needs a fact the evidence lacks, write an HTML comment `<!-- TODO-VERIFY: what is missing -->` where it would go. Never guess.
- Code or command blocks: only text that appears word for word in the evidence. Do not invent commands, flags or file names.
- You may link to other lessons of this course for background (for example lesson 5.5 on AI and safety, lesson 4.8 on MoveIt 2, lesson 2.5 on end-of-arm tooling, lesson 5.4 on cell safety) with a plain `<a href="robotics-5-5.html">lesson 5.5</a>`; that needs no citation and is how the lesson should handle safety where the evidence is silent.

## Citations
- Cite inline exactly like the other lessons: `<sup><a href="#ref-N">[N]</a></sup>` after the sentence the source supports, pointing to `<li id="ref-N">` in the References list. One reference per source URL; several facts from one URL share its number.
- Reference entries follow the style of `robotics-4-10.html`: author or organisation, title in quotes, site or venue, year if the evidence gives one, "accessed December 3, 2026.", then the link with the URL as the link text. Only URLs from `fetched` lines.
- Do not worry about the numbering order: Claude runs `scripts/renumber_refs.py`.

## Lesson shape (copy the markup patterns of `robotics-4-10.html`: section headings, callouts, figures-free is fine)
- An "In this lesson you will" callout (3-4 plain objectives, same as in the sidecar).
- 7-9 sections, each `<h2 class="article-section-title">NN. Heading</h2>`, headings that say what the reader gets. Every section opens with 2-4 sentences in everyday words and a concrete example, before any jargon. Detail (paper numbers, version notes, standard names) goes in `<details class="deeper"><summary>For the curious: ...</summary>...</details>` at the end of the section.
- A "Try it" callout (`<div class="article-callout">` with header `<i class="fas fa-hand-pointer"></i> Try it`, as in other lessons) with 2-3 tasks a learner can do; at least one must need no hardware.
- "Check your understanding" section with 3 questions (copy the markup from 4-10).
- "References" section last.
- Length: at least 2,500 words of article text (no maximum; depth is welcome). Newcomers are the audience.

## Per lesson
**4.11 Robot Learning with LeRobot** (evidence `4-11-lerobot-evidence.md`). Suggested flow: teaching a robot by showing it (learning from demonstration, compared with the waypoint and MoveIt 2 programming the learner already knows) · what LeRobot is · the low-cost open arms (SO-101, Koch) and leader/follower teleoperation · recording demonstrations and the LeRobotDataset on the Hugging Face Hub · the policies (ACT, Diffusion Policy, pi0, SmolVLA) in plain words · the loop from the docs: calibrate, record, train, evaluate · limits: how many demonstrations, what happens when the scene changes, and why safety stays outside the learned policy (link lesson 5.5; the evidence has no safety source) · LeRobot and ROS 2. No prices (they are under Could not verify).

**2.9 Palletizing** (evidence `2-9-palletizing-evidence.md`). Suggested flow: what palletizing and depalletizing are and where they happen · pallets and their sizes · stacking patterns and why interlocking holds a load together · robots built for palletizing and why four axes are enough · grippers for cases, bags and layers (link lesson 2.5) · how a pallet program is laid out (pallet frame, pattern of rows, columns and layers, approach and retreat, counting layers), with a small worked example whose numbers come from the evidence (Claude writes the check script) · keeping people safe at the pallet exchange (link lesson 5.4) · open-source tools.

## Sidecar format (JSON)
```json
{
  "objectives": ["3-4 plain objectives, same as the callout"],
  "keyTerms": ["6-10 terms used in the lesson"],
  "keyPoints": ["4-6 one-sentence takeaways"],
  "glossary": {"term": "Definition in one or two plain sentences, from the evidence."},
  "quiz": [{"q": "Question", "options": ["A", "B", "C", "D"], "answer": 0, "why": "One sentence, from the lesson."}]
}
```
Give glossary definitions only for key terms not already in `assets/js/glossary-data.js` (check it). Give 4-6 quiz questions in the style of `assets/js/quiz/ch4.js` (or `ch2.js`); answers must be stated in the lesson; wrong options plausible, similar length to the right one.

## Known mistakes from earlier runs (do not repeat)
Invented vendor documents or URLs; URL-less references; facts from general knowledge instead of the evidence; rounding or "improving" numbers; dropping qualifiers ("about", "up to"); text that contradicts the lesson's own earlier wording; editing files outside the list.

Finish with a summary of at most 10 lines: files changed, word count, number of references, every TODO-VERIFY you left, anything unsure. Do not paste file contents.
