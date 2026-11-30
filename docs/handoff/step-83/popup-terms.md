# Step 83 ticket: make each key term appear once where its glossary popup can attach (for agy)

Glossary popups (assets/js/learning.js `glossaryPopups`) attach to the first match of a lesson's key term. The match must be a whole word (plural "s"/"es" allowed; hyphen and space count as the same). It must sit inside a normal paragraph `<p>` or list item `<li>` of the lesson article. It cannot be in a heading, link, table, figure, code block, callout box (`.article-callout`), the objectives box, a widget, or a reference. The terms below never match in their lesson, so learners never get the popup.

## Task
For each lesson and term in the list, edit `robotics-<lesson>.html` so the exact term (as written in the list, or its plural) appears once in such a paragraph or list item. Put it at or near the place where the lesson first explains the idea. Change as few words as possible, for example:
- "the teleoperated da Vinci system" becomes "the teleoperated (remotely controlled, or teleoperation) da Vinci system";
- "a cascade of nested loops" becomes "a cascade of nested loops (cascaded control)";
- "biomechanical limits" becomes "biomechanical limits (biomechanical thresholds)".

For a term with a bracket, such as "linear interpolation (MoveL)", the part before the bracket is enough ("linear interpolation").

## Rules
1. No new facts. Only name what the sentence already describes. If the lesson never describes the idea at all, do not edit; list the term under "Not done" with the reason.
2. Do not touch safety sentences: enabling devices, speeds, stops, guarding, lockout, risk assessment wording, or standards' requirements. For those terms (for example "reduced teach speed" in 2-1 or "task-based risk assessment" in 5-4), list them under "Not done: safety"; Claude Opus will do them.
3. Do not edit robotics-10-3.html (another check is running on it), `assets/`, `docs/sources.json`, or any file other than the lesson pages named below.
4. Keep the markup style already used. Do not move or change any `<sup>` citation, and do not add new ones. Keep every sentence's meaning.
5. Do not shorten anything.

## Terms
- 1-3	Cartesian robot
- 1-5	teleoperation
- 1-6	linear interpolation (MoveL)
- 2-1	reduced teach speed
- 2-4	ROS driver | hardware abstraction layer
- 2-5	vacuum ejector | suction cup safety factor | PLC handshake
- 4-3	DDS discovery
- 4-4	colcon build
- 5-1	ISO 10218:2025 | EU Machinery Regulation | biomechanical threshold
- 5-2	algorithmic bias
- 5-3	IFR World Robotics
- 5-4	task-based risk assessment
- 5-5	vision-language-action model
- 6-1	LiPo battery | common ground
- 6-2	carrier frequency | servo pulse timing | acoustic whine | flyback protection
- 6-3	quadrature decoding
- 6-4	cascaded control
- 6-5	gyroscope drift | sensor fusion
- 6-6	non-systematic error
- 6-7	IEC 61131-3 SFC
- 6-9	quintic time scaling
- 6-10	numerical inverse kinematics
- 7-4	PassThrough filter | VoxelGrid filter
- 7-5	barrel distortion | pincushion distortion
- 8-2	implicit messaging
- 8-6	IEEE 802.1AS
- 10-2	robot footprint
- 11-2	generator stage | connector stage | attached object
- 11-4	cell monitor

## Output
Write `docs/handoff/step-83/popup-terms-notes.md`. List one line per term: the lesson and HTML line, the old phrase, and the new phrase. Then add a "Not done" list with the reasons. Finish with a summary of at most 10 lines: files changed, terms done, terms not done. Do not paste file contents.
