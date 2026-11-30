# Step 76 audits (2026-11-29)

Four read-only audits by Claude Sonnet subagents, launched by Claude Opus. They are leads, not checked facts: apply a finding only after re-reading its source, and safety wording stays with Opus/Gerald. Paths like `agentA/...` refer to the session scratchpad and are gone.

| File | What | Done in step 76 (Opus re-checked) | Left |
|---|---|---|---|
| `sources-readable-copies.md` | readable copies of the unreachable refs | 1-1 ref 20, 6-6 ref 12, 6-7 ref 2, 2-1 ref 1 verified; 6-7 "one state at a time" narrowed | 1-6 ref 2 (ISO 8373 preview has no "workspace"; "vacuum cup", "arc-welding torch" not in ISO), 2-1 ref 3 (Pan et al.: no "manual mode" or "PC"), 6-10 ref 7 (GraspIt: "8 possible solutions", no elbow/wrist names): narrow those sentences or cite other refs. 5-3 ref 6 (OECD figures are in images). |
| `stale-claims.md` | time-sensitive claims as of 2026-11-29 | none | IFR robot density 2025 data (published 12 Nov 2026) for 1-1, 1-5, 5-3; PolyScope 5.26 (11-1); UR driver 6.3.1 / ur_description 4.4.1 in Lyrical (4-8, 4-9); Kilted and Gazebo Ionic EOL notes (1-4, 4-9, 11-2); Gazebo's recommended Lyrical + Jetty on Ubuntu 26.04 (1-4); unconfirmed: 5-1 OJ date of 2026/1744, R15.08-3, ISO/TS 15066 revision. |
| `oss-map.md` | OSS map rows vs their repos | Nav2 license list (map, 3-5, key point) | info only: MoveIt label case, Robotics Toolbox has 0 open "good first issue" issues |
| `ch3-4-jargon.md` | beginner jargon in Chapters 3-4 | none | "callback" used in 4-1/4-2 before 4-4 explains it (no glossary entry); multicast, environment variable, composable node, vcstool, Discourse, Git remote/pull, freedrive, TCP socket; 3-3 L318 cross-link says 8.5 for ros2_control (4.8 teaches it); "workspace (work envelope)" glossary popup may show the arm meaning in ROS lessons. |
