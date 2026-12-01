# Step 85 notes: Ticket D (9-1, 9-3 to 9-6)

## Changes
- 9-1 | The biennial job is about memory | absolute encoder (no gloss) -> added two-sentence gloss defining absolute encoder as a rotary sensor with unique digital code keeping position through power cycles, with optional Ch6.3 pointer | `assets/js/glossary-data.js` ("absolute encoder", "sensor") and `robotics-6-3.html` `<h1>`
- 9-1 | Hyundai Robotics describes the same idea | serial encoder (no gloss) -> added "(an encoder whose position data is read digitally, as covered in optional 6.3 Encoders and Shaft Encoders)" in uncited sentence 1 | `robotics-6-3.html` L236, L434 ("digital serial interface")
- 9-1 | Not every robot follows a fixed regreasing calendar | harmonic reducers (no gloss) -> added uncited sentence defining harmonic reducers as compact, stiff joint gearboxes with almost no backlash (wiggle room) | `robotics-1-6.html` L317, L319 ("compact, hollow-shaft gear units", "stiff, compact gearboxes... almost no backlash") and `assets/js/glossary-data.js` ("reducer")
- 9-1 | If a part is not in an acceptable state | screw tightness is measured in newton-meters (Nm) -> screw tightness (torque, the turning effect of a force, as in 1.6 Robot Anatomy and Coordinate Frames) is measured in newton-meters (Nm) | `robotics-1-6.html` L313 ("torque... the turning effect of a force")
- 9-1 | Backdrive: test it on all joints | Backdrive: test it on all joints -> Backdrive (9.3 Mechanical Problems covers this operating mode, which releases joint brakes where needed): test it on all joints | `assets/js/glossary-data.js` ("backdrive mode") and `robotics-9-3.html` L241 and `<h1>`
- 9-1 | How do reactive, preventive and predictive maintenance differ | what did NIST find about downtime -> what did the study in Section 01 find about downtime | `robotics-9-1.html` Section 01 (removes unintroduced acronym from Check your understanding)
- 9-3 | Inside each joint, gearboxes can have a little play | no gloss for cycloidal gears / backlash-free -> added uncited sentence linking 1.6 and explaining cycloidal gears as stiff, compact gearboxes built to have almost no backlash (wiggle room) under heavy loads | `robotics-1-6.html` L319 ("RV (cycloidal) gears... stiff, compact gearboxes built to have almost no backlash")
- 9-3 | A robot that stops again and again | no gloss before L258 "better use of blends" -> added uncited note defining blend as rounding a corner near a programmed point without stopping | `robotics-2-6.html` L235, L351 and `assets/js/glossary-data.js` ("blending (zone)")
- 9-4 | Your main troubleshooting tool is a digital multimeter | make sure the test leads themselves are intact -> "ohm out" (check the resistance of) the test leads to make sure they are intact | `robotics-9-4.html` L221 ("verify the resistance measurement is close to zero")
- 9-4 | Do not worry if you touch the probe tips | opposite polarity terminals (no polarity gloss) -> added uncited sentence explaining fixed positive (+) and negative (-) polarities | `robotics-8-1.html` L221 ("DC circuits maintain fixed positive and negative polarities")
- 9-4 | A functioning electrical fuse displays continuity | whatever caused the overcurrent -> whatever caused the overcurrent (excess current) | `robotics-9-4.html` L313 ("Drawing too much current")
- 9-4 | A wiring mistake can also happen | circular quote for sinking/sourcing -> added plain-words sentence before quote explaining sourcing (+ rail) and sinking (- common rail) | `robotics-8-1.html` L224 ("sourcing pushes current out from the positive (+) supply rail, while sinking lets current flow in toward the negative (-) common rail")
- 9-4 | The PLC input type matters as well | The PLC input type matters as well as the sensor -> expanded lead-in to note two-wire vs three-wire sensors do not fit every PLC input equally | `robotics-9-4.html` L299 (summarizes the paragraph's own sentences)
- 9-4 | Universal Robots' error list shows | dense C749A1 error paragraph -> added plain-words takeaway explaining overloaded output = drawing too much current and telling beginners not to worry about unit details | `robotics-9-4.html` L313, L319 ("Drawing too much current")
- 9-4 | A missing I/O supply has its own code | Safety Control Board unglossed -> added parenthetical noting Safety Control Board is one of the controller boards introduced in 9.2 | `robotics-9-2.html` L306 ("controller boards... Safety Control Board") and `assets/js/glossary-data.js` ("Safety Control Board")
- 9-4 | A watchdog is a timer that raises an error | zero hertz update frequency opaque -> added short summary sentence after `[13]` sentence | `robotics-9-4.html` L349 sentence 1 ("timer that raises an error when expected messages stop arriving")
- 9-4 | Brief drops that come right back | `0x0310` to `0x0313` unexplained -> added parenthetical noting `0x` prefix marks hex addresses like the hex codes in 8.3 | `robotics-8-3.html` L395, L440 ("hex")
- 9-4 | EtherCAT also checks whether every slave | Working Counter / frame unexplained -> added two uncited sentences explaining EtherCAT frame path and Working Counter check | `robotics-8-2.html` L292, L295 and `robotics-8-1.html` L346 ("working counter in the frames to confirm cyclically that all nodes are working with consistent data")
- 9-5 | On ABB robots, each motor has a resolver | resolver (no gloss) -> resolver (the position sensor on the motor that measures its angle) | `robotics-9-5.html` L218, L221 ("position sensors", "measures its angle")
- 9-5 | Updating the revolution counter is necessary | positioner axes (no gloss before L227) -> added uncited parenthetical defining positioner from 1.7 | `robotics-1-7.html` L287 ("a positioner (a motorized table that turns or holds the workpiece)")
- 9-5 | The first step is to move the robot | Then you update the counters on the FlexPendant -> Then you update the counters on the FlexPendant (ABB's handheld teach pendant, 2.1 Types of Programming) | `robotics-2-1.html` L249, L258 ("ABB FlexPendant")
- 9-5 | A backup battery keeps those turn counts alive | unsynchronized robot (not explained before L231) -> added clause explaining that losing turn counts makes the robot unsynchronized | `robotics-9-5.html` L231 ("keeps those turn counts alive")
- 9-5 | The tool data also includes the load | 9.3 showed the same point for UR: wrong payload settings are a common cause of protective stops -> 9.3 Mechanical Problems listed payload among the installation settings to check after repeated protective stops | `robotics-9-3.html` L272 (lists payload as an installation setting to check)
- 9-5 | On a UR robot, you can let PolyScope calculate | tool output flange (no gloss) -> added "(the mounting surface at the wrist where the tool bolts on, 1.6 Robot Anatomy and Coordinate Frames)" | `robotics-1-6.html` L384 ("wrist flange (the mounting surface at the end of the arm where the tool bolts on)")
- 9-5 | After fitting a matching joint | PolyScope X unexplained -> added "(PolyScope X is UR's newer software alongside PolyScope 5, 2.6 Your First Pick-and-Place)" | `robotics-2-6.html` L272 ("the newer PolyScope X software")
- 9-5 | What data must be copied during a manual backup | 40-word answer sentence -> split at "(but UR's..." into two sentences | `robotics-9-5.html` L390 (Rule 8 sentence-length split)
- 9-6 | The Universal Robots Dashboard Server allows | unexpanded TCP/IP, IP, unexplained socket/port -> added three short uncited sentences expanding TCP/IP and IP and defining TCP socket and port | `robotics-8-1.html` L332, `robotics-1-4.html` L434, `assets/js/glossary-data.js` ("TCP socket")
- 9-6 | UR's page is not consistent | long five-second rule paragraph -> added opening plain summary sentence ("In short, assume unlocking a protective stop can fail for 5 seconds after the stop; this lab's stand-in server enforces that wait.") | `robotics-9-6.html` L317 (summarizes the paragraph's own sentences)
- 9-6 | To make reading and writing lines easier | wrap the network socket / buffered text stream -> pass the network connection / sets up a text stream that handles lines for you | `robotics-9-6.html` L334 (uses words already in the sentence)
- 9-6 | Why does the Dashboard Server report | 36-word question and 44-word answer sentence -> split each into two sentences | `robotics-9-6.html` L535, L536 (Rule 8 sentence-length split)

## Skipped (already fixed)
- 9-1 | Universal Robots (UR) recommends a service check ("at least bi-annually") -> already admits ambiguity in the next sentence
- 9-1 | Following those routine checks ("joint-position memory") -> explained in L317
- 9-1 | Denso Robotics lists jobs ("biennial") -> already glossed as "(every two years)" in L311
- 9-1 | A CMOS (complementary metal-oxide-semiconductor) battery -> already expanded at L361 and explained in L391
- 9-1 | Freedrive ("set the correct TCP, payload and center of gravity") -> TCP expanded at L383; payload/CoG taught in 2.5
- 9-3 | Section 05 ("rigid couplings", curious box terms) -> pair clear from context; advanced terms already in curious box
- 9-3 | igus quotes National Fire Protection Association (NFPA) 79 -> quote; leave per Rule 3
- 9-3 | If the arm stops very close ("jog") -> taught in Ch1-2
- 9-4 | You must turn off power ("de-energized") -> already glossed in the immediately preceding sentence
- 9-4 | Two-wire sensors cause a different limit ("series connection") -> already explained in same paragraph
- 9-4 | Section 05-06 ("internal 24V supply", "PROFINET", "8.3/8.6" cross-refs, acronyms) -> accurate and already expanded
- 9-4 | The PLC input type matters ("type 1, type 2, and type 3") -> kept `[7]` sentences in body rather than moving to curious box because Rule 3 forbids moving `<sup>` citations
- 9-5 | Error C364A1 ("type disagreement"), CoG (expanded L271), 4-5-6 backup paragraphs -> `[6]` and `[8]` sentences kept in body rather than moved to curious box per Rule 3
- 9-6 | newline (`\n`), Remote Control mode, C157, ASCII (objective only, not in body) -> already explained or low

## Needs a source
- 9-1 | Move the arm to its ZERO position (L376) -> "ZERO position" undefined/capitalized; needs UR ref [4] check (also isolation step: see Safety)
- 9-1 | What did NIST find (L419 / L221) -> expanding "NIST" ("National Institute of Standards and Technology") needs ref [1] check
- 9-3 | backdrive mode... before initializing (L241) -> "initializing" never explained; sentence supported by `[1]`
- 9-3 | Gather the information... crash report (L286) -> "crash report" undefined; bullet in `[3]` list
- 9-3 | For the curious: how gearbox makers measure backlash (L232) -> "hysteresis loss" undefined; sentence supported by `[2]`
- 9-3 | A properly engaged joint brake... brake pin (L300) -> "brake pin" gloss needs ref [4] check (also safety text: see Safety)
- 9-3 | C-tracks (L341), jacket materials (L352), strain relief (L353) -> definitions need refs [5] and [8] check; sentences carry `[5]`/`[8]`
- 9-4 | Measuring AC input voltage... mains, neutral, line (L224) -> "mains", "line", "neutral" need Fluke ref [1] check
- 9-4 | Digital multimeters take snapshots... transient events, oscilloscope (L230) -> definitions need Fluke ref [1] check
- 9-4 | solid-state sensors (L276) and TRIAC (L290) -> "solid-state" definition and TRIAC expansion need ref [5] check
- 9-4 | PLC scans / scan cycle (L296) -> "scan" / "scan cycle" never defined in Ch1-8 or glossary; needs ref [5] check
- 9-4 | C15-C0 terminals, inductive clamping energy, Joule, frequency converter (L319, L325) -> unit/component definitions need refs [8]/[9] check
- 9-4 | zero hertz update frequency (L349) -> meaning needs UR ref [13] check
- 9-4 | Working Counter (L358) -> exact slave-update mechanism needs ETG ref [14] check
- 9-5 | synchronization marking, mechanical unit (L227) -> ABB meanings need ref [1] check
- 9-5 | weaves during welding (L260) -> "weaving" definition needs ref [1] check
- 9-5 | the inertia (L271) -> definition of inertia needs ref [4] or Ch2.5 source check
- 9-5 | Backup terms: root folder, partition, robot image, bootable storage device (L358-379) -> definitions need refs [6]/[8] check
- 9-6 | `python` vs `python3` command note (L424, L428, L494, L497) -> gap in both 8.3 and 9.6; needs lab platform check

## Safety: for Opus
- 9-1 | Move the arm to its ZERO position if possible, turn it off and disconnect the power cable from the control box. (L376) -> energy-isolation step; kept exact per Rule 2 (also flagged for ZERO position source check)
- 9-3 | If there was no collision, the robot is working too close to its limits... (L258) -> stop-handling rule supported by `[4]`, 38-word sentence; kept exact per Rules 2 & 3
- 9-3 | temporarily lower the force limit... raise the force limit in steps of 5N (L275-L276) -> safety-setting rule; kept exact per Rule 2
- 9-3 | When the robot detects that a joint brake system failed to engage... (L294-L303) -> brake safety behavior and brake pin / brake solenoid wording; kept exact per Rule 2
- 9-4 | Before opening an enclosure, apply the lockout/tagout steps from 9.2... (L218) -> electrical/LOTO safety sentence; kept exact per Rule 2
- 9-6 | Recovering from a robot emergency stop / protective stop recovery sequence (L283-L289, L297) -> stop-recovery semantics; kept exact per Rule 2

## Summary
Edited `robotics-9-1.html`, `robotics-9-3.html`, `robotics-9-4.html`, `robotics-9-5.html`, and `robotics-9-6.html` inside `<article>` only, keeping all citations, safety wording, and 9.6 code/output blocks intact, and wrote `docs/handoff/step-85/notes-D.md`.
Resolved top-list items 13-18 and audit cross-reference/jargon/acronym/sentence-length issues using only definitions already present in the lessons, earlier lessons, and `assets/js/glossary-data.js`.
Fixed the cross-reference overstatement in 9.5 (L263) about 9.3 protective stops, expanded `TCP/IP` and `IP` in 9.6 (L221), removed the unintroduced `NIST` acronym from 9.1's self-check question, and split long sentences in 9.5 and 9.6.
Unresolved items needing primary-source checks (`ZERO position`, `NIST` expansion, `initializing`, `hysteresis`, `brake pin`, `C-tracks`, `mains`/`line`/`neutral`, `solid-state`, `PLC scan`, `0 Hz`, `Working Counter` update detail, `weaving`, `inertia`, backup terms, `python`/`python3`) are listed under `Needs a source`.
Safety and energy-isolation passages in 9.1, 9.3, 9.4, and 9.6 were left untouched and logged under `Safety: for Opus`.
No shell commands were run (per rules); site checks (`site_sync.py --check`, `check_site.py`) have not been executed in this run.
