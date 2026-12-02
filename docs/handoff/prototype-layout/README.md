# Lesson layout prototype (2026-12-01)

A Wikipedia Vector-2022-style lesson page, shown on lesson 1.3, published to Gerald as a private claude.ai artifact. Gerald approved it on 2026-12-02 and it is now live on every lesson (step 89): `lessonLayout` and `foldSections` in `learning.js`, and the "Lesson layout" block at the end of `robotics.css`. These files stay as the record of the approved design; change the live code, not these.

- `shell.html`: the page shell (header, Appearance menu, contents, masthead tabs, infobox, bottom bar) with `{{CSS}}`, `{{ARTICLE}}` and `{{JS}}` slots.
- `proto.css`: layout on top of `robotics.css` (its `--wp-*` tokens and dark mode).
- `proto.js`: contents, reading position, Appearance settings, search in the lesson, reference previews, folded references, phone section folding, lesson pills.
- `build.py`: takes 1.3's article from `robotics-1-3.html`, drops the icons, stubs the three 3D widgets, points links at the live site and writes `site/index.html` (photos are served from `img/`). The paths at its top are absolute; change `REPO` if the repo moves.

Folded references and reference previews are already on the live site (step 88, in `learning.js`).
