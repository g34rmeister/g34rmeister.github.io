/*
	robOSStics: runs the Python programs in the lessons, in the reader's own browser.
	learning.js loads this file on the first click on Run or Edit. The buttons themselves are in the page (site_sync.py).

	The file has two halves. In the page it is the buttons, the editor and the output. In a worker (a separate thread the
	page starts from this same file) it is Python: assets/vendor/pyodide-314.0.8, about 6 MB on the first run. A program that
	never ends therefore cannot freeze the lesson, and Stop simply ends the worker. Nothing leaves the browser.
*/
(function () {
'use strict';

/* ---------- In the worker: Python ---------- */

if (typeof document === 'undefined') {
	var HOME = new URL('../vendor/pyodide-314.0.8/', self.location.href).href, FILE = 'program.py', MOST = 20000; // characters of output
	var python = null, id = 0, held = '', sent = 0, last = 0;
	var flush = function () { if (held) { self.postMessage({ id: id, type: 'out', text: held }); held = ''; } last = Date.now(); };
	// A loop that prints for ever must not flood the page: collected for a moment, and cut after 20,000 characters.
	var print = function (text) {
		if (sent > MOST) return;
		sent += text.length;
		held += text;
		if (sent > MOST) { held += (/\n$/.test(held) ? '' : '\n') + '… (more than 20,000 characters: the rest is not shown)\n'; flush(); }
		else if (Date.now() - last > 60) flush();
	};
	// What Python writes, byte for byte: also a line without an end.
	var stream = function () { var d = new TextDecoder(); return { write: function (bytes) { print(d.decode(bytes, { stream: true })); return bytes.length; } }; };
	// Things that work on a computer and not here
	var HELP = [[/^OSError: \[Errno 29\]/, 'A program on this page cannot ask you anything, so input() does not work here. Write the value into the program instead.'],
		[/stack switch/, 'asyncio does not work on this page.'], [/^RuntimeError: TLS not supported/, 'A program on this page cannot use the network.']];
	// Python's own message, without the lines about how the browser runs it.
	var explain = function (error) {
		var lines = String(error && error.message || error).trim().split('\n'), mine = -1;
		lines.some(function (l, i) { if (l.indexOf('File "' + FILE + '"') !== -1) { mine = i; return true; } return false; });
		if (/^ModuleNotFoundError/.test(lines[lines.length - 1]) || lines.some(function (l) { return /^ModuleNotFoundError/.test(l); })) {
			var name = (lines.join(' ').match(/No module named '([^']+)'|module '([^']+)' is/) || [])[1] || '';
			return 'ModuleNotFoundError: No module named \'' + name + '\'\nOnly Python’s own modules are here, such as math, random and statistics.';
		}
		HELP.some(function (h) { return h[0].test(lines[lines.length - 1]) && lines.push(h[1]); });
		var text = (mine > 0 ? ['Traceback (most recent call last):'].concat(lines.slice(mine)) : lines).join('\n');
		return text.length > 6000 ? text.slice(0, 3000) + '\n…\n' + text.slice(-3000) : text;
	};
	// loadPyodide waits for ever when one of its big files does not arrive. So they are fetched here first; it then finds them in the browser's cache.
	var load = function () {
		return Promise.all(['pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide.asm.mjs'].map(function (f) {
			return fetch(HOME + f).then(function (r) { if (!r.ok) throw new Error(f + ': ' + r.status); return r.arrayBuffer(); });
		})).then(function () { return import(HOME + 'pyodide.mjs'); }).then(function (m) { return m.loadPyodide({ indexURL: HOME }); });
	};
	self.onmessage = function (e) {
		id = e.data.id;
		(python || (python = load())).then(function (py) {
			held = ''; sent = 0; last = Date.now();
			self.postMessage({ id: id, type: 'start' });
			py.setStdout(stream());
			py.setStderr(stream());
			py.setStdin({ error: true });
			py.runPython('import sys; sys.stdout, sys.stderr = sys.__stdout__, sys.__stderr__'); // an earlier program may have changed them
			var names = py.toPy({ __name__: '__main__' }), began = performance.now(), trouble = '';
			try { py.runPython(e.data.code, { globals: names, filename: FILE }); } catch (error) {
				if (!/^SystemExit/.test(String(error.message).trim().split('\n').pop())) trouble = explain(error);
			}
			names.destroy();
			py.runPython('sys.__stdout__.flush(); sys.__stderr__.flush()');
			flush();
			self.postMessage({ id: id, type: 'end', error: trouble, ms: performance.now() - began });
		}).catch(function (error) { python = null; self.postMessage({ id: id, type: 'lost', text: String(error && error.message || error) }); });
	};
	return;
}

/* ---------- In the page: the buttons, the editor and the output ---------- */

var ME = document.currentScript.src, worker = null, ready = false, now = null, count = 0; // now: the program that is running
var LOADING = 'Loading Python: about 6 MB, only this once…';

function el(tag, attrs, text) {
	var n = document.createElement(tag);
	Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
	if (text) n.textContent = text;
	return n;
}
function end() { if (worker) worker.terminate(); worker = null; ready = false; }
window.addEventListener('pagehide', function () { if (now) now.stop(); end(); }); // also so that Back can bring the page back at once

function listen(e) {
	var m = e.data;
	if (!now || m.id !== now.id) return;
	if (m.type === 'start') { ready = true; now.say('Running…'); }
	else if (m.type === 'out') now.print(m.text);
	else if (m.type === 'end') now.done(m.error, m.ms);
	else now.failed();
}

/* bar: the row with the buttons, right after the program's <pre> */
function Program(bar) {
	var pre = bar.previousElementSibling, code = pre.querySelector('code'), original = code.textContent;
	var go = bar.querySelector('.code-run-go'), edit = bar.querySelector('.code-run-edit'), note = bar.querySelector('.code-run-note'), hint = note.textContent;
	var out = null, field = null, began = 0, self = this;

	this.say = function (text) { note.textContent = text; };
	this.print = function (text) { out.appendChild(document.createTextNode(text)); out.scrollTop = out.scrollHeight; };
	function finish(text) { now = null; go.querySelector('span').textContent = 'Run'; bar.classList.remove('is-running'); self.say(text); }
	this.done = function (error, ms) {
		if (error) { out.appendChild(el('span', { 'class': 'is-error' }, error)); out.scrollTop = out.scrollHeight; }
		else if (!out.textContent) out.textContent = '(The program printed nothing.)';
		finish(error ? 'Stopped at an error. The last line says what went wrong.' : 'Done in ' + (ms < 1000 ? Math.max(1, Math.round(ms)) + ' ms.' : (ms / 1000).toFixed(1) + ' s.'));
	};
	this.failed = function () { end(); out.remove(); out = null; finish('Python could not be loaded. Check your connection and try again.'); };
	this.stop = function () { end(); finish('Stopped.'); };
	this.run = function () {
		if (now) now.stop(); // one at a time
		if (!out) { out = el('pre', { 'class': 'code-run-out', role: 'log', tabindex: '0', 'aria-label': 'Output of the program' }); bar.after(out); }
		out.textContent = '';
		now = this;
		this.id = ++count;
		go.querySelector('span').textContent = 'Stop';
		bar.classList.add('is-running');
		this.say(ready ? 'Running…' : LOADING);
		if (!worker) {
			worker = new Worker(ME, { type: 'module' });
			worker.onmessage = listen;
			worker.onerror = function () { if (now) now.failed(); };
		}
		worker.postMessage({ id: this.id, code: field ? field.value : original });
	};
	function open() {
		field = el('textarea', { 'class': 'code-edit', 'aria-label': 'The program, to change', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', rows: String(original.split('\n').length + 1) });
		field.value = original;
		field.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); self.run(); return; }
			if (e.key !== 'Enter' || e.isComposing) return;
			// A new line starts where the last one did, and four further in after a colon
			var at = field.selectionStart, line = field.value.slice(0, at).split('\n').pop(), indent = line.match(/^ */)[0] + (/:\s*(#.*)?$/.test(line) ? '    ' : '');
			if (!indent) return;
			e.preventDefault();
			field.setRangeText('\n' + indent, at, field.selectionEnd, 'end');
		});
		pre.hidden = true;
		pre.after(field);
		edit.textContent = 'Reset';
		field.focus();
		field.setSelectionRange(0, 0);
		field.scrollTo(0, 0); // Chrome scrolls to the cursor, and past the space on its left
	}
	function close() {
		if (now === self) self.stop();
		field.remove(); field = null;
		pre.hidden = false;
		edit.textContent = 'Edit';
		if (out) { out.remove(); out = null; }
		self.say(hint);
	}
	go.addEventListener('click', function () {
		if (now !== self) { began = Date.now(); self.run(); }
		else if (Date.now() - began > 500) self.stop(); // not the second half of a double click
	});
	edit.addEventListener('click', function () { if (field) close(); else open(); });
}

window.RISEPython = function (bar) { return new Program(bar); };
})();
