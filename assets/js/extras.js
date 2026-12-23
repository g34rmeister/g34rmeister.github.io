/*
	robOSStics: two things few visits need, so learning.js loads this file only when someone asks for them.
	  - Move your progress to another device: a link and a QR code that carry it (no account, no server)
	  - The daily review on the course home: ten cards, the questions you missed first
	learning.js passes its helpers in: window.RISEExtras(api).
*/
window.RISEExtras = function (api) {
	'use strict';
	var el = api.el;

	/* ---------- Progress in a link ----------
	   "2.c4-7f.q4-20-57.x0kq": version 2; chapter 4, finished lessons as bits in base 36; chapter 4 quiz, best 20 of 57; and a
	   check over all of that, because a link that lost its end can still look whole ("5 of 57" becomes "5 of 5").
	   It goes behind the # of the address, which a browser never sends to the server. Links stay valid when lessons are
	   added; if chapters are ever renumbered again, raise the version and translate the old one here. */
	function check(text) { for (var h = 5381, i = 0; i < text.length; i++) h = (h * 33 ^ text.charCodeAt(i)) >>> 0; return '.x' + ('00' + (h % 46656).toString(36)).slice(-3); }
	function pack(p) {
		var bits = {}, parts = ['2'];
		Object.keys(p.completed).forEach(function (id) { var m = id.split('-'); if (api.getLesson(id)) bits[m[0]] = (bits[m[0]] || 0) + Math.pow(2, m[1] - 1); });
		Object.keys(bits).sort(function (a, b) { return a - b; }).forEach(function (ch) { parts.push('c' + ch + '-' + bits[ch].toString(36)); });
		Object.keys(p.quizzes).forEach(function (ch) { var q = p.quizzes[ch]; if (api.getChapter(ch) && q.total > 0) parts.push('q' + ch + '-' + q.best + '-' + q.total); });
		return parts.join('.') + check(parts.join('.'));
	}
	// {completed: [ids], quizzes: {ch: {best, total}}}, or null when the text is not whole. Lessons this version does not know are left out.
	function unpack(text) {
		text = String(text);
		var parts = text.slice(0, -5).split('.'), out = { completed: [], quizzes: {} };
		if (check(text.slice(0, -5)) !== text.slice(-5) || parts.shift() !== '2' || !parts.length) return null;
		for (var i = 0; i < parts.length; i++) {
			var c = parts[i].match(/^c(\d{1,2})-([0-9a-z]{1,8})$/), q = parts[i].match(/^q(\d{1,2})-(\d{1,3})-(\d{1,3})$/);
			if (c) {
				for (var bits = parseInt(c[2], 36), n = 1; bits >= 1; bits = Math.floor(bits / 2), n++) if (bits % 2 && api.getLesson(c[1] + '-' + n)) out.completed.push(c[1] + '-' + n);
			} else if (q) {
				if (api.getChapter(q[1]) && +q[3] > 0 && +q[2] <= +q[3]) out.quizzes[q[1]] = { best: +q[2], total: +q[3] };
			} else return null;
		}
		return out;
	}
	// Adds to what is here and never takes away: a finished lesson stays finished, the better score wins.
	function merge(p, more) {
		var now = new Date().toISOString();
		more.completed.forEach(function (id) { if (!p.completed[id]) p.completed[id] = now; });
		Object.keys(more.quizzes).forEach(function (ch) {
			var q = more.quizzes[ch], had = p.quizzes[ch];
			if (!had || q.best / q.total > had.best / had.total) p.quizzes[ch] = { last: had ? had.last : q.best, best: q.best, total: q.total, at: had ? had.at : now };
		});
		return p;
	}
	function count(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
	function summary(lessons, quizzes) {
		return [lessons ? count(lessons, 'finished lesson', 'finished lessons') : '', quizzes ? count(quizzes, 'quiz score', 'quiz scores') : ''].filter(Boolean).join(' and ');
	}

	function dialog(title, content) {
		var close = el('button', { type: 'button', 'class': 'lay-dialog-close', 'aria-label': 'Close', html: '&times;' });
		var box = el('dialog', { 'class': 'lay-dialog', 'aria-labelledby': 'lay-dialog-title' }, [el('h2', { id: 'lay-dialog-title', text: title }), close].concat(content));
		close.addEventListener('click', function () { box.close(); });
		box.addEventListener('click', function (e) { if (e.target === box) box.close(); }); // a click beside it
		box.addEventListener('close', function () { box.remove(); });
		document.body.appendChild(box);
		box.showModal();
		return box;
	}

	/* ---------- QR code ----------
	   Text to a square of true/false modules (ISO/IEC 18004: byte mode, error correction level L, versions 1 to 13, up to 425 bytes). */
	function qrCode(text) {
		var data = Array.prototype.slice.call(new TextEncoder().encode(text));
		// Per version: error correction words per block, then blocks and data words of each block size
		var L = [0, [7, 1, 19], [10, 1, 34], [15, 1, 55], [20, 1, 80], [26, 1, 108], [18, 2, 68], [20, 2, 78], [24, 2, 97], [30, 2, 116], [18, 2, 68, 2, 69], [20, 4, 81], [24, 2, 92, 2, 93], [26, 4, 107]];
		var ALIGN = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62]];
		function room(v) { var t = L[v]; return t[1] * t[2] + (t[3] ? t[3] * t[4] : 0); }
		var v = 1;
		while (v < 14 && data.length + (v < 10 ? 2 : 3) > room(v)) v++;
		if (v > 13) return null;

		// Bits: mode 0100, length, data, end mark, then padding to the version's size
		var bits = [];
		function put(value, n) { while (n--) bits.push((value >>> n) & 1); }
		put(4, 4); put(data.length, v < 10 ? 8 : 16); data.forEach(function (b) { put(b, 8); });
		var size = room(v) * 8;
		put(0, Math.min(4, size - bits.length));
		while (bits.length % 8) bits.push(0);
		for (var pad = 236; bits.length < size; pad ^= 253) put(pad, 8);
		var words = [];
		for (var i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2));

		// Reed-Solomon over GF(256)
		var exp = [], log = [];
		for (var x = 1, e = 0; e < 255; e++) { exp[e] = x; log[x] = e; x <<= 1; if (x > 255) x ^= 285; }
		function mul(a, b) { return a && b ? exp[(log[a] + log[b]) % 255] : 0; }
		var t = L[v], ec = t[0], gen = [1];
		for (e = 0; e < ec; e++) {
			var g2 = gen.concat(0);
			gen.forEach(function (c, k) { g2[k + 1] ^= mul(c, exp[e]); });
			gen = g2;
		}
		var blocks = [], at = 0;
		for (var part = 1; part < t.length; part += 2) for (var n = 0; n < t[part]; n++) {
			var d = words.slice(at, at += t[part + 1]), rem = d.concat(new Array(ec).fill(0));
			for (i = 0; i < d.length; i++) { var f = rem[i]; if (f) gen.forEach(function (c, k) { rem[i + k] ^= mul(c, f); }); }
			blocks.push([d, rem.slice(d.length)]);
		}
		var out = [];
		[0, 1].forEach(function (side) {
			for (var k = 0; k < 130; k++) blocks.forEach(function (b) { if (k < b[side].length) out.push(b[side][k]); });
		});

		// The square: finder, timing and alignment patterns, format and version bits, then the data in its zigzag
		var N = 17 + 4 * v, m = [], fixed = [];
		for (i = 0; i < N; i++) { m.push(new Array(N).fill(false)); fixed.push(new Array(N).fill(false)); }
		function set(r, c, on) { if (r >= 0 && c >= 0 && r < N && c < N) { m[r][c] = !!on; fixed[r][c] = true; } }
		[[3, 3], [3, N - 4], [N - 4, 3]].forEach(function (p) {
			for (var r = -4; r <= 4; r++) for (var c = -4; c <= 4; c++) { var q = Math.max(Math.abs(r), Math.abs(c)); set(p[0] + r, p[1] + c, q !== 2 && q !== 4); }
		});
		for (i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
		ALIGN[v].forEach(function (r) { ALIGN[v].forEach(function (c) {
			if (fixed[r][c] && !(r === 6 || c === 6) || (r < 9 && c < 9) || (r < 9 && c > N - 10) || (r > N - 10 && c < 9)) return;
			for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) set(r + a, c + b, Math.max(Math.abs(a), Math.abs(b)) !== 1);
		}); });
		function bch(value, poly, len) { var r = value << len; for (var s = 14 + 6; s >= len; s--) if (r >>> s & 1) r ^= poly << (s - len); return value << len | r; }
		function format(mask) {
			var bitsF = bch(8 | mask, 1335, 10) ^ 21522; // level L is 01
			for (var k = 0; k < 15; k++) {
				var on = bitsF >>> k & 1;
				if (k < 6) set(k, 8, on); else if (k < 8) set(k + 1, 8, on); else set(N - 15 + k, 8, on);
				if (k < 8) set(8, N - 1 - k, on); else if (k === 8) set(8, 7, on); else set(8, 14 - k, on);
			}
			set(N - 8, 8, true);
		}
		format(0);
		if (v > 6) { var vb = bch(v, 7973, 12); for (i = 0; i < 18; i++) { set(Math.floor(i / 3), N - 11 + i % 3, vb >>> i & 1); set(N - 11 + i % 3, Math.floor(i / 3), vb >>> i & 1); } }
		var bit = 0, up = true;
		for (var col = N - 1; col > 0; col -= 2) {
			if (col === 6) col--;
			for (i = 0; i < N; i++) for (var w = 0; w < 2; w++) {
				var row = up ? N - 1 - i : i, cc = col - w;
				if (!fixed[row][cc]) { m[row][cc] = !!((out[bit >> 3] || 0) >>> (7 - (bit & 7)) & 1); bit++; }
			}
			up = !up;
		}

		// The mask that leaves the fewest runs, blocks and look-alikes of the finder pattern
		var MASK = [function (r, c) { return (r + c) % 2; }, function (r) { return r % 2; }, function (r, c) { return c % 3; }, function (r, c) { return (r + c) % 3; },
			function (r, c) { return (Math.floor(r / 2) + Math.floor(c / 3)) % 2; }, function (r, c) { return r * c % 2 + r * c % 3; }, function (r, c) { return (r * c % 2 + r * c % 3) % 2; }, function (r, c) { return ((r + c) % 2 + r * c % 3) % 2; }];
		function flip(k) { for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!fixed[r][c] && !MASK[k](r, c)) m[r][c] = !m[r][c]; }
		function badness() {
			var sum = 0, dark = 0;
			for (var dir = 0; dir < 2; dir++) for (var r = 0; r < N; r++) {
				var line = '';
				for (var c = 0; c < N; c++) { var on = dir ? m[c][r] : m[r][c]; line += on ? 1 : 0; if (!dir && on) dark++; if (!dir && r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) sum += 3; }
				(line.match(/0{5,}|1{5,}/g) || []).forEach(function (run) { sum += run.length - 2; });
				for (var k = 0; k + 11 <= N; k++) { var s11 = line.substr(k, 11); if (s11 === '10111010000' || s11 === '00001011101') sum += 40; }
			}
			return sum + 10 * Math.floor(Math.abs(dark * 20 / (N * N) - 10));
		}
		var best = 0, least = Infinity;
		for (var k = 0; k < 8; k++) { flip(k); format(k); var s = badness(); if (s < least) { least = s; best = k; } flip(k); }
		flip(best); format(best);
		return m;
	}
	function qrPicture(text) {
		var m = qrCode(text), size = m && m.length + 8, d = '';
		if (!m) return null;
		m.forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (row[x]) { var w = 1; while (row[x + w]) w++; d += 'M' + (x + 4) + ' ' + (y + 4) + 'h' + w + 'v1h-' + w + 'z'; x += w; } });
		return el('div', { 'class': 'lay-qr', html: '<svg viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="QR code of the link below" shape-rendering="crispEdges"><rect width="' + size + '" height="' + size + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>' });
	}

	function moveProgress() {
		var p = api.loadProgress(), what = summary(Object.keys(p.completed).length, Object.keys(p.quizzes).length);
		if (!what) { dialog('Move your progress', [el('p', { text: 'There is nothing to move yet. Finish a lesson or take a quiz first.' })]); return; }
		var link = new URL('robotics.html', location.href).href + '#p=' + pack(p);
		var field = el('input', { type: 'text', readonly: '', value: link, 'aria-label': 'Link with your progress' });
		var copy = el('button', { type: 'button', 'class': 'btn-read-case', text: 'Copy the link' });
		field.addEventListener('focus', function () { field.select(); });
		copy.addEventListener('click', function () {
			navigator.clipboard.writeText(link).then(function () { copy.textContent = 'Copied'; }).catch(function () { field.focus(); });
		});
		dialog('Move your progress', [
			el('p', { text: 'Scan the code with the other device, or open the link there. It carries your ' + what + '.' }),
			qrPicture(link),
			el('p', { 'class': 'lay-dialog-link' }, [field, navigator.clipboard ? copy : null].filter(Boolean)),
			el('p', { 'class': 'lay-dialog-note', text: 'Nothing is uploaded: your progress is inside the link itself. The daily review starts afresh on the new device.' })
		].filter(Boolean));
	}

	// robotics.html#p=...: what the link brings, and a question before anything changes.
	function receiveProgress() {
		var text = location.hash.replace(/^#p=/, ''), p = api.loadProgress();
		try { text = decodeURIComponent(text); } catch (e) { /* a mangled link: unpack says no */ }
		var more = unpack(text);
		function done() { history.replaceState(null, '', location.pathname + location.search); }
		if (!more) { dialog('Move your progress', [el('p', { text: 'This link is not complete. Copy it again on the other device, or scan the code.' })]).addEventListener('close', done); return; }
		var lessons = more.completed.filter(function (id) { return !p.completed[id]; }).length;
		var quizzes = Object.keys(more.quizzes).filter(function (ch) { var q = more.quizzes[ch], had = p.quizzes[ch]; return !had || q.best / q.total > had.best / had.total; }).length;
		if (!lessons && !quizzes) { dialog('Move your progress', [el('p', { text: 'Everything in this link is already here.' })]).addEventListener('close', done); return; }
		var yes = el('button', { type: 'button', 'class': 'btn-read-case', text: 'Add it' }), no = el('button', { type: 'button', 'class': 'btn-copy-bibtex', text: 'No, thanks' });
		var box = dialog('Add this progress?', [
			el('p', { text: 'The link brings ' + summary(lessons, quizzes) + ' that ' + (lessons + quizzes === 1 ? 'is' : 'are') + ' not on this device yet. What you have here stays.' }),
			el('p', { 'class': 'lay-dialog-link' }, [yes, no])
		]);
		yes.focus();
		yes.addEventListener('click', function () {
			if (api.saveProgress(merge(p, more))) { done(); location.reload(); return; }
			box.removeEventListener('close', done); // the link stays in the address, to try it elsewhere
			box.querySelector('p').textContent = 'This browser does not let the page save anything, so nothing was added. That happens in some private windows, and when its storage is full or switched off. Open the same link in a normal window.';
			yes.parentNode.remove();
		});
		no.addEventListener('click', function () { box.close(); });
		box.addEventListener('close', done);
	}

	/* ---------- Daily review ----------
	   learning.js notes every first answer (noteAnswer): a wrong one is due the next day, each right one doubles the wait.
	   A round: questions that are due, the missed ones first; then new ones from finished lessons; then their key terms. */
	var ROUND = 10;
	function shuffle(list) { for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = list[i]; list[i] = list[j]; list[j] = x; } return list; }

	// Every card that could come up today, and the day the next one is due (today when there are any).
	// Notes on questions and terms that no longer exist (reworded, or the lesson was unticked) are dropped here.
	function pool() {
		var r = api.loadReview(), p = api.loadProgress(), day = api.today(), out = { due: [], fresh: [], terms: [] }, next = Infinity, seen = {}, here = {}, gone = 0;
		Object.keys(api.course.quizzes).forEach(function (ch) {
			api.course.quizzes[ch].forEach(function (q) {
				var k = api.questionKey(q), was = r.q[k];
				here[k] = 1;
				if (!was) { if (p.completed[q.lesson]) out.fresh.push({ q: q }); }
				else if (was[2] <= day) out.due.push({ q: q, gap: was[1], due: was[2] });
				else next = Math.min(next, was[2]);
			});
		});
		Object.keys(p.completed).filter(api.getLesson).forEach(function (id) {
			(api.getLesson(id).keyTerms || []).forEach(function (t) {
				var was = r.t[t];
				if (!api.glossary[t] || seen[t]) return;
				seen[t] = 1;
				if (was && was[1] > day) next = Math.min(next, was[1]);
				else out.terms.push({ term: t, lesson: id, gap: was ? was[0] : 99 });
			});
		});
		Object.keys(r.q).forEach(function (k) { if (!here[k] && api.course.quizzes[r.q[k][0].split('-')[0]]) { delete r.q[k]; gone++; } });
		Object.keys(r.t).forEach(function (t) { if (!seen[t]) { delete r.t[t]; gone++; } });
		if (gone) api.saveReview(r);
		out.next = out.due.length || out.fresh.length || out.terms.length ? day : next;
		return out;
	}
	// done(cards), after loading the quiz file of every chapter with a finished lesson or an answered question.
	function pickCards(done) {
		var chapters = {}, r = api.loadReview();
		Object.keys(api.loadProgress().completed).filter(api.getLesson).forEach(function (id) { chapters[id.split('-')[0]] = 1; });
		Object.keys(r.q).forEach(function (k) { chapters[r.q[k][0].split('-')[0]] = 1; });
		var wanted = Object.keys(chapters).filter(api.getChapter), left = wanted.length;
		function choose() {
			var all = pool();
			var cards = all.due.sort(function (a, b) { return a.gap - b.gap || a.due - b.due; }).slice(0, ROUND);
			cards = cards.concat(shuffle(all.fresh).slice(0, Math.min(ROUND - cards.length, 7))); // leaves room for a few terms
			done(cards.concat(shuffle(all.terms).sort(function (a, b) { return a.gap - b.gap; }).slice(0, ROUND - cards.length)));
		}
		if (!left) choose();
		wanted.forEach(function (ch) { api.loadQuiz(ch, function () { if (!--left) choose(); }); });
	}

	function review(box) {
		var body = box.querySelector('.hub-review-body'), start = box.querySelector('.hub-review-start'), intro = box.querySelector('.hub-review-text'), at = 0, right = 0, missed = [], cards = [];
		function lessonLink(id) { return el('a', { href: api.lessonUrl(id), text: 'lesson ' + id.replace('-', '.') }); }
		function next() { at++; if (at < cards.length) show(); else finish(); }
		function head(card) {
			var h = el('p', { 'class': 'hub-review-count', tabindex: '-1', text: 'Card ' + (at + 1) + ' of ' + cards.length });
			body.replaceChildren(h);
			setTimeout(function () { h.focus({ preventScroll: at === 0 }); }, 0);
			return h;
		}
		function nextButton() {
			var b = el('button', { type: 'button', 'class': 'btn-read-case', text: at + 1 < cards.length ? 'Next card' : 'Finish' });
			b.addEventListener('click', next);
			return b;
		}
		function show() {
			var card = cards[at];
			head(card);
			if (card.term) {
				var known = el('button', { type: 'button', 'class': 'btn-read-case', text: 'I knew it' }), not = el('button', { type: 'button', 'class': 'btn-copy-bibtex', text: 'Not yet' });
				var turn = el('button', { type: 'button', 'class': 'btn-read-case', text: 'Show the meaning' });
				var back = el('div', { 'class': 'hub-review-back', 'aria-live': 'polite' });
				body.appendChild(el('p', { 'class': 'hub-review-term' }, [el('span', { text: 'What does it mean?' }), el('strong', { text: card.term })]));
				body.appendChild(back); body.appendChild(turn);
				turn.addEventListener('click', function () {
					turn.remove();
					back.appendChild(el('p', {}, [document.createTextNode(api.glossary[card.term] + ' From '), lessonLink(card.lesson), document.createTextNode('.')]));
					var row = el('p', { 'class': 'hub-review-buttons' }, [known, not]);
					body.appendChild(row); known.focus({ preventScroll: true });
				});
				[[known, true], [not, false]].forEach(function (b) { b[0].addEventListener('click', function () { api.noteTerm(card.term, b[1]); if (b[1]) right++; else missed.push([card.term, card.lesson]); next(); }); });
				return;
			}
			var q = card.q, fb = el('div', { 'class': 'quiz-feedback', 'aria-live': 'polite', hidden: '' });
			var fs = el('fieldset', { 'class': 'quiz-question' }, [el('legend', { text: q.question })]);
			var answered = false;
			shuffle(q.choices.map(function (c, i) { return i; })).forEach(function (ci, n) {
				fs.appendChild(el('label', { 'class': 'quiz-choice', 'for': 'rv-' + n }, [el('input', { type: 'radio', name: 'rv', id: 'rv-' + n, value: String(ci) }), el('span', { text: ' ' + q.choices[ci] })]));
			});
			fs.appendChild(fb);
			function answer(input) {
				if (answered) return;
				answered = true;
				var ok = Number(input.value) === q.answer;
				Array.prototype.forEach.call(fs.querySelectorAll('input'), function (i) { i.disabled = true; });
				fs.classList.add(ok ? 'is-right' : 'is-wrong');
				api.noteAnswer(q, ok);
				if (ok) right++; else missed.push([q.question, q.lesson]);
				fb.hidden = false;
				fb.replaceChildren(el('strong', { text: ok ? '✓ Correct. ' : '✗ Not quite. ' }), document.createTextNode((ok ? '' : 'The answer is "' + q.choices[q.answer] + '". ') + q.explanation + ' From '), lessonLink(q.lesson), document.createTextNode('.'));
				var b = nextButton(); body.appendChild(el('p', { 'class': 'hub-review-buttons' }, [b])); b.focus({ preventScroll: true });
			}
			api.onAnswer(fs, answer);
			body.appendChild(fs);
		}
		function finish() {
			var h = el('p', { 'class': 'hub-review-count', tabindex: '-1', text: 'Done: ' + right + ' of ' + cards.length + ' right.' });
			var list = missed.length ? el('ul', {}, missed.map(function (m) { return el('li', {}, [document.createTextNode(m[0] + ' ('), lessonLink(m[1]), document.createTextNode(')')]); })) : null;
			body.replaceChildren.apply(body, [h, el('p', { text: missed.length ? (missed.length === 1 ? 'This one comes' : 'These come') + ' back tomorrow:' : 'They come back later, after a longer wait each time.' }), list, start].filter(Boolean));
			var next = pool().next;
			api.markReviewDone(next);
			start.textContent = 'More cards'; start.hidden = next > api.today();
			if (start.hidden) body.appendChild(el('p', { text: api.nextCards(next) }));
			h.focus({ preventScroll: true });
		}
		start.hidden = intro.hidden = true;
		body.hidden = false;
		body.replaceChildren(el('p', { text: 'Picking your cards…' }));
		pickCards(function (list) {
			cards = list;
			if (!cards.length) { var next = pool().next; api.markReviewDone(next); body.replaceChildren(el('p', { text: api.nextCards(next) })); return; }
			show();
		});
	}

	return { moveProgress: moveProgress, receiveProgress: receiveProgress, review: review, pack: pack, unpack: unpack, merge: merge, qrCode: qrCode };
};
