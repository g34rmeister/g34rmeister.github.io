# robOSStics improvement plan (handoff)

Written 2026-10-27 from Gerald's plan; status brought up to date 2026-12-02 (all ranked items shipped or dropped, see Status).

**Before any item:** read `CLAUDE.md` (including "Direction"), `CHANGELOG.agents.md` and `docs/lessons-index.md`, not the pages. Append a changelog entry in every PR. Run the four checks from CLAUDE.md before pushing. Keep the Wikipedia theming. New citations must be checked and recorded with `sources.py import` (CI fails otherwise).

## Direction (new)

The site becomes **an open-source platform for robotics newcomers**, and a little less of an academic course.

- **Goal:** a bridge from "I can program a bit" to "I use and contribute to open-source robotics" (ROS 2, MoveIt, Nav2, ros2_control, Gazebo, OpenCV, PCL, pymodbus and similar). Industrial context stays, because it is what makes the site different.
- **Lighter on academics:**
  - Learning objectives stay, but short and plain; no Bloom-verb audit.
  - Quizzes and "Try it" checks stay as optional self-checks, not assessment.
  - Lessons can be shorter (about 800 to 1,500 words is fine).
  - The college syllabus page (old item 5) drops to a small optional page.
  - Stop working through the remaining partial/unreachable refs one by one; fix them only when a lesson is touched anyway.
- **Sources:** official project documentation, READMEs, CONTRIBUTING guides, maintainers' talks and vendor manuals count as primary sources. Papers and paywalled standards are optional.
- **Stays strict (non-negotiable):**
  - Every factual claim still traces to a checked source. The `sources.py check` CI gate stays, so nothing hallucinated gets in.
  - Safety content (4.4, 8.4, 9.2 lockout/tagout) stays exact.
  - Lab code must be run before it is published.
- **Contribution is a first-class path:** each chapter should point to at least one real open-source project, and say how a newcomer can start contributing to it.

## Status (2026-12-03)

Every item ranked on 2026-10-27 has shipped or been dropped; the details are in `CHANGELOG.agents.md` and `docs/changelog-archive.md` (grep them). Old item numbers below.

- **0. Land the branches:** done. The rename (PR #20) and Ch7-9 merged; no page says "RISE Bot" any more.
- **1. Collaboration chapter:** done as **Ch3, How to Contribute to Open Source** (3-1..3-5), not A/B/C as first proposed; chapters 3-6 were renumbered on 2026-10-27 and old URLs redirect via `404.html`.
- **2. Contribution playground:** done: `CONTRIBUTING.md`, the PR template, issue templates, and an "Edit on GitHub" link on every lesson.
- **3. OSS map:** done: `robotics-oss-map.html`, generated from `ossProjects` in `scripts/site_manifest.json`.
- **4. Widgets:** done well past the old list: 54 widget types in 47 lessons, including the 3D arm, cell and AMR models.
- **5. Animations:** partly; no open request.
- **6. Content:** mobile robots shipped as **Ch10, Mobile Robots and Navigation** (Nav2, lab 10-5); capstones are Ch11, always last.
- **7. Class page:** done: `robotics-teaching.html`.
- **8. PR explainer bot:** the AI version with an API key was dropped (Gerald: he wants the site "maintenance free"). The free `pr-explainer.yml` (no secrets, no AI) runs on every PR.
- **9. Rename follow-ups:** the hub and method page describe an open platform; the internal `RISE_*` identifiers stay (users never see them).

Since then: jargon and sourcing passes, glossary popups, Commons photos (steps 86-88), the Wikipedia-style lesson layout (step 89, PR #44), layout tweaks and a sticky header on every course page (step 90, PR #45) and chapter pages in the lesson layout (step 91, PR #46).

## Work Gerald chose (2026-12-03)
1. Broken source links (issue #42): fixed in step 92.
2. Hub, glossary and quiz pages in the lesson layout: prototype with screenshots first, then his approval.
3. Polish pass on **Ch5 Ethics**: Commons photos for 5.1, 5.3 and 5.5, Try it widgets where they fit (only 5.4 has one), more depth (minimum length only; never shorter). Safety wording stays Opus-only (rules in `docs/handoff/step-70.md`).
4. New lessons approved to scaffold: **2.9 Palletizing** (stacking patterns, layer tables, how a pallet program is laid out; pattern-builder widget) and **4.11 Robot learning with LeRobot** (learning from demonstrations with Hugging Face's open-source library and low-cost open arms). Every claim checked before it is pushed; each goes to Gerald before merge.

New work beyond this starts from Gerald's next request; ask before adding a lesson (`scripts/new_lesson.py`).

## How the Ch7-9 loop really worked (read before more Gemini drafting)
- **Gemini via `agy -p` headless:** about a third of runs fail on permission denials (any shell, or file reads outside `--add-dir`); rerun them one at a time. Quota is about 25 runs a day.
- **Source finding:**
  - Gemini's URLs were often 404 or bot-walled (Ch8: 13 of 23 dead). Claude's own web searches found the real pages faster.
  - Cache every page with `fetch_text.py --max 400000` (the default cuts at 20,000 characters).
  - Check the status line, not just the size: Jina fallback output can be an empty shell.
- **Facts:**
  - Gemini extracting facts from cached text only gives 95-100% word-match verification.
  - Still check word distance and meaning: a few facts overstated their source.
- **Drafting:**
  - Give Gemini the **exact titles** of linked lessons, or it invents them (Ch8: every lesson).
  - Expect 50-65% unsourced elaboration in every draft. Claude cuts it and adds sourced sections; budget for that.
  - Never trust Gemini's word counts or edit logs. Measure the files.
- **Labs:** write and run the code first (Ch8 caught a pymodbus 3.16 address-offset bug), then give Gemini the files to embed word for word.
