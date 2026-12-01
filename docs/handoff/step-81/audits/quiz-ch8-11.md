# Quiz audit: ch8-ch11 (98 questions: 26 + 24 + 29 + 19)

Method: every question checked against its lesson text (scripts/lesson_text.py output). Line numbers `chN.js:LINE` are the quiz-file lines; lesson quotes are `robotics-X-Y.html:LINE`.
Overall: no marked answer is wrong. 1 answer-vs-lesson conflict (10.24), 1 question whose reason is not in the lesson (11.21), several explanations that add facts, and a strong answer-length giveaway in ch10 and ch11.

## Distribution (answer index 0/1/2/3; correct choice is the longest, first-longest on ties)
| ch | 0 | 1 | 2 | 3 | total | correct = longest |
|----|---|---|---|---|-------|-------------------|
| 8  | 7 | 7 | 6 | 6 | 26 | 15 (58%) |
| 9  | 5 | 11 | 5 | 3 | 24 | 10 (42%) |
| 10 | 10 | 11 | 6 | 2 | 29 | 24 (83%) |
| 11 | 5 | 7 | 6 | 1 | 19 | 18 (95%) |
Index 3 is rare in ch9 (3), ch10 (2), ch11 (1); index 1 is over-used in ch9 and ch10.

---
# Chapter 8 (assets/js/quiz/ch8.js)

## Problems

### 1. Explanation generalises beyond the lesson (safety, Stop Category)
`assets/js/quiz/ch8.js:19` · 8-4 · "What action occurs when an emergency stop triggers a Stop Category 1 over PROFIsafe?"
- Answer (choice 3) is right and matches the lesson, but the lesson ties it to Universal Robots' PROFIsafe interface, and the explanation says "An emergency stop over PROFIsafe triggers a Stop Category 1" as a general rule. PROFIsafe itself does not fix the stop category; the robot's configuration does.
- Evidence: `robotics-8-4.html:362` "Each signal leads to one of the three stop categories explained in 5.4 (robotics-5-4.html):[4]" and `:365` "Emergency stop: Stop Category 1, a controlled stop that commands motion to stop and then removes power." (the list is under "Universal Robots' PROFIsafe guide", `:344`, `:373`). 5.4 (`robotics-5-4.html:432`): "Stop category 1: A controlled stop. Power stays on until the machine has stopped, and then it is removed."
- Suggested question: "In Universal Robots' PROFIsafe interface, an emergency stop leads to Stop Category 1. What does that stop do?"
- Suggested explanation: "In Universal Robots' PROFIsafe guide, an emergency stop is a Stop Category 1: a controlled stop that commands motion to stop and then removes power."
- Keep choices as they are (choice 0 correctly describes Stop Category 0, choice 1 Category 2). Do not soften.

### 2. Two plausible filter names; lesson itself uses both
`ch8.js:25` · 8-6 · "In Wireshark, which display filter protocol name provides fields such as Transaction Identifier..."
- Choice 0 "modbus" is also a real Wireshark filter name and the lesson uses it (`robotics-8-6.html:346` `mbtcp && modbus.func_code == 16`). The answer mbtcp is stated at `:318` ("the Modbus/TCP display filter protocol name is mbtcp, which defines fields including Transaction Identifier, Protocol Identifier, and Length"), so the question is answerable, but a learner who typed `modbus` in the lab would reasonably doubt it.
- Suggested replace choice 0 `"modbus"` with `"tcp"` (the lesson, `:312`, says unmapped traffic shows as plain TCP). Keep answer index 3.

### 3. Explanation adds "configuration"
`ch8.js:27` · 8-1 · "How do cyclic and acyclic communication differ on industrial networks?"
- Explanation says acyclic "transmits diagnostic and configuration data". Lesson text says only "diagnostic data" and gives a parameter change as an example.
- Evidence: `robotics-8-1.html:295` "Acyclic communication transmits diagnostic data on an as-needed basis rather than adhering to a fixed cyclic update schedule.[4] For example, you might upload an error log from a motor drive, change a controller parameter, or read temperature trends."
- Suggested explanation: "Cyclic communication transfers inputs and outputs at a defined update cycle time, whereas acyclic communication transmits diagnostic data on an as-needed basis, such as uploading a drive's error log or changing a controller parameter."
- Also wording: the correct choice is about 2x longer than the other three (answer giveaway). Suggest shortening choice 2 to "Cyclic communication transfers I/O at a fixed update time, while acyclic communication sends diagnostic data only when needed".

### 4. Unexplained jargon in a distractor, and the answer restates the question
`ch8.js:33` · 8-3 · "What type of EtherNet/IP messaging is supported on Universal Robots controllers?"
- Choice 0 "Unconnected message manager (UCMM) explicit routing only": UCMM appears nowhere in lessons 8-1..8-6 (searched "UCMM"). "Class 1" / "Class 3" are never defined in 8-2; 8-3 explains only Class 1 ("time-scheduled, cyclic transport", `robotics-8-3.html:221`), Class 3 only by name. The answer is the longest and repeats "without support for Class 3 explicit messaging".
- Suggested choices: ["Class 3 explicit messaging only", "Both Class 1 implicit and Class 3 explicit messaging", "Only plain Modbus TCP, with no EtherNet/IP", "Class 1 implicit I/O messaging only"], answer 3. (Choice 2: 8-3 `:221` shows Modbus is a separate protocol; if you prefer, keep choices as-is and only drop UCMM.)

### 5. Giveaway/odd distractors (wording only)
- `ch8.js:16` (8-3): answer "Addresses 128 to 255" is the longest and the only range with a 128-wide span; fine factually (`robotics-8-3.html:258` "128 general-purpose 16-bit registers at addresses 128 to 255"). Optional: change choice 0 to "Addresses 0 to 255" (the lab server really uses 0-255, `:327`), which makes it a better distractor but check it does not become ambiguous; if kept, add "on a real Universal Robots controller" to the question (the lab stand-in server also exposes 0-255, `:327`, `:340`).
- `ch8.js:29` (8-2): choice 2 "Exactly 100 percent" is implausible; replace with "At least 75 percent". Lesson: `robotics-8-2.html:287` "at least 50 percent of each I/O cycle stays available for standard TCP/IP communications."
- `ch8.js:26`, `:28`, `:36`, `:37`, `:18`, `:20`, `:21`, `:35`: correct answer is the longest and the distractors are obviously silly (e.g. :26 "Sinking operates exclusively at 120 V", :37 "recompiling the Wireshark binary", :28 "RT cannot communicate with PLCs"). Facts all check out; rebalance lengths.
- `ch8.js:12` and `ch8.js:26` both test sinking/sourcing from `robotics-8-1.html:224`/`:244`; consider dropping one.
- `ch8.js:22` (8-5) answer 4840 is the longest-string only by character count, fine; distractors 1883/8883 are MQTT ports taught later in the same lesson (`robotics-8-5.html:351`) so they are good distractors.
- `ch8.js:15` (8-2): EtherType value is only in a "For the curious" box (`robotics-8-2.html:349-350`) and "EtherType" is not explained anywhere in the lesson. Newcomer-answerability is weak. Option: reword the question to "How are EtherCAT frames identified inside standard Ethernet frames?" with choices naming EtherType values, or move the fact into the main text.
- `ch8.js:31` distractors "binary X.509 certificate header" (4840) and "2-byte fixed header" (1883) refer to material taught in 8-5, after this lesson (8-2). Harmless but a newcomer at 8-2 cannot rule them out by lesson knowledge except via port 502, which is the stated fact.

## Checked, no problem
Answer and explanation agree with the lesson (wording notes above may still apply): ch8.js:12, :13, :14, :15, :16, :17, :18, :20, :21, :22, :23, :24, :25, :26, :28, :29, :30, :31, :32, :34, :35, :36, :37. Verified at 8-1 `:224`,`:244`,`:324`; 8-2 `:247`,`:273-276`,`:339`,`:350`,`:376`; 8-3 `:221`,`:258`,`:280`,`:395`; 8-4 `:230`,`:295`,`:336`; 8-5 `:276`,`:299`,`:334`,`:354`; 8-6 `:224`,`:249`,`:312`,`:318`.

---
# Chapter 9 (assets/js/quiz/ch9.js)

No wrong answers. Problems are scope (ABB-specific facts asked generally) and wording.

### 1. Question drops "ABB" (vendor-specific rule asked as general)
`ch9.js:32` · 9-5 · "When calibrating a robot tool center point (TCP), under what condition is a 5-point method used instead of 4-point?"
- Lesson says this for ABB robots only. Evidence: `robotics-9-5.html:260` "On ABB robots, defining a TCP uses a 5-point method when the robot weaves during welding. Without weaving, a 4-point method is sufficient."
- Suggested question: "On ABB robots, when is a 5-point method used instead of a 4-point method to define a tool center point (TCP)?" Explanation: "On ABB robots, a TCP is defined with a 5-point method when the robot weaves during welding; without weaving a 4-point method is sufficient."

### 2. Distractors for "NOT supported" are not addressed by the lesson
`ch9.js:21` · 9-5 · "Which type of Move node is NOT supported by the Universal Robots Program Correction by Key Waypoints utility?"
- Lesson says only: `robotics-9-5.html:312` "Program Correction by Key Waypoints supports only fixed waypoints. It does not support Move nodes configured with Use Joint Angles." It never says MoveL with blending or MoveP are supported, so a reader cannot rule out choices 0 and 1 from the lesson (search: "MoveP", "MoveL", "blend" -> none). Choice 3 "Fixed Cartesian waypoints" is supported only if "fixed" = "fixed Cartesian".
- Suggested choices (lesson facts only): ["Any waypoint in the program", "Nothing; every Move node type is supported", "Move nodes configured with Use Joint Angles", "Fixed waypoints"], answer 2.

### 3. Odd/implausible distractor (wording)
- `ch9.js:12` (9-1): choice 3 "They experience equal downtime but higher defect rates." contradicts the question's frame and is the only non-numeric option. Replace with "They experience 2.0 times more downtime." (Lesson `robotics-9-1.html:224`: "experience 3.3 times more downtime".)
- `ch9.js:24` (9-1): distractors "wet sponge soaked in industrial bleach", "steam cleaner" are silly, and the answer is the only technical one. Suggested: ["A damp cloth", "An ESD vacuum cleaner", "A compressed-air blower", "A wire brush"] - the lesson (`robotics-9-1.html:358`) states ESD vacuum, `:335` forbids compressed air on the arm. Keep answer index 1.
- `ch9.js:27` (9-2): answer is the only sensible and longest option. Facts verified `robotics-9-2.html:352`.
- `ch9.js:14` (9-2): negative question ("NOT considered") with choices "circuit breakers", "disconnect switches with hasps", "line valves" which the lesson never lists as isolating devices (it lists "main disconnect switch or a shutoff valve", `:232`; hasp, `:243`). Answer still unambiguous (`:229` "push buttons, selector switches and other control circuit devices do not count as energy isolating devices"). Optional: change question to "Which of these is NOT an energy isolating device?" and choices to "A main disconnect switch", "A shutoff valve", "A selector switch", "A lockable circuit breaker"? (circuit breaker not in lesson; use only the first three plus "A valve with a hasp for a lock" which `:243` supports). Safety: exactness retained, no softening.
- `ch9.js:17` (9-3): choice 0 "Zero motion" and the answer share a pattern; fine. Explanation matches `robotics-9-3.html:300`.
- `ch9.js:15` (9-2): "Codes higher than 256" copies lesson wording (`:330`); the code 256 itself is unassigned in the lesson. Fine; optional wording "256 and above" would be NOT supported by the lesson, so leave.
- `ch9.js:30` (9-4): answer text "It will create a short circuit" is a fragment-style choice that differs in form from distractors that start with "The meter..."/"The internal battery..." (grammar-form giveaway). Suggest "The meter will create a short circuit". Lesson `robotics-9-4.html:256`.
- `ch9.js:19` (9-4): answer longest; fine.
- `ch9.js:22`, `:20`, `:33`: answer longest by a wide margin; rebalance if desired.

## Checked, no problem (facts and explanations agree with the lesson)
ch9.js:12, :13, :15, :16, :17, :18, :19, :20, :22, :23, :24, :25, :26, :27, :28, :29, :31, :33, :34, :35, plus :14, :21, :30, :32 (wording/scope notes above only).
Verified at: 9-1 `:224`,`:335`,`:358`,`:361`; 9-2 `:229`,`:330`,`:341`,`:352`; 9-3 `:218`,`:227`,`:300`,`:311`; 9-4 `:256`,`:290`,`:316`,`:358`; 9-5 `:227`,`:260`,`:303`; 9-6 `:221`,`:224`,`:247`,`:289`,`:317`.

---
# Chapter 10 (assets/js/quiz/ch10.js)

## Problems

### 1. (Most serious) Lesson 10-2 and 10-3 disagree on the cost inside the inscribed radius
`ch10.js:24` · 10-3 · "In the Nav2 InflationLayer cost decay formula, what cost value is assigned to any cell within the robot's inscribed radius?"
- Marked answer 253 (choice 1) agrees with 10-3, but 10-2 says the layer "marks the cost as lethal" within the inscribed radius, which a reader can map to choice 0 "254 (LETHAL_OBSTACLE)". Also 10-3's own formula lists d = 0 as 254, so "any cell within the inscribed radius" is not exactly 253.
- Evidence: `robotics-10-3.html:249` "When d = 0, the cell is an obstacle: cost = 254 (LETHAL_OBSTACLE)." `:250` "When d <= rinscribed, the robot is in guaranteed collision regardless of orientation: cost = 253 (INSCRIBED_INFLATED_OBSTACLE)." vs `robotics-10-2.html:260` "Right next to an obstacle, within the robot's fully inscribed radius, the layer marks the cost as lethal, even for a non-circular robot."
- Fix the lesson text (10-2 `:260`) to say "marks the cost as inscribed (253), a guaranteed collision" if that is what the source says, and reword the question: "In the Nav2 InflationLayer, what cost does a cell get when it is not an obstacle itself but lies within the robot's inscribed radius?" Keep answer 253. Explanation: "A cell within the robot's inscribed radius, other than the obstacle cell itself (254, LETHAL_OBSTACLE), gets 253 (INSCRIBED_INFLATED_OBSTACLE): the robot is in guaranteed collision whatever its orientation."
- Choice 2 "128 (Circumscribed cost)": "circumscribed" never appears in 10-1..10-3 (searched); newcomer cannot judge it. Replace with "255 (NO_INFORMATION / unknown space)": lesson `robotics-10-3.html:230` "255 means unknown space".

### 2. Explanation adds facts not in the lesson (Spin)
`ch10.js:28` · 10-3 · "Which recovery behavior in Nav2 rotates the robot in place to clear sensor blind spots and update local costmaps?"
- Explanation adds "(such as 360 degrees or 1.57 radians)" and "update local costmaps". Lesson says `robotics-10-3.html:568` "Spin: Rotates the robot in place (e.g. 1.57 or 3.14 rad) to clear sensor blind spots and find valid free-space paths." "360 degrees" and "update local costmaps" do not appear (searched "360").
- Suggested question: "Which recovery behavior in Nav2 rotates the robot in place to clear sensor blind spots and find valid free-space paths?" Explanation: "Spin rotates the robot in place by a set angle (for example 1.57 or 3.14 rad) to clear sensor blind spots and find valid free-space paths."
- Choice 3 "ClearEntireCostmap" is called ClearCostmap in the behavior list (`:567`) and ClearEntireCostmap only in 10-4 (`robotics-10-4.html:288`); use "ClearCostmap". Choice 0 "Backup" -> lesson spells "BackUp" (`:569`).

### 3. Explanation adds "continuous SE(2) space"
`ch10.js:25` · 10-3 · "Which Nav2 global planner is specifically designed for non-holonomic, Ackermann vehicles..."
- Explanation: "operates in continuous SE(2) space". Lesson: `robotics-10-3.html:414` "Searches an SE(2) state space (position and heading)... It quantizes headings into angular bins (typically 72 bins...)" - "continuous" contradicts the quantised bins.
- Suggested explanation: "Smac Planner Hybrid-A* searches an SE(2) state space (position and heading) for non-holonomic robots, respects the minimum turning radius, and supports reversing (Reeds-Shepp)." Also `:344`: "Built for car-like (Ackermann) vehicles and industrial AMRs that have a physical minimum turning radius."
- Choice 3 "Theta Star Planner" does not appear anywhere in 10-3 (searched "Theta"); not wrong, but untaught. Low priority: replace with a planner the lesson teaches only if another non-Ackermann one is wanted (NavFn `:341`-area and Smac 2D `:341` are already choices 0 and 2).

### 4. Term not yet taught
`ch10.js:20` · 10-2 · "Why does the behavior server subscribe to the local costmap instead of creating its own?"
- "behavior server" is introduced in 10-3 (`robotics-10-3.html:218` "five dedicated action servers...the planner, smoother, route, controller, and behavior servers"); 10-2 mentions it at `:271` with "(10.3 covers the three servers)" but never explains what it does. A newcomer on 10-2 has no idea what it is. Answer is stated at `robotics-10-2.html:271` "The behavior server subscribes to the local costmap instead of building its own, because costmaps are computationally expensive to duplicate."
- Suggested: move to lesson 10-3 (`"lesson": "10-3"`; `:564` says behaviors "share costmaps and transform (TF) buffers without duplicating expensive memory instances"), or reword with "Nav2's behavior server (the part that runs recovery moves)".
- Also `robotics-10-3.html:564` and `10-2:271` agree, so no conflict.
- Distractors "Lifecycle nodes can only bind to a single costmap" and "lacks access to TF2" are not taught in 10-2.

### 5. Explanation in 10-5 presents one run as a rule
`ch10.js:40` · 10-5 · "...what happens if you wait too long (over ~60 seconds) to publish /initialpose...?"
- Lesson reports one exploratory run, not a documented timeout: `robotics-10-5.html:365` "In one exploratory run, the pose was sent too late. Bringup gave up 60.5 seconds after 'Activating planner_server'". `:371` "After that timeout, the nodes stayed inactive, so the whole stack had to be stopped and restarted." Exercise `:754` says "about 60 seconds later".
- Suggested question: "In the loopback simulator lab, what happened when the initial pose was sent too late (bringup gave up about 60 seconds after 'Activating planner_server')?" Keep answer. Answer is the longest by a lot.

### 6. Wording: conceptually fine but "control effort" never explained
`ch10.js:22` · 10-3 · "What is the general task of a Nav2 controller?" Answer "To compute a valid control effort to follow the global plan". "control effort" appears only in the figure alt text (`robotics-10-3.html:221`); body text at `:438` says the controller "outputs velocity commands on cmd_vel to track the path". Suggest: "To output velocity commands that follow the planned path". Explanation: "The controller reads the local costmap and odometry and outputs velocity commands on cmd_vel to track the path."

### 7. Answer-length giveaway (24 of 29 correct answers are the longest)
Most visible: `ch10.js:12`, `:13`, `:17`, `:22`, `:23`, `:29`, `:30`, `:36`, `:37`, `:38`, `:39`, `:40`. Typical pattern: correct choice is a full clause, distractors are 3-5 word fragments (e.g. :29 "NavigateToPose" is a name, so length is not a giveaway there, fine). Rebalance by lengthening distractors with plausible detail. Index 3 is the answer only twice (`:19`, `:25`... see counts above); shuffle some answers to index 2/3.

### 8. Redundant questions
`ch10.js:33` and `:30` (both lifecycle states from `robotics-10-4.html:404-407`); `ch10.js:14` overlaps `:13`. Fine, but low value.

## Checked, no problem
ch10.js:12 (odom, `robotics-10-1.html:236`), :13 (`:258`), :14 (`:302`), :15 (`:316`), :16 (`:322-323`), :17 (`robotics-10-2.html:226`), :18 (`:294`), :19 (`:256`), :21 (`:274`), :23 (`robotics-10-3.html:425`), :26 (`:452-456`), :27 (`:262`), :29 (`robotics-10-4.html:220`), :30 (`:404`), :31 (`:291`), :32 (`:297`), :33 (`:407`), :34 (`:423-424`), :35 (`:264`,`:308`), :36 (`robotics-10-5.html:354-362`), :37 (`:616`), :38 (`:711`), :39 (`:284`). (Wording-only notes above for :12, :13, :17, :22, :29, :36-:40.)

---
# Chapter 11 (assets/js/quiz/ch11.js)

## Problems

### 1. Answer's reason is not stated in the lesson (and explanation adds a fact)
`ch11.js:21` · 11-2 · "In the MoveIt Task Constructor (MTC) pick-and-place pipeline, why must collision checking between the gripper and the object be explicitly allowed before grasping?"
- Lesson lists the stage but never says why: `robotics-11-2.html:363` "ModifyPlanningScene: allow collisions between hand and object." and `:369` "allowCollisions(..., false): forbid hand and object contact again." `:218` "Then it allows contact with the object, attaches it, lifts...". Searched for "flag", "reject", "discard", "why" -> nothing. The explanation "MoveIt flags the grasp pose as a collision and discards it" is not in the lesson.
- Suggested replacement question: "In the tutorial's stage list, what does the stage `allowCollisions(..., false)` near the end do?" Choices: ["It forbids hand and object contact again", "It turns off all collision checking for the arm", "It attaches the object to the hand frame", "It opens the hand"]; answer 0. Explanation: "Earlier a ModifyPlanningScene stage allowed collisions between the hand and the object so the grasp could touch it; this later stage forbids hand and object contact again (robotics-11-2.html:363, :369)."
- (Alternative: add the reason to the lesson with a cited source, then keep the question.)

### 2. Two near-identical correct options ("trajectory controller")
`ch11.js:18` · 11-2 · "Which of these does UR's documentation list as NOT working on ros2_control mock hardware?"
- Answer GPIO is right: `robotics-11-2.html:258` "the GPIO (general-purpose input/output) controller reports a failure when you try to set I/O". But choice 2 "Running the joint trajectory controller" is confusable with the listed "passthrough trajectory controller ... do[es] not work" (same line). The lesson never says the joint trajectory controller works (it only says execution "just copies commanded positions into the joint states, but the arm still moves in RViz", `:450`).
- Suggested replace choice 2 with "Executing a plan so the arm moves in RViz" (supported by `:450` and M1 `:397`).

### 3. Explanation/answer mixes sources and numbers the lesson flags as rough
`ch11.js:26` · 11-3 · "Why is the MOSFET-based TB6612FNG motor driver preferred over the older bipolar L298N..."
- Main text gives no numbers: `robotics-11-3.html:301` "the TB6612FNG loses very little voltage, whereas the older L298N loses several volts". The numbers are only in a "For the curious" box and are from different sources: `:305` "roughly 0.2-0.5 V,[8] against about 1.4 V for the bipolar L298N.[9] STMicroelectronics (ST) gives a total drop of 1.8 to 3.2 V per bridge at 1 A... These figures vary between sources, so treat them as rough."
- The choice pairs 0.2-0.5 V (third-party) with 1.8-3.2 V (ST datasheet) as if one source; the lesson says the L298N is about 1.4 V in the same third-party guide.
- Suggested choice 0: "The TB6612FNG loses very little voltage, whereas the older L298N loses several volts, so more voltage reaches the motor and less is wasted as heat". Explanation: "The TB6612FNG uses MOSFET outputs and loses very little voltage; the older bipolar L298N loses several volts, which leaves less for the motor (robotics-11-3.html:301). Exact figures vary between sources."
- Answer is also the longest by far.

### 4. Hedged forum claim presented as fact
`ch11.js:13` · 11-1 · "On the ABB path, why does the project ask you to use a programmed stand-in such as a world zone for the safety milestone?"
- Choice 1 "SafeMove runs on separate hardware that the RobotStudio virtual controller does not simulate" is stated in the lesson as a forum reply from someone "not sure": `robotics-11-1.html:398` "a participant on ABB's forum replied, while saying they were not sure, that 'SafeMove runs on separate hardware which isn't simulated by the virtual controller'", but `:446` states it flatly ("the virtual controller does not simulate SafeMove.[17]"). The explanation does attribute it, the question does not.
- Suggested question: "On the ABB path, the project uses a programmed stand-in (such as a RAPID world zone) for the safety milestone. What reason does the lesson give?" Keep answer; explanation as is. Stand-in wording must stay: lesson `:398` "Say clearly in your report that it is a stand-in and not a safety function." Choice 2 "World zones are a certified safety function" is false and stays as a distractor.

### 5. Duplicate questions
`ch11.js:14` (11-1) and `ch11.js:19` (11-2) both ask why the rubric has four levels (`robotics-11-1.html:451`, `robotics-11-2.html:548`/`:608`). Drop or replace one, e.g. replace :14 with: "Why does a project ask each team member for a contribution statement at every milestone?" (already :15, so instead use "What does the lesson say to do when a test row fails?" -> answer "Record the failure, fix the cause, and add a dated retest" from `robotics-11-1.html:433`; distractors: "Edit the row so it passes", "Delete the row", "Skip it until the final report").

### 6. Answer-length giveaway (18 of 19 correct answers are the longest)
Examples with big gaps: `ch11.js:12`, `:14`, `:15`, `:16`, `:22`, `:24`, `:25`, `:26`, `:27`, `:28`, `:29`, `:30`. Distractors are one short clause, answers a full sentence; a test-wise learner scores without reading the lesson. Lengthen distractors or shorten answers. Index 3 is correct only once (`:25`); index 1 seven times.

### 7. Minor wording
- `ch11.js:12` (11-1): choice 3 mentions "PolyScope 5 image instead of PolyScope X"; both are in the lesson (`robotics-11-1.html:255`, `:265`) but are only identifiers; fine.
- `ch11.js:22`: distractor 0 "Pin 3, because it is a PWM pin" is a genuine trap (lesson `:387` "Pin 3 can also produce PWM, but you need it for the encoder"); good. Answer "Another PWM pin such as 5, 6, 9 or 10" is exact (`:387`).
- `ch11.js:24` (11-3): question asks what "the project's state machine" does; answer matches `robotics-11-3.html:493` and `:504`. Explanation's "after a time limit" OK. Choice 1 "raises the PID output limits to 255" and 3 are silly.
- `ch11.js:17` explanation adds "(up to 8 IK solutions in the tutorial)": present at `robotics-11-2.html:362`. OK.

## Checked, no problem
ch11.js:15 (`robotics-11-1.html:311`), :16 (`:409`), :17 (`robotics-11-2.html:362`,`:383`), :20 (`:347-349`), :22, :23 (`robotics-11-3.html:390`), :24, :25 (`:415`), :27 (`robotics-11-4.html:288`), :28 (`:290`), :29 (`:279`), :30 (`:293`). Wording-only: :12 (`robotics-11-1.html:345`), :19 (`robotics-11-2.html:548`,`:608`).

---
# Cross-chapter notes
- No question marks a choice the lesson contradicts, except the 253/254 ambiguity (ch10.js:24) caused by lesson 10-2 wording.
- Safety questions (ch8.js:19 stop categories, ch8.js:18/20/21 safety comms, ch9.js:14 energy isolation, ch9.js:35 power on before brake release, ch11.js:13 ABB stand-in) were checked: facts are exact. Do not soften any wording; ch8.js:19 only needs the scope fix "in Universal Robots' PROFIsafe interface".
- Counts: ch8 26, ch9 24, ch10 29, ch11 19 = 98 questions.
