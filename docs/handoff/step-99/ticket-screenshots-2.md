# Step 99, ticket S2: screenshots with software licences (research only, for agy)

Ticket S (`ticket-screenshots.md`, reviewed in `screens-review.md`) found that most useful Commons screenshots of Gazebo, RViz, Meld, Git tools and terminals carry only the software's licence. Gerald (2026-12-07) now allows those licences **for screenshots only**.

Follow `ticket-screenshots.md` and `docs/handoff/step-87/rules.md`, with these changes:
- Write to `docs/handoff/step-99/screens-2.json`. Propose screenshots only (`"kind": "screenshot"`), no photos.
- **Licence** may be PD, CC0, CC BY, CC BY-SA, or a software licence: GPL or LGPL (any version), Apache, BSD, MIT, Expat or MPL. Still skip NC, ND, "fair use", "permission"-only, and GFDL with no other licence.
- **No personal data:** skip any screenshot that shows an email address, a password, a person's full name in a prompt or a commit, a private repository or a phone number. Usernames like `user@ubuntu` are fine.
- **Only free software visible:** no Windows or macOS window frames, no GitHub or GitLab web UI, no VS Code, MATLAB or other proprietary tools anywhere in the image.
- The screenshot must show the tool that the section's own text names (read the section first). A terminal screenshot is useful only if the section shows or describes those commands.
- Original at least 760 px wide. At most one per section, two per lesson. Zero is fine.
- Do not propose files listed in `screens-review.md` or `docs/images.json`.

## Lessons (none has a picture yet unless marked +1)
- 3-1 to 3-5: Git in a terminal (`git log --graph`, `git diff`, `git status`), gitk or another free Git GUI, Meld or another free diff tool, but only where the section talks about that.
- 4-2, 4-3, 4-4, 4-6, 4-7, 4-10, 4-11; +1 for 4-1, 4-5, 4-8: turtlesim, rqt_graph, RViz showing a robot model or TF frames, Gazebo with a robot, MoveIt in RViz, colcon or pytest output.
- 7-3 (OpenCV thresholding or contours), 7-6 (ROS 2 camera pipeline), 10-4 and 10-5 (Nav2 in RViz, costmaps), 11-4 (a ROS 2 node or Modbus tool output).

For each proposal, put the exact licence as Commons shows it in `why`. End with a summary of at most 10 lines. Do not run shell commands. Do not edit any other file.
