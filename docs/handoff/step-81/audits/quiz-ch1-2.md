# Quiz audit: ch1.js and ch2.js (read-only; leads for Opus to re-check)

Summary: 72 questions (ch1 32, ch2 40). No question has a wrong marked answer, and no two choices are both correct. I found 0 wrong answers, 2 answer-not-in-lesson problems, 2 explanation-adds-fact problems, and a set of wording and giveaway issues. Safety questions (speeds, enabling device, light-curtain distance, safety vs error handling) all match their lessons. I did not touch any safety wording.

Line numbers below are of the quiz .js files. Lesson text was read via `scripts/lesson_text.py` (line = HTML line).

---

## Chapter 1 (assets/js/quiz/ch1.js)

Answer index counts: 0 = 3, 1 = 17, 2 = 10, 3 = 2 (of 32). Index 1 is correct in 53% of questions.
Correct choice is the single longest choice in 16 of 32. In 10 of those it is at least 1.5x the second-longest (ch1.js lines 14, 15, 16, 20, 21, 30, 35, 38, 39, 41).

### Problems (most serious first)

1. `ch1.js:37` · lesson 1-6 · "A datasheet lists "±0.03 mm (ISO 9283)" for a robot. What does this figure describe?" · Wording and term mismatch (low). The lesson never uses "absolute accuracy"; it names the two ISO 9283 terms "Pose accuracy (AP)" and "Pose repeatability (RP)". Choice 0 says "Absolute accuracy". The answer (index 1) is still right.
   - Evidence: `robotics-1-6.html:370` "Pose accuracy (AP): command the robot to the same pose many times and average where it actually goes."; `robotics-1-6.html:374` "Datasheets like the three in section 05 quote repeatability, not accuracy."
   - Also the explanation says accuracy "is usually worse and can be improved by calibration". The lesson says (1-6:374) "industrial robots are highly repeatable but not accurate" and "their accuracy can be improved through calibration". "Usually worse" is a fair paraphrase, so this is optional.
   - Suggested choice 0: `"Pose accuracy: how close the robot gets to the commanded position"`. Suggested explanation: `"Datasheets quote pose repeatability. Pose accuracy is usually worse and can be improved by calibration."`

2. `ch1.js:41` · lesson 1-7 · "How should signals such as "E-stop OK" and "guard door closed" reach the robot?" · Giveaway (answer 104 chars vs 51 for the next longest; only choice naming real protocols). Correctness is fine: `robotics-1-7.html:391` "either hard-wired from a safety PLC or safety relays, or sent over a safety protocol such as CIP Safety or PROFIsafe". Suggest shortening choice 1 to `"Hard-wired from a safety PLC or safety relays, or over a safety protocol"` (keep the exact safety content; do not soften) and lengthening the others a little. Same pattern, lower priority: line 39 (114 vs 51 chars), line 35 (81 vs 53), line 38 (28 vs 15), line 14 (65 vs 29), line 15 (97 vs 35), line 16 (68 vs 33), line 20 (36 vs 18), line 21 (63 vs 41), line 30 (64 vs 39).

3. `ch1.js:35` · lesson 1-5 · "What did the rescue robots at the World Trade Center find in 2001?" · Distractor 1 "Nothing at all, because they never entered the rubble" is implausible, and the answer is the longest. Correct per `robotics-1-5.html:451` "They found no survivors, though they did find several sets of human remains. Rescuers missed some of these during the live feed and spotted them only later on the recorded video." The explanation matches. Wording only.

4. `ch1.js:12-13, 24` · minor distractor quality: line 13 "None of them"; line 24 "All of them". No fix needed unless you want fewer throwaway options.

5. Side finding, not a quiz line: `robotics-1-5.html:520` "China has about 2 million industrial robots and a density of 166. Korea has a density of 1,220." The table on the same page (1-5:282, 1-5:289) says Korea 1,066 and China 193. The exercise text is stale and contradicts the quiz explanation at ch1.js:33. Not a quiz bug but it conflicts with it.

### Checked, no problem (ch1.js)
Lines 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 36, 38, 40, 42, 43, 44.
(Lines 14-16, 20, 21, 30, 35, 38, 39, 41 have only the length-giveaway note above, no content problem. Line 37 has the term note.)
Safety lines verified exact: 28 (OSHA "10 inches per second (250 mm/second) or less", `robotics-1-4.html:254`), 42 (light curtain distance, `robotics-1-7.html:320, 330`), 41 (above).

---

## Chapter 2 (assets/js/quiz/ch2.js)

Answer index counts: 0 = 4, 1 = 23, 2 = 9, 3 = 4 (of 40). Index 1 is correct in 57.5% of questions.
Correct choice is the single longest choice in 27 of 40. In 20 of those it is at least 1.5x the second-longest (lines 12, 14, 17, 18, 19, 21, 23, 27, 29, 33, 34, 37, 40, 41, 42, 43, 44, 45, 49, 51). A guesser who always picks the longest choice scores about 67%.

### Problems (most serious first)

1. `ch2.js:12` · lesson 2-1 · "Lead-through programming, where you guide the arm by hand, is the main method for which robots?" · Answer not in lesson as stated. The lesson never says lead-through is the "main" or "primary" method for cobots. The explanation repeats "primary online programming method for cobots".
   - Evidence: `robotics-2-1.html:298` "On a cobot, you can often skip the joystick and simply grab the arm with your hands."; `robotics-2-1.html:314` "Lead-through programming lowers setup time for simple pick-and-place, machine tending, and palletizing."; `robotics-2-1.html:252` says the pendant jog-and-record method "is the most common, with over 90 per cent of industrial robots programmed this way". That reads against "primary".
   - Suggested question: `"Lead-through programming, where you guide the arm by hand, is mainly used on which robots?"` Keep choice 1. Suggested explanation: `"On a cobot you can grab the arm and pull it through each point. Cobots sense your push with joint torque sensors or a wrist force/torque sensor."` Both facts are at 2-1:298 and 2-1:310-311.

2. `ch2.js:13` · lesson 2-1 · "In manual reduced-speed (teach) mode, what is the usual maximum speed of the tool center point?" · Explanation adds a fact (safety). The explanation says OSHA guidance "and ANSI/RIA R15.06 ... limits teach-mode speed to 250 mm/s". The lesson only says R15.06 is the US adoption of ISO 10218; it gives no speed for R15.06.
   - Evidence: `robotics-2-1.html:275` "OSHA ... states that robot speeds during programming sessions are below 250 mm/s (10 inches per second). ABB's manual states that in manual reduced speed mode the movement is limited to 250 mm/s."; `robotics-2-1.html:279` "ANSI/RIA R15.06-2012 is the national adoption of the 2011 edition of ISO 10218." (no speed).
   - Wording difference to check: 2-1:275 says OSHA "below 250 mm/s", while `robotics-1-4.html:254` quotes OSHA as "10 inches per second (250 mm/second) or less". Opus should check the OSHA source and make both lessons agree. The answer 250 mm/s is right either way.
   - Suggested explanation (exact figures kept): `"OSHA guidance puts programming speeds at 250 mm/s (10 inches per second) and ABB's manual limits manual reduced speed mode to 250 mm/s, so the programmer has time to release the enabling device or press the emergency stop."` Opus: adjust "at" vs "below" after checking the source.

3. `ch2.js:19` · lesson 2-2 · "What is the primary benefit of virtual commissioning in an environment like RobotStudio or Process Simulate?" · Unexplained term. "Process Simulate" appears nowhere in the lessons (searched `robotics-*.html` for "process simulate": 0 hits). A newcomer meets an unknown product name. Suggested question: `"What is the primary benefit of virtual commissioning in a simulator like ABB RobotStudio?"`
   - Correctness is fine: `robotics-2-2.html:335` "controls engineers can test PLC logic, safety interlocks, and handshakes ... before hardware is powered on".
   - Explanation says commissioning connects "through communication links such as OPC". The lesson only says the paper "discusses coupling simulation models to control software through the open platform communications (OPC) protocol" (2-2:339). It is not wrong, but OPC is never explained for a newcomer. Suggested explanation: `"Virtual commissioning connects a PLC to the simulated cell, so you can test signals and interlocks before any hardware is powered on."` (2-2:259 caption, 2-2:335).

4. `ch2.js:17` · lesson 2-2 · "Why can RobotStudio programs move to a real ABB robot with little adjustment?" · Typo in explanation: "runs on the the physical ABB robot controllers". Fix: `"... runs on the physical ABB robot controllers."` Also "with little adjustment" slightly overstates: 2-2:256 says "the real cell is calibrated" after copying. Optional suggestion: `"Why can a program tested in RobotStudio be copied to a real ABB controller?"`

5. `ch2.js:22` · lesson 2-3 · "In URScript, which command moves the tool center point in a straight line?" · Unexplained distractor. `force_mode` is never explained in lesson 2-3 (searched 2-3 text: 0 hits). Minor. Suggest swapping `force_mode` for `movep` or `movec` (both explained at 2-3:397 and the 2-3 table). Answer movel is right (2-3:396). The explanation says "Cartesian space" while 2-3:396 says "tool space"; 1-6:538 says "Cartesian space". Fine, no change needed.

6. `ch2.js:36` · lesson 2-5 · "In a robot-to-PLC handshake, why must a request signal stay on until the receiving controller acknowledges it?" · Term not explained. "scan cycle" (choice 0 and explanation) is not explained in 2-5. The lesson says only "so a slow scan cannot miss it" (`robotics-2-5.html:645`). Suggest rewording the choice to `"So a slow controller, which checks its inputs only now and then, does not miss the request"`. The answer is right.

7. Wording, implausible distractors that make the answer obvious (low):
   - `ch2.js:24` (2-3 KRL) · "Everything must be stored inside a single binary spreadsheet", "It only accepts uncompiled Python scripts", "Programs are compiled into raw Arduino C++ sketches". Answer is the only plausible option. Suggest realistic distractors using lesson content, such as `"It uses one .mod file for logic and one .sys file for data"` (RAPID's files, 2-3:253) or `"It stores positions in the program and has no separate data file"`.
   - `ch2.js:40` (2-6 TCP) · "By typing CAD dimensions into a Docker environment variable" is implausible.
   - `ch2.js:30` (2-4 OS) · "ABB RobotWare", "FreeRTOS only" are throwaways. Fine as is, but the answer is obvious.
   - `ch2.js:41` (2-6 blend) · "fixed at 50 mm whenever a fixture plane is used", "must equal the payload mass in kilograms" are nonsense options.
   - `ch2.js:24`, `ch2.js:35` (2-5 payload; "voltage drops automatically from 24 V to 12 V") are similar.

8. Length giveaway on the correct choice (see stats): lines 14 (149 vs 65 chars), 19 (115 vs 65), 29 (128 vs 62), 40 (127 vs 65), 43 (137 vs 73), 44 (132 vs 58), 45 (103 vs 57), 51 (108 vs 63), 42 (95 vs 51), 41 (94 vs 54), 23 (100 vs 51), 18 (96 vs 46). Suggested fix for each: shorten the answer to match the others, or lengthen the distractors with plausible detail. I did not write per-line replacements since content is correct. Example for line 14: choice 1 `"The real cell never matches the CAD model: parts warp, fixtures sit off their CAD spots, the robot does not move exactly as modeled"` (2-1:339) with distractors lengthened to a similar size.

9. `ch2.js:44` · lesson 2-7 · explanation adds a nuance: "URScript has no try/catch." This is in the lesson (`robotics-2-7.html:551`) but the lesson flags the source as low quality ("treat this as a working assumption, not a documented rule"). Choice 3 "URScript's try/catch makes this a certified safety stop" is wrong either way. Suggest reword the explanation's last sentence to: `"The lesson treats URScript having no try/catch as a working assumption."` Or drop it. The safety content of the explanation matches `robotics-2-7.html:595`.

### Checked, no problem (ch2.js)
Content-correct, with only the length/wording notes above where listed: lines 13 (see item 2), 14, 15, 16, 18, 20, 21, 23, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 37, 38, 39, 40, 41, 42, 43, 45, 46, 47, 48, 49, 50, 51.
Fully clean (no note at all): 15, 16, 20, 25, 26, 28, 31, 32, 33, 38, 39, 46, 47, 48, 50.
Safety lines verified exact: 15 (enabling device: `robotics-2-1.html:272` "it also stops if you squeeze it all the way in a moment of panic"), 13 (250 mm/s, see item 2), 44 (popup/halt is not a safety function, `robotics-2-7.html:595`).
Verified computations: line 48 (223.660, 145.000, 30 deg) matches `robotics-2-8.html:412`; line 39 RelTool vs Offs matches `robotics-2-6.html:336, 440`; line 42 RETRY behavior matches `robotics-2-7.html:503`; line 43 VAR/PERS matches `robotics-2-7.html:301-302, 635`; line 41 blend radius matches `robotics-2-6.html:369`; line 49 OpenCV quote matches `robotics-2-8.html:355`.
