# Step 99, ticket S: screenshots and photos for Chapters 3 and 4 (research only, for agy)

Gerald (2026-12-07): Chapters 3 and 4 have almost no pictures because Commons has no photos of Git or ROS 2 work. He agreed that **freely licensed screenshots of open-source tools** on Wikimedia Commons may be used there.

Read `docs/handoff/step-87/rules.md` first and follow it, with these changes:
- Write to `docs/handoff/step-99/screens.json` (not step-87).
- **Screenshots are allowed in this ticket**, PNG or JPEG, original at least 760 px wide. Add `"kind": "screenshot"` to a screenshot proposal (`"kind": "photo"` for a photo). Real photos of hardware the text names are still welcome.
- A screenshot must show **open-source software that the section's own text names**, for example Gazebo, RViz or RViz2, rqt_graph, turtlesim, MoveIt, Nav2 costmaps, Git in a terminal, gitk, a diff or merge tool such as Meld, colcon or pytest output, a Linux terminal running ROS 2 commands. Open the lesson page and read the section first. If the section does not name the tool, do not propose it.
- **Licence** is still exactly PD, CC0, CC BY or CC BY-SA (with a version). Many software screenshots on Commons carry only GPL, LGPL, Apache or BSD: skip those unless the file page also offers a CC or PD licence.
- Skip screenshots that show proprietary software or a proprietary desktop around the tool (Windows or macOS window frames, GitHub or GitLab web pages, Microsoft VS Code, MATLAB), screenshots whose main subject is a logo, and anything with a person.
- Skip files already in `docs/images.json` or proposed in `docs/handoff/step-87/`, `step-94/` or `step-98/`.

## Lessons
- 3-1 to 3-5 (no picture yet): open source and contribution workflow. Ideas: Git in a terminal, a branch graph in gitk, a diff or merge tool, an issue tracker of a free platform only if its licence is CC.
- 4-2, 4-3, 4-4, 4-6, 4-7, 4-10, 4-11 (no picture yet), 4-1, 4-5, 4-8 (+1 at most): turtlesim, rqt_graph, RViz showing a robot model or TF frames, Gazebo with a robot, MoveIt planning in RViz, ROS 2 CLI output.
- 4-11: the SO-100 or SO-101 arm, Koch arm or ALOHA if any photo exists now (none did on 2026-12-04).
- At most one picture per section, three per lesson. Zero is fine.

End with a summary of at most 10 lines. Do not run shell commands. Do not edit any other file.
