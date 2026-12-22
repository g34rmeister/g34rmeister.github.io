# Step 100, ticket Q: quiz answer audit (research only, for agy)

Each lesson has self-check quiz questions. The rule is: **the correct answer must be stated in the lesson the question points to**, and no other choice may also be correct by the lesson's text. Your job is to check that, question by question. You change no lesson and no quiz file.

## Input
- `docs/handoff/step-100/quiz-questions.json`: every question with `id` (chapter.index), `lesson`, `question`, `choices`, `answer` (0-based index of the correct choice) and `explanation`.
- `docs/handoff/step-100/text/<lesson>.txt`: the lesson as plain text. Each line starts with the HTML line number. Read the text file for the question's `lesson`.

You only handle the chapters named in your run instructions.

## For each question decide one verdict
- `ok`: the lesson states the correct answer, and no other choice is also right by the lesson.
- `unsupported`: the lesson does not state the correct answer (the fact is missing, or only the explanation says it).
- `wrong`: the lesson says something different from the marked answer, or the marked answer is false.
- `ambiguous`: by the lesson's text, another choice is also right, or the question can be read two ways.
- `explanation`: the answer is fine but the `explanation` says something the lesson does not say or contradicts it.

## Evidence rules
- `quote`: copy the supporting lesson sentence **verbatim** from the text file (without the line-number prefix), at most 50 words. A script searches the text file for it, so do not paraphrase, fix typos or join sentences from different lines.
- `line`: the HTML line number shown at the start of that text line.
- For anything other than `ok`, `note` says in one or two plain sentences what is wrong and what fix you suggest (for example a better distractor, or the lesson sentence to point to).
- Use only the lesson text. Do not use your own knowledge to decide what is true, except to flag `wrong` when the lesson and the marked answer disagree.

## Output
Write only the file named in your run instructions: a JSON list, one object per question, in id order:
```json
{"id": "5.3", "verdict": "ok", "line": 412, "quote": "verbatim lesson sentence", "note": ""}
```
End with a summary of at most 8 lines: counts per verdict and the most important problems. Do not run shell commands. Do not edit any other file.
