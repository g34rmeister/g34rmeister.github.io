# Step 84 ticket: apply the "PARTLY" fixes in the Nav2 citation report (for agy)

`docs/handoff/step-83/nav2-cites.md` lists, for robotics-10-3.html, robotics-10-4.html and robotics-10-5.html, sentences that their cited source supports only partly. Each entry gives `file:LINE`, the reference, the words the source does not support, and a suggested fix, which is usually a verbatim quote from a better source plus the smallest wording change. Step 83 already fixed every NOT SUPPORTED entry, so skip those; line numbers have moved, so find each sentence by its words.

## Task
For each PARTLY entry under the three lessons, apply the suggested fix to the lesson page:
- **Narrow:** remove or reword the unsupported words so the sentence says only what the quoted source says.
- **Re-cite:** where the fix names a better source the lesson already cites, point the `<sup>` at that reference.
- **New source:** where the fix names a source the lesson does not cite yet, add it to the References list as a new `<li id="ref-9N">` (use 90-99, unused numbers), copying the style of the existing Nav2 entries, and cite it with `<sup><a href="#ref-9N">[9N]</a></sup>`. Use exactly the URL the report gives; build it from the abbreviation list at the top of the report: github.com/ros-navigation/docs.nav2.org/blob/rolling/docs/... for docs pages, github.com/ros-navigation/navigation2/blob/lyrical/... for code.

## Rules
1. No new facts. Use only words that are in the report's quotes or already in the lesson. Never add a number, name or claim from your own knowledge.
2. If an entry has no fix, or the fix says "no source found", narrow the sentence to what the cited source does say. If that would empty the sentence, leave it and list it under "Not done".
3. One citation per `<sup>`, in the form `<sup><a href="#ref-N">[N]</a></sup>`. Do not group several in one `<sup>`.
4. Code blocks (`<pre>`) stay byte-for-byte, except where the report says a parameter name is outdated. That has already been done for `desired_linear_vel`.
5. Do not edit any other file. Do not touch `docs/sources.json`. Do not run shell commands: they are blocked in this mode.
6. Keep the beginner-friendly tone. Do not shorten explanations beyond removing the unsupported words.

## Output
Write `docs/handoff/step-84/nav2-partly-notes.md` with one entry per change:
- the lesson and the first words of the sentence;
- the old words and the new words;
- the reference used and the report quote that supports it.

Add a "Not done" list with reasons. Finish with a summary of at most 10 lines.
