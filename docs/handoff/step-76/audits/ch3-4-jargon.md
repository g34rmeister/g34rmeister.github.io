# Jargon audit: Ch3 (3-1..3-5) and Ch4 (4-1..4-10)

Method: read all 15 lessons via lesson_text.py; sentence-length scan by script (>35 words); glossary keys checked in assets/js/glossary-data.js; earlier-chapter text grepped for prior explanations. HTML line numbers are the article line numbers lesson_text.py prints.

Overall: the prose is already beginner-friendly. Real problems are (a) a handful of unexplained terms with no glossary entry, (b) a few dense paragraphs of vendor/networking jargon, (c) a wrong/forward cross-reference. Sentence length is almost never a problem: only 3 genuine body sentences exceed 35 words in these 15 lessons (listed below); the other hits were SVG alt text, Try-it prompts and quotes.

## Top 15 findings (most confusing first)

1. 4-4 L425 (also first used 4-1 L377 and 4-2 L324): "callback" used in 4-1 and 4-2 with no explanation and no glossary entry; only defined in 4-4 L425.
   - 4-1 L377 verbatim: "Nodes can register callbacks that check or react to parameter changes while running."
   - 4-2 L324 verbatim: "If a publisher or subscription misses it, your application can be notified with a “deadline missed” QoS event callback."
   - Fix: add glossary entry "callback" (a function you give to ROS so it can call it later, when something happens). Or 4-1 L377 rewrite: "Nodes can register callbacks (small functions ROS calls for you when something happens) that check or react to parameter changes while running."

2. 3-3 L318 (wrong/forward cross-reference): points a Ch3 newcomer to Chapter 8 for ros2_control; the lesson that actually teaches it is 4.8.
   - Verbatim: "The ros2_control framework provides real-time hardware interfaces and controller loops, which 8.5 From the Plant Floor to IT (robotics-8-5.html) introduces."
   - Problem: 8.5 is far later in reading order and is about industrial networking (it only mentions the Controller Manager). Also "real-time hardware interfaces and controller loops" is unexplained at this point.
   - Rewrite (same facts, no new ones): "The ros2_control framework provides real-time hardware interfaces and controller loops (4.8 Moving an Arm with MoveIt 2 (robotics-4-8.html) introduces it)." Check with Gerald whether 8.5 was intended; if so keep it but say "later".

3. 4-2 L460 (five undefined terms in one sentence pair):
   - Verbatim: "Launch files also support event handlers that react while the system runs. For example, an event handler can shut everything down when one important node exits.[20] Launch files also support launch arguments, substitutions, and starting composable nodes inside a container.[18]"
   - Problem: "substitutions" and "composable nodes" have no glossary entry and are not explained here; "launch arguments" and "event handler" are glossary terms but 4-7 only teaches them later. A first-time reader meets this list before ever running a launch file.
   - Rewrite: "Launch files can also react while the system runs. For example, an event handler can shut everything down when one important node exits.[20] They can also take launch arguments (settings you pass in on the command line), use substitutions (placeholders filled in when the file runs), and start composable nodes (several nodes sharing one process) inside a container.[18]" Keep the existing "not a Docker container" sentence. (Facts all appear later in 4-7 L444, so none are new.)

4. 4-1 L389-395 and L227-ff: "multicast" never explained (no glossary entry, 0 prior hits in Ch1-2), yet it is the root of a common install failure (4-3 L524, L529).
   - 4-1 L389 verbatim: "DDS discovery uses multicast, so the network interface must have multicast enabled.[27]"
   - Rewrite: "DDS discovery uses multicast (one message sent to every computer on the network that is listening), so the network interface must have multicast enabled.[27]" Also add glossary entry "multicast".

5. 4-1 L395, 4-3 L325 area: "environment variable" and "network interface" used as known terms.
   - 4-1 L395 verbatim: "To isolate robots on a shared network, ROS 2 provides the ROS_DOMAIN_ID environment variable."
   - Rewrite: "To isolate robots on a shared network, ROS 2 provides the ROS_DOMAIN_ID environment variable (a named setting your terminal passes to every program it starts)." Glossary has ROS_DOMAIN_ID but not "environment variable"; 4-3 L328 "shell variables" and 4-2 L269 reuse the concept.

6. 4-3 L378-393 (Snapdragon / Arm64 section): a dense block of unexplained hardware jargon in the main text.
   - L393 verbatim (66 words, 4 sentences): "Where to run heavy tools. Run heavy Gazebo simulations and URSim on an x64 lab PC or a cloud virtual machine (VM) running Ubuntu 26.04, which also gets Tier 1 packages. RobotStudio is Windows software, so run it on an x64 Windows PC.[6] ROS on your laptop can still talk to that machine over the network if both use the same ROS_DOMAIN_ID and the firewall allows DDS traffic (see section 12).[9][14]"
   - Terms: x64, amd64, aarch64, Arm64, Prism emulation, vGPU, WSLg, GPU acceleration. Only a few are explained (Arm64 vs Intel/AMD in L372).
   - Rewrite suggestion: keep L372-375 and L381 in the main text; move L378 (Prism), L390 (graphics) and L393 into the existing "For the curious" box, and add one gloss: "x64 (also called amd64) means an ordinary Intel or AMD chip".

7. 3-5 L235 (Ch3, before ROS is taught): "Global positioning" reads like GPS; "transforms", "frames", "TF2", "time-variant".
   - Verbatim: "Global positioning links map to odom so the robot can estimate its coordinates on a map.[4] Odometry calculates the local transform from odom to base_link, creating a smooth, continuous local frame that tracks vehicle motion.[4] Nav2 manages these changing relationships with TF2, ROS 2’s time-variant transform library.[4]"
   - Problem: the lesson has a reading-order note, but "transform" and "coordinate frame" are never glossed (glossary has map frame, odom frame, base_link, tf2, odometry but not "transform" or "coordinate frame").
   - Rewrite: "To move on its own, a robot must track coordinate frames (named reference points that each have their own x, y axes). Community standards call for two primary transforms (the position and rotation of one frame as seen from another). The map-to-odom transform lets the robot estimate its coordinates on a map.[4] ..." (keep the rest and [4] markers unchanged).

8. 3-5 L331 and L335: tools/terms unexplained at first use: "vcstool", "dependencies", "workspace build", "host machine".
   - Verbatim: "The Nav2 docs say you first need ROS 2 and related development tools, including colcon, rosdep and vcstool.[12] Then you clone the Nav2 repository, install its dependencies, and build the workspace.[12] (A workspace is a folder where you build several packages together.)"
   - Problem: colcon/rosdep have glossary entries; vcstool does not; "clone" is only explained in 3-2 (OK). Suggest: "...including colcon (the build tool), rosdep (installs the libraries a package needs) and vcstool (fetches several repositories at once).[12]" -- only if the docs say so; otherwise leave as "colcon, rosdep and vcstool (Lesson 4.3 explains the first two)". Add glossary "vcstool" or drop the name.

9. 3-2 L359 and 3-3 L313: "Discourse" used in 3-2 with no explanation; explained only one lesson later in 3-3.
   - 3-2 L359 verbatim: "If unsure about a proposed feature, MoveIt encourages contributors to open an issue or post on Discourse first to request community feedback.[2]"
   - Rewrite: "...open an issue or post on Discourse (the ROS community's online forum) first to request community feedback.[2]" (3-3 L313 already defines it as "an online forum used for ROS community discussions".) Same fix helps 3-2 L372 "Open Robotics Discourse".

10. 3-2 L290: git vocabulary "remote", "clone locally" packed in one sentence before the bullets that explain them.
   - Verbatim: "When opening a pull request on GitHub, contributors fork the repository, clone locally, connect upstream as a remote, and create an edit branch.[1]"
   - Problem: "remote" is never defined (L298 says "Connecting upstream as a remote allows your local Git client to track and fetch changes"). "Pulling in upstream changes" (L325) also uses "pull" in the Git sense while "pull request" is a different thing; never distinguished.
   - Rewrite: add to L298: "A remote is a named link from your local copy to another copy of the repository on the internet." and to L325 "Pulling (downloading and merging) in upstream changes often keeps..." (no new facts beyond the glossary meaning).

11. 3-3 L367: "distribution synchronization" and "indexing" unexplained.
   - Verbatim: "A released package then reaches users on the next distribution synchronization.[9]"
   - Rewrite: "A released package then reaches users on the next distribution sync (the regular step that copies new packages from the build farm into the public package list).[9]" -- only if source [9] supports the parenthetical; otherwise just "...reaches users on the next sync of the distribution.[9]". Flag for source check.

12. 4-9 L346 and L352: TCP socket / "freedrive" / "headless" / "remote control mode" for readers who have never used a UR pendant.
   - Verbatim: "On your PC, a component called ScriptSender listens on a TCP socket and sends back external_control.urscript.[20]" and "On e-Series arms, this requires remote control mode, which locks the pendant so it cannot start motion or freedrive."
   - Rewrite: "...listens on a TCP port (a numbered network connection) and sends back..." and "...so it cannot start motion or freedrive (moving the arm by hand)." (freedrive = hand guiding; check Ch2 uses "lead-through" -- glossary has "lead-through" but not "freedrive". Use "lead-through (freedrive)".)

13. 4-2 L470: "first-class participants", "bare-metal", "device driver" in one bullet.
   - Verbatim: "Microcontroller integration (micro-ROS): The ROS 2 designers wanted small computers, including bare-metal microcontrollers, to be first-class participants instead of sitting behind a device driver.[1]"
   - Rewrite: "Microcontroller integration (micro-ROS): The ROS 2 designers wanted small computers, including microcontrollers that run no operating system (bare-metal), to take part in ROS 2 directly instead of being reached only through a separate driver program.[1]"

14. 4-5 L343-346 (MCAP box): storage jargon for a beginner tools lesson.
   - Verbatim: "MCAP uses a row-oriented, append-only design to minimize disk input/output (I/O) while recording.[16]" and "MCAP stores message schemas alongside the data."
   - Rewrite: "MCAP only ever adds new data to the end of the file, which keeps disk reads and writes (I/O) low while recording.[16]" and "MCAP stores each message's layout (its schema) alongside the data."  ("row-oriented" can move to the curious box or be dropped; no fact lost that a newcomer needs.)

15. 4-7 L252 (launch architecture sentence): abstract phrasing and an unexplained aside.
   - Verbatim: "Under the hood, ROS 2 uses the launch_ros package on top of the general-purpose, non-ROS-specific launch package.[5] Like older tools, launch still turns remapping and namespace settings into command-line arguments for each node. It also manages complexity through includes and groups, and aims to be portable across operating systems.[2]"
   - Rewrite: "Under the hood, the launch_ros package adds the ROS-specific parts on top of a general launch package that knows nothing about ROS.[5] As in older tools, launch turns remapping and namespace settings into command-line arguments for each node. It keeps big systems manageable with includes and groups, and it is designed to work on different operating systems.[2]" (or move the paragraph to the "For the curious" box that follows).

## Other findings worth a line each (not in top 15)

Long sentences (>35 words), real prose only:
- 3-5 L284 (46 words incl. parenthesis): "You certify you have the right to submit code by adding a Signed-off-by line to each commit message.[10] (A commit is a saved snapshot of your changes in the repository.) Running git commit -s -m "..." adds this sign-off line automatically, confirming agreement with the DCO.[11]". Fix: define commit once in 3-3 (done at L287) and drop the parenthesis here, or put it before the sentence: "A commit is a saved snapshot of your changes. You certify ... "
- 3-5 L318 (49 words with parenthesis): split the "(A branch is ...)" aside into its own sentence before "you saw GitHub workflows for branching...".
- 3-2 L273 (39 words, bullet): move the "(4.1 ... explains ...)" parenthesis to its own line.
- 4-1 L227 (36 words, quote): acceptable, quote.
- 4-4/4-6: no prose sentence over 35 words.

Terms used before explained, no glossary entry (add entries or inline gloss):
- 3-1 L231 "robot driver" (a driver is never defined until 4-9 L228). Gloss: "a driver is the program that lets software talk to one piece of hardware".
- 3-1 L251 "version-controlled directory" before Git is introduced (3-2 L287). Rewrite: "a shared project folder that keeps a history of every change".
- 3-1 L313 public API list names "topics, services, or configuration parameters" before Chapter 4 teaches them (glossary has topic/service/parameter so popups exist; acceptable but note the forward reference).
- 3-2 L267 labels "up-for-grabs", "jump-in" (just label names; fine) ; 3-2 L338 "default branch" (undefined).
- 3-3 L357 "stewardship" (also 3-5 L227 "professional stewardship"): rewrite "leadership and long-term care".
- 3-3 L289 "ROSCore pull requests" (never explained; probably "the core ROS 2 repositories"; check source before rewording).
- 3-3 L284 "binary packages", "architectures": "binary" has a glossary key only for another term; add a gloss "(ready-to-install, already compiled)".
- 3-5 L292 "Technical Steering Committee", "Community Slack" (Slack never explained); 3-5 L249 amcl, VIO etc. are inside the curious box, fine.
- 4-1 L235-237 "apt", "workspaces", "rosdep installs the system libraries" before 4-3. Also glossary key "workspace (work envelope)" is the robot-arm meaning: check that the auto-popup does not fire on the ROS "workspace" in 4-1, 4-3, 4-4, 4-6, 4-7, 3-5 (glossary has no ROS workspace entry). If the matcher is key-based on "workspace", a newcomer would get the wrong definition.
- 4-1 L332 "synchronously ... asynchronously" and L350 "preempted" (explained next at L353 as "cancel or preempt").
- 4-2 L324 "latched topics in ROS 1" (L321), "queue depth".
- 4-4 L312 "radians" and L356 "namespace" (namespace has glossary).
- 4-8 L244 "<origin xyz rpy>" (rpy = roll, pitch, yaw; never expanded), L272 "tool0", "inertias", "meshes".
- 4-9 L321 "streaming driver" vs "trajectory-forwarding driver": good plain explanation; keep.

Phrasing clearly worse than a simple alternative:
- 3-5 L241 "Controllers compute control efforts to follow the global plan or execute local maneuvers." -> "Controllers compute the steering and speed commands that follow the global plan or carry out local maneuvers." ("control effort" is the source term; keep it in parentheses if the check requires.)
- 3-5 L238 "Each cell holds a value that marks unknown, free, occupied, or inflated obstacle regions." fine.
- 3-3 L226 repeats the pull request definition already given in 3-1 L243 and 3-2 L250 (3 definitions in 3 lessons plus 3-5 L267, 3-4 L216, 3-5 L267): tidy, not confusing.
- 4-6 L383 "a meta-package manager", "rosdistro index": add "(a package manager that asks apt, dnf etc. to do the installing)" or drop.

## Things that are already good (do not touch)
3-1 sections 01-06, 3-4 (whole lesson), 4-1 sections 01-08, 4-4 Python-class primer, 4-10 (whole lesson: defines stack trace, regression, linter inline), 4-8 "In everyday words" pattern, 4-9 section 01-03.

## Summary
- Top fix: define "callback" once (glossary + 4-1 L377), as it is used in 4-1, 4-2, 4-4 before its only definition.
- 3-3 L318 sends readers to Lesson 8.5 for ros2_control; 4.8 is the right (and earlier) target. Verify.
- Add glossary entries or inline glosses for: multicast, environment variable, vcstool, Discourse, remote (Git), substitution, composable node, freedrive, "ROS workspace" (collision with "workspace (work envelope)").
- Ch3 lessons 3-1..3-4 are clean; 3-5 is dense by design (has a reading-order note) but needs a one-line gloss for "transform"/"coordinate frame".
- 4-3 section 08 (Snapdragon) and 4-9 sections 04-06 are the heaviest jargon blocks; consider moving detail into "For the curious" boxes.
- Sentence length is not a real problem (3 prose sentences >35 words: 3-5 L284, 3-5 L318, 3-2 L273).
- No rewrite above adds a fact or touches a citation marker, except items 11 and 8, which are flagged for source check before applying.
