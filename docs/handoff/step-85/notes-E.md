# Step 85 ticket E notes (`10-5`, `11-1`, `11-2`, `11-4`)

## Changes
- 10-5 | You do not need root access | `sudo` privileges -> `sudo` (administrator) privileges + Linux-only note linking 4.3 | `10-5` L235 ("no administrator rights") and `robotics-4-3.html` L219/L341-L456 (Windows/macOS options; Linux-only testing from `10-5` L241)
- 10-5 | This lab installs ROS 2 | added "(Conda and Pixi are package managers in that family; 4.3 introduced Pixi for Windows.)" after cited sentences | `10-5` L232 ("conda family of package managers") and `robotics-4-3.html` L356 (`pixi`, `conda-forge`)
- 10-5 | RoboStack's micromamba page | `base` environment -> default `base` environment; do not source -> do not `source` (load, as in 4.3) | `robotics-4-3.html` L325 ("run ('source') the setup files")
- 10-5 | The first two commands | added `curl \| tar` explanation and glosses for `ros-lyrical-ros-base`, `nav2-bringup`, `nav2-loopback-sim`, `nav2-simple-commander` | `robotics-4-3.html` L292/L312 (`curl`, `ros-base`) and `10-5` Sections 03, 04, 08
- 10-5 | Setting `use_rviz:=False` | `the RViz graphical visualizer` -> `the RViz graphical visualizer (the 3D visualizer for ROS from 4.8)` | `robotics-4-8.html` L228 ("RViz, the 3D visualizer for ROS")
- 10-5 | By default, this launch file | added "(4.2 called these composable nodes, and `tb3` in these filenames stands for the TurtleBot3 teaching robot.)" | `robotics-4-2.html` L461 ("composable nodes") and `assets/js/glossary-data.js` (`"midpoint integration"`: "the TurtleBot3 teaching robot")
- 10-5 | You are watching the node lifecycle | added note on `velocity_smoother`, `collision_monitor`, `docking_server`, `following_server` and that `empty/invalid map` stops when `map_server` activates | `10-5` L330-L343 (recorded startup log) and `robotics-10-3.html` L218 (five servers)
- 10-5 | Until a pose arrives | `"Timed out waiting for transform from base_link to map"` -> added `(spanning the map to odom to base_link chain from 10.1)` | `robotics-10-1.html` L258 ("map, odom, base_link")
- 10-5 | The loopback simulator now has | added explanation of nested `pose` (`PoseWithCovariance` + `covariance` array of uncertainty) and `orientation: {w: 1.0}` facing forward | `10-5` L381 (`PoseWithCovariance`, `covariance=array`), `assets/js/glossary-data.js` (`"measurement noise (R)"`), `robotics-10-4.html` L264 ("facing forward (w: 1.0)")
- 10-5 | Press Ctrl+C to stop the echo | added plain gloss for quaternion, RPY (Roll-Pitch-Yaw in radians), and all-zeros/`w: 1.0` facing along X | `robotics-1-6.html` L419/L430 ("Roll-Pitch-Yaw", "quaternion"), `robotics-10-1.html` L244 ("X forward"), `robotics-10-4.html` L264
- 10-5 | Why did Nav2 report success | added `(Here, xy_goal_tolerance checks position, and yaw_goal_tolerance checks the heading angle, called yaw, in radians.)` | `10-5` L495, `assets/js/glossary-data.js` (`"goal tolerance"`), `robotics-6-6.html` L240 ("yaw means the heading angle")
- 10-5 | Wait for Nav2: | added plain lead-in sentence ("This line waits for Nav2 to start up without checking for AMCL, which is not running in this lab.") | `10-5` L711 (uncited text; `[5]` sentences kept verbatim per `ticket-E.md`)
- 11-1 | Building all of those pieces | `think like an integrator` -> added `(a company that designs, builds, and tests a robot cell for a factory, as in 1.7 The Industrial Robot Cell)` | `robotics-1-7.html` L239 and `assets/js/glossary-data.js` (`"system integrator"`)
- 11-1 | Path A: URSim in Docker | added `(2.6 Your First Pick-and-Place also notes the newer PolyScope X option.)` after `[6]` | `robotics-2-6.html` L272 ("newer PolyScope X software")
- 11-1 | Whichever path you choose | `test ID` -> `test identifier (ID)` | `robotics-11-2.html` L486 ("ID (identifier)")
- 11-1 | The project has five milestones | added self-learner note (`Working on your own? Treat "hand in" as "save to your project folder"...`) | `docs/handoff/step-81/audits/jargon-ch9-11.md` A.20 (no new facts)
- 11-1 | M0: plan on paper first | added `Here, DO stands for digital output and DI (used in step 2 below) stands for digital input.` | `11-1` L244 ("digital outputs... digital inputs")
- 11-1 | The second mount is for URCaps | expanded `Robot Operating System 2 (ROS 2)`, added skip lead-in for non-ROS learners, glossed `External Control URCap`, `<ur_type>`, and `published` ports around `[5][6]` | `assets/js/glossary-data.js` (`"External Control URCap"`), `robotics-4-7.html` (`ur_type`), `robotics-2-6.html` L255 ("forwarding ports")
- 11-1 | In PolyScope, power on | split 43-word sentence into three short sentences and glossed `feature frame` as `(the fixture user frame from 2.6)` | `robotics-2-6.html` L306 ("user frame or feature")
- 11-1 | Add at least one error path | split 36-word sentence (`For example, suppose the grip is not confirmed...`) into two sentences | `11-1` L372 (reworded split only)
- 11-1 | Path A: PolyScope safety settings | added plain lead-in paragraph linking `2.2` and `2.6` (PolyScope 5 vs PolyScope X); kept `[11]`-`[16]` cited sentences verbatim in next `<p>` | `robotics-2-6.html` L272 and `11-1` L386
- 11-1 | Path B: ABB and SafeMove | moved plain stand-in instruction and glossary SafeMove definition into lead-in `<p>`; kept `[17]`-`[19]` cited sentences verbatim in next `<p>` | `assets/js/glossary-data.js` (`"SafeMove"`) and `11-1` L398
- 11-1 | Your simulated cell cannot | split 36-word sentence (`Every row of your test sheet needs...`) into two sentences | `11-1` L409 (reworded split only)
- 11-2 | You will also read and edit C++ | added `You only need to change names, sizes, positions, and stages (as shown in sections 06 and 07); you do not need to write new C++ from scratch.` | `11-2` L400 and L427-L437 (M2/M3 edits shown)
- 11-2 | Choosing mock hardware or Gazebo | added plain takeaway lead-in (`in particular, mock mode cannot check real gripper outputs or force commands`) before `[4]` sentences | `11-2` L258 (uncited takeaway summary of the `[4]` sentence)
- 11-2 | Big robotics projects are much easier | added self-learner note (`Working on your own? Treat "hand in" as "save to your project folder"...`) | `docs/handoff/step-81/audits/jargon-ch9-11.md` A.20 (no new facts)
- 11-2 | In your M0 reflection | split 41-word sentence unit into `...propagator, or connector. Also say in one sentence...` | `11-2` L383 (reworded split only)
- 11-2 | Setting a gripper output fails | added `(GPIO stands for general-purpose input/output.)` after `[4]` | `11-2` L258 (`GPIO (general-purpose input/output)`)
- 11-4 | ROS 2 as installed in 4.3 | added `(==3.16.1 installs that exact version with pip, as in 8.3)` | `robotics-8-3.html` L330-L332 ("install the exact library version")
- 11-4 | You will build the monitor | added self-learner note (`Working on your own? Treat "hand in" as "save to your repository"...`) | `docs/handoff/step-81/audits/jargon-ch9-11.md` A.20 (no new facts)
- 11-4 | M2 Cell handshake | added `(8.3 Lab: Connecting a Robot to a PLC Section 03 shows how each on/off signal takes one bit position—values 1, 2, 4, and so on—so value 5 turns on bits 0 and 2.)` | `robotics-8-3.html` L255, L280-L299
- 11-4 | Use the same four-level rubric | split 37-word sentence into two sentences | `11-4` L366 (reworded split only)
- 11-4 | Stretch: show the robot state | `in RViz2 or a small web page` -> `in RViz2 (the ROS 3D visualization tool from 4.8) or a small web page` | `assets/js/glossary-data.js` (`"RViz"`) and `robotics-4-8.html` L228
- 11-4 | Reproducible build check | added `(--packages-select builds just that one package, as in 4.6)` | `robotics-4-6.html` L561-L565 ("build just this package")
- 11-4 | Automated test harness | `pytest suite` -> `pytest suite (the Python test runner from 4.10 Lab: From a Failing Test to a Bug Report)` | `robotics-4-10.html` L229, L292, L354
- 11-4 | Verify that handshake bitmask | `handshake bitmask patterns` -> `handshake bitmask (packed bit-pattern) values` + `(as in 8.3)` | `robotics-8-3.html` L255 ("pack up to 16 of them into one 16-bit register")

## Skipped (already fixed)
- 10-5: `planner error code 208` (L374), `feedback` / `goal tolerance` (L495), `909 feedback messages` (L555), `localizer='robot_localization'` (L643-646), Section 10 `From here to a contribution` (L739-747), and KT glossary entries (`loopback simulator`, `initial pose`, `user space`, `channel`): already clear per audit.
- 11-1: `docker run` flags (L343, explained in L345-348 and `2.6`), `FAT`/`SAT` (L243), `work object` (L361, taught in `2.6`), `node-locked licenses` / `Robotics One` (L266-267 curious box): already OK per audit.
- 11-1: Section C `398` (40 words): false positive from parenthetical/quote punctuation; all actual sentences in that paragraph are 28 words or fewer.
- 11-2: `218-221` (IK, MTC, ros2_control, Gazebo), `252` (`branch`), `344-352` (MTC containers/planners), `359-372` (stage list), `400-419` (C++ snippet), `450` (`5 complete solutions`), `525` (`log the seed`, explained by clause), `295` cross-refs: already OK/low per audit.
- 11-2: Section C `608` (77 words in curious box): false positive from period inside `&ldquo;Exemplary.&rdquo;`; all actual sentences are 26 words or fewer.
- 11-4: `277` (`Python 3` vs `python`/`python3` — `11-4` has no `python` CLI commands), `291` (`threshold or contour count`), KT glossary (`cell monitor`, `maintenance log`, `draft pull request`): already OK per audit.

## Needs a source
- 10-5 | `x86-64` (L229): `robotics-4-3.html` uses `amd64`/`x64` for Intel/AMD chips, not `x86-64`, so equating `x86-64` to Intel/AMD needs a source or equivalence note.
- 10-5 | `ros-lyrical-nav2-minimal-tb3-sim` (L251): package purpose is not stated in `10-5` or earlier lessons (audit notes ref [5]/[6]).
- 10-5 | `ROS_LOCALHOST_ONLY=1` (L275 curious box): not expanded or explained in `4.1`, `4.3`, or `10-5`.
- 10-5 | `SSH` explanation (L313): `Secure Shell (SSH)` is expanded, but what SSH does ("work on another computer from a terminal") is not in ref [6] or earlier lessons.
- 11-1 | `effort` = torque or force commands (L375): L375 already pairs "force or effort", while "torque" is not in `11-1` L375 or ref [5] here.
- 11-1 | `material certificates` (L406): not explained in `11-1` or earlier lessons (inside `[22]` FAT checklist sentence).
- 11-1 | Glossary popup trap for `"safety configuration"` (`assets/js/glossary-data.js`): popup says "validated... that no program or AI tool should change", clashing with M3 simulator practice; `assets/` is out of scope per Rule 6.
- 11-2 | `pose broadcaster` and `passthrough trajectory controller` (L258): `4.8` L319 lists the same four mock-hardware limits without defining those two terms.
- 11-4 | `code owners` (L307): inside `[9]` sentence; not defined in `11-4`, `3.4`, or `glossary-data.js`.

## Safety: for Opus
- 11-1 | `Sim settings do not carry over...` (L401, now L408): `"the performance level a real cell needs"` — safety sentence kept byte-for-byte per Rule 2 (next sentence already links `5.4`; audit suggested adding `(5.4)` inside it).
- 11-1 | `A factory acceptance test is a check...` (L406, now L413): safety items (`guarding and pinch points`, `limit switches and E-stops`, `alarms, interlocks and emergency stops`) inside `[21]` and `[22]` kept byte-for-byte per Rules 2 and 3 (`emergency stops` appears in the next sentence).
- 11-4 | `UR's service manual says robot stops...` (L218): safety statement kept byte-for-byte per Rule 2.

## Summary
- Updated `robotics-10-5.html`, `robotics-11-1.html`, `robotics-11-2.html`, and `robotics-11-4.html`, and wrote `docs/handoff/step-85/notes-E.md`.
- Kept all `<pre>` blocks, commands, code, tables, `<sup>` citations, cited claims, and safety sentences byte-for-byte intact.
- Expanded missing acronyms (`RViz`, `tb3`, `RPY`, `ID`, `DO`/`DI`, `ROS 2`, `RViz2`) and split all real body sentences over 35 words (`11-1` L358/L372/L409, `11-2` L383, `11-4` L366).
- Added beginner-first lead-ins and existing-source glosses for `curl`/`tar`, RoboStack packages, `PoseWithCovariance`, quaternion/RPY/`yaw`, `integrator`, `feature frame`, C++ edit scope, mock-hardware takeaway, `pymodbus==3.16.1`, packed handshake bits (`8.3`), `--packages-select` (`4.6`), `pytest` (`4.10`), and self-learner notes for capstones.
- Unresolved (`Needs a source`): `x86-64`, `nav2-minimal-tb3-sim`, `ROS_LOCALHOST_ONLY=1`, `SSH` gloss (`10-5`); `effort` = torque, `material certificates`, `safety configuration` glossary popup (`11-1`); `pose broadcaster` / `passthrough trajectory controller` (`11-2`); `code owners` (`11-4`).
- Safety sentences logged for Opus: `11-1` L401 (now L408), `11-1` L406 (now L413), `11-4` L218.
