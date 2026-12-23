# Pyodide (vendored)

- What: Python 3.14.2, built for browsers (WebAssembly). It runs the programs that have a Run button.
- Version: 314.0.8 (Mozilla Public License 2.0, see LICENSE; Python itself is under the PSF licence, see LICENSE-python.txt)
- Source code: https://github.com/pyodide/pyodide/tree/314.0.8 and https://github.com/python/cpython/tree/v3.14.2
- Downloaded: 2026-12-23 from https://registry.npmjs.org/pyodide/-/pyodide-314.0.8.tgz (npm's sha512 checked; the three big files also compared with https://cdn.jsdelivr.net/pyodide/v314.0.8/full/)
- Files copied unchanged: `pyodide.mjs`, `pyodide.asm.mjs`, `pyodide.asm.wasm`, `python_stdlib.zip`, `pyodide-lock.json`. Left out: the consoles, source maps and type definitions.
- No packages: only Python's standard library is here. NumPy (2.8 MB) and OpenCV (10.2 MB) would have to be added next to these files.
- Loaded only when a reader presses Run, by `assets/js/python.js`. About 6 MB travel over the network (GitHub Pages compresses the files).
- To update: put the new files in a folder with the new version in its name, change the name and `SIZE` in `assets/js/python.js` (`check_site.py` says what it should be), delete this folder, and run `scripts/test_playwright.js`, which runs every program and compares its output with the lesson.
