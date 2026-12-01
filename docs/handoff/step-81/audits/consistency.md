# Cross-lesson consistency audit (read-only). Findings are leads for Opus to re-check.

Checked and found CONSISTENT (no action): IFR 2025 headline figures (603,307 installed; 5,079,078 stock; China 354,226; density 152/1,066/873/469/452/323/193) across 1-1, 1-2, 1-3, 1-5, 5-3, course-data, quiz ch1; ROS 2 Lyrical/Jazzy/Humble dates and Ubuntu pairings; Tier 1 platforms (Ubuntu 26.04, Windows 11; macOS Tier 3); Gazebo pairing table (Fortress/Harmonic/Ionic/Jetty) in 1-4 vs 4-5; ISO 10218-1/-2:2025, ISO 13849-1:2023, ISO 13855:2024, ISO 8373:2021, ISO 13850:2015; stop categories 0/1/2 in 5-2, 5-4, 8-4, glossary; port numbers (502, 5020 lab, 4840, 1883/8883, 29999, 7400+250*domain); cycle rates (500 Hz/125 Hz UR, EGM 4 ms, RSI 4/12 ms); quiz counts vs headers vs quizCounts; teaching page minutes (1256 total, 1058 without Ch6); all link text vs target h1 (no mismatch found); lesson-number mentions in prose ("lesson 4.4" etc., spot-checked ~40, all point to right topic); EU Machinery Regulation / AI Omnibus dates (mostly consistent, see F8).

## A. Safety / facts a learner would act on

### F1 (HIGH, stale numbers) robotics-1-5.html:520 contradicts the same lesson's own 2025 density table
- robotics-1-5.html:520: `China has about 2 million industrial robots and a density of 166. Korea has a density of 1,220. Explain in two sentences how both can be true.`
- robotics-1-5.html:275-290 table, robotics-1-1.html:485, robotics-5-3.html (table), course-data.js:31, quiz/ch1.js:33: Korea 1,066; China 193 (2025 data, IFR press release 12 Nov 2026, ref-7/ref-31).
- 166 and 1,220 are older-year figures (leftover). Fix: "a density of 193. Korea has a density of 1,066". Also consider the "about 2 million" (see F2).
- Probably an exercise with a check-answer; check whether any answer text nearby also uses 166/1,220 (grep `166`/`1,220` in robotics-1-5.html and quiz/ch1.js found only line 520).

### F2 (LOW-MED) mixed years in one comparison, robotics-1-5.html:295
- `In 2024, China had about two million robots in operation, roughly 4.5 times as many as Japan in second place.[8] Yet in 2025 China ranked only 19th for density.`
- Same lesson otherwise uses 2025 data (stock 5,079,078 at line 237). If IFR 2025 per-country stock exists in ref-7/-2, update; otherwise keep but label as the 2024 figure (it is) and note that 1-5:520 repeats "about 2 million".

### F3 (MED, outdated US standard) robotics-2-1.html:279 presents R15.06-2012 as the current US adoption
- robotics-2-1.html:279: `The international standard cited here is ISO 10218-1:2025, ... In the United States, ANSI/RIA R15.06-2012 is the national adoption of the 2011 edition of ISO 10218.[5]`
- robotics-5-1.html:287 and 5-2.html:221, 5-4.html:225/229: `ANSI/A3 R15.06-2025 ... published ... in September 2025`, "the main robot safety standard is now ANSI/A3 R15.06-2025", "a revision of ANSI/RIA R15.06-2012".
- Reader of 2.1 is told the 2012 text is "the" US adoption with no mention it was replaced. Suggest: add "(replaced in September 2025 by ANSI/A3 R15.06-2025, see 5.1)" or reword to past tense. Also robotics-5-4.html:256: `RIA technical report TR R15.306 ... adds to the robot standard R15.06-2012` (R15.306 is tied to the old edition; acceptable if sourced, but add "the 2012 edition" is already there; check whether R15.306 was folded into 2025).

### F4 (MED) ISO/TS 15066 status: "absorbed" vs "still the detailed requirements"
- robotics-1-3.html:410: `The revision folds in the old cobot guidance, ISO/TS 15066, including the limits on forces and pressures allowed if a robot touches a person.`
- robotics-1-4.html:267: `The new edition ... absorbs the cobot guidance from ISO/TS 15066`
- robotics-5-1.html:303: `Their detailed requirements were published in ISO/TS 15066:2016, a technical specification that adds to ISO 10218. ISO has now marked it for revision.[2][9]`; 5-1:321 and glossary-data.js:244 describe the TS's 29 body areas as current; course-data.js:97 keyTerm "ISO/TS 15066" taught as a live standard.
- These can be reconciled (2025 parts incorporate the content; TS remains published) but a learner will read 1-3/1-4 as "TS 15066 is gone" and 5-1 as "TS 15066 is the current detailed spec". Suggest one consistent sentence in 5-1 ("ISO 10218-2:2025 absorbed its content; the TS still exists and is marked for revision") and a glossary tweak.

### F5 (LOW-MED) UR enabling-device model list and standard differ between 1-7 and 5-4
- robotics-1-7.html:293: `(the UR15, UR20, UR30, UR8 Long and UR18) need an external enabling device or a three-position-enabling (3PE) teach pendant ... citing ISO 10218-2` (ref-10 = PolyScope 5.26 manual, UR18 compliance).
- robotics-5-4.html:448: `On UR15, UR20 and UR30 robots ... UR says this three-position-enabling pendant is mandatory for those models under ISO 10218-1:2025.[27]` (ref-27 = PolyScope X 10.15 manual).
- Different model lists (UR8 Long, UR18 only in 1-7) and different standard part (-2 vs -1). May both be true per different manuals; check and either align or say "PolyScope X" in 5-4.

### F6 (LOW) glossary attributes 250 mm/s to ISO 10218-1; lessons attribute it to OSHA / vendor manuals
- assets/js/glossary-data.js:397: `"reduced teach speed": "The safety-monitored speed limit (250 mm/s under ISO 10218-1) applied when manually jogging or teaching an industrial robot."`
- robotics-1-4.html:254 `OSHA's limit is "10 inches per second (250 mm/second) or less."`; 2-1:275 (OSHA, ABB manual); 5-2:261 (OSHA recommends); 5-4:445 (UR manual).
- Lessons never cite ISO 10218-1 for 250 mm/s. Reword glossary to "250 mm/s, the limit OSHA and robot manuals use". (quiz/ch2.js:13 explanation says "OSHA guidance and ANSI/RIA R15.06" -- also not the same source; minor.)

## B. Navigation / numbering

### F7 (MED) course-data.js:144 (Chapter 8 prerequisites) uses the pre-renumbering lesson number
- assets/js/course-data.js:144: `prerequisites: "Chapter 1, especially 1.7 The Industrial Robot Cell; 2.5 End-of-Arm Tooling and I/O; 4.4 Making a Robot Cell Safe. Python for the labs in 8.3 and 8.6.",`
- "Making a Robot Cell Safe" is 5.4 (robotics-5-4.html h1). Matching text at robotics-networks.html:185 says `5.4 (cell safety)`; course-data.js:160 (Ch9) correctly says 5.4. Fix: `4.4` -> `5.4`.

### F8 (LOW) robotics-5-2.html:413 vs :419 on when AI high-risk rules for machinery apply
- 5-2:413: `Detailed high-risk rules will now be added directly to the EU's Machinery Regulation, with high-risk rules for machinery and other regulated products taking effect in August 2028.`
- 5-2:419: `the detailed high-risk requirements will be added to the Machinery Regulation through delegated acts due by 2 August 2028. High-risk rules for AI in other regulated products apply from 2 August 2028.`
- 5-1:409/414, 5-3:435, 5-5:414 and quiz/ch5.js:19 say machinery's rules come via delegated acts "by"/"due by" 2 Aug 2028 (a deadline for adoption, not an effect date). Suggest changing 5-2:413 to "delegated acts due by August 2028; other regulated products from August 2028".

### F9 (COSMETIC, many files) stale lesson numbers in the HTML comment at line 4 of chapters 4, 5, 6 lesson pages
- robotics-4-1.html:4 `robOSStics: 3.1 Definition and Introduction` (also 4-2..4-9 as 3.2..3.9), robotics-5-1..5-5.html:4 `4.1`..`4.5`, robotics-6-1..6-10.html:4 `5.1`..`5.10` (e.g. robotics-6-10.html:4 `robOSStics: 5.10 Kinematics of a 2-Link Arm`). They are inside the `<!-- ... -->` header comment only; `<title>`, og:title, h1 and JSON-LD all carry the right numbers (verified by script). Pure leftovers from the 2026-10-27 renumber; not visible to readers. 4-10.html and 3-x/7-x+ are correct.

### F10 (LOW) robotics-method.html lesson ranges/counts are stale
- robotics-method.html:211 `Chapter 1 (lessons 1.1 to 1.6)` (1.7 exists); :216 `Chapters 2 and 4 to 6 (lessons 2.1 to 6.8)` (2.8, 4.9/4.10, 6.9/6.10 exist; chapter numbers there already refer to the new numbering, "all 20 lessons" at :218 is now far fewer than the real count of 72 lessons in these chapters). Update wording to describe the historical batch ("the first 20 lessons") or the true ranges.

### F11 (LOW) robotics-oss-map.html:409 names a "kilted" branch as the UR driver example while the course targets Lyrical
- robotics-oss-map.html:409: `...repository, which keeps branches for specific ROS 2 distributions such as kilted.[17]`
- robotics-4-8.html:231: `All of the UR and MoveIt packages in this lesson are released for Lyrical.`; 4-9 says UR driver exists for the course target. If a lyrical (or rolling) branch now exists, use it as the example; else fine. Verify with the repo (not done here).

## C. Definitions / other small things

### F12 (LOW) glossary "industrial robot" is narrower than the ISO 8373 definition the lessons teach
- assets/js/glossary-data.js:226: `"industrial robot": "A robot arm used in manufacturing, such as a six-axis welding arm, that follows precisely programmed paths and must be repeatable, safe and predictable."`
- robotics-1-3.html:255 / 1-7.html:233 / 2-1.html:231: ISO 8373 "automatically controlled, reprogrammable, multipurpose manipulator, programmable in three or more axes" (can be fixed or mobile, per 1-7:233). Glossary omits reprogrammable/multipurpose/3+ axes and the "fixed in place or mobile" point. Suggest aligning wording.

### F13 (LOW) glossary "protective stop" (copied UR wording) vs lessons that show collisions/force limits as causes
- glossary-data.js:368: `"protective stop": "A controller-initiated stop caused by proximity to a limit where the robot halts program execution while retaining electrical power."` and robotics-9-6.html:277 same phrase. robotics-9-3.html:244 `Protective stops indicating exceeded force safety settings can be caused by high accelerations ...`; 9-3:236 collisions. Consistent with UR wording (limit includes force limit), but "proximity" alone reads oddly; add "or exceeding a safety limit such as force".

### F14 (COSMETIC) robotics-1-5.html:268 invalid markup in the country table
- `<tr><td>2</td><td>United States<sup>[2]</sup></td><sup><a href="#ref-4">[4]</a></sup><td>38,428</td>` — a `<sup>` sits between `</td>` and `<td>` (outside any cell); browsers hoist it out of the table. Move the ref-4 sup inside the first or last cell.

### F15 (LOW) robotics-1-3.html:406 uses 2023 cobot share while rest of course is 2025
- `They made up 10.5% of the 541,302 industrial robots installed in 2023.[20] That year, cobot installations fell by 2%`. Page's own 1-3:242 says 2025 data. Not contradictory, but a leftover older-year figure; replace with the 2025 cobot share if IFR World Robotics 2026 gives one, else say "latest figure found".

### F16 (LOW) robotics-6-2.html:294 wording could read as contradicting 6-2:289 on pin frequencies
- 6-2:289 `Timer0 (pins 5 and 6): Runs at about 980 Hz`; 6-2:294 (Uno R4 section) `analogWrite() uses the same six pins (3, 5, 6, 9, 10 and 11) and runs at 490 Hz by default.[3]` Correct for the R4 (different chip) but reader may think pins 5/6 are 490 Hz; add "On the R4, all six pins ...". Also robotics-11-3.html:415 repeats the Uno/Nano 490/980 split correctly.

## Not found / negative results
- No leftover older IFR figures other than F1/F15 (searched 541,302, 603,307, 152, 166, 1,220, 4.28/4.66 million, per 10,000).
- No ROS distro, EOL, Gazebo, Ubuntu inconsistencies. Noetic EOL 31 May 2025 consistent (4-2:487, glossary 307).
- No link text vs h1 mismatches (script over all robotics*.html anchors to robotics-X-Y.html and chapter pages); chapter pages' "Chapter N" mentions all match the current numbering (capstones 11, mobile 10).
- Scripts used: /tmp/claude-1000/-home-gerald-Documents-vscode-g34rmeister-github-io/8807d311-ab99-4d53-8b93-1ff749bffa2c/scratchpad/a81/work-c1/{g.py,links.py,ref.py}
