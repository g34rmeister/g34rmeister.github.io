# Step 85 notes: Ticket F (Ch1-2 jargon pass)

## Changes
- `1-1` | Optional on first reading. This section explores | `You will build these ideas in lesson 6.7` -> `You will build state machines, which work like a simple sequencer, in lesson 6.7` | `robotics-1-1.html` L468 ("state machines in lesson 6.7 work like a simple sequencer")
- `1-2` | Jacquard's punched cards spread quickly | `(see 5.3 Robots and Society)` -> `(covered later, in 5.3 Robots and Society)` | `robotics-1-2.html` L282 (rephrased existing forward link)
- `1-2` | In plain words: before you read the table | moved plain-words paragraph above 1970s table and added payload, minicomputer, and microprocessor glosses | `robotics-1-2.html` L351, L363-364, L370; `robotics-1-3.html` L286 ("Payload is how much weight it can carry"); `robotics-1-6.html`
- `1-2` | In plain words: ROS is free software | `not have to write everything yourself.` -> `not have to write everything yourself. (Lesson 3.1 explains what open source means.)` | `robotics-3-1.html` L198, L212-227
- `1-3` | The 3D robot arm needs JavaScript | rewrote widget note (after reverting `diff-F.txt` `nudge` and `lesson 1.6 explains jog`) -> `jog it in the base or tool frame. You can also teach points and play them back as MoveJ (joint moves) or MoveL (straight-line moves). Lesson 1.4 introduces jogging (moving the arm by hand with buttons), and lesson 1.6 explains frames, inverse kinematics, MoveJ and MoveL.` | `robotics-1-4.html` L309; `robotics-1-6.html` sections 08, 10, 12
- `1-3` | You configure a cobot's speed and force limits | `is a common example.[15]` -> `is a common example.[15] (Lesson 2.2 introduces PolyScope, Universal Robots' touchscreen programming interface.)` | `assets/js/glossary-data.js` (`PolyScope`); `robotics-2-2.html` section 06
- `1-3` | Why does this matter? A cobot holding a knife | `(shown in lesson 5.4).` -> `(shown later in 5.4 Making a Robot Cell Safe).` | `robotics-5-4.html` L203 (`<h1>`)
- `1-3` | Visual markers: colored tape or printed | `markers that a camera tracks, such as AprilTags...` -> `square patterns a camera can recognize, like a QR code, such as AprilTags (visual fiducial markers used by robot cameras for precise localization, meaning finding where the robot is).` | `robotics-1-3.html` L426-427 ("locates itself"); `assets/js/glossary-data.js` (`AMCL`: "finds the robot's pose")
- `1-3` | Safety standards: mobile robots have their own | added after `[26]` -> `(An integrator is the company that designs, builds, programs, safeguards and tests a robot cell for a factory; see 1.7 The Industrial Robot Cell.)` | `assets/js/glossary-data.js` (`system integrator`); `robotics-1-7.html` L203, L239, L408
- `1-4` | Unexpected motion while programming | reverted inside-sentence edit and added separate gloss after sentence -> `or used a pendant with no enabling device. (Here, a pendant is the handheld unit you use to jog, teach, and test the robot.)` | `robotics-1-4.html` L258 ("teach pendant is the handheld unit you use to jog, teach, and test the robot")
- `1-4` | This one example uses every topic above | added after `tool velocities.` -> `(You can skip the matrix and calculus terms on a first read; lesson 1.6 and lesson 6.10 introduce them step by step.)` | `robotics-1-4.html` L320, L354; `robotics-6-10.html` L221
- `1-4` | Simulators: run a robot in simulation | split 38-word sentence -> `Gazebo Jetty; users who cannot` -> `Gazebo Jetty. Users who cannot` | `robotics-1-4.html` L397 (Rule 8 split)
- `1-4` | In plain words: if you follow this course | added plain-words paragraph below release table explaining Lyrical vs Jazzy and five-year LTS maintenance | `robotics-1-4.html` L397, L420; `assets/js/glossary-data.js` (`long-term support`); `robotics-2-4.html` L344-347; `robotics-4-3.html` L222-228
- `1-4` | IP addresses and subnets: these are how | reverted unsourced `same local group` gloss and added Try it 3 pointer -> `same subnet to communicate. (You will work with subnet masks in Try it 3 below.)` | `robotics-1-4.html` L525
- `1-4` | In plain words: TCP is like registered mail | `without checking if it arrived.` -> `without checking if it arrived. In ROS 2 (covered later in lesson 2.4 and Chapter 4), separate robot programs called nodes send messages over UDP using DDS.` | `robotics-1-4.html` L433; `assets/js/glossary-data.js` (`node`, `DDS`, `UDP`)
- `1-4` | OPC Unified Architecture (OPC UA): defines | added after `[22]` -> `(In plain words, it lets plant machines and IT systems exchange structured data across different brands; see lesson 8.5.)` | `assets/js/glossary-data.js` (`OPC UA`); `robotics-8-5.html` L224
- `1-4` | Treat assembly as enrichment | `Treat assembly as enrichment.` -> `Treat assembly as enrichment (again, you can skip this section on a first read).` | `robotics-1-4.html` L469
- `1-5` | The fleet includes Hercules | added after `[10]` -> `(Lesson 5.5 explores AI models in robotics.)` | `robotics-1-5.html` L509; `robotics-5-5.html` L202
- `1-5` | Teams also used other survey robots | `In TEPCO's account` -> `In the Tokyo Electric Power Company's (TEPCO's) account` and added `(Here, sieverts measure radiation dose.)` | `robotics-1-5.html` L476 ("resist radiation... dose rate... total dose... sieverts (Sv)"), L483 ("Tokyo Electric Power Company (TEPCO)")
- `1-6` | In plain words: RV (cycloidal) gears | added plain-words summary of RV and strain-wave reducers having almost no backlash | `robotics-1-6.html` L313, L316-317
- `1-6` | Datasheets like the three in section 05 | `or work objects re-taught` -> `or work objects (part reference frames, see section 08) re-taught` | `robotics-1-6.html` L404 (section 08)
- `1-6` | A bare robot arm cannot weld | `onto the wrist flange, and` -> `onto the wrist flange (the mounting surface at the end of the arm where the tool bolts on), and` | `robotics-1-6.html` L387 ("mounting surface")
- `1-6` | Think of giving directions | `even if a fixture moves.` -> `even if a fixture (the mount that holds the part, shown in the diagram below) moves.` | `robotics-1-6.html` L404, L413 (diagram)
- `1-6` | The 3D coordinate frames explorer needs JavaScript | `Roll-Pitch-Yaw orientation, and see Euler gimbal lock at 90 degrees pitch.` -> `Roll-Pitch-Yaw orientation (three rotation angles), and see Euler gimbal lock at 90 degrees pitch (covered later in lesson 2.3).` | `robotics-1-6.html` L294; `robotics-2-3.html` L277
- `1-6` | What a target stores. You will | `use RAPID targets again in lesson 2.3` -> `meet RAPID targets later in lesson 2.3` | `robotics-1-6.html` L423 (forward-reference tense fix)
- `1-6` | Optional on first reading. This section explains | `see how calibration works in practice in lesson 9.5` -> `see how TCP teaching and calibration work in practice in lesson 2.1, lesson 2.6, and lesson 9.5` | `robotics-2-1.html` L348; `robotics-2-6.html` L294; `robotics-9-5.html` L255-260
- `1-6` | Linear moves (linear interpolation) and circular moves | added after `[21]` -> `(confdata, introduced in section 08, picks one arm posture when several could reach the same pose.)` | `robotics-1-6.html` L431 (section 08)
- `1-6` | ABB: fine stops exactly at the point / FANUC: FINE | added plain-words glosses for `z50`/`zonedata` (50 mm corner rounding, lesson 2.3) and FANUC blending | `robotics-1-6.html` L547, L550; `robotics-2-3.html` L280; `assets/js/glossary-data.js` (`blending (zone)`)
- `1-6` | Connecting to lesson 2.3 / In the RAPID example | renamed callout to `Preview of lesson 2.3 (optional: revisit after 2.3)`, added skip note, and marked Try-it item 3 optional after 2.3 | `robotics-1-6.html` L556-570 (forward-reference fix)
- `1-7` | 5. Part presentation: the hardware | `fixtures, and pallet stations` -> `fixtures (frames that hold the part in place, lesson 1.6), and pallet stations` | `robotics-1-6.html` L395, L404
- `1-7` | In most cells, the cell PLC is in charge | added after `[16]` -> `(Here, a bit is a single on/off signal, and the update time is how often the loop refreshes.)` | `robotics-1-7.html` L342, L358-388; `assets/js/glossary-data.js` (`cyclic communication`, `read_port_register`)
- `1-7` | Optional on first reading. This section traces | `walk through these steps in lesson 11.1` -> `plan, simulate, and test a small cell yourself with a FAT-style checklist in lesson 11.1` | `robotics-11-1.html` L220, L404-410
- `1-7` | Simulation can save robot time | added after `[26]` -> `(A digital twin is a virtual 3D copy of the cell used to test and program offline; see lesson 2.4.)` | `assets/js/glossary-data.js` (`digital twin`); `robotics-2-4.html`
- `1-7` | A fuller sequence runs FAT | added after `[28]` -> `(That punch list is the list of open problems to fix.)` | `robotics-1-7.html` L436 ("open points still to fix")
- `1-7` | In a machine-tending cell, the robot loads | `raw blanks into a CNC machine` -> `raw blanks (uncut parts before machining) into a CNC machine` | `robotics-1-7.html` L449, L452 ("raw blanks into a CNC machine and unloads finished parts... machining time")
- `2-1` | On Universal Robots e-Series arms | added after `[15]` -> `(A safety plane is a virtual 3D wall you set up in the controller; see lesson 2.2.)` | `assets/js/glossary-data.js` (`safety planes`); `robotics-2-2.html` L403
- `2-1` | Kinematic Calibration: For demanding jobs | `corrected kinematic parameters.` -> `corrected kinematic parameters (such as link lengths, joint zeros, and gear ratios).` | `assets/js/glossary-data.js` (`kinematic calibration`)
- `2-1` | Software Cost / Requires a separate simulation | `a PC workstation.` -> `a personal computer (PC) workstation.` | `robotics-1-3.html` L297 ("personal computer (PC)")
- `2-2` | General software developers write source code | `programmable logic controllers (PLCs).` -> `programmable logic controllers (PLCs, the rugged industrial computers that coordinate a robot cell, introduced in lesson 1.7).` | `assets/js/glossary-data.js` (`programmable logic controller (PLC)`); `robotics-1-7.html` L283
- `2-2` | TrueMove: In everyday words | split 38-word sentence -> `change its speed; ABB states` -> `change its speed. ABB states` | `robotics-2-2.html` L270 (Rule 8 split)
- `2-2` | Behind this graphical layer | added after `[14]` -> `(Threads are covered in lesson 2.3, and network sockets in lesson 4.9 and lesson 8.3.)` | `robotics-2-3.html` L370; `robotics-4-9.html` L348; `robotics-8-3.html` L307
- `2-2` | Operators configure safety planes | added after `[11]` -> `(Here, the tool flange is the wrist mounting surface from lesson 1.6.)` | `robotics-1-6.html` L384, L387
- `2-3` | These languages are also built around | added after `[2]` -> `(In other words, PolyScope is the interface talking to the controller.)` | `robotics-2-2.html` L238, L347; `robotics-2-3.html` L238
- `2-3` | The first array gives the X, Y, and Z position | added after `[6]` (and split at semicolon) -> `(In plain words: a quaternion is just a compact way to store a 3D rotation, as in lesson 1.6. You can skip the math here and just note that RAPID uses four numbers for orientation while URScript in section 06 uses three.)` | `robotics-1-6.html` L430; `robotics-2-3.html` L277, L386-389
- `2-3` | In plain words: you do not need to memorize | added plain-words summary of KRL `.src` and `.dat` files (summarized in section 11) | `robotics-2-3.html` L468-469, L575
- `2-3` | Calculate the Euclidean length | `Euclidean length of the rotation vector` -> `Euclidean length (using the square-root formula in section 06) of the rotation vector` | `robotics-2-3.html` L389
- `2-5` | Here m is the part mass | split 38-word sentence -> `1.5 for smooth parts, 2.0 for porous or oily parts, up to 4.0` -> `1.5 for smooth parts, and 2.0 for porous or oily parts. It recommends up to 4.0` | `robotics-2-5.html` L282 (Rule 8 split)
- `2-5` | The controller uses these numbers inside | `model of the arm's dynamics.` -> `model of the arm's dynamics (its calculation of how hard each joint must push to speed up and carry the load; see lesson 1.4).` | `robotics-1-4.html` L331, L370
- `2-5` | On a Universal Robots e-Series controller | added after `[23]` -> `(Quadrature inputs read encoder signals; see lesson 6.3.)` | `assets/js/glossary-data.js` (`quadrature`); `robotics-6-3.html` L253
- `2-5` | On an ABB IRC5 controller, I/O usually | added after `[28]` -> `(A fieldbus is a cable network linking factory devices, as in lesson 1.7; DeviceNet is one example.)` | `robotics-1-7.html` L284; `robotics-2-5.html` L431
- `2-5` | RAPID uses your configured signal names | added after `[34][35]` -> `(Lesson 2.7 explains how ERROR handlers work.)` | `robotics-2-7.html` section 07
- `2-5` | The two controllers coordinate using | added after `[40]` -> `(Here, latched means every request stays on until it is acknowledged, as shown in the table below.)` | `robotics-2-5.html` L633-645
- `2-6` | Universal Robots (UR) publishes its simulator | added after `[5][6]` (and split into 2 sentences) -> `(A Docker container runs the simulator in a self-contained environment isolated from your host computer. Forwarding those ports connects the network port numbers on your computer, as in lesson 1.4, to the simulator inside the container.)` | `assets/js/glossary-data.js` (`dev container`); `robotics-1-4.html` L433; `robotics-2-6.html` L255-259
- `2-6` | The 127.0.0.1 part matters | added after `[5]` (and split at semicolon) -> `(In plain words, 127.0.0.1 is the loopback address for your own computer only, as in lesson 1.4, so leaving it out lets other computers on your network reach the simulator. An environment variable is a named setting, written NAME=VALUE, passed when the program starts.)` | `robotics-1-4.html` L412; `robotics-2-6.html` L262; `assets/js/glossary-data.js` (`environment variable`)
- `2-6` | Wrist singularity: on a UR | added after `[33]` -> `(See lesson 1.6, section 11, for how singularities work.)` | `robotics-1-6.html` section 11
- `2-7` | Every RAPID data declaration starts | added after `[4]` -> `(The TASK PERS form appears in the "For the curious" box below.)` | `robotics-2-7.html` L311
- `2-7` | URScript can run several tasks at once | added after `[3]` -> `(As in lesson 2.5, sync() ends the current control cycle so one loop does not starve the rest of the program.)` | `robotics-2-5.html` L457
- `2-7` | CONST, PERS and VAR: loosely | `installation variables, global variables` -> `installation variables (values saved in the robot's Installation settings, as in lesson 2.2 and lesson 2.6), global variables` | `robotics-2-2.html` L355; `robotics-2-6.html` L288
- `2-7` | URScript has no exception mechanism | `no exception mechanism like RAPID's ERROR handler, and no try/catch.` -> `no exception mechanism (a built-in error-catching system like RAPID's ERROR handler), and no try/catch (the error-catching block some languages use).` | `robotics-2-7.html` L438, L551; `robotics-2-5.html` L460
- `2-7` | A popup is not a safety function | `do that, as covered in 5.4 Making a Robot Cell Safe.` -> `do that (covered later in 5.4 Making a Robot Cell Safe). Here, a protective stop is a controller-initiated stop triggered when the robot nears or exceeds a safety limit such as force, halting the program while keeping electrical power on.` | `assets/js/glossary-data.js` (`protective stop`); `robotics-5-4.html` L203

## Reverted
- `1-3` | The 3D robot arm needs JavaScript | reverted `jog (nudge)` and `lesson 1.6 explains jog` to `jog` and moved jogging link to `Lesson 1.4 introduces jogging` | Rule 1 (`nudge` not in any lesson or glossary) and Rule 5 (`1-6` does not explain `jog`; `1-4` L309 does)
- `1-4` | Unexpected motion while programming | reverted `used a teach pendant (the handheld control unit) with no enabling device` -> `used a pendant with no enabling device` (moved pendant gloss into a separate sentence after) | Rule 2 (do not add words inside a sentence covering enabling devices)
- `1-4` | IP addresses and subnets: these are how | reverted `(addresses in the same local group, checked with your subnet mask in Try it 3 below)` -> `on the same subnet to communicate.` (followed by Try it 3 pointer) | Rule 1 (`addresses in the same local group` is not in `1-1`..`1-4` or `glossary-data.js`)

## Skipped (already fixed)
- `1-1` | This lesson asks one question / ISO | Start-here box is protected by Rule 6; ISO is expanded at first body paragraph mention (L250).
- `1-3` | Cartesian robot key term | `Cartesian robot` already appears verbatim in `robotics-1-3.html` L334.
- `1-4` | IEEE Spectrum's 2022 job-posting ranking | already expanded in place at L483 (`Institute of Electrical and Electronics Engineers`).
- `1-5` | The Japanese robot Quince followed them | leftover `(slide 11)` already removed on page (L439).
- `1-5` | Try it 3: China had about 2 million | density numbers (`193` and `1,066`) already match tables on page (L520).
- `1-5` | It is teleoperated | `(using teleoperation)` already present on page (L352).
- `1-7` | Under ISO 10218, the robot is partly completed machinery | already glossed inline at L407 (`not a finished, safe machine on its own`).
- `2-1` | The second protection is reduced teach speed | `reduced teach speed` already verbatim on page (L275).
- `2-5` | The vacuum itself comes from | `vacuum ejector` (`L295`), `suction cup safety factor` (`L282`), `PLC handshake` (`L616`) already verbatim on page; `permissives` (`L613`) already glossed inline.
- `2-6` | Port 5900 is plain VNC | `port` cross-reference already covered by `diff-F.txt` at L255 (`as in lesson 1.4`).
- `1-3`, `1-4`, `1-6`, `1-7`, `2-5`, `2-6`, `2-7` | glossary/popup data items (`Ohm's law`, `Grübler's formula`, `blending (zone)`, `workspace (work envelope)`, `linear interpolation (MoveL)`, `end effector`, `work object (user frame)`, `error handler (ERROR)`, `mobile robot`, `collaborative application`, `payload`) | `assets/` files are out of scope per Rule 6.

## Needs a source
- `1-1` | For cars, the engineering society SAE International | needs expansion of `SAE` if desired (currently `SAE International` only, Rule 1).
- `1-1` | A classic example is Shakey, built at the research institute SRI | needs ref [25] check for `SRI` expansion (`1-2` L419 also uses `SRI`).
- `1-2` | In 1971, Japan set up the world's first national robot association, JIRA | needs ref [17] check for `JIRA` expansion.
- `1-2` | The IFR calls Shakey the first robot able to navigate its environment intelligently using robot vision | needs ref [35] check for `(using a camera)` gloss.
- `1-4` | A robot controller and a personal computer (PC) usually need addresses on the same subnet | needs a source in `1-1`..`1-4` or glossary to define `subnet`.
- `1-4` | One warning: the Linux installer may remove ROS packages | `virtual machine` and `ROS packages` have no Ch1 or glossary definition.
- `1-5` | General-purpose "physical AI" is not there yet | needs ref [2] check for `physical AI` definition.
- `1-5` | February 2017, surveying: The Scorpion robot ... entered the Unit 2 containment vessel | `containment vessel` has no Ch1 or glossary definition.
- `1-7` | That includes integration, commissioning, operation, maintenance and decommissioning | `decommissioning` is not defined in Ch1 or glossary.
- `1-7` | They use either discrete signals or a standard such as MTConnect ... the spindle must be stopped | needs ref [29] check for `MTConnect`, and sources for `discrete signals` and `spindle` definitions.
- `2-3` | A VAR declaration creates a variable that resets whenever the program pointer moves back to main | `program pointer` is not defined in any lesson or glossary (same in `2-7` L301).
- `2-6` | Z then follows the right-hand rule from X toward Y | `right-hand rule` is not explained in any lesson or glossary.
- `2-7` | Data that two threads both touch is protected between enter_critical and exit_critical | `enter_critical`/`exit_critical` behavior is not explained in the lesson or glossary without adding a new fact.

## Safety: for Opus
- `1-4` | The OSHA rules for this are 29 CFR 1910.147 (lockout/tagout) | `CFR` unexpanded inside OSHA lockout/tagout sentence (Rule 2).
- `1-4` | It covers functional safety requirements, collaborative robot (cobot) guidance, and cybersecurity requirements as they relate to safety | `functional safety` first appears here inside ISO 10218 requirements sentence with ref [3] (Rule 2).
- `1-4` | OSHA lists electrical hazards (arc flash and shock) | `arc flash` unexplained inside OSHA safety sentence; needs ref [2] check (Rule 2).
- `1-7` | 9. Safety controller: a safety PLC or safety relays that decide whether motion is allowed at all | `safety relays` unexplained inside safety sentence (Rule 2).
- `1-7` | In everyday words, an enabling device is a switch you must hold in its middle position | 43-word quote-carrying safety sentence (Rules 2, 3).
- `1-7` | Universal Robots' manuals, citing ISO 10218-2, state that some of its larger models | 43-word safety sentence listing UR models (Rule 2).
- `1-7` | Signals such as "E-stop OK" and "guard door closed" are either hard-wired | dense safety-protocol paragraph (`CIP Safety`, `PROFIsafe`, `fail-safe`, `safety-rated`, Rule 2).

## Summary
- Checked all 53 changes in `docs/handoff/step-85/diff-F.txt` across 13 Ch1-2 lessons against Rules 1-5 and 8.
- Kept 50 changes (logging sources from earlier/same lessons or `assets/js/glossary-data.js`) and reverted 3 rule-breaking edits: `1-3` L301 (`nudge` and wrong `jog` link to 1.6 -> 1.4), `1-4` L242 (in-sentence enabling-device edit -> separate gloss after sentence), and `1-4` L432 (unsourced `same local group` -> exact old text plus Try it 3 pointer).
- Applied remaining open rule-compliant audit fixes: split >35-word sentences in `1-4` L397, `2-2` L270, `2-3` L277, `2-5` L282, `2-6` L255, and `2-6` L262; expanded `TEPCO` at first use in `1-5` L476 and `PC` at first body use in `2-1` L398.
- Files changed: `robotics-1-3.html`, `robotics-1-4.html`, `robotics-1-5.html`, `robotics-2-1.html`, `robotics-2-2.html`, `robotics-2-3.html`, `robotics-2-5.html`, `robotics-2-6.html`, `docs/handoff/step-85/notes-F.md`.
- Unresolved: 13 items under `Needs a source`, 7 safety items under `Safety: for Opus`, and `assets/` popup-matcher defects (out of scope per Rule 6).
