# Jargon audit: Ch9 (9-1..9-6), Ch10 (10-1..10-5), Ch11 (11-1..11-4)

Method: all 15 lessons read in full via lesson_text.py (line numbers below are the HTML lines it prints). Glossary read from assets/js/glossary-data.js (keys lowercased). Sentence-length scan by script (body text only). Earlier lessons grepped (Ch1-8) for prior explanations. Format follows docs/handoff/step-76/audits/ch3-4-jargon.md. All findings are leads for Opus to re-check.

Overall:
- Ch9 and 10-1/10-2/10-5 read well. Real problems are scattered unexplained terms (mostly UR/ABB vendor words and EtherCAT/PLC detail in 9-4, 9-5).
- 10-3 and 10-4 look like they did NOT get the beginner-first treatment: formula, YAML blocks, 3 tables and about 40 undefined terms (holonomic, Ackermann, SE(2), softmax, critic, tick, blackboard...). These are the biggest confusion risk.
- 11-3 (and bits of 10-1, 10-4) lean on optional Ch6 with no pointer that it is optional.
- Sentence length is almost never the issue (only 8 real body sentences over 35 words, listed in section C). Dense paragraphs and unexplained terms are.
- Capstones 11-1..11-3 are written like a graded course (hand in, instructor, rubric, Virginia Tech guidance, "analytic rubric"), against the 2026-10-27 "lighter academics" direction. Not jargon, but flagged once at item 20.

Key-term note: glossary popups only show for a lesson's own keyTerms (whole word). Terms below marked "KT" are key terms of that lesson, "not KT" means no popup.

---

## A. Top 20 (most confusing for a newcomer first)

1. robotics-11-3.html:238 (also :224, :241-246) · Optional Ch6 assumed, no pointer.
   - Verbatim: "The project builds directly on six Chapter 6 lessons. Reread the parts listed here before Milestone 1:" and L224 "Lessons in Chapter 6 taught these parts one at a time."
   - Problem: Ch6 is optional (robotics.html:229 says "an optional chapter on electronics and control"). A reader who skipped it has no way to do this capstone (encoders, PWM, PID, state machines, motion profiles), and nothing says so. "Reread" assumes they read it. 11-3 never uses the word "optional" about Ch6 (grep: only L601 "optional extras").
   - Rewrite (no new facts): "Chapter 6 (electronics and control) is the optional chapter. This capstone needs six of its lessons. If you skipped them, read these six first, because the project builds directly on them:" Consider also marking the capstone as "needs Ch6" in 11-1's sibling list / chapter page.

2. robotics-10-3.html:244-262 (formula) and :265-315 (YAML) · Math and config in a beginner lesson with no lead-in.
   - Verbatim (L244): "Cost drops off with distance d from the nearest lethal obstacle according to this piecewise rule:" then L250 "When d ≤ rinscribed, the robot is in guaranteed collision regardless of orientation: cost = 253 (INSCRIBED_INFLATED_OBSTACLE)." and L265 "Production systems run two separate costmaps configured in a YAML configuration file:".
   - Problem: "piecewise rule", "exp", "r_inscribed", "YAML", "ros__parameters", "update_frequency", "rolling_window", "voxel_layer", "resolution" all appear with no gloss. 10-2 already taught the same idea in plain words (inflation_radius, decay). YAML has no glossary entry and is only used in Ch4 (4-1/4-2/4-7/4-8). 10-3 repeats 10-2 content (layers, inflation) at a harder level.
   - Rewrite: move the formula and both YAML blocks into a "For the curious" box; keep L240-242 prose and add "The numbers (0 to 255) are the same ones from 10.2." Add one gloss for YAML: "YAML (a plain-text settings file, as in Lesson 4.7)". Check 4-7 teaches it before saying so.

3. robotics-10-3.html:218 and :224 · "action servers" used before 10-4 teaches them; server count inconsistent.
   - Verbatim L218: "In Nav2, five dedicated action servers run navigation tasks: the planner, smoother, route, controller, and behavior servers.[1]" vs L224 caption: "Four of Nav2’s task servers." and 10-2 L271: "(10.3 (robotics-10-3.html) covers the three servers)".
   - Problem: "action server" is explained only in 10-4 L217. Three different counts (three/four/five) in adjacent lessons confuses a newcomer.
   - Rewrite: "In Nav2, separate servers run the navigation tasks (10.4 explains the action mechanism they use): the planner, smoother, route, controller and behavior servers. The picture shows four of them." And in 10-2 L271 say "(10.3 covers these servers)". No new facts.

4. robotics-10-3.html KT "controller" · Glossary popup is the wrong sense.
   - Glossary "controller": "The computer that runs the robot's program and decides what to do next, from a small microcontroller like an Arduino to an industrial robot controller." 10-3's key term is the Nav2 controller server (follows a path, outputs velocity commands). A newcomer hovering "controller" in 10-3 gets the industrial/Arduino meaning.
   - Fix: glossary entries are keyed by exact key-term spelling, so either rename the 10-3 key term (e.g. "controller server" or "local controller") and add an entry, or add a Nav2 sentence to the shared entry. (Glossary "planner" is already Nav2-specific, so "planner" is fine.)

5. robotics-10-4.html:264 and :276 · "ticks", "blackboard" used before defined.
   - Verbatim L264: "Instead, it loads an Extensible Markup Language (XML) behavior tree and writes the goal pose onto a shared memory board called a blackboard. As the tree ticks, its nodes act as internal action clients that send sub-tasks to the servers from 10.3".
   - Problem: "ticks" is defined at L276 ("ticking its top root node ... ticks per second") and "Blackboard" again at L308. "action clients", "sub-tasks", "pose" are also used in one paragraph. 3+ unexplained terms.
   - Rewrite: "...writes the goal pose onto a shared notice board called a blackboard. (Section 02 explains behavior trees and what a "tick" is.) Its nodes then send sub-tasks to the servers from 10.3."

6. robotics-10-4.html:297-304 and XML L316-367 · Node types appear in the XML that were never explained.
   - Verbatim L323/L352: "<ReactiveSequence name="CheckIfNewPathNeeded">", "<ReactiveFallback name="RecoveryFallback">", plus TruncatePathLocal, ValidatePath, IsGoalNearby, GoalUpdated.
   - Problem: Section 02 defines Sequence, PipelineSequence, RecoveryNode, RoundRobin, Fallback, RateController, Inverter. The walk-through (L373-382) never explains ReactiveSequence/ReactiveFallback or the condition nodes in the tree. A reader cannot trace the tree they are told to trace.
   - Rewrite: add a sentence under the XML: "Two nodes in this file are not described above: ReactiveSequence and ReactiveFallback. They are like Sequence and Fallback ..." - this needs a new fact; support from the BehaviorTree.CPP reference [5]: `python3 scripts/ref_claims.py 10-4 5`. Otherwise add "(the walk-through below skips them)".

7. robotics-10-2.html:218 · "controllers, planners, and recoveries" used before taught.
   - Verbatim: "The controllers, planners, and recoveries then use that single space to compute their tasks.[1]"
   - Problem: first Nav2 use of these three words; 10-3 teaches them. "environmental representation" is also introduced as a name here.
   - Rewrite: "Nav2's planning, steering and recovery programs (10.3 explains each) then use that single space to compute their tasks."

8. robotics-10-2.html:243 · "plugins" and "heuristic" unexplained.
   - Verbatim: "Costmap layers are plugins that buffer information into the costmap, including data from lidar, radar, sonar, and depth images.[1] ... Other layers change the underlying costmap by some rule or heuristic.[1]"
   - Problem: "plugin" has no glossary entry (keys list) and is not defined before 10-3 L218; 10-2 L246 even says "because they are plugins you can add new ones". "heuristic" never explained. "buffer" also.
   - Rewrite: "Costmap layers are plugins (add-on modules Nav2 loads while it runs) that collect information into the costmap ... Other layers change the costmap by a rule of thumb." 10-3 L218 already says "interchangeable modules called plugins at runtime", so no new facts.

9. robotics-10-1.html (title, objectives, L224, L276) · "localization" never plainly defined.
   - Verbatim L224: "there is no requirement to use lidar-based collision avoidance, localization, or Simultaneous Localization and Mapping (SLAM)." L276: "usually comes from a localization and mapping package such as Adaptive Monte-Carlo Localization (AMCL)."
   - Problem: it is in the lesson title and the whole point of 10.1, but only explained indirectly (L310, L323). "Global positioning" (L308) is used as the plain name, but 10-5/others say localization.
   - Rewrite (L224): "...no requirement to use lidar-based collision avoidance, localization (working out where the robot is on a map), or Simultaneous Localization and Mapping (SLAM, building the map and locating yourself at the same time)." Both meanings are already in 10-1 L323 and glossary "slam".

10. robotics-10-1.html:322 · "particle filter", "static map" unexplained.
   - Verbatim: "amcl is an Adaptive Monte-Carlo Localization technique based on a particle filter, for localization in a static map.[1]"
   - Problem: two unexplained terms. A particle filter is only mentioned in 3-5. Glossary "amcl" (not KT popups matter: amcl IS KT here) says "particle-filter method that finds the robot's pose in a map that already exists" - good, but "particle filter" is still opaque.
   - Rewrite: "...based on a particle filter (many guesses of the robot's position that are kept or dropped as sensor readings arrive), for localization in a static map (a map that does not change while you drive)." The first parenthetical is a NEW fact; support: ref [5] (Nav2 setup guide) or cite "no new fact" by writing only "(a map that already exists and does not change)". Flag for source check.

11. robotics-9-2.html:314 and :306 · "Support File", "flight reports", "Safety Control Board" used before explained.
   - Verbatim L314: "Inside the robot controller, UR automatically generates a Support File. It bundles log files, robot programs, and flight reports.[5]" L306: "Safety Control Board diagnostic LEDs show normal communication with a slow green flash and a hardware or safety error with permanent red.[4]"
   - Problem: "flight reports" are explained 27 lines later (L341). "Safety Control Board" is a KT and never explained in the lesson; the glossary only describes its LEDs. A beginner does not know where this board is or what it does.
   - Rewrite: L314 add "(section 05 explains flight reports)". L306: "the Safety Control Board (a circuit board in the control box that handles the robot's safety signals) ..." - that parenthetical is a NEW fact; support: 9-2 ref [4] and 9-4 L322 (IO Power Connector on the Safety Control Board). Check `python3 scripts/ref_claims.py 9-2 4`.

12. robotics-9-2.html:297 and :367 · "root cause" used 70 lines before it is defined.
   - Verbatim L297: "if you reset a robot fault without finding its root cause, the fault is hidden instead of fixed". Definition at L367: "In everyday words, the root cause is the deeper system reason the problem happened in the first place."
   - Rewrite: L297 "without finding its root cause (the deeper reason it happened)". Fact already at L367.

13. robotics-9-1.html:389, :376 · "Backdrive", "ZERO position" with no explanation.
   - Verbatim L389: "Backdrive: test it on all joints. It lets you move the arm to a safe position, for example when it is close to colliding with something." L376: "Move the arm to its ZERO position if possible".
   - Problem: Backdrive is only properly explained in 9-3 L241 (a later lesson; KT there, not here) and "Backdrive: test it" is a bullet a newcomer cannot perform. "ZERO position" is never defined in the course (grep Ch1-2: only mentions). The Freedrive bullet right above it does get a gloss, so this one is uneven.
   - Rewrite: "Backdrive (a mode that releases the joint brakes where needed so you can move the arm by hand; 9.3 explains it): test it on all joints." Facts from 9-3 L241. ZERO: say "the arm's marked zero (home) position in the manual" only if UR ref [4] supports - flag.

14. robotics-9-1.html:317 and :320 · "absolute encoder", "serial encoder", "harmonic reducers".
   - Verbatim L317: "Some robots keep each joint’s position in an absolute encoder, and a small battery keeps that data alive." L344: "Because it uses harmonic reducers, it does not require grease replacement at regular intervals.[8]"
   - Problem: "absolute encoder" is taught only in Ch6.3 (optional). "serial encoder" (L320) and "harmonic reducers" (L344) have no explanation (harmonic gear appears once in 1-6 reference text; "reducer" is a glossary key but not 9-1 KT). 3 jargon words in the maintenance-intervals section.
   - Rewrite: "...keep each joint's position in an absolute encoder (a sensor that reports the joint's exact angle even right after power-up)". The glossary "absolute encoder" gives "keeping exact shaft position through power cycles", so no new fact. For harmonic reducers: "harmonic reducers (a compact type of joint gearbox)" - gearbox is already in 9-1 L341; the "compact" bit needs source (1-6 spec list "compact, hollow-shaft gear units" supports it).

15. robotics-9-4.html:282 and :290 · "sinking/sourcing" quote is circular; "solid-state", "TRIAC".
   - Verbatim L282: "sinking provides a path to supply common (-), and sourcing provides a path to supply source (+).[6]" L290: "Some sensors switch AC with a solid-state device called a TRIAC."; L276 "protect solid-state sensors from short circuits or reverse polarity wiring".
   - Problem: the definitions use "supply common" and "supply source" without gloss; L270 points to 8.1 (which does teach sinking/sourcing, KT there) but this reads as new. "solid-state" appears three times and is never defined. TRIAC is KT, popup says only "solid-state switching device".
   - Rewrite: L282 "(8.1 explained this with pictures: it is about which side of the load the sensor connects to)" - only if 8-1 says it that way; else cite "see 8.1" only. L290 "a solid-state device (a switch made of silicon with no moving parts) called a TRIAC" - "no moving parts" is a small new fact; support 9-4 ref [5].

16. robotics-9-4.html:316-325 · Dense UR I/O-limits paragraphs (5+ unexplained terms).
   - Verbatim L319: "Code C749A1, "Digital output load error", means a fault has been detected on the C15-C0 terminals.[9] The listed actions are to reduce the load current and let the system cool off, and, for load currents above 600mA, the inductive clamping energy must be limited to 0.3 Joule.[9]" L322: "ensure the IO Power Connector on the Safety Control Board is connected to the 24VDC and the fuse is in working condition".
   - Problem: "C15-C0 terminals", "inductive clamping energy", "Joule", "IO Power Connector", "load current", "frequency converter" (L325) are all unexplained. "inductive" has no earlier teaching in Ch1-8 (flyback protection is a Ch6 key term only).
   - Rewrite: keep the error codes (they are what a technician searches for) but add: "Do not worry about the unit details here; the point is that UR's error list names the fault and the listed action." Move L319's "inductive clamping..." clause into the existing "For the curious" box (or a new one). A newcomer needs: "overloaded output" = too much current drawn (explained at L316).

17. robotics-9-4.html:349-358 · Watchdog, EtherCAT counters, register numbers.
   - Verbatim L349: "On Modbus TCP, communication watchdogs time out when program execution stops on signals configured with zero hertz update frequency.[13]" L355: "EtherCAT slave hardware has dedicated Lost Link Counter registers that increment whenever the physical link is interrupted.[14] They are registers 0x0310 to 0x0313" L358: "An unexpected Working Counter in a returned frame indicates a slave communication failure, and the master discards the input data."
   - Problem: L349 is hard to parse: "zero hertz update frequency" is meaningless without 8.x context; "watchdog" is defined in the previous sentence but 5-2 teaches "watchdog timer" differently. "Working Counter" (KT) is never defined (what is it counting?) and glossary says only "indicates failure when unexpected". "0x0310" hex address unexplained. "frame", "register" assumed (8-x covers register/EtherCAT slave/master).
   - Rewrite: L349 drop or box the "zero hertz" detail; keep "A watchdog is a timer that raises an error when expected messages stop arriving." L358 "...A Working Counter is a number in each EtherCAT message (frame) that the slaves update as they handle it; if it is not what the master expected..." - needs a new fact: check ref [14] (ETG guide) via ref_claims.py 9-4 14.

18. robotics-9-5.html:221-227 · ABB vocabulary stack.
   - Verbatim: "On ABB robots, each motor has a resolver that measures its angle. The controller also counts whole motor turns with a revolution counter." L227: "move the robot and positioner axes to their zero positions at the synchronization marking.[1] Then you update the counters on the FlexPendant. In the service window, tap Calibration, select the mechanical unit, tap Revolution Counters, and tap Update Rev. Counters."
   - Problem: resolver (no glossary entry), "positioner axes", "synchronization marking", "FlexPendant" (ABB's pendant - 1-7/2-x teach pendants but FlexPendant not named?), "mechanical unit". L224 "synchronization position" unexplained. 6 terms in 3 sentences. Also L267 "PolyScope" and L383 "installation file" assumed (PolyScope is in Ch2, fine).
   - Rewrite: "...each motor has a resolver (a sensor on the motor that measures its angle). ... positioner axes (extra axes that turn the workpiece) ... FlexPendant (ABB's teach pendant)". The last is a safe bridge from Ch1/2 text if 2.x names FlexPendant; grep first. The resolver and positioner parentheticals need source support: check 9-5 ref [1] with ref_claims.py 9-5 1.

19. robotics-10-5.html:484-485 and :379 · "Quaternion", "RPY" shown in output with no explanation.
   - Verbatim: "- Rotation: in Quaternion (xyzw) [0.000, 0.000, 0.000, 1.000]" / "- Rotation: in RPY (radian) [0.000, -0.000, 0.000]" and L379 command "orientation: {w: 1.0}" ; L616 "yaw_goal_tolerance of 0.25 radians".
   - Problem: RPY never expanded; the lab never says what "w: 1.0" or the four-number rotation means (a newcomer will wonder why a robot "facing forward" is w: 1.0). 10-4 L261 says "facing forward (w: 1.0)" without saying why. "yaw" unexplained (heading error is used elsewhere).
   - Rewrite: after the first tf2_echo (L487): "Rotation is printed twice in two forms: a four-number quaternion and RPY (roll, pitch, yaw: turns about three axes, in radians). All zeros in RPY means the robot faces straight along the map's x axis; you can ignore the quaternion." Roll/pitch/yaw meaning is a new small fact (standard; the glossary has "quaternion" missing). Mark for source: ref [8]/[1] or REP 103 in 10-1 L244.

20. robotics-11-1.html:343, :355, :386, :398 · Docker flags, helper script, and two mega-paragraphs.
   - L343 verbatim: "docker run --rm -it -p 127.0.0.1:5900:5900 -p 127.0.0.1:6080:6080 --name ursim universalrobots/ursim_e-series" (explained in part at L345-348 and in 2.6 L255-257, so OK) but L355: "ros2 run ur_client_library start_ursim.sh -m <ur_type> -v <version>. It starts URSim on a Docker network at 192.168.56.101 with ports 30001 to 30004 and 29999 published and External Control preinstalled." has 6 unexplained items (Docker network, ports 30001 to 30004, published, External Control, <ur_type>).
   - L386 (about 230 words, 11 citations): "PolyScope 5 has a dedicated safety menu ... The current PolyScope 5 release is 5.24.[11] The PolyScope X handbook has matching sections ... wrist clamping-position protection ... From software 5.17, the System settings screens can be protected by the Admin password ..." - version trivia that a beginner cannot act on.
   - L398 (about 190 words): "Path B: ABB and SafeMove ... Authenticate menu ... AS1 and AS2 ... OmniCore ... 3HAC066559 ... safety user grants ... Visual SafeMove ... RAPID world zone".
   - Rewrite: move L355 helper and the version/admin-password sentences of L386 and the forum workarounds of L398 into a "For the curious" box (they are already hedged as unverified), leaving "Your M3 task is:" numbered list and the plain statement "ABB's SafeMove is not simulated by the virtual controller; use a programmed stand-in your instructor agrees to." Safety wording at L401 stays as is.
   - Also classroom framing (instructor, hand in, graded rubric, "analytic rubric" KT, "contribution statement", Virginia Tech guidance in 11-1 L226/L233, 11-2 L227/L315, 11-3 L227/L260, 11-4 L366) is heavier than the "lighter academics" direction in CLAUDE.md; a self-learner has no instructor. Suggest a one-line "working alone? treat 'hand in' as 'save to your project folder'" near each Milestones table. No new facts.

---

## B. Remaining findings grouped by lesson (reading order)

### 9-1 Preventive Maintenance
- 9-1:419 (Check your understanding, quiz) "what did NIST find about downtime" - "NIST" never appears in the lesson body (L224 says "Manufacturing establishments relying most heavily..." with ref [1] only). Quiz uses an unintroduced acronym; add "(the US National Institute of Standards and Technology, source [1])" to L221 or reword the quiz. 5-1 has NIST but unexpanded here. Fact is in the reference title; needs ref [1] check.
- 9-1:302 · "UR ... service check at one of its regional service centers “at least bi-annually”" - the text already admits the ambiguity ("twice a year or every two years"); fine, but "bi-annually" is jargon. Suggest nothing new: it is flagged honestly.
- 9-1:388 · "set the correct TCP, payload and center of gravity" - TCP expanded at L383, payload/center of gravity from Ch2.x (payload glossary exists). OK, low.
- 9-1:372 · "screw tightness is measured in newton-meters (Nm)" fine; torque is explained only later (9-3 L227 "Torque is twisting force").
- 9-1:361/L391 · CMOS battery appears twice with different claims ("keeps the controller clock running"; "has a long shelf life of up to 10 years") but the first gives no spelled-out meaning of "CMOS" benefit; expanded OK. Low.
- 9-1:299 · "joint-position memory" first appears here, explained at L317. Fine.
- Dense: L314-317 (Denso paragraph run) has "VP-series", "biennial", "absolute encoder", "electronic absolute encoder". See item 14.

### 9-2 A Troubleshooting Method
- 9-2:221 · "29 CFR 1910.147" - "CFR" not expanded in this lesson (expanded in 5-1/1-4? only used there). Safety text, so only add: "(CFR = Code of Federal Regulations, the US rulebook)" - new fact; low priority. Source: 9-2 ref [1].
- 9-2:229-262 · Safety text (lockout/tagout) is exact and long; readable, with glosses ("hasp" at L243 is not glossed: "a hasp, an attachment point, or a built-in locking mechanism"). Suggest only "(a hasp is a hinged metal loop a padlock goes through)" - new fact (common knowledge; verify with ref [2] or skip). Do not change the quoted OSHA wording.
- 9-2:249 · "non-reusable, self-locking, and non-releasable with a minimum unlocking strength of at least 50 pounds" - already followed by "In other words..." gloss. Good. 9-2:289 is hard to read (57 words, "In a group lockout, primary responsibility rests with one authorized employee for a set number of employees...") but it is in a For-the-curious box and exact; leave.
- 9-2:287 sentence of 57 words (OSHA sequence) in curious box; safety text; leave, or add a numbered list without changing words.
- 9-2:294 · "supervisory programmable logic controllers (PLCs)" - PLC expanded; fine.
- 9-2:330 · "CB3 and earlier robot controllers... e-Series and newer controllers" - generations never named in the course as such (2-x use "e-Series" as the product); the sentence "depends on the controller generation" helps. Optional: "(CB3 is the older generation, e-Series the newer)". Fact is in the sentence itself.
- 9-2:351 · "tool center point (TCP) payload mass" - fine, TCP expanded; "payload" Ch2.
- 9-2:358 · "plant maintenance management system" - unexplained; the lesson does not teach it. Suggest "(the plant's record system for repair jobs)" - new fact-lite; or drop to "in the plant's maintenance records, as in 9.1".
- 9-2:341 · "Flight record diagnostics plot joint position, velocity, acceleration, motor current, and torque" - 5 terms; acceptable list.
- 9-2:323 "(see 9.1)" cross-ref fine (9-1 L361 covers the clock).

### 9-3 Mechanical Problems
- 9-3:241 · "backdrive mode releases joint brakes where needed so the arm can be manually moved to a safe position before initializing" - "initializing" and "jogged" (L241 "you may not be able to jog it away safely") not explained. "jog" is used in Ch1-2 (grep), fine; "initializing" never explained. Rewrite: "before the robot is started up again" - only if source [1] supports. Flag.
- 9-3:258 · "better use of blends" - "blend" is taught in Ch2 (2.6), not mentioned here; add "(blends: rounding the corners between moves, 2.6)". Glossary has "blending (zone)".
- 9-3:269 · "error code C153" first used here; 9-6 L277 also uses C153/C157. Fine. L271 "(in step 5, N stands for newtons, the unit of force)" fine. "force limit" is unexplained - in the checklist L275/L276 "temporarily lower the force limit... raise the force limit in steps of 5N". Risk: it is a safety-setting change. Suggest only added gloss "force limit (a safety setting for how hard the arm may push before it stops)", consistent with 9-3 L244 "exceeded force safety settings". No wording change to the rule.
- 9-3:286 · "crash report" unexplained; low.
- 9-3:294-303 · Brake paragraph (safety-relevant) is exact; "motor power is maintained", "controlled shutdown", "brake pin", "friction brake", "brake solenoid" (KT; glossary OK). Hard to read but safety text; add only: "(the brake pin is the part that physically locks the joint when the brake is on)" - new fact; check 9-3 ref [4].
- 9-3:224 · "cycloidal gears", "backlash-free", "hysteresis" (in curious box L232) unexplained; backlash itself is explained ("a little play"). Move "cycloidal" to the curious box or gloss as "a gear design with very little play" (that is what the sentence says).
- 9-3:308-326 · Section 05 (shaft alignment, couplings, "radial stiffness", "broadside force", "thermal growth", "floating rotor") talks about conveyors and positioners; the bulk is in a curious box (good). L311 "Flexible couplings must be used instead of rigid couplings to compensate for parallel misalignment" - "rigid coupling" unexplained but the pair is clear from context. Low.
- 9-3:341 · "C-tracks" unexplained (cable loops, coiled cables or C-tracks); L353 "strain relief" unexplained; L352 "jacket materials". 3 words in 3 sentences, each in a bullet list. Suggest glosses only if the igus/ref [5][8] pages define them: ref_claims.py 9-3 5.
- 9-3:338 · 58-word sentence is the NFPA 79 quote; fine (quote).
- 9-3:218 "(9.1 checklist already gives UR's rule)" good cross-ref.

### 9-4 Electrical and I/O Faults
- 9-4:221 · "ohm out multimeter test leads" - jargon; the next sentence explains how. Rewrite: "Technicians ohm out (check the resistance of) multimeter test leads..." no new fact.
- 9-4:224 · "mains", "neutral", "line", "red probe on line" - "mains" and "line" (AC supply wires) not defined; Ch1-8 contain no electrical-wiring basics outside Ch6 (optional) and 8-1. A reader with no electrical background cannot place the probes. Flag; suggest keeping the quoted Fluke step and adding "(line and neutral are the two AC supply wires)" - new fact, source ref [1].
- 9-4:230 · "transient events", "oscilloscope" unexplained (quote from Fluke). Add "(an oscilloscope is a meter that draws voltage over time)" - new fact; low.
- 9-4:253 · "opposite polarity terminals" - "polarity" unexplained (plus/minus). 9-4:262 "overcurrent". 9-4:259 "de-energized". Each only one word; low.
- 9-4:293 · "series connection" - means wiring sensors in a row; the next clause explains by "each sensor leaves less voltage". Fine.
- 9-4:296 · "PLC scans / scan cycle" - taught in 1-7/8-x? grep: "scan" in Ch1-8 not checked. Low.
- 9-4:299 · "type 1, type 2, and type 3" digital inputs; "three-wire", "channel density" - detail already in the curious box L302-307 except L299 itself. Move the "Type 1..Type 3" sentence into the box and keep the first sentence ("The PLC input type matters as well as the sensor.").
- 9-4:316 · "internal 24V supply supports up to 2A of total I/O current consumption" - fine.
- 9-4:328 · "PROFINET installation guideline ... electromagnetic interference" - fine; "equipotential bonding" in curious box.
- 9-4:346 · Cross-references correct: 8.3 Modbus TCP, 8.6 Wireshark. 8-3 covers Modbus TCP (confirmed by build_index). "EtherCAT/PROFINET" taught in 8-1/8-2 (grep).
- 9-4:3 · acronym "I/O" expanded (inputs and outputs (I/O)); "DMM" L221 ok; "AC" L224 ok; "PLC" L282 ok (but used from 9-4:3? "controller signals" only). "LED" expanded at L352 though used in 9-2 L306 ("LEDs") already expanded there. ETG ok.
- 9-4 KT glossary: "triac" entry begins "A solid-state switching device whose high off-state leakage current exceeding 1 mA makes it unsuitable..." - leads with the problem, not what it is. Fine but weak.

### 9-5 Calibration, Backups and Recovery
- 9-5:218 · "position sensors and its stored calibration data agree with the real arm" ok.
- 9-5:231 · "unsynchronized robot" (also "synchronization position", L224) never defined. Rewrite: "To avoid an unsynchronized robot (one that has lost track of its whole-turn counts), keep power..." Meaning is in L231 itself ("keeps those turn counts alive").
- 9-5:260 · "weaves during welding" - 5-point vs 4-point; "weaving" unexplained (welding term). Add "(weaving: swinging the torch side to side while it travels)" - new fact; low, quiz-relevant (Check your understanding 9-5:388).
- 9-5:263 · Cross-ref overstatement: "9.3 showed the same point for UR: wrong payload settings are a common cause of protective stops." 9-3:272 only lists "payload, tool center point, center of gravity" as an installation-settings item in the C153 checklist; 9-3 never says "common cause". Rewrite: "9.3 listed payload among the installation settings to check after repeated protective stops."
- 9-5:267 · "PolyScope calculate the TCP position", "tool output flange", "position arrows" - PolyScope appears in Ch2; "tool output flange" unexplained; low.
- 9-5:271 · "the inertia" appears without explanation ("Payload, the center of gravity (CoG), and the inertia"). "CoG" abbreviation introduced here but 9-1 L388/9-3 L272 use "center of gravity" without CoG. Low.
- 9-5:292 · "error C364A1, which indicates a robot type disagreement" - fine; the code is a KT in objectives. Note "type disagreement" is awkward; "the new joint belongs to a different robot model" is in the previous sentence.
- 9-5:295 · "a yellow indicator shows the Idle state in PolyScope or Locked in PolyScope X" - PolyScope X is used but never explained in Ch9 (only 2-x/4-9 as newer software). Add "(PolyScope X is UR's newer software)" - fact from 2-6 L272 (ref [9] there). Fine.
- 9-5:343-367 · Backup section: "flashcard", "storage card", "reflashing", "robot image", "root folder", "serial number", "datafs partition", "urcontrol", "e-Series and UR Series", "CB2 and CB3" - eight terms in four paragraphs. "partition" and ".urcontrol" are confusing and the lesson itself says UR's manuals disagree (L370). The detail is mostly in the "For the curious" box (good) but L367 and L370 are body text. Suggest moving L367 and the first two sentences of L370 into the box and keeping "UR's current guide says: do not back up .urcontrol on e-Series and UR Series robots. The data stays in the joints." (the 'In plain words' sentence at L370). This retains the quote and safety of not restoring it.
- 9-5:379 · "bootable storage device ... boot the control box with a new robot image", "downgraded below version 5.8" - three unexplained terms in two sentences. Same suggestion: curious box.
- 9-5 KT popups: "datafs" glossary ("A storage partition on a UR controller SD card...") ok; "magic files" ok.

### 9-6 Lab: Check a Robot's State from Python
- 9-6:221 · "TCP/IP socket on port 29999" - glossary has "tcp socket" (not 9-6 KT) and 8-3 covers sockets/ports? Check: 9-6 KT list has none for "socket" or "port". Add "(a port is a numbered door on a computer that a network program listens at; 8.3 used one for Modbus)" only if 8-3 teaches it; else gloss from the glossary "tcp socket" entry ("a network address made of an IP address and a TCP port number").
- 9-6:224 · "terminated by a newline character" - explained (good). `\n` explained.
- 9-6:227 · "enabling Dashboard Server access and enabling Remote Control mode in settings" - good, but a newcomer on a real robot may confuse "Remote Control mode" with "remote control"; fine.
- 9-6:283 · "close safety popup, brake release, and play" - commands used in a sentence before "popup" (L300) and "brake release" (L289) are explained. Order is fine except "close safety popup" appears at L283 first. Low.
- 9-6:334 · "wrap the network socket with sock.makefile("rw", newline="\n"). That creates a buffered text stream" - "buffered text stream" and "wrap" jargon; the next clause gives the benefit. Rewrite: "makefile lets Python treat the network connection like a file, so readline() and write() work on whole lines." Fact already in the same sentence.
- 9-6:328 · "Python's standard library" - fine.
- 9-6:423-428 · Lab steps: "Open your first terminal window ... python fake_dashboard_server.py" - consistent with 8-3 (python), but 10-5 uses python3. No "what you need" step: no check that Python is installed and nothing says what to do if the command is "python3" on your machine. Missing knowledge: which Python and how to check (8-3 L? does the same). Suggest one line "If python is not found, try python3 (Lesson 8.3 notes the same)" only if 8-3 does; otherwise flag as a gap in both labs.
- 9-6:317 · 330-word paragraph block about the "five-second rule" inconsistency in UR's docs; sentences are fine but the paragraph is long and the contradictory sources would confuse a beginner. Already honest; consider a short opening line: "In short: assume unlock can fail for 5 seconds after a stop; the lab's stand-in does." Fact is in the paragraph.
- 9-6:277 · "protective stop ... commonly associated with error code C153 or C157" - C157 never explained (C153 is in 9-3 L269). Low.
- 9-6:286-289 · stop semantics are exact; fine. "Recovering from a robot emergency stop requires manually releasing the emergency stop button before sending close safety popup, brake release, and play" - ok.
- 9-6 KT glossary traps: none; "protective stop" entry is "A controller-initiated stop caused by proximity to a limit" - fine for UR sense, but it will not tell a reader that it is a stop category from 5.4. OK.

### 10-1 Where Is the Robot?
- 10-1:221 · "It also builds on the wheel odometry in 6.6 Odometry" and 10-1:293 "Lessons 6.3 and 6.6 worked through the wheel-encoder version, and 6.5 covered the IMU." and :305 "Lesson 6.8 Intro to Kalman Filters introduces one common way of fusing sensors." - these assume optional Ch6 (and the reader as having read it) without saying it is optional. Rewrite: "(optional Chapter 6)" at first mention; and make sure 10-1 stands alone without 6.x: the lesson already explains odometry in plain words at L287, so only the pointer wording needs "if you read optional Chapter 6". Same at 10-4:273 "Finite State Machines (FSMs, 6.7)".
- 10-1:224 · "Nav2 does not require a lidar (light detection and ranging sensor)" ok. Long: "A vision or depth based positioning system can be equally successful, as long as the standards below are followed." fine.
- 10-1:232 · "ROS Enhancement Proposal 105 (REP 105)" - a new document type (like PEP); 3-x/4-x cover REPs? grep "REP" earlier chapters not checked; glossary "rep 105" exists for the popup. Low.
- 10-1:236 · "world-fixed frame in which the robot’s pose (position and orientation) is guaranteed to be continuous. It evolves smoothly, without discrete jumps. The price is drift, which can grow over time without any bounds." - plain-word lead is present; "discrete jumps", "bounds" are rewording of the quote. Fine; the paragraph is the one that gives "plain words first", good.
- 10-1:255-258 · "transform tree", "transformations" - "transform" never given a one-line definition though L255 gives the idea ("convert measurements between them"). Suggest at L258: "a transform (the position and rotation of one frame as seen from another)". Matches the 3-5 audit recommendation; no new fact (it is the definition used there too).
- 10-1:261 · "time-variant transformation library", "URDF", "static" - URDF expanded; glossary has urdf/tf2 (tf2 is KT; popup says "interpolates 3D spatial coordinate frames across a robot's kinematic chain over time" - heavy: "interpolates", "kinematic chain"). Glossary trap-lite: replace with "keeps track of how all the robot's coordinate frames are placed relative to each other over time".
- 10-1:270 · 37-word two-sentence unit "Each frame is a node in the tree..." fine. 
- 10-1:302 · "fuse them. It takes in N sensors of various types" ok.
- 10-1:311 · "updates the link from the map to the starting frame" - "starting frame" is not a defined frame (odom?). Rewrite: "updates the link from the map to odom". Small clarity fix.
- 10-1:313 · "motion capture" unexplained; low.
- 10-1:326 · "Each must subscribe to the topic that publishes the sensor_msgs/LaserScan message, set with its scan_topic parameter. By convention that topic is /scan, which is also the default." - ROS terms from Ch4 (topic, message, parameter), but a dense item for a first-time Nav2 reader; could go in a curious box.
- 10-1:330 · "AMR", "LiDAR", "RViz" unexpanded in the widget text (L330 is also a 46-word sentence). "AMR" is first used in Ch10 here; expansion appears later at 10-3:344 ("autonomous mobile robots (AMRs)") and 10-4:214. Expand at first use or use "mobile robot".
- KT glossary: "robot_localization" entry = "non-linear state estimation through continuous, multi-sensor fused Extended and Unscented Kalman Filters" - wrong register for beginners (Kalman is Ch6.8, optional). Replace with "A ROS 2 package that combines wheel, IMU and vision readings into one smooth odometry estimate" (matches 10-1 L302).

### 10-2 Costmaps
- 10-2:226 · "It is a regular two-dimensional (2D) grid of cells, each holding a cost from unknown, free, occupied, or inflated.[1] The costmap is searched to compute a global plan, or sampled to compute local control efforts." - "sampled", "control efforts", "global plan" (vs "local") unexplained; 10-2 L265-277 explains global vs local later. Rewrite: "The planner searches it for a route; the controller samples it to decide how to steer."
- 10-2:229 · "used as a potential field" - unexplained; drop or box.
- 10-2:249-253 · "/map topic", "PointCloud2", "LaserScan", "sonar and infrared sensors", "voxel layer ... three-dimensional (3D) data" - all but "voxel" are Ch4/Ch7 vocabulary. Add "(a voxel is a 3D pixel)" - standard fact, not in course; check ref [2]. Low-medium.
- 10-2:256-260 · "lethal obstacles", "inscribed radius", "exponential decay", "cost_scaling_factor" - 4 terms in a curious box (good) + L256 "lethal" in body (defined L229 as "lethally occupied: driving there means hitting something"). OK.
- 10-2:282 · "NavFn planner ... Hybrid-A*" - forward names (curious box); fine.
- 10-2:300 · "Map Server publishes the mask, paired with a filter info topic from the Costmap Filter Info Server" - 3 server names; dense for a newcomer, keep only the first sentence; move the rest into a curious box.
- 10-2:271 · "(10.3 covers the three servers)" - see item 3.
- KT popup check: all six KTs fine ("costmap layer" glossary uses "heuristic" - same word issue).

### 10-3 Planners, Controllers and Recoveries (not yet beginner-first; see items 2-4)
- 10-3:230 · "Each cell in that costmap grid holds an 8-bit number from 0 to 255... 254 means a lethal collision, and 255 means unknown space." Differs in presentation from 10-2:229 ("between 0 and 254") - both can be true (255 = unknown) but the reader sees 0-254 and 0-255. Say: "(10.2 said 0 to 254; the value 255 is kept for unknown cells)". "8-bit" unexplained.
- 10-3:234-240 · Layer names switch from "Static layer" (10-2) to "StaticLayer/ObstacleLayer" (10-3) without saying they are the same thing; "traces sensor beams", "lethal cell", "point clouds" unexplained.
- 10-3:262 · "A large value makes a sharp cliff that drops to zero fast, letting the robot pass through narrow corridors. A smaller value spreads a wide buffer that guides paths toward the open centerline of aisles." - fine; cites [2], [3] four times in a row (footnote noise, not jargon).
- 10-3:331-345 · Planner descriptions: "kinematically valid", "pose", "differential-drive", "omnidirectional", "Ackermann", "AMRs", "minimum turning radius", "heading", "reversing", "inflated cost values", "grid planner", "centerline" - 10+ unexplained terms in 4 short paragraphs. Ch6 (optional) has differential drive; 4-5 has some; Ackermann/omnidirectional/holonomic appear only here and 4-4/4-6 (holonomic). The table L354-385 (Planner Plugin / State Space / Kinematic Feasibility ... SE(2), Reeds-Shepp, angle_quantization_bins) is for experts. Suggest: keep three plain-word one-liners (point robot / centerline / car-like) and move the table and L411-414 to "For the curious".
- 10-3:438 · "Global planners run periodically at 1-2 Hz over the whole map. Controllers... run in a tight real-time loop at 20-50 Hz." - "Hz" used in Ch4/6 (grep); "real-time loop" unexplained; "cmd_vel" is a topic from 4-x. Add "(Hz = times per second)".
- 10-3:442-461 · Controller section: "Dynamic Window Approach", "critic plugins", "ObstacleFootprintCritic / BaseObstacleCritic", "PathAlignCritic ...", "lookahead point ('carrot')", "centrifugal skidding", "Model Predictive Path Integral (MPPI)", "Model Predictive Control (MPC) method", "gradient-based", "convex", "rollouts", "softmax", "multi-core central processing units (CPUs)", "SIMD". L461 verbatim: "MPPI Controller: Model Predictive Path Integral (MPPI) controller, an advanced Model Predictive Control (MPC) method.[7] Unlike older gradient-based MPC, it does not require smooth, textbook mathematical formulas to optimize a path." - 6+ unexplained terms in two sentences. Suggest: plain comparison table "tries many arcs / follows a carrot / tries thousands of random paths" and push all class names, critic lists and L549-553 into the curious box.
- 10-3:564 · "transform (TF) buffers without duplicating expensive memory instances" - jargon; reduce to "share the costmaps".
- 10-3:573 · "Short Message Service (SMS), Slack, or factory Supervisory Control and Data Acquisition (SCADA) systems" - acronyms are expanded but unneeded for a beginner; box or drop.
- 10-3:603-605 · Try-it prompts require choices among Ackermann, "1.2 m minimum turning radius", "inscribed radius 0.3 m", "kinematic parameters" - answers need the table; fine only if the table stays, else rewrite. These prompts are 35-50 words each.
- 10-3:268 (YAML) "update_frequency", "publish_frequency", "global_frame", "plugins: [...]", etc. Same as item 2.
- 10-3 KT glossary: "smoother", "route server", "recovery behavior", "waypoint following" are fine (plain). "planner" fine. "controller" is a trap (item 4).
- 10-3:597 (quiz) "automated guided vehicle (AGV)", "topological navigation graph" - not in body text except L425 "predefined navigation graph". Glossary has "agv". Quiz-only jargon; make quiz match body.

### 10-4 Behavior Trees, Actions and Lifecycle Nodes
- 10-4:217 · "a standard service call blocks the caller until the job finishes and cannot report progress along the way... An action server manages a long-running, asynchronous (non-blocking), and preemptible (cancelable) task." - service/action taught lightly in Ch4 (services; "action" only in turtlesim 4-4 L226/L364). Reasonable parentheticals present. OK. But "action client" appears at L264 and in the table ("Goal / Feedback / Result") with field types ("geometry_msgs/PoseStampedstring", "builtin_interfaces/Duration", "uint16"): the table is a wall of message types (L226-249). Suggest keeping the three plain rows (goal = target pose, feedback = progress, result = succeeded/aborted/canceled) and moving data types into a curious box. (Also the table cells have no separators in the text dump: "posebehavior_tree" / "geometry_msgs/PoseStampedstring" - check the HTML renders as separate cells/lines.)
- 10-4:261 · "facing forward (w: 1.0)" - quaternion not explained; see item 19.
- 10-4:273 · "Traditional mobile robot control often relied on Finite State Machines (FSMs, 6.7 (robotics-6-7.html))" - optional Ch6 pointer; ok as pointer but say "optional Chapter 6". Glossary "finite state machine" exists (not KT here).
- 10-4:276 · "BehaviorTree.CPP V4 library", "ticking its top root node at a steady rate, typically 10 to 100 hertz (10-100 Hz, or ticks per second)" - one sentence defines tick well. Move this definition before L264 (item 5).
- 10-4:288-304 · Node-category list uses "leaf nodes", "wrap ROS 2 action or service clients", "Euclidean", "instantaneous state", "concurrently" - 5 unexplained terms in four bullets; add an everyday example per category (the walking-through section does partially).
- 10-4:310 (curious box) · "For the curious: why state machines grow at O(N²)... causing exponential transition growth (O(N2) complexity)" - O(N²) is quadratic, not exponential, so the sentence contradicts itself and "O(N²)" is unexplained; flag for fact check against ref [4]/[5] (ref_claims.py 10-4 4). Heading and text both say it.
- 10-4:391 · "race conditions", "C++ constructor", "on_configure()", "callbacks", "threads" - L404 "the constructor must never read ROS parameters", L407 "it does not run callbacks, publish transforms" - "callback" is a glossary key (Ch4 KT) but not this lesson's KT; 4-1/4-2 use it before defining (see previous audit). Add "(callbacks: functions ROS calls when something happens)".
- 10-4:417 · "Normally, an operating system (OS) schedules program threads in a random order. Instead, the Nav2 Lifecycle Manager ... steps every server through its states in strict dependency order: map_server -> costmaps -> planner_server -> controller_server -> bt_navigator. Each managed node keeps a bond connection..." - the OS sentence reads as an unsupported contrast (ref [1] text does not say it per ref_claims; the quoted claim has no OS sentence). Verify, and likely drop. "bond connection" unexplained ("a heartbeat link between each node and the manager" - new fact; check ref [1]).
- 10-4:424 · output lines "active [3]" - what is [3]? (it is the lifecycle state id; also shows as the citation marker style). Rewrite: add to L436 "([3] is the numeric id of the active state)" - new fact; check ros2 docs or the lab 10-5 L444 which uses the same output.
- 10-4:445 · pointers 3.5 (DCO) and 4.10 (colcon test): correct and helpful. "DCO" expanded.
- 10-4 KT glossary: "action server" popup mentions "boolean for success" (navigatetopose) - mismatch with this lesson's table ("SUCCEEDED, ABORTED, CANCELED"). Fix glossary: "the result is a status (succeeded, aborted or canceled)" (fact from L249).
- 10-4:462 (Try it) "Trace the exact sequence of behavior tree node ticks" requires the unexplained Reactive nodes (item 6).

### 10-5 Lab: Send a Navigation Goal to Nav2
- 10-5:229 · "a computer running Linux on the x86-64 architecture ... standard user permissions. You do not need root access or sudo privileges." - x86-64 and root/sudo are not explained here; 4-3 covers x64 vs Arm64 and sudo (grep). Add "(x86-64: an ordinary Intel or AMD chip, see 4.3)". 4.3 also covers Windows 11 and macOS and WSL 2; this lab says nothing about them. A Windows/Mac reader should be told "this lab was only run on Linux" (the page does say "was not tested with apt"). Pointer to 4.3 would help. Do not claim it works in WSL (not tested).
- 10-5:232-238 · "RoboStack", "conda family of package managers", "Pixi", "micromamba", "channel" (KT, defined), "environment" (defined), "base environment", "source a system ROS install (for example one from /opt/ros)", "paths it sets conflict" - 4 undefined (conda, Pixi, base environment, "source"). "source" is taught in 4.3/4.5 (setup.bash glossary). Rewrite L238: "...Also do not 'source' (load) a system ROS install ..., because the two set up the same paths and conflict." and "conda (a package manager used outside ROS)" - minimal new fact; 10-5 L232 already says "conda family of package managers".
- 10-5:248 · `curl -Ls ... | tar -xvj bin/micromamba` and `eval "$(...)"` - L258 explains mkdir/cd/export/eval/activate but not the curl-pipe-tar line (download and unpack). Add one sentence "The curl line downloads micromamba and tar unpacks it into bin/." (explained in 4-3 L292 for curl). No new facts beyond the line itself.
- 10-5:251 · The create command is one 330-character line with five package names; fine to copy, but "ros-lyrical-ros-base ... nav2-minimal-tb3-sim" are never explained ("what are these five packages?"). Add "ros-base is core ROS 2; nav2-bringup starts Nav2; loopback-sim is the simulator from section 03; simple-commander is the Python helper from section 08". All four facts are in the lesson; nav2-minimal-tb3-sim is not (only "tb3_sandbox map" at L316) - needs ref [5]/[6].
- 10-5:313 · "RViz graphical visualizer", "Secure Shell (SSH)", "machine without a screen" - RViz is Ch4; SSH expanded but not explained (headless). Rewrite: "(SSH lets you work on another computer from a terminal)" - new fact, standard; check ref [5]. Low.
- 10-5:316 · "use_composition ... so all Nav2 servers start inside one process" - "composition", "process" (composable nodes are in glossary 'composable node', Ch4). Add "(4.2 called this composable nodes)" only if 4-2 does (glossary key exists, so probably yes).
- 10-5:318-349 · The log excerpt shows "Map server returned empty/invalid map (0x0, res=0.000), will retry" twice (L331, L338), which looks like an error to a newcomer; the lesson never says whether to worry. It does explain "Activating planner_server" pauses (L354). Add: "Lines saying 'empty/invalid map ... will retry' are normal at start-up in the recorded run" only if confirmed from the run record (the lesson reports it as "selected lines that Terminal 1 printed", so it is an observation). Also docking_server, following_server, collision_monitor, velocity_smoother appear in the log without mention (not in 10.3/10.4).
- 10-5:362 · "Timed out waiting for transform from base_link to map" - 10-1 taught map->odom->base_link; here "base_link to map" is the reverse and spans two links; add "(the whole chain map to odom to base_link; 10.1)". No new fact.
- 10-5:374 · "planner error code 208 ('Failed to create plan')" - exploratory-run detail, fine; no gloss needed.
- 10-5:379 · `ros2 topic pub --once /initialpose geometry_msgs/msg/PoseWithCovarianceStamped "{header: ..., pose: {pose: {position: ..., orientation: {w: 1.0}}}}"` - the doubled `pose: {pose:` and "WithCovariance" are unexplained; user must type this and then sees a huge covariance array (L381) with `...`. Add: "The pose is nested twice because the message also carries an uncertainty (covariance) that we leave at zero". Fact is in the message type name; check 4-4 for message typing.
- 10-5:484 · see item 19 (Quaternion/RPY).
- 10-5:495 · "A feedback message ... Goal tolerance is how close in position and angle..." - good, these are KT, defined before use in L498.
- 10-5:555 · "909 feedback messages in total" - a number from the recorded run; L616 says "900 feedback messages" in the other run - fine.
- 10-5:616 · "general_goal_checker with an xy_goal_tolerance of 0.25 meters and a yaw_goal_tolerance of 0.25 radians" - "yaw", "radians" unexplained (glossary goal tolerance says "0.25 rad for heading"); add "(yaw is the robot's heading angle)". Also 9-x units.
- 10-5:643-646 · Python: `localizer='robot_localization'` is explained and flagged as misleading (good). "rclpy.init()", "BasicNavigator", "TaskResult" - OK.
- 10-5:711 · 150-word bullet "Wait for Nav2" - the single most confusing paragraph in the lab: AMCL default, why bypass, misleading name. Suggest splitting into three short sentences or moving the last two into a curious box ("The name is misleading here..."); keep "Passing localizer='robot_localization' skips both checks and waits only for bt_navigator."
- 10-5:739-747 · "From here to a contribution" - good plain-language contribution path; the README/launch-file mismatch note is useful. No jargon issues.
- 10-5 KT glossary check: "loopback simulator" fine; "initial pose" fine; "user space" fine; "channel" fine.
- Acronym check: "ROS_LOCALHOST_ONLY=1" (L275, curious box) not explained; "LTS" expanded at L272; "API" expanded at L624; "SSH" expanded; "CLI" expanded at L498; "RViz" not expanded anywhere in the lab (Ch4 teaches it); "tb3" (TurtleBot3) never expanded: "tb3_loopback_simulation_launch.py", "tb3_sandbox.yaml".

### 11-1 Capstone: Simulated Work Cell
- 11-1:215-229 · "integrator" ("think like an integrator") not explained; glossary "system integrator" exists but is not KT here. Add "(an integrator is the person or company that builds robot cells for customers)" - glossary has a definition; check text.
- 11-1:243 · "PLC to robot handshakes, FAT and site acceptance test (SAT), and cycle time" - SAT expanded; FAT first expanded at L4 and again; fine.
- 11-1:255 · "e-Series (PolyScope 5) image", "PolyScope X" at L386 never defined in this lesson (2-6 L272 does). OK as link, add "(2.6 explains the two PolyScope versions)".
- 11-1:266-267 (curious) · "node-locked licenses", "Robotics One account" - box; fine.
- 11-1:323 · "DO0 gripper close, 1 = closed", "DI part_present = 1" - used before explained; I/O list is defined by example just before (good). "DO/DI" should be expanded as digital output/input at first use.
- 11-1:358 · 43-word sentence: "In PolyScope, power on and release the brakes, set the TCP and payload for your gripper (see 2.5), define a feature frame for the infeed fixture, and teach Home, the pick and place points and their approach points as in 2.6". Split into steps; "feature frame" (UR's term; 2.6 teaches "fixture frame"/user frame) - say "(the fixture frame from 2.6)".
- 11-1:361 · "work object" (ABB) - glossary "work object (user frame)" exists; 2.6 teaches. Fine.
- 11-1:375 · "effort control 'has no effect in URSim'" - "effort" unexplained (force/torque control); optional; add "(effort = torque or force commands)" - new fact; check ref [5]. Low.
- 11-1:386 / :398 · see item 20.
- 11-1:401 · "performance level a real cell needs" - glossary "performance level" exists (5.4?). Add "(5.4)". Safety text: keep exact.
- 11-1:406 · "limit switches", "interlocks", "pinch points", "calibration and material certificates" - inventory of FAT items; "interlock" is a glossary key (Ch5). Fine for a capstone, but "material certificates" unexplained; low.
- KT glossary trap: "safety configuration" glossary = "The validated, password-protected robot controller settings ... that no program or AI tool should change." The lesson's M3 asks the learner to set a safety configuration in a simulator and says (L401) "A safety configuration in a simulator is not a validated safety function." The word "validated" in the popup contradicts the lesson's own warning and "no ... tool should change" clashes with "Your M3 task is: 1. Password: set a safety password". Suggest popup add: "In a simulator it is practice only: not validated for a real cell."
- 11-1 KT "analytic rubric", "SafeMove", "safety planes": fine.

### 11-2 Capstone: ROS 2 Pick-and-Place with MoveIt 2
- 11-2:243 · "You will also read and edit C++. The MTC tutorial node, mtc_node.cpp, is written in C++.[3] Be ready to work in that language even if you write most of your other ROS code in Python." - missing knowledge: no lesson in the course teaches C++ (Ch4.6 teaches a Python package; Arduino C++ appears in the optional Ch6 as "C++"). Say what is needed: "You only need to change names and numbers; you do not need to write new C++." - this is a claim about the task (it is, from L427-445: rename groups, delete stages). Support: the lesson's own M3 text. Reasonable.
- 11-2:218-221 · One paragraph with: "ros2_control mock hardware", "Gazebo", "MoveIt Task Constructor (MTC)", "stages", "inverse kinematics (IK)", "grasp poses", "Franka Panda". IK expanded but not explained here (Ch2.8/4.8 do; glossary "inverse kinematics" exists); fine because prerequisites list them.
- 11-2:253-258 · Mock-hardware limit sentence verbatim: "UR’s simulation page lists several mock hardware limits: there is no TCP (tool center point) pose broadcaster, and the passthrough trajectory controller and force mode do not work.[4] In addition, the GPIO (general-purpose input/output) controller reports a failure when you try to set I/O (input/output)." - 5 unexplained terms (pose broadcaster, passthrough trajectory controller, force mode, GPIO controller). The takeaway is the last sentence ("you cannot check [gripper outputs] in mock mode"). Rewrite: lead with the takeaway, move the list into a curious box.
- 11-2:252 · "clone moveit_task_constructor on the humble branch ... or on the ros2 branch" - "branch" is a Git term taught in 3-x; ok. "ROS 2 release (Humble, Jazzy, Kilted, Lyrical)" vs course "Lyrical Luth" - fine.
- 11-2:344-352 · MTC explanation is good (generators/propagators/connectors) but "wrappers, serial containers, and parallel containers", "Cartesian planner", "joint interpolation", "OMPL (...sampling-based path planning algorithms)" appear in one paragraph; fine for a capstone, optional curious box.
- 11-2:359-372 · Stage list items "MoveTo 'open hand', to the named SRDF pose open" etc. - ok.
- 11-2:400-419 · C++ snippet: "SolidPrimitive::CYLINDER", "frame_id", "psi.applyCollisionObject(object)" - "frame_id: world" vs "Fixed Frame in RViz" is explained. Fine.
- 11-2:450 · "task.plan(5) searches until it has found 5 complete solutions" - "solution" jargon; ok.
- 11-2:525 · "log the seed" - "seed" (random number generator seed) unexplained; the clause "so that a failing case can be repeated exactly" gives the purpose. Low.
- 11-2:315/608 · Virginia Tech, ASEE rubric citations (see item 20). L608 sentence of 77 words in a curious box.
- Cross-refs: all prerequisite lessons 4.3, 4.6-4.9, 2.8 exist and match (4.8 MoveIt 2, 4.9 vendor drivers). 4.2 launch files referenced as "4.7 Launch files and parameters" - the 4-x numbering: verify 4.7 is launch (prior audit shows 4-7 launch arguments, matches). OK.

### 11-3 Capstone: Speed-Controlled Wheel
- See item 1 for the optional-Ch6 dependency. Also 11-3:224 "(see the nested servo loops in 6.4 (robotics-6-4.html))" and :241-246 pointers - the course says Ch6 "taught", and the lesson contains no standalone fallback.
- 11-3:221 · One paragraph packs: "quadrature encoder", "direct current (DC) gearmotor", "proportional-integral-derivative (PID)", "pulse-width modulation (PWM) duty cycle", "H-bridge driver", "state machine", "stalled shaft". Each is expanded or glossed in-sentence (good) but together 7 terms; an optional short "if these are new, 6.x" is the fix (item 1).
- 11-3:243 · CPR, "4x decoding", "interrupts" assumed; L390 says "64 counts per motor-shaft revolution when both edges of both channels are counted" - "edges of both channels" not explained here.
- 11-3:271 · "Only pins 2 and 3 can take external interrupts on these boards. A Mega adds 18, 19, 20 and 21, and a Nano Every can use every digital pin." - table cell; "external interrupts" explained at L387 (KT glossary: "interrupt"). OK.
- 11-3:275-276 · Spec cell: "Pololu 37D, 12 V, 30:1, 64 CPR encoder (#4752) ... stall torque 14 kg·cm at 5.5 A; 1920 counts per output revolution" - "30:1", "stall torque", "kg·cm" - 1920 is derived at L390; table appears before the explanation. Add "(30:1 = the gearbox turns the output shaft once per 30 motor turns)" - standard; the lesson uses it at L390 ("64 times the gear ratio").
- 11-3:301-305 · TB6612FNG vs L298N: "MOSFET", "bipolar", "voltage drop" - ok; "bipolar" unexplained, in curious box.
- 11-3:309 · "stall current" (KT) explained in-sentence; good.
- 11-3:387 · "Pin 3 can also produce PWM, but you need it for the encoder here." fine.
- 11-3:390 · "32-bit count", "application programming interface (API)" expanded.
- 11-3:393-399 · RPM formula as LaTeX; worked example is clear. OK. L402 "M1 check ... it should be close to ±1920" OK.
- 11-3:415-425 · "analogWrite() ... pins 9 and 10 run at 490 Hz and pins 5 and 6 at 980 Hz", "dead zone" (explained), "anti-windup", "bumpless transfer", "derivative kick" - PID library bullet list uses 5 terms (windup and kick are KT/Ch6). Fine given Ch6, but mark as such.
- 11-3:476 · "steady-state error", "overshoot", "integral gain" - Ch6 terms.
- 11-3:504 · "Detecting a stall or a lost encoder. Both look the same from the controller's point of view" - a fragment sentence ("Detecting a stall or a lost encoder.") reads as a typo; fix as "Detecting a stall or a lost encoder: both look the same..." (grammar, not jargon).
- 11-3:249-ish safety paragraph (47-word sentence) - fine; 11-3 safety bullets L325-331 exact and readable.
- 11-3 acronyms: "IDE" expanded; "PJRC" (company) unexpanded; "MIT license" (Ch3). "ISR" expanded. "CPR" expanded at L243 (review list) but not at L275/L270 "64 CPR encoder" which comes first in the table order? L243 is earlier; fine.
- 11-3 KT glossary: "cpr" popup "Counts Per Revolution: the total number of decoded state transitions (up to 4x PPR) registered..." - "PPR" unexplained and "decoded state transitions" heavy. Fix: "Counts Per Revolution: how many counts the controller sees per full turn of the shaft; for this encoder 64 per motor turn, times the gear ratio at the output shaft".

### 11-4 Capstone: An Open-Source Cell Monitor
- 11-4:215 · "stand-in servers from the labs in 8.3 and 9.6. ... the test image publisher from 7.6" - cross-refs correct (8-3 fake_ur_server.py, 9-6 fake_dashboard_server.py, 7-6 cam2image). Good. But 11-4:277 "pymodbus==3.16.1" - pip pin syntax unexplained; and "Python 3" vs python/python3 inconsistency.
- 11-4:290 · "Put up to 16 on/off signals in one general-purpose register (UR's general-purpose registers are 128 to 255)" and objective "Read and write packed handshake bits" - "packed bits"/bitmask never taught in Ch8 (grep "bitmask": none). 8.3 teaches registers; the step "pack 16 booleans into one number" is missing knowledge for a newcomer. 11-4:388 uses "handshake bitmask patterns". Suggest one line: "Bit 0 is the lowest binary digit of the register's number, so a register holds 16 on/off flags (e.g., 0b0000000000000101 = bits 0 and 2 on)" - new fact (basic binary); and check 8-3 `build_index.py 8-3` for "integer_to_binary_list" (glossary has "integer_to_binary_list" key, so 8.3 probably covers this: then just cite "see 8.3").
- 11-4:291 · "threshold or contour count, as in 7.3 and 7.6" - cross-ref ok; "contour count" 7.x.
- 11-4:288-308 · "LICENSE, README, CONTRIBUTING, code of conduct, code owners, Checks tab, fork, dev branch" - all Ch3 vocab; the section is explicitly "as a newcomer" and mostly plain. Good. L307 "code owners are not automatically asked to review it" - "code owners" is the only unexplained term; add "(people GitHub names to review changes to certain files)" - new fact; check ref [9].
- 11-4:383 · "source the local workspace overlay" - "overlay" is in glossary (Ch4) and "source" 4.3; fine; "colcon build --packages-select cell_monitor" new flag; low.
- 11-4:385 · "pytest suite under test/" - pytest not introduced (Ch3/4.10 colcon test?). Low.
- 11-4:218 · UR safety quote: "robot stops must never be acknowledged and reset automatically; resuming must be a deliberate action by a person" - safety statement; exact and consistent with 9-2 L300. Fine.
- KT glossary: "cell monitor", "maintenance log", "draft pull request" - all fine.
- 11-4 sentence >35 words: L366 (37, a requirement list) only.

---

## C. Sentence-length scan (body sentences over 35 words, citations removed)
Real long sentences worth splitting (the other script hits were quotes, widget text or merged citations):
- robotics-9-2.html:287 (57 words, OSHA sequence; safety text, curious box: only add structure, keep wording)
- robotics-9-3.html:338 (58, NFPA quote; leave)
- robotics-10-1.html:330 (46, widget description)
- robotics-10-4.html:382 (45): "RoundRobin tries stronger actions one by one: first clearing both local and global costmaps, then spinning 90 degrees (1.57 radians, or rad) ..." (a list; make bullets)
- robotics-11-1.html:358 (43), :398 (40), :372 (36), :409 (36)
- robotics-11-2.html:383 (41), :608 (77, curious box)
- robotics-11-3.html:230 (41), :249 (47)
- robotics-11-4.html:366 (37)
(Longer paragraphs rather than sentences are the problem: 11-1:386 about 230 words, 11-1:398 about 190, 10-5:711 about 150, 9-6:317 about 180, 10-3:461 about 100.)

## D. Cross-reference check (summary)
- OK: 9-1 -> 1.7, 5.4, 1.6, 2.5, 9.5; 9-2 -> 5.4, 1.7, 9.1; 9-3 -> 1.6, 5.4, 2.5, 9.1; 9-4 -> 2.5, 8.1, 8.3, 8.6, 9.2; 9-5 -> 1.6, 2.5, 9.3; 9-6 -> 8.3, 5.4, 9.2, 9.3; 10-2 -> 10.3 (forward, said "covers"); 10-4 -> 10.3, 3.5, 4.10, 10.5; 10-5 -> 10.1-10.4, 4.1, 4.3, 4.4, 3.5, 4.10; 11-x prerequisites correct.
- Problems: 9-5:263 (over-claims what 9.3 showed, see 9-5 list); 9-1:389 forward concept (backdrive, item 13) and 9-1:317 relies on Ch6.3 absolute encoder concept; 10-1:221/293/305 and 10-4:273 and 11-3 (all) rely on optional Ch6 without saying so; 10-2:218 and 10-3:218 use terms taught later (10.3/10.4).

## E. Acronym check (first use in lesson, not expanded)
- 9-1: NIST (quiz only, L419); "ZERO" capitalised as if an acronym (L376).
- 9-2: CFR (L221); CB3 (L330, product name).
- 9-4: none beyond "Joule" unit; "mains".
- 9-5: CoG expanded, "RPY" n/a; "SD", "USB" expanded; "IRB 120" (product), "FlexPendant".
- 9-6: "ASCII" (objective only); "IP", "TCP/IP" (8.x).
- 10-1: AMR (L330 widget), RViz (L330), VIO/IMU expanded, "REP" expanded.
- 10-2: "2D/3D" ok; "SLAM" expanded at L249 (also used L249 after "Simultaneous Localization and Mapping (SLAM)" good).
- 10-3: YAML (L265); "Hz"; "A*", "SE(2)", "SIMD" (expanded in curious box), "AGV" (quiz only); "AMRs" expanded L344.
- 10-4: all expanded (AMR L214, BT L220, XML L264, OS L417, DCO L445).
- 10-5: RPY (L485), tb3 (TurtleBot3) (L311), RViz, "LTS" ok.
- 11-1: DO/DI (L323, L328), "E-stop" (L406), "ID" ok, "ASEE" none.
- 11-2: IK expanded at L221 after use in L218? (L218 says "ros2_control mock hardware" no IK) fine; "ASEE" expanded; "GPIO" expanded.
- 11-3: PJRC (L257), "ST" expanded, "IDE" expanded.
- 11-4: "PR(s)" expanded; "IP" expanded.

## F. Counts
Findings: 20 top-list items + about 135 further findings (9-1: 7, 9-2: 9, 9-3: 8, 9-4: 12, 9-5: 12, 9-6: 9, 10-1: 11, 10-2: 8, 10-3: 14, 10-4: 12, 10-5: 18, 11-1: 10, 11-2: 8, 11-3: 11, 11-4: 7) = about 155 total. Glossary popup traps: 4 (10-3 "controller", 11-1 "safety configuration", 10-1 "robot_localization"/"tf2" register, 10-4 "action server"/"navigatetopose" result type, 11-3 "cpr"). Optional-Ch6 dependencies: 11-3 (whole lesson), 10-1 (3 places), 10-4 (1), 9-1 (absolute encoder concept).
