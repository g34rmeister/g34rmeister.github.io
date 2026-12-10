# Step 100: version re-check by script (2026-12-10)

Step 99 re-checked only the 8 claims Gemini flagged "outdated". This pass checked the software
versions in all lessons against primary feeds instead of Gemini's "current" verdicts.

| Claim | Feed | Result |
|---|---|---|
| 11.1 "current PolyScope 5 release is 5.24" | UR release notes 5.26.x | **Outdated.** 5.26.0 (LTS, supported to end of 2027) came out 10 July 2026; 5.26.3 on 27 Oct 2026. Fixed, new ref 12. |
| 4.8/4.9 ur_robot_driver 6.3.1-1, ur_description 4.4.1, MoveIt 2.15.2 (Lyrical) | rosdistro lyrical + packages.ros.org resolute | current |
| 4.9 kuka_drivers released in Humble/Jazzy, not Kilted/Lyrical | rosdistro (`kroshu_drivers` release entry) + apt index (ros-jazzy-kuka-drivers, ros-humble-kuka-drivers; no ros-lyrical-kuka-*) | current |
| 8.3/11.4 pymodbus 3.16.3 | PyPI | current |
| 4.11 lerobot (v0.7.0 blog), Python >=3.12 | PyPI (0.7.0, 2026-11-05, requires >=3.12) | current |
| 4.10 pytest 9.2.0, colcon-core 0.21.3 | PyPI | pytest current; colcon-core 0.21.4 came out 2026-12-10, but 4.10 records the transcript's version, so no change |
| 10.5 Python 3.14.10 (RoboStack transcript) | conda-forge | plausible (conda-forge has 3.14.7 to 3.14.11); transcript record, no change |

**Correction to step 99:** `versions-review.md` kept PolyScope 5.24 because UR's product page still says
"PolyScope version 5.24 is available to download". That page is stale; the release notes are the
authority. Gemini's 5.26 flag was right even though its URL was a 404.
