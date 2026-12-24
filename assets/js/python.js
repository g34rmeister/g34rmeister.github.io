/*
	robOSStics: runs the Python programs in the lessons, in the reader's own browser.
	learning.js loads this file on the first click on Run or Edit, or at once when the reader left a program of the page changed or
	run in this tab. The buttons themselves are in the page (site_sync.py).

	The file has two halves. In the page it is the buttons, the editor and the output. In a worker (a separate thread the
	page starts from this same file) it is Python: assets/vendor/pyodide-314.0.8, about 6 MB on the first run. A program that
	never ends therefore cannot freeze the lesson, and Stop simply ends the worker. Nothing leaves the browser.
*/
(function () {
'use strict';

/* ---------- In the worker: Python ---------- */

if (typeof document === 'undefined') {
	var HOME = new URL('../vendor/pyodide-314.0.8/', self.location.href).href, FILE = 'program.py', MOST = 20000; // characters of output
	var SIZE = 12262519; // bytes of the wasm, zip and json file once unpacked, for the percentage while they load (check_site.py compares)
	var python = null, id = 0, sent = 0, tail = '', dying = null; // dying: what Python still says while it breaks down
	var post = function (type, m) { m = m || {}; m.id = id; m.type = type; self.postMessage(m); };
	// What Python writes goes to the page at once: a program that never ends gives no second chance. And it is cut before it is sent, because one print can make a million letters.
	var stream = function () {
		var d = new TextDecoder();
		return { write: function (bytes) {
			if (dying !== null) dying += d.decode(bytes);
			else if (sent <= MOST) {
				var room = MOST - sent, text = d.decode(bytes.subarray(0, 4 * room + 4), { stream: true }); // a letter has at most 4 bytes
				sent += text.length;
				if (sent > MOST) text = text.slice(0, room) + (/\n$/.test(tail + text.slice(0, room)) ? '' : '\n') + '… (more than 20,000 characters: the rest is not shown)\n';
				if (text) { post('out', { text: text }); tail = text; }
			}
			return bytes.length;
		} };
	};
	var PRELUDE = ['import gc, io, linecache, random, sys',
		'def begin(code):', // an earlier program may have changed any of this
		'    for n, name in (1, "stdout"), (2, "stderr"):', // nothing held back, as with python -u
		'        out = io.TextIOWrapper(open(n, "wb", 0, closefd=False), "utf-8", "backslashreplace", write_through=True)',
		'        setattr(sys, name, out); setattr(sys, f"__{name}__", out)',
		'    sys.stdin = sys.__stdin__ = io.TextIOWrapper(open(0, "rb", closefd=False), "utf-8")', // exit() closes it
		'    sys.setrecursionlimit(1000)',
		'    random.seed()',
		'    linecache.cache["program.py"] = len(code), None, code.splitlines(True), "program.py"', // a warning quotes this program, not the one before
		'def leave():', // sys.exit("text") prints the text
		'    code = sys.last_exc.code',
		'    if code is not None and not isinstance(code, int): print(code, file=sys.stderr)',
		'def known(name): return name.split(".")[0] in sys.stdlib_module_names',
		// Each run starts as on a computer. Without this, a wrong `time.sleep = 2` still breaks the program after it has been corrected.
		'def tidy():',
		'    sys.last_exc = sys.last_value = sys.last_type = sys.last_traceback = None',
		'    for name in [n for n in sys.modules if known(n) and n not in first]: del sys.modules[name]', // what the program imported
		'    for name, (module, was) in first.items():',
		'        sys.modules[name], now = module, vars(module)',
		'        for k, v in was.items():',
		'            if now.get(k) is not v: now[k] = v',
		'    gc.collect()', // frees its memory. What a __del__ prints now still belongs to it
		'first = {n: (m, {} if n == "sys" else dict(vars(m))) for n, m in sys.modules.items() if known(n)}'].join('\n');
	// What a beginner cannot read out of Python's own message
	var HELP = [[/^OSError: \[Errno 29\]/, 'A program on this page cannot ask you anything, so input() does not work here. Write the value into the program instead.'],
		[/stack switch/, 'asyncio does not work on this page.'], [/^RuntimeError: TLS not supported/, 'A program on this page cannot use the network.'],
		[/start new thread|not support processes/, 'A program on this page cannot start threads or other programs.'],
		[/^RecursionError/, 'Something here calls itself again and again. Check that something ends it.']];
	// Python's own message, without the lines about how the browser runs it.
	var explain = function (message) {
		var lines = message.trim().split('\n'), mine = -1;
		lines.some(function (l, i) { if (l.indexOf('File "' + FILE + '"') !== -1) { mine = i; return true; } return false; });
		HELP.some(function (h) { return h[0].test(lines[lines.length - 1]) && lines.push(h[1]); });
		var text = (mine > 0 ? ['Traceback (most recent call last):'].concat(lines.slice(mine)) : lines).join('\n');
		return text.length > 6000 ? text.slice(0, 3000) + '\n…\n' + text.slice(-3000) : text;
	};
	var missing = function (py, message) {
		var name = (message.match(/No module named '([^']+)'|module '([^']+)' is/) || []).slice(1).join('');
		return 'ModuleNotFoundError: No module named \'' + name + '\'\n' + (py.globals.get('known')(name) ? name + ' comes with Python, but it does not work on this page. On your own computer it does.' :
			'Only Python’s own modules are here, such as math, random and statistics. Check the spelling too.');
	};
	// A method that calls itself through Python's inner parts (a __str__ with {self}, a setter that sets its own name) uses up the browser's room for calls
	// before Python stops it. Chrome and Firefox then end Python as a whole. What is left is its list of calls, the last one first.
	var broken = function (code, message) {
		var lines = code.split('\n'), calls = [], each = /File "program\.py", line (\d+) in (.+)/g, again = '  [The same line again and again]', m;
		while ((m = each.exec(dying)) && calls.length < 12) {
			var call = '  File "' + FILE + '", line ' + m[1] + ', in ' + m[2] + '\n    ' + (lines[m[1] - 1] || '').trim();
			if (call !== calls[0]) calls.unshift(call); else if (calls[1] !== again) calls.splice(1, 0, again);
		}
		if (/^Program terminated with exit/.test(message)) return ''; // os._exit()
		return explain((calls.length ? ['Traceback (most recent call last):'] : []).concat(calls, /recursion|call stack/i.test(message) ? 'RecursionError: maximum recursion depth exceeded' : 'Python itself broke down: ' + message).join('\n'));
	};
	// Pyodide fetches its own files, and waits for ever when one does not arrive or this browser cannot use it. So this looks over its shoulder:
	// it counts what comes in, and reports what goes wrong.
	var load = function () {
		var got = 0, told = 0, built = false, fetchIt = self.fetch, build = WebAssembly.instantiateStreaming;
		return new Promise(function (done, fail) {
			var gone = function () { fail('connection'); };
			self.fetch = function (url, options) {
				return fetchIt.call(self, url, options).then(function (r) {
					if (!r.ok) gone();
					var counter = new TransformStream({ transform: function (part, on) {
						on.enqueue(part);
						got += part.length;
						if (got / SIZE >= told + 0.1) { told = Math.floor(got / SIZE * 10) / 10; post('load', { share: told }); }
					} });
					r.body.pipeTo(counter.writable).catch(gone);
					return new Response(counter.readable, { headers: { 'Content-Type': /\.wasm$/.test(url) ? 'application/wasm' : 'application/octet-stream' } });
				}, function () { gone(); return new Promise(function () {}); }); // the page ends this worker
			};
			WebAssembly.instantiateStreaming = function (file, uses) { return Promise.resolve().then(function () { return build.call(WebAssembly, file, uses); }).then(function (made) { built = true; return made; }, function () { fail('browser'); return new Promise(function () {}); }); };
			import(HOME + 'pyodide.mjs').then(function (m) { return m.loadPyodide({ indexURL: HOME }); }).then(done, function (error) { fail(built ? 'crash' : error instanceof TypeError ? 'connection' : 'browser'); }); // a file that import() cannot get is a TypeError
		}).then(function (py) {
			var fatal = py._api.fatal_error;
			self.fetch = fetchIt;
			py._api.fatal_error = function (error) { if (dying === null) dying = ''; return fatal(error); };
			py.setStdin({ error: true });
			py.runPython(PRELUDE);
			return py;
		});
	};
	var run = function (py, code) {
		var names = null, began = 0, ms = 0, trouble = '';
		sent = 0;
		tail = '';
		dying = null;
		post('start');
		try {
			py.setStdout(stream());
			py.setStderr(stream());
			py.globals.get('begin')(code);
			names = py.toPy({ __name__: '__main__' });
			began = performance.now();
			try { py.runPython(code, { globals: names, filename: FILE }); } catch (error) {
				if (dying !== null) throw error;
				if (error.type === 'SystemExit') py.globals.get('leave')();
				else trouble = error.type === 'ModuleNotFoundError' ? missing(py, error.message) : explain(String(error.message || error));
			}
			ms = performance.now() - began;
			names.destroy();
			py.globals.get('tidy')();
		} catch (error) { trouble = broken(code, String(error && error.message || error)); python = null; }
		post('end', { error: trouble, ms: ms, dead: !python });
	};
	self.onmessage = function (e) {
		id = e.data.id;
		(python || (python = load())).then(function (py) { run(py, e.data.code); }, function (why) { python = null; post('lost', { why: typeof why === 'string' ? why : 'crash' }); });
	};
	return;
}

/* ---------- In the page: the buttons, the editor and the output ---------- */

var ME = document.currentScript.src, worker = null, ready = false, had = false, now = null, count = 0; // now: the program that is running

function el(tag, attrs, text) {
	var n = document.createElement(tag);
	Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
	if (text) n.textContent = text;
	return n;
}
function loading(share) { return had ? 'Starting Python again…' : 'Loading Python: ' + (share ? Math.min(99, Math.round(share * 100)) + '% of ' : '') + 'about 6 MB, only this once…'; }
function end() { if (worker) worker.terminate(); worker = null; ready = false; }
window.addEventListener('pagehide', function () { if (now) now.stop(); end(); }); // also so that Back can bring the page back at once

function listen(e) {
	var m = e.data;
	if (!now || m.id !== now.id) return;
	if (m.type === 'load') now.say(loading(m.share));
	else if (m.type === 'start') { ready = had = true; now.say('Running…'); }
	else if (m.type === 'out') now.print(m.text);
	else if (m.type === 'end') { if (m.dead) end(); now.done(m.error, m.ms); }
	else if (m.why === 'crash' && now.tries++ < 2) { end(); had = true; now.send(); } // see below: Safari
	else now.failed(m.why);
}

/* bar: the row with the buttons, right after the program's <pre>. key: under this name the program stays as the reader left it, in this tab only */
function Program(bar, key) {
	var pre = bar.previousElementSibling, code = pre.querySelector('code'), original = code.textContent;
	var go = bar.querySelector('.code-run-go'), edit = bar.querySelector('.code-run-edit'), note = bar.querySelector('.code-run-note'), hint = note.textContent;
	var out = null, box = null, field = null, began = 0, touched = 0, held = '', timer = 0, sent = '', self = this;

	function output() {
		if (!out) { out = el('pre', { 'class': 'code-run-out', role: 'log', tabindex: '0', 'aria-label': 'Output of the program' }); bar.after(out); }
		out.textContent = held = '';
	}
	function trouble(text) {
		if (!text) return;
		if (/[^\n]$/.test(out.textContent)) out.appendChild(document.createTextNode('\n')); // on a line of its own
		out.appendChild(el('span', { 'class': 'is-error' }, text));
	}
	// A loop that prints for ever sends thousands of pieces. They are shown together, a few times a second.
	function show() {
		clearTimeout(timer);
		timer = 0;
		if (held && out) out.appendChild(document.createTextNode(held));
		held = '';
		if (out) out.scrollTop = out.scrollHeight;
	}
	function finish(text) { show(); now = null; go.querySelector('span').textContent = 'Run'; bar.classList.remove('is-running'); self.say(text); }
	this.say = function (text) { if (note.textContent !== text) note.textContent = text; };
	this.print = function (text) { held += text; if (!timer) timer = setTimeout(show, 40); };
	this.done = function (error, ms) {
		show();
		trouble(error);
		if (!out.textContent) out.textContent = '(The program printed nothing.)';
		finish(error ? 'Stopped at an error. The last line says what went wrong.' : 'Done in ' + (ms < 1000 ? Math.max(1, Math.round(ms)) + ' ms.' : (ms / 1000).toFixed(1) + ' s.'));
	};
	this.failed = function (why) {
		end();
		out.remove();
		out = null;
		finish(why === 'connection' ? 'Python could not be loaded. Check your connection and try again.' : 'Python could not start in this browser. Try a newer one, or a computer.');
	};
	this.stop = function () { end(); finish('Stopped.'); };
	this.run = function () {
		if (now) now.stop(); // one at a time
		output();
		now = this;
		this.id = ++count;
		this.tries = 0;
		sent = field ? field.value : original;
		go.querySelector('span').textContent = 'Stop';
		bar.classList.add('is-running');
		this.send();
	};
	// Also called when Python breaks down while it starts ("Out of bounds memory access"). Safari's engine does that about once in fifty times, and the next Python works.
	this.send = function () {
		this.say(ready ? 'Running…' : loading());
		if (!worker) {
			worker = new Worker(ME, { type: 'module' });
			worker.onmessage = listen;
			worker.onerror = function () { if (now) now.failed('connection'); };
		}
		worker.postMessage({ id: this.id, code: sent });
	};
	function open(text) {
		field = el('textarea', { 'class': 'code-edit', 'aria-label': 'The program, to change', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', rows: String(original.split('\n').length + 1) });
		field.value = text;
		field.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); self.run(); } });
		// A new line starts where the last one did, and one step further in after a line that opens a block. The browser makes the line itself, so that
		// the cursor stays in sight, and the spaces are typed, so that Undo knows about them.
		field.addEventListener('input', function (e) {
			if (e.inputType !== 'insertLineBreak') return;
			var at = field.selectionStart, line = field.value.slice(0, at - 1).split('\n').pop(), indent = line.match(/^[ \t]*/)[0];
			var words = line.replace(/("[^"]*"|'[^']*')|#.*$/g, '$1'); // without a comment
			if (/^\s*(if|elif|else|for|while|def|class|with|try|except|finally|match|case|async)\b.*:\s*$/.test(words)) indent += /^\t/m.test(field.value) ? '\t' : '    ';
			if (indent && !document.execCommand('insertText', false, indent)) field.setRangeText(indent, at, at, 'end');
		});
		box = el('div', { 'class': 'code-edit-box' });
		box.appendChild(field);
		pre.hidden = true;
		pre.after(box);
		edit.textContent = 'Reset';
	}
	function start(text) {
		open(text);
		self.say('Change what you like, then press Run' + (window.matchMedia('(hover: hover)').matches ? ' or Ctrl+Enter.' : '.'));
		field.focus();
		field.setSelectionRange(0, 0);
		field.scrollTo(0, 0); // Chrome scrolls to the cursor, and past the space on its left
	}
	function close() {
		var text = field.value;
		if (now === self) self.stop();
		box.remove();
		box = field = null;
		pre.hidden = false;
		edit.textContent = 'Edit';
		if (out) { out.remove(); out = null; }
		self.say(hint);
		if (text === original) return;
		// Not lost by one wrong tap
		var back = el('button', { type: 'button', 'class': 'btn-copy-bibtex' }, 'Undo');
		back.addEventListener('click', function () { start(text); });
		note.textContent = 'This is the lesson’s program again. ';
		note.appendChild(back);
	}
	go.addEventListener('click', function () {
		if (now !== self) { began = Date.now(); self.run(); }
		else if (Date.now() - began > 500) self.stop(); // not the second half of a double click
	});
	edit.addEventListener('click', function () {
		if (Date.now() - touched < 500) return; // the same here
		touched = Date.now();
		if (field) close(); else start(original);
	});

	// On paper: the whole program, also the part that is scrolled out of the editor, and not more than fifty lines of output (robotics.css)
	window.addEventListener('beforeprint', function () {
		if (box) box.setAttribute('data-code', field.value);
		if (!out) return;
		var lines = out.textContent.trimEnd().split('\n'), more = lines.length - 50;
		if (more > 0) out.setAttribute('data-paper', lines.slice(0, 40).concat('… (' + more + ' more lines) …', lines.slice(-10)).join('\n'));
		else out.removeAttribute('data-paper');
	});

	// Reload, another lesson and back, a phone that closes the tab for a while: the program and its output are still there
	function keep() {
		try {
			var error = out && out.querySelector('.is-error');
			if (field || out) sessionStorage.setItem(key, JSON.stringify({ code: field && field.value, high: field && field.style.height, out: out && out.textContent.slice(0, error ? -error.textContent.length : undefined), error: error && error.textContent, note: now === self ? 'Stopped.' : note.textContent }));
			else sessionStorage.removeItem(key);
		} catch (e) { /* storage blocked or full: then it is lost, as on any page */ }
	}
	window.addEventListener('pagehide', keep);
	document.addEventListener('visibilitychange', function () { if (document.hidden) keep(); });
	var kept = null;
	try { kept = JSON.parse(sessionStorage.getItem(key)); } catch (e) { /* nothing kept */ }
	if (!kept) return;
	if (typeof kept.code === 'string') { open(kept.code); field.style.height = kept.high || ''; } // the reader may have made it higher
	if (typeof kept.out === 'string') { output(); held = kept.out; show(); trouble(kept.error); show(); }
	this.say(kept.note);
}

window.RISEPython = function (bar, key) { return new Program(bar, key); };
})();
