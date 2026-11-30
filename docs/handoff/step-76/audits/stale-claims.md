# Stale-claim audit (2026-11-29), read-only

## WRONG / STALE

1. robotics-11-1.html L386 - PolyScope version
   Lesson: "The current PolyScope 5 release is 5.24."
   Official: UR manuals index lists "PolyScope 5 / Version 5.26 / Version 5.25 / Version 5.24" (newest first). https://www.universal-robots.com/manuals/
   Fix: "The current PolyScope 5 release is 5.26" (re-check ref [11] still supports the safety-menu quote) or drop the version.

2. robotics-1-5.html L275 + table L279-295 - robot density "latest figures, published in April 2026, are for 2024"
   Official (IFR, 12 Nov 2026): "South Korea ... 1,066 industrial units per 10,000 employees. Singapore ... 873 ... Germany ... 469 ... global average baseline ... 152"; EU-27 240; US 8th with 323; Canada 242; Mexico 64; Japan 452 (4th); China 193 (19th). https://ifr.org/ifr-press-releases/news/robot-density-highest-in-south-korea-singapore-and-germany
   Lesson table (2024 data): Korea 1,220; Singapore 818; Germany 449; Japan 446; US 307; Canada 241; EU 231; China 166; Mexico 62. New numbers are 2025 data and differ (Korea falls).
   Fix: replace table and "latest figures" sentence with the 12 Nov 2026 data (year 2025), or relabel "2024 figures" and add the 2025 ones.

3. robotics-1-1.html L485 - same density data
   Lesson: "In the IFR's most recent density figures (2024 data, from World Robotics 2025), the world average was 132. The Republic of Korea led with 1,220, followed by Singapore (818), Germany (449), and Japan (446). The United States had 307, and China had 166."
   Official: see item 2 (global average 152; Korea 1,066; Singapore 873; Germany 469; Japan 452; US 323; China 193). Also note the 132 here conflicts with the 162 "2023 global average" in 5-3.
   Fix: update to 2025 data, or say "2024 data".

4. robotics-5-3.html L287 and table L292-~330 (and source note L324) - density table is 2023 data (World Robotics 2024)
   Lesson: "In 2023, the global average reached a record 162 ... Korea 1,012, Singapore 770 ..." Same page L284 already uses 2025 installs (600,000+, 5 million stock), so the section mixes years.
   Official: IFR 12 Nov 2026 (URL in item 2): global average 152 (2025 data; IFR's method changed - 162 for 2023 is not comparable), Korea 1,066, Singapore 873, Germany 469.
   Fix: update to 2025 data and fix the L324 sentence on China (402 -> 470; now 193 for 2025, 19th).

5. robotics-4-8.html L235 and L512; robotics-4-9.html L368 - package versions in the Lyrical rosdistro
   Lesson 4-8 L235: "The UR driver has its own lyrical branch, released as version 6.2.0 ... The UR robot description is built for Lyrical from its rolling branch (version 4.3.1)."
   4-8 L512: "The Lyrical release lists those same packages at version 6.2.0"
   4-9 L368: "In ROS 2 Lyrical, the distribution file lists ur_robot_driver version 6.2.0-1"
   Official (rosdistro lyrical/distribution.yaml): ur_robot_driver "version: 6.3.1-1"; ur_description "version: 4.4.1-1". https://raw.githubusercontent.com/ros/rosdistro/master/lyrical/distribution.yaml (UR driver GitHub release 6.3.1 published 2026-11-20)
   Fix: 6.2.0 -> 6.3.1 (L235, L512, L368) and 4.3.1 -> 4.4.1; or soften to "as of <date>". Also check the "ur" meta-package version in L512 is 6.3.1.

6. (Will go stale this month) ROS 2 Kilted Kaiju end of life
   Lessons that treat Kilted as a live row: robotics-1-4.html L406 (table Kilted/Ionic), robotics-4-9.html L333, L361, L371, L379, L436, L467 (driver table), robotics-11-2.html L263, L475 ("jazzy for Jazzy and Kilted"). None states an EOL date, so nothing is false today, but Kilted support ends now.
   Official: REP 2000 "Kilted Kaiju (May 2025 - November 2026)" https://raw.githubusercontent.com/ros-infrastructure/rep/master/rep-2000.rst ; docs.ros.org Releases.rst lists Kilted EOL "December 2026" (the two sources disagree: November vs December).
   Fix: optional note "Kilted reaches end of life in late 2026" next to the 1-4 table; Gazebo Ionic EOL is "Dec, 2026" (https://gazebosim.org/docs/all/releases/), same table.

## Could not confirm (left as-is, flagged)
- robotics-1-3.html L452: "A Part 3 for users was still to come at the time" (ANSI/A3 R15.08-3). automate.org lists "Part 3: Use of Industrial Robot Cells" under R15.06, not a published R15.08-3; no publication evidence found, but not conclusive.
- robotics-5-1.html L303: "ISO has now marked it [ISO/TS 15066] for revision" - iso.org returned 403, unverified.
- robotics-5-1.html L414: "Regulation (EU) 2026/1744 ... published 24 July 2026". EUR-Lex shows the act is "of 8 July 2026"; I could not read the Official Journal publication date, so "published 24 July" is unverified (may be the OJ date; the adoption date is 8 July).
- robotics-11-1.html L267 RobotStudio "From version 2026.1" licensing, robotics-6-7 PackML "current version 2022" - not checked.

## STILL CORRECT (checked)
- 1-4 L419 / 2-4 L347 / 4-2 L489: Lyrical Luth released 22 May 2026, LTS, supported until May 2031, twelfth release (docs.ros.org Release-Lyrical-Luth: "twelfth release of ROS 2 ... supported until May 2031"; Releases.rst "May 22, 2026").
- Humble May 2022-May 2027, Jazzy May 2024-May 2029 (REP 2000) in 2-4 L351, 4-2 L489/494.
- Lyrical Tier 1: Ubuntu 26.04 (Resolute) and Windows 11; RHEL 10 Tier 2; Python 3.12-3.14; Ubuntu Noble Tier 3 (supported-platforms page) - 1-4, 4-3, 4-6, 4-10.
- 4-3 L245: REP 2000 no longer covers new releases (Lyrical absent from REP 2000 master, which stops at Kilted/Rolling).
- 1-4 L401-407 Gazebo pairing Fortress/Harmonic/Ionic/Jetty and 4-5 L368 (Jazzy-Harmonic, Lyrical-Jetty); Gazebo's ROS install page: "our recommendation is that new users install Ubuntu Resolute 26.04, ROS 2 Lyrical Luth, Gazebo Jetty ... previous LTS combination Noble, Jazzy, Harmonic". 1-4 L397 ("Gazebo recommends Ubuntu 24.04 with Jazzy and Harmonic") is OUTDATED wording but is followed by the course's Lyrical row; consider reordering to "recommends Lyrical + Jetty on 26.04" (https://gazebosim.org/docs/latest/ros_installation/).
- 4-5 L368 Gazebo Classic EOL 31 Jan 2025 (not re-fetched; consistent with Gazebo release list showing Classic gone).
- Lyrical features in 2-4 L352 (events executor [EventsCBGExecutor], AsyncNode, GPU zero-copy, rosbag2 services) present in Release-Lyrical-Luth notes.
- 4-8 L236: MoveIt released into Lyrical as 2.15.2-1 (rosdistro; 2.15.3 exists upstream but is not in Lyrical yet), no lyrical branch in moveit2 (branches: kilted, main, jazzy...), tutorials still say "latest stable version of ROS (Jazzy)".
- 4-9 L436 / L505: kuka_drivers released in Jazzy, not in Kilted or Lyrical (rosdistro); MotoROS2 latest release 0.2.1 (Jun 2025), no Lyrical/Kilted.
- 8-3 / 11-4 pymodbus==3.16.1 pinned: valid (latest is 3.16.2, 2026-11-03; a pin is fine).
- 10-5 micromamba 2.10.0 is the current mamba release.
- 5-5 L312 NVIDIA GR00T N1.7 current as of Oct 2026: tags show n1.7-release as newest (Apr 2026).
- 1-5 L251, L284 (5-3): 2024 installs ~542,000, 2025 over 600,000, stock 5 million, forecast 655,000 (2026) and 806,000 (2029), China 354,226 (+20%, 59%), Japan 36,219, US ~38.4k, Korea 30,000 - match IFR 24 Sep 2026 release.  (Lesson L251 claim "operational stock passing six million in 2028" not in the press release; not checked.)
- 5-1 L398 Machinery Regulation (EU) 2023/1230 fully applicable 20 January 2027; EU AI Act high-risk delay to 2 Aug 2028 and 2026/1744 amending 2024/1689 and 2023/1230 (EUR-Lex title confirms).
- ISO 10218-1/-2:2025, ANSI/A3 R15.06-2025, ISO 13849-1:2023, IEC 61131-3 ed 4.0 2025 - not contradicted; not independently re-fetched.
- 4-5 L350 ros2 bag default MCAP since Iron; 4-2 L289 rmw_zenoh Tier 1 since Kilted; 4-4 L351 turtlesim_msgs from Kilted - unchanged.
