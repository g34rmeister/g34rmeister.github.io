# Agent A source report (read-only; texts saved in scratchpad/agentA/)

Key trick: fetch_text.py on web.archive.org URLs works for some PDFs when the direct host is walled (e.g. DTIC, Edinburgh). r.jina.ai works for docs.ros.org.

## 1. 6-7 ref 2 Harel, Statecharts: VERIFIED (text layer, OCR-noisy)
Copy: https://web.archive.org/web/2022/https://www.inf.ed.ac.uk/teaching/courses/seoc/2006_2007/resources/statecharts.pdf (Edinburgh course copy of the journal PDF, header "Science of Computer Programming 8 (1987) 231-274"). Text: agentA/harel_wm.txt.
- FSM / "five elements": "when event (Y occurs in state A, if condition C is true at the time, the system transfers to state B". "State diagrams are simply directed graphs, with nodes denoting states, and arrows (labelled with the triggering events and guarding conditions) denoting transitions."
- state = node: same quote. Event labels on arrows: "An arrow will be labelled with an euent (or an abbreviation of one) and optionally also with a parenthesized condition." (guard in parentheses next to the event: supported.)
- Actions: "a statechart can contain instructions to carry out actions and activities by a simple extension of the ideas in the so-called Mealy and Moore-automata (see e.g. [17]). In the one, actions are allowed along transitions, and in the other they are allowed in states, usually meaning that the action is to be carried out upon entering the state in question. We shall also allow the association of actions with the exit from a state".
- Exponential states: "because of the unmanageable, exponentially growing multitude of states"; "two components with one thousand states each would result in one million states in the product."
- NOT supported: that Harel names exactly "five building blocks" (the paper lists events, conditions, actions, states, transitions across the text, never as a five-item list; lesson wording "builds from these same five elements" is a synthesis, soft); "system stays in only one state at a time" is true of flat diagrams but Harel's statecharts allow orthogonal concurrent states ("exclusive-or" only for a superstate: "to be in state D one must be either in A or in C, and not in both"); "Harel writes the guard in parentheses" supported (above). Lesson's "Mealy-like outputs" wording ok.

## 2. 1-1 ref 20 Capek R.U.R.: VERIFIED
Copy: Gutenberg #59112 plain text via Wayback: https://web.archive.org/web/2023/https://www.gutenberg.org/cache/epub/59112/pg59112.txt (live gutenberg.org still 503). Text: agentA/rur_ia.txt (ebook title "R.U.R. (Rossum's Universal Robots)", Karel Capek; English translation, not the Prague 1920 original).
- Rossum builds humanlike workers/factory: "old Rossum, the great physiologist ... attempted by chemical synthesis to imitate the living matter known as protoplasm"; "old Rossum started on the manufacture of man."; "to manufacture artificial workers is the same thing as the manufacture of a gasoline motor." Factory: "Central office of the factory of Rossum's Universal Robots."
- Built to serve: "a working machine must not play the piano, must not feel happy".
- Given pain: DR. GALL: "At present I am making pain nerves."; "the Robots feel practically no bodily pain. ... We must introduce suffering."; "We must provide them with pain. That's an automatic protection against damage."
- Domination: "The robots have destroyed the rest of mankind." (preface synopsis); in play "Robots throughout the world, we command you to kill all mankind. Spare no man."
- Caveat: "made more human" is only partly right: Gall adds pain for industrial protection (and later more human traits); phrase "dominate humanity completely" is supported by destruction of mankind except Alquist ("They spared his life because he was a worker").

## 3. 6-6 ref 12 Borenstein et al: VERIFIED
Copy: https://web.archive.org/web/2020/https://apps.dtic.mil/sti/tr/pdf/ADA422844.pdf (DTIC). Text: agentA/bor_wb.txt. Header: "Invited paper for the Journal of Robotic Systems, Special Issue on Mobile Robots. Vol. 14 No. 4, pp. 231 - 249." Title there "Mobile Robot Positioning & Sensors and Techniques"; same four authors. Correct work.
- Sec 2.2.2: "Gyroscopes (also known as "rate gyros" or just "gyros") are of particular importance to mobile robot positioning because they can help compensate for the foremost weakness of odometry: in ..." (line cut; continues in file line 334-336).
- Odometry pairing: "Odometry is the most widely used navigation method for mobile robot positioning" (and "most researchers agree that odometry is an important part of a robot navigation system"; see lines 142-147).
- Unsupported: none; "robots often pair" is supported generally by the paper's multi-sensor discussion.

## 4. 5-3 ref 6 OECD brief: STILL UNREACHABLE for the key numbers (partial)
Official PDF reached via Wayback: https://web.archive.org/web/2019/https://www.oecd.org/employment/Automation-policy-brief-2018.pdf (text: agentA/oecd_web.txt, o2.txt). The PDF's text layer holds only chart labels: "POLICY BRIEF ON THE FUTURE OF WORK March 2018", "Chart 1. Large shares of jobs are at risk of automation or significant change", "High risk of automation (>70%)  Risk of significant change (50-70%)", heading "While only one in seven jobs may be lost to automation, many others will change significantly". All body text, numbers, 32 countries, PIAAC are in images (no 32%, no PIAAC extracted).
- Supported verbatim: risk bands ">70%" and "50-70%"; "one in seven jobs" (=14%); the brief title/date March 2018.
- Secondary (NOT the same work, Lewis Silkin summary https://www.lewissilkin.com/our-thinking/future-of-work-hub/insights/2018/03/31/putting-faces-to-the-jobs-at-risk-of-automation): "about 14% of jobs in OECD countries are highly automatable and another 32% of jobs could face substantial change in how they are carried out".
- Unsupported by anything readable: "32 member countries", "Survey of Adult Skills (PIAAC)". oecd.org landing page and oecd-ilibrary are Cloudflare-walled. Suggest a human opens the PDF or a reader checks the images (page 1).

## 5. 2-1 ref 3 Pan et al: VERIFIED (mostly)
Copy: UOW Research Online PDF (article=1034, accepted version) via Wayback: http://web.archive.org/web/20240223182311/https://ro.uow.edu.au/cgi/viewcontent.cgi?article=1034&context=eispapers (found via the archived record ro.uow.edu.au/eispapers/29). Text: agentA/pan1034.txt. Title "Recent progress on programming methods for industrial robots", Pan, Polden, Larkin, van Duin, Norrish, 2012.
- Two approaches: "today there are two main categories of robotic programming methods, which are, online programming (including lead-through and walk-through) and offline programming (OLP)."
- Online: "the teach pendant is used to manually move the end-effector to the desired position and orientation at each stage of the robot task." 
- Offline: "OLP method, which is based on the 3D model of the complete robot work cell"; "the programming process does not require the actual robot, minimising the production robot down time."
- Downtime/online: "the robot cannot be used for production during the teaching period".
- Skills/cost: online "intuitiveness, low programming skill requirement, and low initial cost"; OLP "high cost of the OLP package"; "Development of customised software for off-line programming is time-consuming and requires high level programming skills."; "online programming is still the only programming choice for most SMEs."
- NOT supported literally: "switching its controller to manual mode / taking robot out of automatic production" (no "manual mode"; closest is the "cannot be used for production" quote); "personal computer (PC)" definition of OLP (paper says 3D model/office software; PC only in ref titles); table cells "Operator Skill Medium; requires knowledge of robot frames and manual modes" (paper: "jogging ... not intuitive as many coordinate systems are usually defined... operator must always track which coordinate frame"; supports frames, not "manual modes") and "Low; intuitive physical guidance with minimal training" (belongs to walk-through/lead-through-with-sensors, "intuitive teaching ... very low cost"); "High; programming complexity is a major barrier for small firms" supported by SME OLP quote above.

## 6. 1-6 ref 2 / 2-1 ref 1 ISO 8373:2021: PARTIAL (iTeh public sample, a legitimate preview)
Copy: https://cdn.standards.iteh.ai/samples/75539/1bc8409322eb4922bf680e15901852d2/ISO-8373-2021.pdf (header "INTERNATIONAL STANDARD ISO 8373 Third edition", footer ISO 8373:2021). Text: agentA/iso.txt.
- 3.6 industrial robot: "automatically controlled, reprogrammable multipurpose manipulator (4.14), programmable in three or more axes, which can be either fixed in place or fixed to a mobile platform (4.16) for use in automation applications in an industrial environment". Matches 2-1 quote exactly.
- 4.12 end-effector: "device specifically designed for attachment to the mechanical interface (4.11) to enable the robot (3.1) to perform its task. EXAMPLE Gripper (4.13), welding gun, spray gun." 4.11 mechanical interface: "mounting surface at the end of the manipulator (4.14) to which the end-effector (4.12) is attached". (Lesson says "wrist flange": ISO term is "mechanical interface", Note: see ISO 9409-1.) Supports gripper/welding gun; vacuum cup and arc-welding torch are NOT named; "Changing the end effector changes the job" is not stated.
- Joints: 4.8.1 "prismatic joint / sliding joint: assembly between two links (4.7) which enables one to have a linear motion relative to the other"; 4.8.2 "rotary joint / revolute joint: assembly connecting two links (4.7) which enables one to rotate relative to the other about a fixed axis (5.3)". Supports "two kinds of joint" (revolute and prismatic) as terms; the sample does not say arms "almost always use" these two.
- Workspace: NOT found in the preview (no "workspace"/"work envelope"). Sample is a subset of the standard so absence is inconclusive; ISO 8373:2021 defines other spaces (e.g. restricted/maximum space) in clauses not in the preview. Treat the workspace sentence as unverified from ISO.
- Edition: footer/cover "ISO 8373:2021, Third edition" supports the "edition cited" note.

## 7. 6-10 ref 7 GraspIt Puma560: VERIFIED
Copy: the original page is readable through Jina: https://r.jina.ai/https://docs.ros.org/en/diamondback/api/graspit/html/classPuma560.html (text: agentA/gi_jina.txt). No Wayback snapshot exists for any docs.ros.org Puma560 URL. Also source header (GraspIt GitHub): https://raw.githubusercontent.com/graspit-simulator/graspit/master/include/graspit/robots/puma560.h (agentA/gi_gh.txt).
- "Specifically for the Puma 560 Arm. Contains analytical inverse kinematics solution."
- "static const int NUM_SOLUTIONS = 8. There are 8 possible solutions because of the different possible arm configurations." Exactly the quote in the lesson.
- Unsupported: the page does not say "elbow up/down, wrist flip" or the wrist-center split; those come from other sources.

## Summary
1. Harel (6-7/2): verified from Edinburgh copy via Wayback; "five elements" and "one state at a time" are lesson syntheses (soft).
2. Capek (1-1/20): verified from Gutenberg 59112 via Wayback.
3. Borenstein (6-6/12): verified from DTIC PDF via Wayback; gyro "foremost weakness of odometry" quoted.
4. OECD (5-3/6): official PDF reachable but numbers are in images; only ">70%", "50-70%", "one in seven" readable; 32%/32 countries/PIAAC need a human or image check.
5. Pan (2-1/3): verified from UOW accepted version via Wayback; "manual mode" and "PC" wording not literal.
6. ISO 8373:2021: iTeh sample verifies industrial robot, end-effector, joint defs; workspace not found; tool examples partly beyond ISO.
7. GraspIt Puma560: verified via Jina on the original page; "8 possible solutions because of the different possible arm configurations".
