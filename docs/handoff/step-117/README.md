# Step 117 (plan item 8, Run button): paused on 2026-12-23

Works: all four programs (1.4, 2.8, 6.9, 6.10) print what the lesson says, in Chrome and WebKit (`run.js`). In Chrome also Edit, Reset, Stop, errors, endless loops and floods of output (`bad.js`). Both scripts need a server on port 8765.

To do:
1. Bug: when `pyodide.asm.wasm` cannot be loaded, the note stays on "Loading Python…" for ever (loadPyodide neither resolves nor rejects). Check the file first or add a time limit. Then run `bad.js` to its end (no connection, try again, runner missing, no scripts), in WebKit too.
2. `input()` ends in "OSError: I/O error": say in plain words that these programs cannot ask questions.
3. Look at it: phone, 320 px, dark, print, axe, the AI tutor copy.
4. Move the tests into `scripts/test_playwright.js`; `check_site.py`: `data-run` and `data-python` go together. Then README (licence line for Pyodide), CLAUDE.md, changelog, and delete this folder.
5. 7.3 and 7.5 need NumPy and OpenCV, 13 MB more (27 in all). Gerald agreed to 13: ask first.
