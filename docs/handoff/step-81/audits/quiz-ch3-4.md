# Quiz audit: ch3.js and ch4.js (30 + 52 questions)

Method: every question read against its lesson text (`lesson_text.py`, HTML line numbers; checked 2026-11-30 state). No wrong answers and no second-correct choices were found in either chapter. All safety-related questions (4-9 safety/protective stop, 4-9 streaming vs forwarding, DCO/licence questions) match the lessons exactly; none need changing. Findings are mostly explanation facts the lesson lacks, one reason not in the lesson, and wording.

## Chapter 3 (ch3.js, 30 questions)

Answer index counts: 0 = 5, 1 = 11, 2 = 8, 3 = 6. Index 1 is over-used (37%); index 0 under-used.
Correct choice is the single longest choice in 22 of 30 questions (lines 15,16,18,20,21,22,23,24,25,26,28,30,32,33,34,35,36,37,38,39,40,41); in 11 of them it is at least 1.5x the second-longest (15,20,21,22,23,28,32,33,34,35,40). Weak distractors that nobody would pick (e.g. 22 "A README is legally required by copyright law", 26 "encrypted binary files", 34 "There is no difference").

### Problems (most serious first)

1. **Explanation adds/misstates a fact** · `assets/js/quiz/ch3.js:29` · 3-5 · "Under Nav2's repository LICENSE file, what rule applies to contributions made..."
   - Explanation says: "The repository LICENSE file specifies that portions are available under Apache-2.0 or BSD-3-Clause". The lesson lists four options including LGPL-2.1-or-later, so "Apache-2.0 or BSD-3-Clause" is incomplete and reads as the full list.
   - Evidence: `robotics-3-5.html:276` "different parts of Nav2 are shared under different licenses: LGPL-2.1-or-later, Apache-2.0, BSD-3-Clause, or Apache-2.0 and BSD-3-Clause together." and `:279` "Contributions to existing files should be made under the license of that file."
   - Answer (index 0) is correct.
   - Replace explanation: "The repository LICENSE file says portions of Nav2 are available under LGPL-2.1-or-later, Apache-2.0, BSD-3-Clause, or Apache-2.0 and BSD-3-Clause together, and that contributions to existing files should be made under the license of that file."

2. **Wording / distractors not from the lesson** · `ch3.js:30` · 3-5 · "How can a developer automatically attach the required Developer Certificate of Origin..."
   - Distractors "the project lead on About and Contact", "a digital certificate to the working group calendar", "discussion thread on the Community Slack" are odd. "About and Contact" appears nowhere in 3-5; the calendar and Slack are in `robotics-3-5.html:293` but are about meetings and chat. Answer is also the longest (about 2x).
   - Answer is correct per `robotics-3-5.html:285` "Running git commit -s -m "..." adds this sign-off line automatically".
   - Suggested choices: 0 "By asking a maintainer to add it after you open the pull request"; 1 "By uploading a signed certificate file with your pull request"; 2 "By posting your name in the Community Slack"; 3 "By running git commit -s, which adds the Signed-off-by line". Keep `answer: 3`.

3. **Wording** · `ch3.js:13` · 3-1 · "Which license is typically required in the LICENSE file of every ROS 2 package?"
   - "typically required" is muddled: the LICENSE file is required; Apache 2.0 is the typical licence. Lesson: `robotics-3-1.html:289` "Every ROS 2 package must have a LICENSE file, typically the Apache 2.0 license unless an existing permissive license is in place."
   - Suggested question: "Which license do ROS 2 packages typically use in their LICENSE file?" (choices and answer unchanged).

4. **Term not explained** · `ch3.js:23` · 3-1 · "In a ROS 2 package README, why is a clear declaration of the public API important?"
   - Choices use "ROS build farm" and "DDS topics" (distractors). 3-1 never explains either (build farm is explained in 3-3, DDS in 4-1/4-2), and the answer text "functions, topics, or services" uses ROS words that 3-1 uses without defining (`robotics-3-1.html:320`). Low severity because distractors only.
   - Suggested choice 1: "It automatically publishes the package on the project website"; choice 3: "It encrypts the package files". Suggested answer text: "It tells developers which interfaces, such as functions or services, will stay stable across versions".

5. **Answer gives itself away by length** · `ch3.js:21` · 3-4 · "You want to suggest a new source but have never used scripts/sources.py..."
   - Correct choice is about 3x the others. Evidence for content: `robotics-3-4.html:372` "You can open an issue or pull request with your suggested source URL. Maintainers will check the claims, run the script, and update docs/sources.json for you."
   - Suggested choice 1: "Open an issue or pull request with the source URL and let the maintainers check it". Lengthen the others slightly: 0 "You cannot contribute until you have learned the script"; 2 "Edit sitemap.xml by hand to list the source"; 3 "Add the claim to a lesson without a citation".

6. **Explanation wording** · `ch3.js:28` · 3-5 · "What is the role of a costmap in Nav2's environmental representation?"
   - Explanation "a regular 2D grid of cells containing costs from unknown, free, occupied, or inflated cost" is garbled. Lesson `robotics-3-5.html:239`: "a regular two-dimensional cell grid. Each cell holds a value that marks unknown, free, occupied, or inflated obstacle regions."
   - Replace explanation: "In Nav2, a costmap is a regular two-dimensional grid of cells. Each cell holds a value that marks an unknown, free, occupied, or inflated obstacle region. Planners search this grid to compute a global plan, and controllers sample it to compute local control efforts."

7. **Double-barrelled question (minor)** · `ch3.js:36` · 3-3 · "How often do new ROS 2 releases come out, and how long is a non-LTS release supported?"
   - Content is correct (`robotics-3-3.html:256` "every 12 months"; `:260` "supported for only 1.5 years"), but tests two facts at once and the "supported 1.5 years" fact sits in a "For the curious" box. Optional: split, or keep. No change required.

### Checked, no problem
ch3.js:12 ch3.js:14 ch3.js:15 ch3.js:16 ch3.js:17 ch3.js:18 ch3.js:19 ch3.js:20 ch3.js:22 ch3.js:24 ch3.js:25 ch3.js:26 ch3.js:27 ch3.js:31 ch3.js:32 ch3.js:33 ch3.js:34 ch3.js:35 ch3.js:36 ch3.js:37 ch3.js:38 ch3.js:39 ch3.js:40 ch3.js:41
(Only the length/answer-position notes above apply to these.)

## Chapter 4 (ch4.js, 52 questions)

Answer index counts: 0 = 11, 1 = 24, 2 = 12, 3 = 5. Index 1 is the answer in 46% of questions; index 3 in only 10%. A test-wise learner can guess "B".
Correct choice is the single longest in 34 of 52 (lines 12,13,15,17,18,19,20,22,23,24,25,26,29,30,32,34,35,38,39,41,42,43,44,49,50,51,53,54,57,58,59,61,62,63); at least 1.5x the second-longest in 21 (12,17,22,23,24,25,26,29,30,32,34,38,42,44,49,50,51,58,61,62,63).
Suggestion: when editing, move some correct answers to index 3 and 0 and shorten the longest right answers.

### Problems (most serious first)

1. **Reason asked for is not in the lesson** · `assets/js/quiz/ch4.js:23` · 4-3 · "Why does the ROS 2 installation guide require configuring a UTF-8 locale..."
   - Marked answer: "ROS 2 tools expect a UTF-8 locale, and minimal systems such as Docker containers may default to a non-UTF-8 POSIX locale". Lesson only says to verify a UTF-8 locale and that minimal systems may start with POSIX; it never says why ROS 2 needs UTF-8 or that tools "expect" it.
   - Evidence: `robotics-4-3.html:268` "Make sure your system uses a locale that supports Unicode Transformation Format 8-bit (UTF-8). Minimal environments, such as Docker containers, may start with a bare-bones locale like Portable Operating System Interface (POSIX). The ROS developers test with the en_US.UTF-8 settings below, though any UTF-8 locale should work." Searched for "expect", "ASCII", "require" in the lesson: no statement of the reason.
   - Suggested replacement question: "Why does the Ubuntu install steps for ROS 2 start by checking the locale?"
     choices: 0 "Without UTF-8, robot motors will run in reverse"; 1 "Minimal systems such as Docker containers may start with a bare-bones POSIX locale, so you must make sure a UTF-8 locale is set"; 2 "DDS middleware only operates on computers located in the United States"; 3 "UTF-8 is required to connect to Wi-Fi networks". answer 1.
     explanation: "The install guide asks you to make sure your system uses a UTF-8 locale. Minimal environments, such as Docker containers, may start with a bare-bones POSIX locale. The ROS developers test with en_US.UTF-8, though any UTF-8 locale should work."

2. **Explanation adds facts the lesson lacks** · `ch4.js:33` · 4-5 · "Which tool records messages on chosen topics so you can replay them later..."
   - Explanation: "ros2 bag play republishes them with original timestamps". Lesson says nothing about timestamps in playback; it says playback does not match exactly because of timing.
   - Evidence: `robotics-4-5.html:330` "ros2 bag play publishes the recorded messages again, and the turtle follows the path you drove while recording. It will not match 100% exactly, because Turtlesim is sensitive to small changes in timing." Searched 4-5 for "original timestamps": not found. "serializes" also not used (only "serialization format" at :319).
   - Replace explanation: "ros2 bag record saves the messages published on the topics you choose to disk, and ros2 bag play publishes the recorded messages again."

3. **Explanation adds facts the lesson lacks** · `ch4.js:12` · 4-1 · "In ROS, what is a topic?"
   - Explanation: "Topics carry continuous, unidirectional data streams like sensor telemetry using the publish-subscribe pattern." "unidirectional" and "telemetry" do not appear in 4-1 (searched). Lesson: `robotics-4-1.html:291` "The documentation recommends them for continuous data streams such as sensor data and robot state. A topic is a named channel that nodes publish messages to and subscribe to."
   - Replace explanation: "A topic is a named channel. Nodes publish messages to it and subscribe to it (publish-subscribe), which suits continuous data streams such as sensor data and robot state."

4. **Overstated claim ("must") not in lesson** · `ch4.js:28` · 4-4 · "In a standard ROS 2 workspace (ros2_ws), where must developer source code packages be placed?"
   - Lesson calls it best practice, not a must. Evidence: `robotics-4-4.html:378` "src/ (source): Where you put your packages. Keeping packages in src is the documented best practice, and it is the only folder you edit by hand." Explanation repeats "must".
   - Replace question: "In a standard ROS 2 workspace (ros2_ws), where do you put your source code packages?" Replace explanation: "Packages go in the src/ directory, the documented best practice and the only folder you edit by hand. The build/, install/, and log/ directories are created by colcon."

5. **Explanation adds facts / answer slightly incomplete** · `ch4.js:19` · 4-2 · "How can an engineer switch the underlying middleware implementation in ROS 2..."
   - Explanation: "changing middleware simply requires setting the RMW_IMPLEMENTATION environment variable". Lesson also requires installing the matching RMW package first, and Zenoh uses a router. Answer (index 1) is still the only correct choice, so this is explanation/stem accuracy only.
   - Evidence: `robotics-4-2.html:282` "To switch middleware on your machine, install the matching RMW package and set the environment variable in your terminal"; `:279` Zenoh "uses a Zenoh router to help nodes find one another".
   - Replace choice 1: "By installing the matching RMW package and setting the RMW_IMPLEMENTATION environment variable". Replace explanation: "Because of the ROS Middleware (RMW) layer, you install the matching RMW package and set the RMW_IMPLEMENTATION environment variable in the terminal. The same application code then runs on the other middleware."

6. **Explanation adds facts the lesson lacks** · `ch4.js:29` · 4-4 · "In an rclpy Python node script, what is the primary role of calling rclpy.spin(node)?"
   - Explanation: "rclpy.spin() blocks the main thread, entering an event loop..." and choice 1 "It blocks execution". Lesson: `robotics-4-4.html:518` "rclpy.spin(node) keeps the node running so its callbacks are called until you stop it with Ctrl+C"; `:466` "Callbacks only start running once the node is "spun" by rclpy.spin". "Blocks" and "event loop" not stated (searched). Answer is still the only correct one.
   - Replace choice 1: "It keeps the node running so its callbacks (timers, subscriptions) are called until you stop it". Replace explanation: "rclpy.spin(node) keeps the node running so its callbacks are called, whenever a timer fires or a message arrives, until you stop it with Ctrl+C."

### Notes (no change needed, for the re-checker)
- ch4.js:13, :16, :18, :20, :21 match 4-1/4-2 text and tables exactly (e.g. `robotics-4-1.html:419` "between 0 and 101 inclusive"; `robotics-4-2.html:337` "Offered QoS ≥ Requested QoS").
- ch4.js:39 and :52 (Lyrical version facts) match current lessons: `robotics-4-6.html:471` "On Lyrical, use from turtlesim_msgs.msg import Pose"; `robotics-4-9.html:363` "on Lyrical you send them to /joint_trajectory_controller/follow_joint_trajectory".
- ch4.js:47 matches `robotics-4-8.html:316,322` (use_mock_hardware; rename in #739).
- ch4.js:54 (protective stop) matches `robotics-4-9.html:530` "ROS 2 is not the robot's safety system. The certified safety functions ... live in the vendor's controller and keep working whatever the PC sends." Keep exactly as is.
- ch4.js:56 explanation omits "the cell must be validated" from `robotics-4-9.html:561`; harmless.
- ch4.js:51 explanation "contact forces" vs lesson "timing, contact, and I/O" (`robotics-4-8.html:319`); harmless.
- ch4.js:20 uses "RViz" in 4-2; RViz is first explained in 2-4/4-5, 4-2 only names it. Acceptable.

### Checked, no problem
ch4.js:13 ch4.js:14 ch4.js:15 ch4.js:16 ch4.js:17 ch4.js:18 ch4.js:20 ch4.js:21 ch4.js:22 ch4.js:24 ch4.js:25 ch4.js:26 ch4.js:27 ch4.js:30 ch4.js:31 ch4.js:32 ch4.js:34 ch4.js:35 ch4.js:36 ch4.js:37 ch4.js:38 ch4.js:39 ch4.js:40 ch4.js:41 ch4.js:42 ch4.js:43 ch4.js:44 ch4.js:45 ch4.js:46 ch4.js:47 ch4.js:48 ch4.js:49 ch4.js:50 ch4.js:51 ch4.js:52 ch4.js:53 ch4.js:54 ch4.js:55 ch4.js:56 ch4.js:57 ch4.js:58 ch4.js:59 ch4.js:60 ch4.js:61 ch4.js:62 ch4.js:63
(Only the length/answer-position notes above apply to these.)
