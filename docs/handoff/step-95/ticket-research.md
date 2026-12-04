# Step 95: candidate sources for two new lessons (for agy, research only)

Gerald approved two new lessons on 2026-12-03: **2.9 Palletizing** and **4.11 Robot learning with LeRobot**. Read `CLAUDE.md` first. This ticket only collects candidate sources; Claude fetches and checks every one before any text is written.

## Shared rules
- You cannot run shell commands. Use your web search and browsing tools and your file write tool only.
- Write ONLY the file named in your task. Do not commit.
- You are proposing candidates, not verifying them. Do NOT mark anything "fetched" or "verified".
- **Never invent a URL, title, number, date or quote.** List only URLs you actually opened. An invented URL fails the ticket.
- Prefer primary and official sources: vendor manuals and product pages (ABB, FANUC, KUKA, Yaskawa, Universal Robots, Schmalz), standards bodies (ISO, EPAL), official docs and GitHub repositories (huggingface/lerobot, TheRobotStudio), peer-reviewed papers (arXiv, conference sites). No blogs, marketing listicles or AI summaries; a news item may only point you to its primary source.
- Numbers (sizes, loads, cycle rates, dates, version numbers) need two independent sources, or flag them `single-source`.
- Earlier runs made these mistakes; do not repeat them: invented vendor documents, URL-less references, wrong dates, captions or claims written from general knowledge instead of the source, quietly changing a number to a rounder one.

## Output format
One line per candidate, under a `## <claim id>` heading per claim, and nothing else:

`<claim id> | <URL> | primary or secondary | <2 to 4 distinctive words or numbers on that page to grep for, comma-separated> | <date published or updated, if shown>`

Give 2 to 4 candidates per claim, best first. End the file with two sections: `## Could not find` (claim ids with fewer than 2 candidates) and `## Conflicts` (sources that disagree, one line each).

## T-95a: write ONLY `research_notes/new-lessons/2-9-palletizing.md`
Audience: newcomers who finished lessons 2.1 to 2.8 (programming methods, end-of-arm tooling, a first pick-and-place, program structure). Claims to find sources for:
- P1 What palletizing and depalletizing are, and where they are used (end of production lines, warehouses, food and beverage).
- P2 Common pallet sizes: the EUR/EPAL pallet (1200 x 800 mm) and the North American GMA pallet (48 x 40 in); any ISO standard that lists pallet sizes.
- P3 Stacking patterns: column stacking versus interlocked (brick, pinwheel) patterns, and why interlocking improves load stability.
- P4 Robots built for palletizing: 4-axis palletizing arms (for example ABB IRB 460/660, FANUC M-410, KUKA KR QUANTEC PA, Yaskawa MPL) and why four axes are enough; collaborative palletizers (Universal Robots, FANUC CRX) and their typical payloads.
- P5 Palletizing grippers: vacuum (foam or suction cup), clamp, fork or finger grippers for bags, layer grippers.
- P6 How a pallet program is laid out in vendor tools: a pallet frame or user frame, pattern definition (rows, columns, layers), approach and retreat points, layer counting (for example FANUC PalletTool, ABB PickMaster Palletizing / RobotStudio Palletizing PowerPac, UR palletizing apps, KUKA.PalletTech).
- P7 Safety for palletizing cells: area scanners and light curtains at the pallet exchange, muting for pallets passing through, and the ISO 10218 / ISO 13855 references these use.
- P8 Open-source tools: any ROS 2, MoveIt or Python project that generates pallet patterns or runs palletizing (GitHub repositories with a licence).

## T-95b: write ONLY `research_notes/new-lessons/4-11-lerobot.md`
Audience: newcomers who finished Chapter 4 (ROS 2 basics, packages, MoveIt 2). Claims to find sources for:
- L1 What learning from demonstration (imitation learning, behaviour cloning) is, in plain terms.
- L2 What LeRobot is: who makes it, when it started, its licence, what it provides (datasets, pretrained policies, training and evaluation scripts), the language and framework it uses.
- L3 The LeRobotDataset format and datasets shared on the Hugging Face Hub.
- L4 Policies LeRobot ships: ACT (Action Chunking with Transformers, from the ALOHA work by Zhao et al., 2023), Diffusion Policy (Chi et al., 2023), and any newer ones the docs list (for example pi0, SmolVLA), each with its paper.
- L5 Low-cost open arms used with LeRobot: SO-100 / SO-101 (TheRobotStudio), Koch v1.1; leader and follower arms for teleoperation; approximate parts cost only if the official repo states it.
- L6 The workflow in the official docs: set up and calibrate the arms, record demonstrations, train a policy, evaluate it on the robot, share on the Hub.
- L7 Limits and safety: how many demonstrations a task needs in the docs or papers, failure when the scene changes, and why a learned policy is not a safety function (link to ISO 10218 or lesson 5.5's themes only through a source).
- L8 How LeRobot relates to ROS 2 (official statements only; if the docs say nothing, write that under Could not find).

Finish with a summary of at most 10 lines: files written, claims with fewer than 2 candidates. Do not paste file contents.
