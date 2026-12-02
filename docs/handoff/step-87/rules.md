# Step 87: find photos for the lessons (rules for every ticket, for agy)

Gerald wants the lessons to look like real Wikipedia articles: real photos where a picture helps, never AI-made, and "copyright trouble free". Lesson 1.3 is the approved pilot. Open `robotics-1-3.html` to see the style, and read `docs/images.json` to see its eight photos and how they were credited.

**Your job is research only.** You propose photos in one JSON file. You do not download images or edit any page. Claude checks every proposal with `scripts/photos.py`, which reads each file's licence and categories from the Commons API and rejects any proposal that breaks a hard rule below. Claude then looks at each photo before installing it. A proposal that breaks a rule is wasted work, so check each rule on the file page yourself.

## Where a photo helps
Propose a photo for a section about a **physical thing a newcomer may never have seen**: a robot, machine, part, tool, sensor, connector, controller, workplace, or a historical robot. Do not propose photos for code, maths, standards text, software, abstract ideas or people.
- At most **one photo per section** and **five per lesson**. You may give a second choice for the same section (see the output format). **Zero photos is a fine answer** for a lesson.
- Never propose a Commons file that `docs/images.json` already uses, or the same file twice.

## How to search
1. Start from the **English Wikipedia article** about the thing (for example "Unimate", "Teach pendant", "Light curtain"). Look at the photos it uses, and at its "Wikimedia Commons" link in the side panel or at the bottom.
2. Then browse the matching **Commons category** pages.
3. Only then use Commons search.

**Only propose a file whose Commons page you opened.** Copy its name exactly, including the extension (for example `File:FANUC welding robot reaching.jpg`).

## Hard rules: check these on the file page
- It is a **real photograph**: a JPEG from a camera. No render, CGI, 3D model, drawing, diagram, screenshot, scan of a printed page, or collage. If the description or categories mention AI, "generated", "render", "3D model" or "CGI", skip the file. If the photo was taken after 2022 and its "Metadata" section shows no camera model, skip it.
- **Original size at least 760 px wide.** This is shown under the image as "Original file (W × H pixels ...)".
- **Licence** (the "Licensing" section) is exactly one of:
  - public domain (for example `PD-USGov-NASA`);
  - `CC0`;
  - `CC BY` with a version;
  - `CC BY-SA` with a version.

  Skip NC, ND, "fair use", "permission"-only, and GFDL with no CC licence.
- No **"personality rights"** or **"trademarked"** warning template. No identifiable person as the main subject. No logo as the main subject.
- Nothing that shows **unsafe practice**, such as people inside a running robot cell with no guarding, or bypassed safety devices. This matters most in safety sections (5.4, 8.4, 9.x).

## Caption, alt text and section
- **Section:** copy the exact heading text of the lesson's `<h2 class="article-section-title">`, for example `03. Articulated robots`.
- **Caption:**
  - Use only words from the Commons file name or description. Any form of a word is fine ("robot" or "robots").
  - Add nothing else: no maker, model, place, year or purpose unless Commons says it. The script rejects any other word, except small words such as "a", "the", "of" and "at".
  - Keep it under 15 words, ending with a full stop.
  - If the description is not in English, put your English translation in `"translation"`. The caption may then use only words from that translation, and Claude checks the translation.
  - The caption must not contradict the lesson.
- **Alt text:** describe what is visible in 8-25 words, for someone who cannot see the image. Say what you see, not what you know: "A yellow robot arm holding a welding torch", not "A FANUC M-20iA".
- **upright:** `true` if the photo is clearly taller than wide.

## Output
Write only your ticket's JSON file in `docs/handoff/step-87/`, as a JSON list, one object per proposal:

```json
[
  {"lesson": "1-2", "section": "03. The first industrial robots", "file": "File:Example.jpg",
   "caption": "Words from the Commons title or description.", "alt": "What is visible, 8-25 words.",
   "upright": false, "translation": "", "rank": 1,
   "why": "What it shows for this section; where you found it (for example: used in en.wikipedia 'Unimate')."}
]
```
- `rank` is 1 for your first choice and 2 for an optional second choice for the same section.
- Do not edit any other file. Do not run shell commands.

## Mistakes earlier runs made (do not repeat)
- Explaining or captioning from general knowledge instead of the source. Here the source is the Commons page.
- Inventing file names, or changing a licence to a better one than the page shows.
- Quietly dropping or rewording words that matter.

End with a summary of at most 10 lines: proposals per lesson, lessons with none (and why), anything unsure. Do not paste the JSON.
