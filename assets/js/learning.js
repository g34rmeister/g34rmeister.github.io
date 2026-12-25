/*
	robOSStics: learning features
	What shows before the first section (tabs, the folded "About" line, a lesson's
	objectives, the whole glossary) is in the pages already: scripts/site_sync.py writes
	it, so nothing moves when this script arrives.
	Reads window.RISE_COURSE (assets/js/course-data.js) and adds:
	  - "Mark as complete" progress, shown again on the hub and chapter pages
	  - chapter quizzes on robotics-quiz.html?chapter=N, and the same questions
	    as "Check yourself" boxes at the end of each lesson (the questions live in
	    assets/js/quiz/ch<N>.js, loaded on demand by loadQuiz())
	  - a search box in the navbar and drawer on every course page
	  - a lesson search box on the hub
	  - reading time, key terms linked to the glossary, a "Continue" button on
	    the hub, and a plan box on each chapter page
	  - the filter on the glossary page
	  - a daily review on the hub and moving progress to another device (both in
	    assets/js/extras.js, loaded when someone asks for them)
	  - window.RISEBot, the hook a phase 2 AI tutor plugs into

	Progress lives in this browser only (localStorage). Every feature degrades
	to the plain article when storage or the course data is missing.
*/
(function () {
	'use strict';

	var course = window.RISE_COURSE;
	if (!course) return;

	var STORAGE_KEY = 'rise-progress-v1';
	var EXTRAS = (document.currentScript && document.currentScript.getAttribute('data-extras')) || 'assets/js/extras.js';
	var PYTHON = document.currentScript && document.currentScript.getAttribute('data-python'); // only on pages with a program to run
	var tutorRenderer = null;

	/* ---------- Course lookups ---------- */

	function allLessons() {
		var list = [];
		course.chapters.forEach(function (ch) {
			ch.lessons.forEach(function (l) { list.push(l); });
		});
		return list;
	}

	function getChapter(id) {
		id = Number(id);
		return course.chapters.filter(function (ch) { return ch.id === id; })[0] || null;
	}

	function getLesson(id) {
		return allLessons().filter(function (l) { return l.id === id; })[0] || null;
	}

	function chapterOfLesson(id) {
		return getChapter(String(id).split('-')[0]);
	}

	function lessonUrl(id) { return 'robotics-' + id + '.html'; }

	// Pages about the course rather than in it, and the title of their "About" box. They get the lesson layout too (initReference).
	var REFERENCE_PAGES = {
		'robotics-start-here.html': 'About this path',
		'robotics-how-to-contribute.html': 'About this page',
		'robotics-oss-map.html': 'About this map',
		'robotics-method.html': 'The course in numbers',
		'robotics-teaching.html': 'The course in numbers'
	};

	// The page's inline script turns the layout on before the first paint; this takes it off again when a part is missing.
	function noLayout() { document.body.classList.remove('lesson-layout', 'lay-prefold'); }

	function currentPage() {
		// GitHub Pages also serves every page without .html (/robotics-1-3), so put it back before comparing.
		var file = (location.pathname.split('/').pop() || 'index').replace(/\.html?$/, '') + '.html';
		var m = file.match(/^robotics-(\d+-\d+)\.html$/);
		if (m && getLesson(m[1])) return { type: 'lesson', id: m[1] };
		if (file === 'robotics-quiz.html') return { type: 'quiz' };
		if (file === 'robotics-glossary.html') return { type: 'glossary' };
		if (file === 'robotics.html') return { type: 'hub' };
		var ch = course.chapters.filter(function (c) { return c.url === file; })[0];
		if (ch) return { type: 'chapter', id: ch.id };
		if (REFERENCE_PAGES[file]) return { type: 'reference', id: file };
		return { type: 'other' };
	}

	/* ---------- Progress storage ---------- */

	function loadProgress() {
		try {
			var raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				var data = JSON.parse(raw);
				if (data && typeof data === 'object') {
					data.completed = data.completed || {};
					data.quizzes = data.quizzes || {};
					Object.keys(data.quizzes).forEach(function (ch) { var q = data.quizzes[ch]; if (!q || !(q.total > 0) || !(q.best >= 0)) delete data.quizzes[ch]; }); // half-written entry
					// Chapters 7-10 and lessons 4.6-4.9 exist only under the new numbering,
					// so progress that mentions them was saved after the renumber.
					var newStyle = Object.keys(data.completed).some(function (id) {
						return /^(7|8|9|10)-|^4-[6-9]$/.test(id);
					}) || Object.keys(data.quizzes).some(function (ch) { return Number(ch) >= 7; });
					if (newStyle && !data.migrated) { data.migrated = 2; saveProgress(data); }
					if (!data.migrated || Number(data.migrated) < 2) {
						// On 2026-10-27 chapters were renumbered:
						// old chapter 3 -> 4, old 4 -> 5, old 5 -> 6, old 6 -> 10.
						// Compute from copies so ids are not remapped twice.
						var chMap = { '3': '4', '4': '5', '5': '6', '6': '10' };
						var oldCompleted = data.completed;
						var newCompleted = {};
						Object.keys(oldCompleted).forEach(function (id) {
							var parts = id.split('-');
							var newCh = chMap[parts[0]] || parts[0];
							newCompleted[newCh + '-' + parts.slice(1).join('-')] = oldCompleted[id];
						});
						data.completed = newCompleted;

						var oldQuizzes = data.quizzes;
						var newQuizzes = {};
						Object.keys(oldQuizzes).forEach(function (ch) {
							var newCh = chMap[String(ch)] || ch;
							newQuizzes[newCh] = oldQuizzes[ch];
						});
						data.quizzes = newQuizzes;

						data.migrated = 2;
						saveProgress(data);
					}
					if (Number(data.migrated) < 3) {
						// On 2026-11-10 the capstones (old chapter 10) and mobile robots (old chapter 11) swapped numbers.
						var swap = { '10': '11', '11': '10' };
						var c3 = {}, q3 = {};
						Object.keys(data.completed).forEach(function (id) {
							var parts = id.split('-');
							c3[(swap[parts[0]] || parts[0]) + '-' + parts.slice(1).join('-')] = data.completed[id];
						});
						Object.keys(data.quizzes).forEach(function (ch) { q3[swap[String(ch)] || ch] = data.quizzes[ch]; });
						data.completed = c3;
						data.quizzes = q3;
						data.migrated = 3;
						saveProgress(data);
					}
					return data;
				}
			}
		} catch (e) { /* storage blocked or corrupt: start fresh */ }
		return { completed: {}, quizzes: {}, migrated: 3 };
	}

	function saveProgress(p) {
		try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); return true; } catch (e) { return false; } // blocked or full
	}

	function isComplete(id) { return !!loadProgress().completed[id]; }

	function setComplete(id, done) {
		var p = loadProgress();
		if (done) p.completed[id] = new Date().toISOString();
		else delete p.completed[id];
		saveProgress(p);
		emit('rise:lesson-complete', { lessonId: id, complete: done });
	}

	/* ---------- Answers, for the daily review ----------
	   {q: {key: [lesson, wait, due day]}, t: {term: [wait, due day]}, done: [day, next day with cards, finished lessons then]}.
	   A wrong answer is due tomorrow; each right one doubles the wait, from 2 days up to 64. A right answer before a card
	   is due does not change its wait. */
	var REVIEW_KEY = 'robosstics-review-v1';
	function today() { return Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000); }
	function loadReview() {
		var r = null, day = today();
		try { r = JSON.parse(localStorage.getItem(REVIEW_KEY)); } catch (e) { /* blocked or half-written */ }
		if (!r || typeof r.q !== 'object' || typeof r.t !== 'object' || !r.q || !r.t) return { q: {}, t: {} };
		// A damaged note is dropped. One that is due later than the longest wait was written while the clock was wrong: due now.
		function tidy(notes, n) {
			Object.keys(notes).forEach(function (k) {
				var x = notes[k];
				if (!Array.isArray(x) || x.length !== n || !(x[n - 1] > 0) || (n === 3 && typeof x[0] !== 'string')) delete notes[k];
				else if (x[n - 1] > day + 64) x[n - 1] = day;
			});
		}
		tidy(r.q, 3); tidy(r.t, 2);
		if (!Array.isArray(r.done) || r.done[0] > day || r.done[1] > day + 64) delete r.done;
		return r;
	}
	function saveReview(r) { try { localStorage.setItem(REVIEW_KEY, JSON.stringify(r)); } catch (e) { /* private window */ } }
	// Questions have no ids; a reworded one simply starts again.
	function questionKey(q) {
		var h = 5381;
		for (var i = 0; i < q.question.length; i++) h = (h * 33 ^ q.question.charCodeAt(i)) >>> 0;
		return h.toString(36);
	}
	// Radio buttons: the arrow keys select as they go, so they must not count as an answer, or a keyboard user could never look at
	// the choices first. A click, Enter or the space bar answers: answered(input). moved(fieldset): the reader is choosing again.
	function onAnswer(box, answered, moved) {
		var arrows = false;
		box.addEventListener('keydown', function (e) {
			if (e.target.type !== 'radio') return;
			var fs = e.target.closest('fieldset'), on = fs.querySelector('input:checked');
			arrows = e.key.indexOf('Arrow') === 0;
			if (arrows && moved) moved(fs);
			if ((e.key === 'Enter' || e.key === ' ') && on && !on.disabled) { e.preventDefault(); answered(on); }
		});
		box.addEventListener('pointerdown', function () { arrows = false; });
		box.addEventListener('click', function (e) { if (e.target.type === 'radio' && !e.target.disabled && !(arrows && e.detail === 0)) answered(e.target); }); // detail 0: the click a browser fires for an arrow key
	}
	function nextWait(wait, right) { return right ? (wait ? Math.min(wait * 2, 64) : 2) : 1; }
	function noteAnswer(q, right) {
		var r = loadReview(), k = questionKey(q), was = r.q[k], day = today();
		if (was && right && was[2] > day) return;
		var wait = nextWait(was && was[1], right);
		r.q[k] = [q.lesson, wait, day + wait];
		dueFrom(r, day + wait);
		saveReview(r);
	}
	function noteTerm(term, known) {
		var r = loadReview(), wait = nextWait(r.t[term] && r.t[term][0], known);
		r.t[term] = [wait, today() + wait];
		dueFrom(r, today() + wait);
		saveReview(r);
	}
	function dueFrom(r, day) { if (r.done && day < r.done[1]) r.done[1] = day; } // an answer after the review can be due before the rest
	function markReviewDone(next) { var r = loadReview(); r.done = [today(), next, Object.keys(loadProgress().completed).length]; saveReview(r); }
	function nextCards(next) {
		var days = next - today();
		return (days < 65 ? 'The next cards come back ' + (days === 1 ? 'tomorrow' : 'in ' + days + ' days') + '. ' : '') + 'Finish ' + (Object.keys(loadProgress().completed).length ? 'another' : 'a') + ' lesson for new ones now.';
	}

	// extras.js, once: fn(what it offers), or fn(null) when it cannot be loaded.
	var extras = null, extrasWaiting = [];
	function withExtras(fn) {
		if (extras) { fn(extras); return; }
		if (extrasWaiting.push(fn) > 1) return;
		loadScript(EXTRAS, function (ok) {
			if (ok && window.RISEExtras) extras = window.RISEExtras({ el: el, course: course, glossary: glossary, getLesson: getLesson, getChapter: getChapter, lessonUrl: lessonUrl, loadQuiz: loadQuiz,
				loadProgress: loadProgress, saveProgress: saveProgress, loadReview: loadReview, saveReview: saveReview, today: today, questionKey: questionKey, noteAnswer: noteAnswer, noteTerm: noteTerm, onAnswer: onAnswer, markReviewDone: markReviewDone, nextCards: nextCards });
			extrasWaiting.splice(0).forEach(function (f) { f(extras); });
		});
	}
	// before: runs just before the dialog opens (the Aa menu closes itself there)
	function moveButton(before) {
		var b = el('button', { type: 'button', 'class': 'btn-copy-bibtex lay-move-btn', text: 'Move it to another device' });
		b.addEventListener('click', function () {
			withExtras(function (x) {
				if (!x) { b.textContent = 'Could not load. Try again'; return; }
				if (before) before();
				x.moveProgress();
			});
		});
		return b;
	}

	function chapterProgress(ch) {
		var p = loadProgress();
		var done = ch.lessons.filter(function (l) { return p.completed[l.id]; }).length;
		return { done: done, total: ch.lessons.length };
	}

	function emit(name, detail) {
		try { document.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) { /* old browser */ }
	}

	var glossary = window.RISE_GLOSSARY || {};

	function termSlug(t) {
		return 'term-' + String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
	}

	function addReadingTime(body, minutes) {
		var meta = document.querySelector('.robotics-article-meta-bar');
		if (!meta) return;
		var words = body.textContent.split(/\s+/).filter(Boolean).length;
		var mins = minutes || Math.max(1, Math.round(words / 200));
		meta.appendChild(el('span', { 'class': 'article-meta-item reading-time', html: '<i class="far fa-clock" aria-hidden="true"></i> ' + mins + ' min read' }));
	}

	function nextLesson() {
		var p = loadProgress(), lessons = allLessons();
		for (var i = 0; i < lessons.length; i++) {
			if (!p.completed[lessons[i].id]) return lessons[i];
		}
		return null;
	}

	/* ---------- Small DOM helper ---------- */

	function el(tag, attrs, children) {
		var node = document.createElement(tag);
		Object.keys(attrs || {}).forEach(function (k) {
			if (k === 'text') node.textContent = attrs[k];
			else if (k === 'html') node.innerHTML = attrs[k];
			else node.setAttribute(k, attrs[k]);
		});
		(children || []).forEach(function (c) { if (c) node.appendChild(c); });
		return node;
	}

	/* ---------- Static lesson diagrams: desktop scale and a phone "Enlarge" view ----------
	   Each static <figure class="lesson-diagram"> SVG gets --plot-w (its viewBox width), so the CSS
	   can show it at the widgets' desktop scale (650 px per 560 units) instead of one fixed width.
	   Where the column shrinks it so far that its labels would be under about 8.5 px (phones), an
	   "Enlarge diagram" button opens a copy in a full-screen dialog at a readable scale, scrollable
	   both ways. Widgets have their own phone layouts and are left alone. */

	var DIAGRAM_MIN_SCALE = 0.7, DIAGRAM_ZOOM_SCALE = 0.92; // 12-unit labels: 8.4 px, 11 px
	var diagramDialog = null;

	/* ---------- Python programs with a Run button ----------
	   The buttons are in the page (site_sync.py). python.js, which runs the programs, comes with the first click, or at once
	   when the reader has left a program of this page changed or run in this tab. */
	function initPrograms() {
		Array.prototype.forEach.call(document.querySelectorAll('.code-run'), function (bar, i) {
			if (!PYTHON || !window.Worker || !window.WebAssembly || location.protocol === 'file:') { bar.hidden = true; return; } // a page opened from a folder cannot start a worker
			var key = 'robosstics-program ' + location.pathname + ' ' + i, note = bar.querySelector('.code-run-note'), hint = note.textContent, kept = null, wait = 0;
			function load(then) { if (window.RISEPython) then(true); else loadScript(PYTHON, then); }
			function first(e) {
				var button = e.target.closest('button');
				if (!button) return;
				bar.removeEventListener('click', first);
				wait = setTimeout(function () { note.textContent = 'Loading…'; }, 300);
				load(function (ok) {
					clearTimeout(wait);
					note.textContent = hint;
					if (ok && window.RISEPython) { window.RISEPython(bar, key); button.click(); return; }
					note.textContent = 'This could not be loaded. Check your connection and try again.';
					bar.addEventListener('click', first);
				});
			}
			try { kept = sessionStorage.getItem(key); } catch (e) { /* storage blocked */ }
			if (kept) load(function (ok) { if (ok && window.RISEPython) window.RISEPython(bar, key); else bar.addEventListener('click', first); });
			else bar.addEventListener('click', first);
		});
	}

	function initDiagrams(body) {
		Array.prototype.forEach.call(body.querySelectorAll('figure.lesson-diagram'), function (fig) {
			var svg = fig.querySelector('svg');
			var vb = svg && svg.viewBox && svg.viewBox.baseVal;
			if (!vb || !vb.width || fig.closest('[data-widget]') || svg.closest('[data-widget]') || svg.classList.contains('widget-plot')) return;
			svg.style.setProperty('--plot-w', vb.width);
			if (!window.HTMLDialogElement) return; // no <dialog>: openDiagram could not show it, so offer no button
			var btn = el('button', { type: 'button', 'class': 'btn-copy-bibtex diagram-enlarge', 'aria-haspopup': 'dialog',
				html: '<i class="fas fa-expand" aria-hidden="true"></i> Enlarge diagram' });
			btn.hidden = true;
			svg.insertAdjacentElement('afterend', btn);
			btn.addEventListener('click', function () { openDiagram(svg, fig, btn); });
			function fit() {
				var w = svg.getBoundingClientRect().width;
				btn.hidden = !w || w / vb.width >= DIAGRAM_MIN_SCALE;
			}
			if (window.ResizeObserver) new ResizeObserver(fit).observe(svg);
			else window.addEventListener('resize', fit);
			fit();
		});
	}

	function openDiagram(svg, fig, btn) {
		if (!window.HTMLDialogElement) return;
		if (!diagramDialog) {
			diagramDialog = el('dialog', { 'class': 'diagram-dialog', 'aria-labelledby': 'diagram-dialog-title' }, [
				el('div', { 'class': 'diagram-dialog-bar' }, [
					el('div', {}, [
						el('p', { id: 'diagram-dialog-title', 'class': 'diagram-dialog-title', text: 'Diagram' }),
						el('p', { 'class': 'diagram-dialog-hint', text: 'Scroll sideways to see all of it, or turn your phone.' })
					]),
					el('button', { type: 'button', 'class': 'btn-copy-bibtex diagram-dialog-close', text: 'Close' })
				]),
				el('figure', { 'class': 'lesson-diagram diagram-dialog-body', tabindex: '0' }),
				el('p', { 'class': 'diagram-dialog-caption' })
			]);
			diagramDialog.querySelector('.diagram-dialog-close').addEventListener('click', function () { diagramDialog.close(); });
			diagramDialog.addEventListener('close', function () {
				diagramDialog.querySelector('.diagram-dialog-body').textContent = '';
				document.documentElement.classList.remove('diagram-open');
				if (diagramDialog.opener) diagramDialog.opener.focus();
			});
			// Inside the article, so the diagram's own CSS still applies; showModal() puts it in the top layer.
			document.querySelector('.robotics-article-body').appendChild(diagramDialog);
		}
		var holder = diagramDialog.querySelector('.diagram-dialog-body');
		var clone = svg.cloneNode(true), ids = {};
		// The copy must not repeat the page's ids: rename them and the references to them inside the copy.
		Array.prototype.forEach.call(clone.querySelectorAll('[id]'), function (n) { ids[n.id] = n.id + '-zoom'; n.id = ids[n.id]; });
		Array.prototype.forEach.call(clone.querySelectorAll('*'), function (n) {
			Array.prototype.forEach.call(n.attributes, function (a) {
				if (a.value.indexOf('#') < 0 && !/^aria-(labelledby|describedby)$/.test(a.name)) return;
				var v = a.value.replace(/#([\w.:-]+)/g, function (m, k) { return ids[k] ? '#' + ids[k] : m; });
				if (/^aria-/.test(a.name)) v = v.replace(/[^\s]+/g, function (k) { return ids[k] || k; });
				if (v !== a.value) n.setAttribute(a.name, v);
			});
		});
		var vb = svg.viewBox.baseVal;
		clone.style.width = Math.round(vb.width * DIAGRAM_ZOOM_SCALE) + 'px';
		clone.style.minWidth = '100%';
		holder.textContent = '';
		holder.appendChild(clone);
		var cap = fig.querySelector('figcaption');
		diagramDialog.querySelector('.diagram-dialog-caption').textContent = cap ? cap.textContent.trim() : '';
		diagramDialog.querySelector('.diagram-dialog-caption').hidden = !cap;
		holder.setAttribute('aria-label', (svg.getAttribute('aria-label') || 'Diagram') + ' (scroll to see all of it)');
		diagramDialog.opener = btn;
		document.documentElement.classList.add('diagram-open');
		diagramDialog.showModal();
		holder.scrollLeft = 0; holder.scrollTop = 0;
		var hint = diagramDialog.querySelector('.diagram-dialog-hint');
		function hintFit() { hint.hidden = holder.scrollWidth <= holder.clientWidth + 2; }
		hintFit();
		if (!diagramDialog.hintObserved && window.ResizeObserver) { new ResizeObserver(function () { if (diagramDialog.open) hintFit(); }).observe(holder); diagramDialog.hintObserved = true; }
	}

	/* ---------- Lesson pages ---------- */

	function initLesson(id, done) {
		var lesson = getLesson(id);
		var chapter = chapterOfLesson(id);
		var body = document.querySelector('.robotics-article-body');
		if (!lesson || !body) { noLayout(); done(); return; }

		document.body.setAttribute('data-lesson-id', id);
		addReadingTime(body, lesson.minutes);
		addCitationBacklinks(body);
		foldReferences(body);
		addReferencePreviews(body);
		initDiagrams(body);
		initPrograms();

		// "Key points" summary after the self-check list, else just before the References heading (from course-data.js keyPoints).
		if (lesson.keyPoints && lesson.keyPoints.length) {
			var refsHeading = null;
			Array.prototype.forEach.call(body.querySelectorAll('h2'), function (h) {
				if (!refsHeading && /References\s*$/.test(h.textContent)) refsHeading = h;
			});
			var kp = el('div', { 'class': 'article-callout key-points', role: 'note' }, [
				el('div', { 'class': 'article-callout-header', html: '<i class="fas fa-clipboard-list" aria-hidden="true"></i> Key points' }),
				el('ul', {}, lesson.keyPoints.map(function (k) { return el('li', { text: k }); }))
			]);
			// Directly after the list under "Check your understanding" when that section exists.
			var checkList = null;
			Array.prototype.forEach.call(body.querySelectorAll('h2'), function (h) {
				if (checkList || !/Check your understanding\s*$/.test(h.textContent)) return;
				for (var sib = h.nextElementSibling; sib && sib.tagName !== 'H2'; sib = sib.nextElementSibling) {
					if (sib.tagName === 'OL' || sib.tagName === 'UL') { checkList = sib; break; }
				}
			});
			if (checkList) checkList.parentNode.insertBefore(kp, checkList.nextSibling);
			else if (refsHeading) body.insertBefore(kp, refsHeading);
		}

		var footerNav = body.querySelector('.article-footer-nav');
		var status = el('p', { 'class': 'lesson-complete-status', 'aria-live': 'polite' });
		var btn = el('button', { type: 'button', 'class': 'btn-copy-bibtex lesson-complete-btn' });
		var isLast = chapter.lessons[chapter.lessons.length - 1].id === id;

		function render() {
			var done = isComplete(id);
			btn.setAttribute('aria-pressed', done ? 'true' : 'false');
			btn.innerHTML = done
				? '<i class="fas fa-check" aria-hidden="true"></i> Completed'
				: '<i class="far fa-circle" aria-hidden="true"></i> Mark lesson as complete';
			var cp = chapterProgress(chapter);
			status.textContent = 'Chapter ' + chapter.id + ': ' + cp.done + ' of ' + cp.total + ' lessons complete.';
		}
		btn.addEventListener('click', function () {
			setComplete(id, !isComplete(id));
			render();
		});
		render();

		var panel = el('div', { 'class': 'lesson-complete-panel' }, [
			btn,
			status,
			el('a', {
				'class': 'lesson-quiz-link',
				href: 'robotics-quiz.html?chapter=' + chapter.id,
				html: '<i class="fas fa-question-circle" aria-hidden="true"></i> ' +
					(isLast ? 'Finished the chapter? Take the Chapter ' + chapter.id + ' quiz' : 'Chapter ' + chapter.id + ' quiz')
			}),
			tutorCopy(lesson)
		].filter(Boolean));

		// Phase 2: the AI tutor mounts here. Hidden until a tutor registers.
		var slot = el('aside', {
			id: 'rise-tutor-slot',
			'class': 'rise-tutor-slot',
			'data-lesson-id': id,
			'aria-label': 'AI tutor',
			hidden: ''
		});

		var here = followPath(id); // before the two lines below, which read the Next button
		addNextReadingTime();
		addLessonBottomBar(chapter);
		addReadingProgress(body);

		if (footerNav) {
			body.insertBefore(panel, footerNav);
			body.insertBefore(slot, footerNav);
			if (here) body.insertBefore(here, footerNav);
		} else {
			body.appendChild(panel);
			body.appendChild(slot);
		}
		whenContentsReady(function () { lessonLayout(id, lesson, chapter, body, btn); });

		// The inline self-check needs this chapter's quiz file; the lesson reads fine without it if the file fails to load.
		loadQuiz(chapter.id, function () {
			var check = selfCheck(id);
			if (check) placeSelfCheck(body, check, panel);
			else Array.prototype.forEach.call(document.querySelectorAll('a[href="#check-yourself"]'), function (a) { a.parentNode.remove(); }); // the quiz file did not load
			// Math first: auto-render only sees delimiters inside one text node, and the glossary splits text nodes.
			renderMath(body, function () { glossaryPopups(body, lesson); afterLayout(function () { foldSections(body); }); done(); });
		});
	}

	/* ---------- Lesson layout: Wikipedia "Vector 2022" style (prototype on 1.3 approved by Gerald, 2026-12-02) ----------
	   A sticky header that shows the lesson and section once the title scrolls away, the contents in a left column
	   (a dropdown below 1100px), an Appearance menu, an "About this lesson" infobox, page tabs under the title, and
	   sections that fold on phones. It only rearranges what the page already has, so without JS the lesson reads as before. */

	var APPEARANCE_KEY = 'robosstics-appearance';
	var layoutPhone = window.matchMedia('(max-width: 719px)');
	var layoutColumn = window.matchMedia('(min-width: 1100px)');
	var openLessonToc = null; // set by lessonLayout; the bottom bar's Contents link uses it
	var layoutDone = false, layoutQueue = [];
	function afterLayout(fn) { if (layoutDone) fn(); else layoutQueue.push(fn); }

	function loadAppearance() {
		try { return JSON.parse(localStorage.getItem(APPEARANCE_KEY)) || {}; } catch (e) { return {}; }
	}

	// Text size, column width and where the contents sit, as data-lesson-* on <html> (the defaults set nothing).
	function applyAppearance() {
		var p = loadAppearance(), root = document.documentElement;
		[['text', ['small', 'large']], ['width', ['wide']], ['toc', ['hidden']]].forEach(function (k) {
			if (k[1].indexOf(p[k[0]]) !== -1) root.setAttribute('data-lesson-' + k[0], p[k[0]]);
			else root.removeAttribute('data-lesson-' + k[0]);
		});
	}

	function saveAppearance(name, value) {
		var p = loadAppearance();
		p[name] = value;
		try { localStorage.setItem(APPEARANCE_KEY, JSON.stringify(p)); } catch (e) { /* private window */ }
		applyAppearance();
	}

	// Colour uses the site-wide theme key that robotics.js and the inline head script already read.
	function themeChoice() {
		var t = null;
		try { t = localStorage.getItem('theme'); } catch (e) { /* ignore */ }
		return t === 'light' || t === 'dark' ? t : 'auto';
	}

	function setThemeChoice(v) {
		var sys = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
		var t = v === 'auto' ? sys : v;
		if (v === 'auto') { try { localStorage.removeItem('theme'); } catch (e) { /* ignore */ } }
		if (window.roboticsApplyTheme) window.roboticsApplyTheme(t, v !== 'auto');
		else {
			document.documentElement.setAttribute('data-theme', t);
			if (v !== 'auto') { try { localStorage.setItem('theme', v); } catch (e) { /* ignore */ } }
		}
	}

	function layIcon(paths) {
		return '<svg class="lay-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + paths + '</svg>';
	}

	function appearancePanel(onChange) {
		var groups = [
			['text', 'Text', [['small', 'Small'], ['standard', 'Standard'], ['large', 'Large']]],
			['width', 'Width', [['standard', 'Standard', 'About 80 characters a line, photos in the margin.'], ['wide', 'Wide', 'Text uses more of a big screen.']]],
			['theme', 'Colour', [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']]],
			['toc', 'Contents', [['shown', 'Beside the lesson'], ['hidden', 'In the header']]]
		];
		var panel = el('div', { 'class': 'lay-panel lay-appearance', id: 'lesson-appearance', role: 'dialog', 'aria-label': 'Appearance', hidden: '' }, [
			el('h2', { text: 'Appearance' })
		]);
		groups.forEach(function (g) {
			var fs = el('fieldset', { 'class': 'lay-fs-' + g[0] }, [el('legend', { text: g[1] })]);
			g[2].forEach(function (o) {
				var input = el('input', { type: 'radio', name: 'lesson-' + g[0], value: o[0] });
				input.addEventListener('change', function () {
					if (g[0] === 'theme') setThemeChoice(o[0]);
					else saveAppearance(g[0], o[0]);
					onChange();
				});
				fs.appendChild(el('label', {}, [input, document.createTextNode(o[1])]));
				if (o[2]) fs.appendChild(el('p', { 'class': 'lay-hint', text: o[2] }));
			});
			panel.appendChild(fs);
		});
		panel.appendChild(el('fieldset', { 'class': 'lay-fs-move' }, [el('legend', { text: 'Your progress' }), moveButton(function () { panel.leave(); })]));
		panel.sync = function () {
			var p = loadAppearance();
			var now = { text: p.text || 'standard', width: p.width || 'standard', theme: themeChoice(), toc: p.toc || 'shown' };
			Array.prototype.forEach.call(panel.querySelectorAll('input'), function (i) {
				i.checked = now[i.name.replace('lesson-', '')] === i.value;
			});
		};
		panel.sync();
		return panel;
	}

	// The section a node belongs to: the h2 before its top-level ancestor in the article.
	function sectionHeadingOf(body, node) {
		while (node && node.parentNode !== body) node = node.parentNode;
		for (var n = node; n; n = n.previousElementSibling) {
			if (n.matches && n.matches('h2.article-section-title')) return n;
		}
		return null;
	}

	function lessonInfobox(id, lesson, chapter, body, completeBtn) {
		var dl = el('dl');
		function row(label, content, wide) {
			var dd = el('dd', {}, Array.isArray(content) ? content : [typeof content === 'string' ? document.createTextNode(content) : content]);
			dl.appendChild(el('div', { 'class': 'lay-row' + (wide ? ' lay-wide' : '') }, [el('dt', { text: label }), dd]));
			return dd;
		}
		var lessons = chapter.lessons;
		var at = lessons.map(function (l) { return l.id; }).indexOf(id);

		row('Chapter', el('a', { href: chapter.url, text: chapter.id + ' · ' + chapter.title }));

		var dots = el('ol', { 'class': 'lay-dots', 'aria-label': 'Lessons in chapter ' + chapter.id });
		var dotsLabel = el('span', { 'class': 'lay-dots-label', 'aria-hidden': 'true' });
		function renderDots() {
			dots.innerHTML = '';
			lessons.forEach(function (l) {
				var here = l.id === id, done = isComplete(l.id);
				var name = lessonLabel(l) + (here ? ' (you are here)' : done ? ' (completed)' : '');
				var a = el('a', { href: here ? '#top' : lessonUrl(l.id), 'class': (here ? 'here' : '') + (done ? ' done' : ''), 'data-name': name },
					[el('span', { 'class': 'sr-only', text: lessonLabel(l) + (here ? ', this lesson' : '') + (done ? ', completed' : '') })]);
				if (here) a.setAttribute('aria-current', 'page');
				function show() { dotsLabel.textContent = name; }
				function clear() { dotsLabel.textContent = ''; }
				a.addEventListener('mouseenter', show);
				a.addEventListener('focus', show);
				a.addEventListener('mouseleave', clear);
				a.addEventListener('blur', clear);
				dots.appendChild(el('li', {}, [a]));
			});
		}
		renderDots();
		row('Position', [document.createTextNode('Lesson ' + (at + 1) + ' of ' + lessons.length), dots, dotsLabel]);

		if (lesson.minutes) row('Reading time', 'About ' + lesson.minutes + ' minute' + (lesson.minutes === 1 ? '' : 's'));

		var refs = body.querySelectorAll('li[id^="ref-"]').length;
		if (refs) {
			var note = body.querySelector('.references-note');
			var m = note && note.textContent.match(/Source check \(([^)]+)\):\s*(\d+) of (\d+)/);
			var src = String(refs);
			if (m && m[2] === m[3]) src += ', each checked against its source text (' + m[1] + ')';
			else if (m) src += ' (' + m[2] + ' of ' + m[3] + ' match their source text, checked ' + m[1] + ')';
			row('Sources', src);
		}

		var figs = Array.prototype.filter.call(body.querySelectorAll('figure.wp-thumb'), function (f) {
			return !!f.querySelector('a[href*="commons.wikimedia.org"]');
		});
		var shots = figs.filter(function (f) { return /^\s*Screenshot:/.test((f.querySelector('.wp-credit') || {}).textContent || ''); }).length;
		var photos = figs.length - shots, pics = [];
		if (photos) pics.push(photos + ' real photo' + (photos === 1 ? '' : 's'));
		if (shots) pics.push(shots + ' screenshot' + (shots === 1 ? '' : 's'));
		if (pics.length) row(shots ? 'Images' : 'Photos', pics.join(' and ') + ' from Wikimedia Commons, free to reuse');

		var tryIt = [];
		Array.prototype.forEach.call(body.querySelectorAll('[data-widget]'), function (w) {
			var h = sectionHeadingOf(body, w);
			if (h && h.id && tryIt.indexOf(h) === -1) tryIt.push(h);
		});
		if (tryIt.length) {
			row('Try it', el('ul', { 'class': 'lay-tryit' }, tryIt.map(function (h) {
				return el('li', {}, [el('a', { href: '#' + h.id, text: h.textContent.replace(/\s+/g, ' ').trim() })]);
			})));
		}

		var terms = (lesson.keyTerms || []).filter(function (t) { return glossary[t]; });
		if (terms.length) {
			row('Key terms', el('div', { 'class': 'lay-chips' }, terms.map(function (t) {
				return el('a', { href: 'robotics-glossary.html#' + termSlug(t), title: glossary[t], text: t });
			})), true);
		}

		var read = el('button', { type: 'button', 'class': 'lay-read-btn' });
		function renderRead() {
			var done = isComplete(id);
			read.setAttribute('aria-pressed', done ? 'true' : 'false');
			read.textContent = done ? '✓ Completed' : 'Mark as complete';
			renderDots();
		}
		renderRead();
		read.addEventListener('click', function () { completeBtn.click(); });
		completeBtn.addEventListener('click', renderRead);
		row('Your progress', read, true);

		// Previous and next as site_sync.py wrote them in the position line (it may cross a chapter).
		var pager = [];
		[['.lesson-quicknav-prev', '‹ ', ''], ['.lesson-quicknav-next', '', ' ›']].forEach(function (d, i) {
			var a = document.querySelector(d[0]);
			if (!a) return;
			var href = a.getAttribute('href') || '';
			var mm = href.match(/^robotics-(\d+-\d+)\.html$/), l = mm && getLesson(mm[1]);
			var sr = a.querySelector('.sr-only');
			var label = l ? lessonLabel(l) : sr ? sr.textContent.replace(/^:\s*/, '') : (i ? 'Next' : 'Previous');
			pager.push(el('a', { href: href, 'class': i ? 'lay-next' : 'lay-prev', text: d[1] + label + d[2] }));
		});
		if (pager.length) row('Around it', el('div', { 'class': 'lay-pager' }, pager), true);

		// Folded, the summary line still gives the position, time and sources.
		var meta = ['Lesson ' + (at + 1) + ' of ' + lessons.length];
		if (lesson.minutes) meta.push(lesson.minutes + ' min');
		if (refs) meta.push(refs + ' source' + (refs === 1 ? '' : 's'));
		return makeInfobox('About this lesson', meta, dl);
	}

	// The infobox shell, shared by lessons and chapter pages. Always open in the right rail (1400px+, standard width).
	// Anywhere else it sits above the text, so it starts folded to its summary line (Gerald, 2026-12-02: it filled a
	// laptop's first screen); opening or closing it there is remembered.
	function makeInfobox(title, meta, dl) {
		var summary = el('summary', {}, [el('span', { 'class': 'lay-sum-title', text: title }), el('span', { 'class': 'lay-sum-meta', text: meta.join(' \u00b7 ') })]);
		var box = el('details', { 'class': 'lay-infobox', id: 'lesson-infobox' }, [summary, dl]);
		var rail = window.matchMedia('(min-width: 1400px)');
		function inRail() { return rail.matches && document.documentElement.getAttribute('data-lesson-width') !== 'wide'; }
		box.fit = function () {
			box.classList.toggle('is-foldable', !inRail());
			box.open = inRail() || loadAppearance().infobox === 'open';
		};
		box.fit();
		rail.addEventListener('change', box.fit);
		// A click (or Enter/Space) on the summary is always the reader's own choice; the box flips after this handler.
		summary.addEventListener('click', function (e) {
			if (inRail()) { e.preventDefault(); return; }
			saveAppearance('infobox', box.open ? 'closed' : 'open');
		});
		return box;
	}

	// A row of pills, one link per item, with the hovered or focused one named underneath.
	function pillRow(label, items) {
		var dots = el('ol', { 'class': 'lay-dots', 'aria-label': label });
		var name = el('span', { 'class': 'lay-dots-label', 'aria-hidden': 'true' });
		items.forEach(function (it) {
			var a = el('a', { href: it.href, 'class': (it.here ? 'here' : '') + (it.done ? ' done' : ''), 'data-name': it.name },
				[el('span', { 'class': 'sr-only', text: it.sr })]);
			if (it.here) a.setAttribute('aria-current', 'page');
			function show() { name.textContent = it.name; }
			function clear() { name.textContent = ''; }
			a.addEventListener('mouseenter', show);
			a.addEventListener('focus', show);
			a.addEventListener('mouseleave', clear);
			a.addEventListener('blur', clear);
			dots.appendChild(el('li', {}, [a]));
		});
		return [dots, name];
	}

	function chapterInfobox(ch) {
		var dl = el('dl');
		function row(label, content, wide) {
			dl.appendChild(el('div', { 'class': 'lay-row' + (wide ? ' lay-wide' : '') }, [el('dt', { text: label }),
				el('dd', {}, Array.isArray(content) ? content : [typeof content === 'string' ? document.createTextNode(content) : content])]));
		}
		var chapters = course.chapters, at = chapters.indexOf(ch);
		function chDone(c) { var cp = chapterProgress(c); return cp.total > 0 && cp.done === cp.total; }
		row('Position', [document.createTextNode('Chapter ' + (at + 1) + ' of ' + chapters.length)].concat(pillRow('Chapters', chapters.map(function (c) {
			var here = c === ch, done = chDone(c);
			return { href: here ? '#top' : c.url, here: here, done: done, name: c.id + '. ' + c.title + (here ? ' (you are here)' : done ? ' (completed)' : ''),
				sr: 'Chapter ' + c.id + ': ' + c.title + (here ? ', this chapter' : '') + (done ? ', completed' : '') };
		}))));
		row('Lessons', [document.createTextNode(ch.lessons.length + ' lessons')].concat(pillRow('Lessons in chapter ' + ch.id, ch.lessons.map(function (l) {
			var done = isComplete(l.id);
			return { href: lessonUrl(l.id), done: done, name: lessonLabel(l) + (done ? ' (completed)' : ''), sr: lessonLabel(l) + (done ? ', completed' : '') };
		}))));
		var mins = ch.lessons.reduce(function (sum, l) { return sum + (l.minutes || 0); }, 0);
		if (mins) row('Reading time', 'About ' + mins + ' minutes, plus the Try it activities and the quiz');
		if (ch.prerequisites) row('Before you start', ch.prerequisites, true);
		if (ch.handsOn) row('Hands-on', ch.handsOn.charAt(0).toUpperCase() + ch.handsOn.slice(1), true); // written to follow "Hands-on: "
		var cp = chapterProgress(ch);
		var prog = [document.createTextNode(cp.done + ' of ' + cp.total + ' lessons complete' + quizScoreText(ch.id))];
		var next = ch.lessons.filter(function (l) { return !isComplete(l.id); })[0];
		if (next) prog.push(el('br'), el('a', { href: lessonUrl(next.id), text: (cp.done ? 'Continue: ' : 'Start: ') + lessonLabel(next) + ' \u203a' }));
		row('Your progress', prog, true);
		var pager = [];
		if (at > 0) pager.push(el('a', { href: chapters[at - 1].url, 'class': 'lay-prev', text: '\u2039 Chapter ' + chapters[at - 1].id + ': ' + chapters[at - 1].title }));
		if (at < chapters.length - 1) pager.push(el('a', { href: chapters[at + 1].url, 'class': 'lay-next', text: 'Chapter ' + chapters[at + 1].id + ': ' + chapters[at + 1].title + ' \u203a' }));
		if (pager.length) row('Around it', el('div', { 'class': 'lay-pager' }, pager), true);
		var meta = ['Chapter ' + (at + 1) + ' of ' + chapters.length, ch.lessons.length + ' lessons'];
		if (mins) meta.push(mins + ' min');
		meta.push(cp.done + ' of ' + cp.total + ' done');
		return makeInfobox('About this chapter', meta, dl);
	}

	function lessonLayout(id, lesson, chapter, body, completeBtn) {
		pageLayout(body, function () { return lessonInfobox(id, lesson, chapter, body, completeBtn); });
	}

	// Chapter pages get the same layout (prototype for Gerald, 2026-12-02); the infobox takes over the "Plan" callout.
	function chapterLayout(ch, body) {
		pageLayout(body, function () { return chapterInfobox(ch); });
	}

	// Infobox rows, shared by the hub, glossary and quiz boxes.
	function infoRows() {
		var dl = el('dl');
		dl.row = function (label, content, wide) {
			dl.appendChild(el('div', { 'class': 'lay-row' + (wide ? ' lay-wide' : '') }, [el('dt', { text: label }),
				el('dd', {}, Array.isArray(content) ? content : [typeof content === 'string' ? document.createTextNode(content) : content])]));
		};
		return dl;
	}
	function chapterPills(label, nameFor) {
		return pillRow(label, course.chapters.map(function (c) {
			var cp = chapterProgress(c), done = cp.total > 0 && cp.done === cp.total;
			return { href: c.url, done: done, name: nameFor(c, done), sr: 'Chapter ' + c.id + ': ' + c.title + (done ? ', completed' : '') };
		}));
	}
	function pager(prev, next) {
		var a = [];
		if (prev) a.push(el('a', { href: prev[0], 'class': 'lay-prev', text: '\u2039 ' + prev[1] }));
		if (next) a.push(el('a', { href: next[0], 'class': 'lay-next', text: next[1] + ' \u203a' }));
		return el('div', { 'class': 'lay-pager' }, a);
	}
	var LICENCE = 'Course text CC BY-SA 4.0; code Apache 2.0';

	// Hub, glossary and quiz pages in the same layout (prototype for Gerald, 2026-12-03).
	function hubLayout() {
		var masthead = document.querySelector('.thesis-masthead');
		var container = document.querySelector('#main .robotics-container');
		var feed = document.getElementById('fleet-grid');
		if (!masthead || !container || !feed || masthead.parentNode !== container) { noLayout(); return; }
		var items = [];
		course.chapters.forEach(function (c) {
			var b = document.getElementById('chapter-' + c.id + '-header');
			if (b) items.push({ href: '#' + b.id, target: b, label: c.id + '. ' + c.title });
		});
		[['first-questions', 'Questions before you start'], ['about-project', 'About the project'], ['thesis-cite', 'Citing this project']].forEach(function (x) {
			var t = document.getElementById(x[0]);
			if (t) items.push({ href: '#' + x[0], target: t, label: x[1] });
		});
		var s = sideNav(items, 'Chapters, follows your reading position');
		pageLayout(container, function () {
			var dl = infoRows(), lessons = allLessons(), p = loadProgress();
			var mins = lessons.reduce(function (sum, l) { return sum + (l.minutes || 0); }, 0);
			var done = lessons.filter(function (l) { return p.completed[l.id]; }).length;
			dl.row('Chapters', [document.createTextNode(course.chapters.length + ' chapters')].concat(chapterPills('Chapters', function (c, d) { return c.id + '. ' + c.title + (d ? ' (completed)' : ''); })));
			dl.row('Lessons', lessons.length + ' lessons');
			if (mins) dl.row('Reading time', 'About ' + Math.round(mins / 60) + ' hours, plus the Try it activities and the quizzes');
			var next = nextLesson(), prog = [document.createTextNode(done + ' of ' + lessons.length + ' lessons complete')];
			if (next) prog.push(el('br'), el('a', { href: lessonUrl(next.id), text: (done ? 'Continue: ' : 'Start: ') + lessonLabel(next) + ' \u203a' }));
			if (done || Object.keys(p.quizzes).length) prog.push(el('br'), moveButton());
			dl.row('Your progress', prog, true);
			dl.row('Licence', LICENCE, true);
			dl.row('Source', el('a', { href: 'https://github.com/g34rmeister/g34rmeister.github.io', target: '_blank', rel: 'noopener noreferrer', text: 'The GitHub repository' }), true);
			var meta = [course.chapters.length + ' chapters', lessons.length + ' lessons'];
			if (mins) meta.push('about ' + Math.round(mins / 60) + ' h');
			meta.push(done + ' of ' + lessons.length + ' done');
			return makeInfobox('About robOSStics', meta, dl);
		}, { masthead: masthead, side: s.side, sections: s.sections, infoboxBefore: masthead, sideTitle: 'Chapters', startLabel: 'Start here' });
		// In the right rail the box floats beside the title, so it comes first; anywhere else it goes under the title block.
		var box = document.getElementById('lesson-infobox');
		if (!box) return;
		var rail = window.matchMedia('(min-width: 1400px)'), fit = box.fit;
		function place() {
			var inRail = rail.matches && document.documentElement.getAttribute('data-lesson-width') !== 'wide';
			container.insertBefore(box, inRail ? masthead : masthead.nextSibling);
		}
		box.classList.add('is-hub');
		box.fit = function () { fit(); place(); };
		rail.addEventListener('change', place);
		place();
	}

	function glossaryLayout() {
		var body = document.querySelector('.robotics-article-body');
		var links = document.querySelectorAll('.glossary-letters a');
		if (!body || !links.length) { noLayout(); return; }
		var items = Array.prototype.map.call(links, function (a) {
			var id = decodeURIComponent(a.getAttribute('href').slice(1));
			return { href: a.getAttribute('href'), target: document.getElementById(id), label: a.textContent.trim() };
		}).filter(function (it) { return it.target; });
		var s = sideNav(items, 'Glossary letters, follows your reading position');
		var count = document.querySelectorAll('#rise-glossary dt').length;
		pageLayout(body, function () {
			var dl = infoRows();
			dl.row('Terms', count + ' terms, A to Z');
			dl.row('In lessons', 'Key terms in a lesson open these definitions in a popup; each term here links back to the lessons that use it.', true);
			dl.row('Licence', LICENCE, true);
			dl.row('Around it', pager(['robotics.html', 'Course home'], ['robotics-quiz.html', 'Chapter quizzes']), true);
			return makeInfobox('About this glossary', [count + ' terms'], dl);
		}, { side: s.side, sections: s.sections, sideTitle: 'Letters', startLabel: 'Top' });
	}

	function quizLayout(current) {
		var body = document.querySelector('.robotics-article-body');
		if (!body) { noLayout(); return; }
		var s = sideNav(course.chapters.map(function (c) {
			return { href: 'robotics-quiz.html?chapter=' + c.id, label: c.id + '. ' + c.title, current: current === c };
		}), 'Chapter quizzes');
		var tab = document.querySelector('.lay-tabs ul a');
		if (current && tab) { // the page's own tabs are for the list of quizzes; this is one quiz, next to its chapter
			tab.textContent = 'Quiz';
			tab.closest('ul').appendChild(el('li', {}, [el('a', { href: current.url, text: 'Chapter ' + current.id })]));
		}
		pageLayout(body, function () {
			var dl = infoRows(), p = loadProgress();
			var taken = course.chapters.filter(function (c) { return p.quizzes[c.id]; });
			dl.row('Quizzes', course.chapters.length + ' chapters, one quiz each');
			dl.row('Your scores', [document.createTextNode(taken.length + ' of ' + course.chapters.length + ' taken')].concat(pillRow('Chapter quizzes', course.chapters.map(function (c) {
				var q = p.quizzes[c.id];
				return { href: 'robotics-quiz.html?chapter=' + c.id, here: current === c, done: !!q,
					name: 'Chapter ' + c.id + (q ? ': best ' + q.best + '/' + q.total : ': not taken yet'), sr: 'Chapter ' + c.id + ' quiz' + (q ? ', best ' + q.best + ' of ' + q.total : '') };
			}))), true);
			dl.row('Saved', 'Your best score stays in this browser only.', true);
			dl.row('Around it', pager(['robotics.html', 'Course home'], ['robotics-glossary.html', 'Glossary']), true);
			return makeInfobox(current ? 'About this quiz' : 'Your quiz scores', [taken.length + ' of ' + course.chapters.length + ' taken'], dl);
		}, { side: s.side, sideTitle: 'Quizzes' });
	}

	/* Start Here, the guide to contributing, the Open-Source Map, How This Course Was Made and Using This in a Class. Numbered sections like a lesson, so they
	   use its contents list, phone folding and reference previews; the infobox only counts what the page or course has. */
	function initReference(title, file) {
		var body = document.querySelector('.robotics-article-body');
		if (!body) { noLayout(); return; }
		document.body.classList.add('is-reference');
		var isMap = file === 'robotics-oss-map.html', isGuide = file === 'robotics-how-to-contribute.html', isPath = file === 'robotics-start-here.html';
		var refs = body.querySelectorAll('li[id^="ref-"]').length;
		if (refs) { foldReferences(body); addReferencePreviews(body); }
		addReadingProgress(body);
		var projects = isMap ? mapProjects(body) : [], path;
		if (isPath) draw(function () { path = pathStops(body); });
		whenContentsReady(function () {
			pageLayout(body, function () {
				var dl = infoRows(), meta;
				if (isMap) {
					dl.row('Projects', String(projects.length));
					dl.row('Each entry', 'What the project is, its license, where the code lives, how to start contributing and how it is run.', true);
					var top = projects.slice().sort(function (a, b) { return b.lessons - a.lessons; }).slice(0, 3);
					dl.row('Used most', el('ul', { 'class': 'lay-tryit' }, top.map(function (p) {
						return el('li', {}, [el('a', { href: '#' + p.h.id, text: p.name }), document.createTextNode(' \u00b7 ' + p.lessons + ' lessons')]);
					})), true);
					dl.row('References', String(refs));
					meta = [projects.length + ' projects', refs + ' references'];
				} else if (isPath) {
					dl.row('Lessons', String(path.lessons));
					dl.row('Reading time', path.minutes + ' min');
					dl.row('Done', path.done + ' of ' + path.lessons);
					if (path.next) dl.row(path.done ? 'Next stop' : 'First stop', el('a', { href: path.next.getAttribute('href'), text: path.next.firstChild.textContent }), true);
					dl.row('References', String(refs));
					meta = [path.lessons + ' lessons', path.minutes + ' min', path.done + ' of ' + path.lessons + ' done'];
				} else if (isGuide) { // the sections before the comparison are its steps
					var steps = Array.prototype.indexOf.call(body.querySelectorAll('h2.article-section-title'), document.getElementById('compare'));
					var compared = body.querySelectorAll('#compare ~ table th[scope="row"] a');
					dl.row('Steps', steps + ', from picking a project to the last answer', true);
					dl.row('Compared', el('ul', { 'class': 'lay-tryit' }, Array.prototype.map.call(compared, function (a) { return el('li', {}, [el('a', { href: a.getAttribute('href'), text: a.textContent })]); })), true);
					dl.row('First time?', el('a', { href: 'robotics-3-4.html', text: 'Practice in lesson 3.4' }), true);
					dl.row('References', String(refs));
					meta = [steps + ' steps', compared.length + ' projects compared', refs + ' references'];
				} else {
					var lessons = allLessons(), counts = course.quizCounts || {};
					var mins = lessons.reduce(function (sum, l) { return sum + (l.minutes || 0); }, 0);
					var qs = Object.keys(counts).reduce(function (sum, k) { return sum + counts[k]; }, 0);
					dl.row('Chapters', String(course.chapters.length));
					dl.row('Lessons', String(lessons.length));
					dl.row('Reading time', 'About ' + Math.round(mins / 60) + ' hours');
					dl.row('Quizzes', qs + ' questions');
					dl.row('Glossary', Object.keys(glossary).length + ' terms');
					meta = [course.chapters.length + ' chapters', lessons.length + ' lessons', 'about ' + Math.round(mins / 60) + ' h'];
				}
				dl.row('Licence', LICENCE, true);
				dl.row('Around it', pager(['robotics.html', 'Course home'], isMap || isGuide ? ['robotics-oss.html', 'Chapter 3'] : isPath ? ['robotics-how-to-contribute.html', 'How to contribute'] : ['robotics-glossary.html', 'Glossary']), true);
				return makeInfobox(title, meta, dl);
			});
			foldSections(body);
			if (isMap) { mapFilter(body, projects); firstIssues(body, projects); }
		});
	}

	// The guided path: a check mark on the lessons this browser knows to be done, and the first one that is not.
	function pathStops(body) {
		var p = loadProgress(), out = { lessons: 0, minutes: 0, done: 0, next: null };
		Array.prototype.forEach.call(body.querySelectorAll('.path-stop[data-lesson]'), function (stop) {
			var id = stop.getAttribute('data-lesson'), link = stop.querySelector('.path-name');
			out.lessons++;
			out.minutes += (getLesson(id) || {}).minutes || 0;
			var done = !!p.completed[id], said = link.querySelector('.sr-only');
			stop.classList.toggle('is-done', done);
			if (done) out.done++; else if (!out.next) out.next = link;
			if (done && !said) link.appendChild(el('span', { 'class': 'sr-only', text: ' (completed)' }));
			if (!done && said) said.remove();
		});
		if (!out.next) out.next = body.querySelector('.path-stop.is-goal .path-name'); // every lesson is done: the first issue
		var card = nextCard();
		if (out.next && card) { // the last button of the page goes on from there, not back to the first stop
			card.setAttribute('href', out.next.getAttribute('href'));
			card.querySelector('.article-nav-dir').textContent = (out.done ? 'Next' : 'First') + ' stop \u2192';
			card.querySelector('.article-nav-target').textContent = out.next.textContent;
		}
		return out;
	}

	// One entry per project section on the map: its heading, everything up to the next heading, and the lessons that use it.
	function mapProjects(body) {
		return Array.prototype.map.call(body.querySelectorAll('h2.article-section-title[id]'), function (h) {
			var parts = [];
			for (var n = h.nextElementSibling; n && n.tagName !== 'H2'; n = n.nextElementSibling) parts.push(n);
			var used = {};
			parts.filter(function (n) { return /^\s*Used in these lessons/.test(n.textContent); }).forEach(function (n) {
				Array.prototype.forEach.call(n.querySelectorAll('a[href^="robotics-"]'), function (a) {
					if (/^robotics-\d+-\d+\.html/.test(a.getAttribute('href'))) used[a.getAttribute('href')] = 1;
				});
			});
			return { h: h, parts: parts, lessons: Object.keys(used).length, name: h.textContent.replace(/^\s*\d+\.\s*/, '').trim(),
				text: searchNorm(h.textContent + ' ' + parts.map(function (n) { return n.textContent; }).join(' ')) };
		}).filter(function (p) { return p.parts.some(function (n) { return n.matches('table'); }); }); // robotics.js gives the other headings ids too
	}

	/* "Find your first issue": one question to GitHub, from the reader's browser and only when asked, for every project that
	   has an "Issues for newcomers" line. No key; GitHub allows ten such questions a minute. */
	function firstIssues(body, projects) {
		var btn = document.getElementById('first-issues-ask'), out = body.querySelector('.first-issues-list'), say = body.querySelector('.first-issues-status');
		if (!btn || !out || !say || !window.fetch) return;
		var places = projects.map(function (p) {
			var line = p.parts.filter(function (n) { return n.matches('.oss-issues'); })[0];
			return line && { name: p.name, where: line.getAttribute('data-issues'), all: line.querySelector('a').href, issues: [] };
		}).filter(Boolean);
		function ask(page, got) {
			var q = 'is:issue is:open no:assignee archived:false label:"good first issue" ' + places.map(function (p) { return p.where; }).join(' ');
			return fetch('https://api.github.com/search/issues?sort=created&per_page=100&page=' + page + '&q=' + encodeURIComponent(q), { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) {
				if (!r.ok) throw r;
				return r.json();
			}).then(function (d) {
				got = got.concat(d.items);
				return d.items.length === 100 && page < 4 ? ask(page + 1, got) : got;
			});
		}
		function show(issues) {
			places.forEach(function (p) {
				var owner = p.where.split(':')[1].toLowerCase(), org = p.where.indexOf('org:') === 0;
				p.issues = issues.filter(function (i) { var repo = i.repository_url.split('/repos/')[1].toLowerCase(); return org ? repo.split('/')[0] === owner : repo === owner; });
			});
			var some = places.filter(function (p) { return p.issues.length; });
			var total = some.reduce(function (n, p) { return n + p.issues.length; }, 0);
			say.textContent = total ? total + (total === 1 ? ' open issue in ' : ' open issues in ') + some.length + (some.length === 1 ? ' project' : ' projects, newest first in each') + '. Read the issue and its comments, then say there that you would like to take it.' : 'Every open one has an owner right now. Try again another day.';
			out.replaceChildren();
			some.forEach(function (p) {
				out.appendChild(el('details', {}, [
					el('summary', {}, [document.createTextNode(p.name + ' '), el('span', { 'class': 'first-issues-count', text: String(p.issues.length) })]),
					el('ul', {}, p.issues.slice(0, 8).map(function (i) {
						var when = new Date(i.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
						return el('li', {}, [el('a', { href: i.html_url, target: '_blank', rel: 'noopener noreferrer', text: i.title }),
							el('span', { 'class': 'first-issues-meta', text: i.repository_url.split('/').pop() + ' \u00b7 ' + when + ' \u00b7 ' + (i.comments === 1 ? '1 comment' : i.comments + ' comments') })]);
					})),
					p.issues.length > 8 ? el('p', {}, [el('a', { href: p.all, target: '_blank', rel: 'noopener noreferrer', text: 'All ' + p.issues.length + ' on GitHub' })]) : null
				].filter(Boolean)));
			});
			btn.textContent = 'Ask again';
		}
		btn.addEventListener('click', function () {
			btn.disabled = true;
			say.textContent = 'Asking GitHub\u2026';
			ask(1, []).then(show).catch(function (r) {
				say.textContent = r && (r.status === 403 || r.status === 429) ? 'GitHub answers ten such questions a minute, and this was one too many. Wait a minute, or use the link under each project.'
					: 'GitHub did not answer. Try again, or use the link under each project.';
			}).then(function () { btn.disabled = false; btn.focus({ preventScroll: true }); });
		});
	}

	function mapFilter(body, projects) {
		if (!projects.length || !document.getElementById('map-filter')) return;
		var input = document.getElementById('map-filter'), status = body.querySelector('.map-filter-status');
		var links = {};
		Array.prototype.forEach.call(document.querySelectorAll('#lesson-toc ol a, nav.wp-toc ol a'), function (a) {
			var id = (a.getAttribute('href') || '').slice(1);
			(links[id] = links[id] || []).push(a.parentNode);
		});
		function show(p, on) {
			[p.h].concat(p.parts, links[p.h.id] || []).forEach(function (n) { n.classList.toggle('map-filtered', !on); });
		}
		function run() {
			var words = searchNorm(input.value).trim().split(' ').filter(Boolean), hits = [];
			projects.forEach(function (p) {
				var on = words.every(function (w) { return p.text.indexOf(' ' + w) !== -1; });
				show(p, on);
				if (on) hits.push(p);
			});
			status.textContent = !words.length ? '' : hits.length ? hits.length + ' of ' + projects.length + ' projects match.' : 'No project matches. Try a shorter word.';
			window.dispatchEvent(new Event('scroll')); // the contents list and the header follow what is left on the page
		}
		input.addEventListener('input', run);
		// A link to a project the filter hides (a search result, the contents, "Used most") shows every project again.
		function reveal(id) {
			var p = projects.filter(function (x) { return x.h.id === id; })[0];
			if (p && p.h.classList.contains('map-filtered')) { input.value = ''; run(); goStraightTo(p.h); }
		}
		document.addEventListener('click', function (e) { reveal(idHere(e)); }, true);
		window.addEventListener('hashchange', function () { reveal(hashId()); });
	}

	function whenContentsReady(fn) {
		// This runs before DOMContentLoaded (deferred script) and robotics.js builds the contents list on it.
		if (document.querySelector('.wp-toc-side') || document.readyState === 'complete') fn();
		else document.addEventListener('DOMContentLoaded', fn);
	}

	// The hub, glossary and quiz pages have no numbered sections: they pass their own side list (sideNav), and
	// `sections` lets the header and the list follow the reading position.
	function sideNav(items, label) {
		var ol = el('ol'), sections = [];
		items.forEach(function (it) {
			var a = el('a', { href: it.href, text: it.label });
			if (it.current) a.setAttribute('aria-current', 'page');
			ol.appendChild(el('li', {}, [a]));
			if (it.target) sections.push({ target: it.target, link: a, label: it.label });
		});
		var side = el('nav', { 'class': 'wp-toc-side', 'aria-label': label }, [el('div', { 'class': 'wp-toc-title', text: 'Contents' }), ol]);
		document.body.appendChild(side);
		return { side: side, sections: sections };
	}

	function pageLayout(body, buildInfobox, opts) {
		opts = opts || {};
		var nav = document.querySelector('.thesis-navbar');
		var inner = nav && nav.querySelector('.thesis-navbar-inner');
		var actions = inner && inner.querySelector('.thesis-nav-actions');
		var main = document.getElementById('main');
		var masthead = opts.masthead || document.querySelector('.robotics-article-masthead');
		var h1 = masthead && masthead.querySelector('h1');
		var side = opts.side || document.querySelector('.wp-toc-side');
		if (!actions || !main || !h1 || !side) { noLayout(); return; }
		applyAppearance();
		document.body.classList.add('lesson-layout');

		// The tabs, the "From ..." line and a folded "About" line are in the page (site_sync.py). The full box takes that line's place.
		var infobox = buildInfobox(), line = document.getElementById('lesson-infobox');
		if (line) {
			if (line.open) infobox.open = true; // someone was quicker than the scripts
			line.parentNode.replaceChild(infobox, line);
		} else body.insertBefore(infobox, opts.infoboxBefore || body.firstChild);
		if (drawings.length) drawInfoboxAgain(buildInfobox); // on the pages that say what is done

		// Header: the Contents button (when the column is not showing) and Aa are in the page; the condensed title is new.
		var tocBtn = inner.querySelector('.lay-toc-btn');
		var hdrSection = el('span', { text: 'Start here' });
		var hdrTitle = el('div', { 'class': 'lay-hdr-title', 'aria-hidden': 'true' }, [el('b', { text: h1.textContent.replace(/\s+/g, ' ').trim() }), hdrSection]);
		var brand = inner.querySelector('.thesis-brand');
		inner.insertBefore(hdrTitle, brand ? brand.nextSibling : actions);
		var aa = actions.querySelector('.lay-aa-btn');
		var bar = document.querySelector('.lesson-read-progress');
		if (bar) nav.appendChild(bar);

		// Contents: the side list robotics.js built moves into the page grid as the left column.
		side.id = 'lesson-toc';
		var hide = el('button', { type: 'button', 'class': 'lay-toc-hide', text: 'hide' });
		var head = el('div', { 'class': 'lay-toc-head' }, [el('b', { text: opts.sideTitle || 'Contents' }), hide]);
		var oldTitle = side.querySelector('.wp-toc-title');
		if (oldTitle) side.replaceChild(head, oldTitle); else side.insertBefore(head, side.firstChild);
		side.insertBefore(el('a', { 'class': 'lay-toc-top', href: '#top', text: '(Top)' }), head.nextSibling);
		Array.prototype.forEach.call(side.querySelectorAll('ol a'), function (a) {
			var m = a.textContent.match(/^(\d+)\.\s*(.*)$/);
			if (!m) return;
			a.textContent = '';
			a.appendChild(el('span', { 'class': 'lay-toc-n', text: m[1] }));
			a.appendChild(el('span', { text: m[2] }));
		});
		main.insertBefore(side, main.firstChild);

		var panel = appearancePanel(function () { closeToc(); infobox.fit(); queue(); });
		document.body.appendChild(panel);

		function tocIsColumn() { return layoutColumn.matches && document.documentElement.getAttribute('data-lesson-toc') !== 'hidden'; }
		var tocOpeners = [tocBtn], lastTocOpener = tocBtn;
		function setOpeners(open) { tocOpeners.forEach(function (b) { b.setAttribute('aria-expanded', open ? 'true' : 'false'); }); }
		function closeToc() { side.classList.remove('is-open'); setOpeners(false); }
		function closePanel() { panel.hidden = true; aa.setAttribute('aria-expanded', 'false'); }
		panel.leave = function () { closePanel(); aa.focus({ preventScroll: true }); };
		function toggleToc(opener) {
			if (opener && tocOpeners.indexOf(opener) === -1) tocOpeners.push(opener);
			if (opener) lastTocOpener = opener;
			var open = !side.classList.contains('is-open');
			closePanel();
			side.classList.toggle('is-open', open);
			setOpeners(open);
			if (open) {
				window.dispatchEvent(new Event('scroll')); // robotics.js marks the current section only while the list shows
				var cur = side.querySelector('a[aria-current="location"]');
				if (cur) side.scrollTop = cur.offsetTop - side.clientHeight / 2;
				(cur || side.querySelector('a')).focus({ preventScroll: true });
			}
		}
		openLessonToc = function (opener) {
			if (tocIsColumn()) return false;
			toggleToc(opener);
			return true;
		};
		tocBtn.addEventListener('click', function (e) { e.stopPropagation(); toggleToc(tocBtn); });
		hide.addEventListener('click', function () {
			if (side.classList.contains('is-open')) { closeToc(); return; }
			saveAppearance('toc', 'hidden');
			panel.sync();
			tocBtn.focus();
		});
		side.addEventListener('click', function (e) { if (e.target.closest('a') && side.classList.contains('is-open')) closeToc(); });
		aa.addEventListener('click', function (e) {
			e.stopPropagation();
			var open = panel.hidden;
			closeToc();
			panel.sync();
			panel.hidden = !open;
			aa.setAttribute('aria-expanded', open ? 'true' : 'false');
			if (open) { var c = panel.querySelector('input:checked'); if (c) c.focus(); }
		});
		document.addEventListener('click', function (e) {
			if (e.target.closest('.lay-panel, #lesson-toc, .lay-hdr-btn, .lesson-bottom-bar')) return;
			closePanel();
			closeToc();
		});
		document.addEventListener('keydown', function (e) {
			if (e.key !== 'Escape') return;
			if (!panel.hidden) { closePanel(); aa.focus(); }
			else if (side.classList.contains('is-open')) { closeToc(); lastTocOpener.focus(); }
		});
		layoutColumn.addEventListener('change', closeToc);

		// Reading position: the header condenses to the lesson and section once the title has scrolled under it.
		var queued = false, lastSection = null;
		function update() {
			queued = false;
			var line = nav.getBoundingClientRect().bottom;
			nav.classList.toggle('is-condensed', h1.getBoundingClientRect().bottom < line);
			var cur = null;
			if (opts.sections) {
				opts.sections.forEach(function (sec) {
					if (sec.target.getClientRects().length && sec.target.getBoundingClientRect().top <= line + 40) cur = sec; // filtered-out terms have no box
				});
				if (cur !== lastSection) {
					if (lastSection) lastSection.link.removeAttribute('aria-current');
					if (cur) {
						cur.link.setAttribute('aria-current', 'location');
						if (side.scrollHeight > side.clientHeight && !side.classList.contains('is-open')) side.scrollTop = cur.link.offsetTop - side.clientHeight / 2;
					}
					lastSection = cur;
				}
				hdrSection.textContent = cur ? cur.label : (opts.startLabel || 'Start here');
				return;
			}
			Array.prototype.forEach.call(body.querySelectorAll('h2.article-section-title, #check-yourself h2'), function (h) {
				if (h.getClientRects().length && h.getBoundingClientRect().top <= line + 40) cur = h; // a heading in a folded section has no box
			});
			hdrSection.textContent = cur ? cur.textContent.replace(/\s+/g, ' ').trim() : 'Start here';
		}
		function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
		window.addEventListener('scroll', queue, { passive: true });
		window.addEventListener('resize', queue);
		update();
		layoutDone = true;
		layoutQueue.splice(0).forEach(function (fn) { fn(); });
	}

	// Phones: sections fold like Wikipedia's mobile site. The first one starts open; following a link into a
	// folded section opens it. The classes do nothing above 719px or in print, so resizing never hides text.
	function foldSections(body) {
		var heads = Array.prototype.filter.call(body.children, function (n) { return n.matches('h2.article-section-title'); });
		if (heads.length < 2 || !document.body.classList.contains('lesson-layout')) { document.body.classList.remove('lay-prefold'); return; }
		function members(h) {
			var list = [];
			for (var n = h.nextElementSibling; n && !n.matches('h2.article-section-title, .article-footer-nav, .lesson-complete-panel, .rise-tutor-slot'); n = n.nextElementSibling) list.push(n);
			return list;
		}
		// The WAI-ARIA accordion pattern: on phones the heading's own text becomes the toggle button, so the heading's
		// name stays the section title. Wider than that the button is taken out again and nothing folds.
		function btnOf(h) { return h.firstElementChild && h.firstElementChild.classList.contains('lay-fold-btn') ? h.firstElementChild : null; }
		function wrap(h) {
			if (btnOf(h)) return;
			var b = el('button', { type: 'button', 'class': 'lay-fold-btn', 'aria-expanded': h.classList.contains('is-folded') ? 'false' : 'true' });
			while (h.firstChild) b.appendChild(h.firstChild);
			b.insertAdjacentHTML('beforeend', '<svg class="lay-ico lay-fold-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>');
			b.addEventListener('click', function () { setOpen(h, h.classList.contains('is-folded')); });
			h.appendChild(b);
		}
		function unwrap(h) {
			var b = btnOf(h);
			if (!b) return;
			b.removeChild(b.querySelector('.lay-fold-ico'));
			while (b.firstChild) h.insertBefore(b.firstChild, b);
			h.removeChild(b);
		}
		function fit() { heads.forEach(layoutPhone.matches ? wrap : unwrap); }
		function setOpen(h, open) {
			h.classList.toggle('is-folded', !open);
			var b = btnOf(h);
			if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
			members(h).forEach(function (n) { n.classList.toggle('lay-fold-hidden', !open); });
			if (open && layoutPhone.matches) window.dispatchEvent(new Event('resize')); // widgets measure their width again
		}
		// Someone may be reading already: at a section they came for, all of them are open until now.
		var here = layoutPhone.matches && !holding && !document.body.classList.contains('lay-prefold') ? reading() : null;
		heads.forEach(function (h, i) { setOpen(h, i === 0); });
		fit();
		document.body.classList.remove('lay-prefold'); // the CSS kept them folded until now
		layoutPhone.addEventListener('change', fit);
		function openFor(target) { // true when that was needed
			if (!target || !body.contains(target)) return false;
			var h = heads.indexOf(target) !== -1 ? target : sectionHeadingOf(body, target);
			if (!h || heads.indexOf(h) === -1 || !h.classList.contains('is-folded')) return false;
			setOpen(h, true);
			return true;
		}
		document.addEventListener('click', function (e) {
			var id = idHere(e);
			// On touch screens a citation tap only shows the reference preview (addReferencePreviews), so nothing opens.
			if (!id || (e.target.closest('sup') && !window.matchMedia('(hover: hover) and (pointer: fine)').matches)) return;
			openFor(document.getElementById(id));
		}, true);
		// An address typed or changed by a script: the browser looked for the place while it was folded
		window.addEventListener('hashchange', function () { var t = document.getElementById(hashId()); if (openFor(t)) t.scrollIntoView({ block: 'start', behavior: 'instant' }); });
		openSectionOf = function (node) { if (layoutPhone.matches) openFor(node); };
		openFor(document.getElementById(hashId()));
		if (here) { openFor(here.at); putBack(here); }
		if (holding) holding();
	}

	/* ---------- Lessons: LaTeX in the text (\( ... \) and \[ ... \]) is drawn by the vendored KaTeX ---------- */

	var KATEX_DIR = 'assets/vendor/katex/';

	// True when text outside <code>/<pre> holds a math delimiter, so pages without formulas load nothing.
	function hasMath(body) {
		var walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, null, false), n;
		while ((n = walker.nextNode())) {
			if (n.nodeValue.indexOf('\\(') === -1 && n.nodeValue.indexOf('\\[') === -1) continue;
			if (n.parentNode.closest && n.parentNode.closest('code,pre,script,style')) continue;
			return true;
		}
		return false;
	}

	function loadScript(src, done) {
		var s = document.createElement('script');
		s.src = src;
		s.onload = function () { done(true); };
		s.onerror = function () { done(false); };
		document.head.appendChild(s);
	}

	// A chapter's quiz questions are a separate file, injected as a script tag (works from file://). The query is the
	// course `version`, so bumping it in course-data.js refreshes cached question files. done(true) once
	// course.quizzes[chId] exists; done(false) if the file is missing or fails to load.
	function loadQuiz(chId, done) {
		course.quizzes = course.quizzes || {};
		if (course.quizzes[chId]) { done(true); return; }
		loadScript('assets/js/quiz/ch' + chId + '.js?v=' + encodeURIComponent(course.version || ''), function (ok) {
			done(!!(ok && course.quizzes[chId]));
		});
	}

	function renderMath(body, done) {
		if (!hasMath(body)) { done(); return; }
		var link = document.createElement('link');
		link.rel = 'stylesheet';
		link.href = KATEX_DIR + 'katex.min.css';
		document.head.appendChild(link);
		loadScript(KATEX_DIR + 'katex.min.js', function (ok) {
			if (!ok) { done(); return; }
			loadScript(KATEX_DIR + 'contrib/auto-render.min.js', function (ok2) {
				if (ok2 && window.renderMathInElement) {
					window.renderMathInElement(body, {
						delimiters: [
							{ left: '\\[', right: '\\]', display: true },
							{ left: '\\(', right: '\\)', display: false }
						],
						throwOnError: false
					});
				}
				document.documentElement.setAttribute('data-math', ok2 ? 'ready' : 'failed');
				done();
			});
		});
	}

	/* ---------- Lessons: key terms at first use open a short definition ---------- */

	var GLOSSARY_SKIP = 'h1,h2,h3,h4,h5,h6,a,code,pre,kbd,figure,table,button,label,select,textarea,sup,svg,script,style,' +
		'.article-callout,.learning-objectives,.wp-toc,[data-widget],[id^="ref-"],.glossary-term,' +
		'.article-footer-nav,.lesson-complete-panel,.rise-tutor-slot,.katex,.lay-infobox';

	function escapeRegExp(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

	// Plain text nodes in normal paragraphs and list items, before the References heading.
	// Prose text nodes; with inCode, only inline <code> inside a paragraph or list item (never <pre>).
	function glossaryTextNodes(body, stop, inCode) {
		var walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, null, false);
		var out = [], n, skip = inCode ? GLOSSARY_SKIP.replace('code,', '') : GLOSSARY_SKIP;
		while ((n = walker.nextNode())) {
			var parent = n.parentNode;
			if (!n.nodeValue.trim() || !parent.closest) continue;
			if (stop && (stop.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
			if (parent.closest(skip) || !parent.closest('p,li')) continue;
			if (inCode && !parent.closest('code')) continue;
			out.push(n);
		}
		return out;
	}

	var glossaryPop = null, glossaryOpener = null;

	function closeGlossaryPop(returnFocus) {
		if (!glossaryPop) return;
		var opener = glossaryOpener;
		glossaryPop.hidden = true;
		glossaryOpener = null;
		if (opener) {
			opener.setAttribute('aria-expanded', 'false');
			if (returnFocus) opener.focus();
		}
	}

	function openGlossaryPop(opener) {
		var term = opener.getAttribute('data-term');
		if (!glossaryPop) {
			glossaryPop = el('div', { 'class': 'glossary-pop', role: 'dialog', tabindex: '-1', hidden: '' });
			document.body.appendChild(glossaryPop);
			glossaryPop.addEventListener('keydown', function (e) {
				if (e.key === 'Escape') { e.stopPropagation(); closeGlossaryPop(true); }
			});
			glossaryPop.addEventListener('focusout', function (e) {
				if (e.relatedTarget && !glossaryPop.contains(e.relatedTarget) && e.relatedTarget !== glossaryOpener) closeGlossaryPop(false);
			});
			document.addEventListener('click', function (e) {
				if (glossaryPop.hidden) return;
				if (glossaryPop.contains(e.target) || (e.target.closest && e.target.closest('.glossary-term'))) return;
				closeGlossaryPop(false);
			});
			document.addEventListener('keydown', function (e) {
				if (e.key === 'Escape' && !glossaryPop.hidden) closeGlossaryPop(true);
			});
		}
		closeGlossaryPop(false);
		glossaryPop.innerHTML = '';
		glossaryPop.setAttribute('aria-label', 'Definition of ' + term);
		glossaryPop.appendChild(el('strong', { text: term }));
		glossaryPop.appendChild(el('p', { text: glossary[term] }));
		glossaryPop.appendChild(el('a', { href: 'robotics-glossary.html#' + termSlug(term), text: 'Glossary' }));
		glossaryPop.hidden = false;
		var r = opener.getBoundingClientRect();
		var w = Math.min(320, document.documentElement.clientWidth - 16);
		glossaryPop.style.width = w + 'px';
		var left = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - w - 8));
		var h = glossaryPop.offsetHeight;
		var top = r.bottom + 6;
		if (top + h > window.innerHeight - 8 && r.top - 6 - h > 8) top = r.top - 6 - h;
		glossaryPop.style.left = (left + window.pageXOffset) + 'px';
		glossaryPop.style.top = (top + window.pageYOffset) + 'px';
		glossaryOpener = opener;
		opener.setAttribute('aria-expanded', 'true');
		glossaryPop.focus();
	}

	function glossaryPopups(body, lesson) {
		if (!body.closest || !Element.prototype.closest) return;
		var refsHeading = null;
		Array.prototype.forEach.call(body.querySelectorAll('h2'), function (h) {
			if (!refsHeading && /References\s*$/.test(h.textContent)) refsHeading = h;
		});
		var terms = (lesson.keyTerms || []).filter(function (t) { return glossary[t]; })
			.sort(function (a, b) { return b.length - a.length; }); // longest first, so "force sensor" beats "sensor"
		terms.forEach(function (term) {
			// The whole term first, then the part before a bracket ("blending (zone)" -> "blending") and each
			// side of a slash ("elbow-up / elbow-down"); prose before inline code, so API names that appear
			// only as code (pose_trans, rclpy) still get their popup without moving any existing one.
			var variants = [term];
			if (term.indexOf(' (') > 0) variants.push(term.slice(0, term.indexOf(' (')));
			if (term.indexOf(' / ') > 0) variants = variants.concat(term.split(' / '));
			var res = variants.filter(function (v, i) { return i === 0 || v.length >= 3; }).map(function (v) { // drop only short split-off parts
				var pattern = escapeRegExp(v).replace(/['\u2019]/g, "['\\u2019]").replace(/[ -]/g, '[\\s\\u2010\\u2011-]'); // end effector = end-effector
				return new RegExp('(^|[^A-Za-z0-9])(' + pattern + '(?:e?s)?)(?![A-Za-z0-9])', 'i');  // whole word, plural allowed
			});
			var hit = null;
			[false, true].some(function (inCode) {
				var nodes = glossaryTextNodes(body, refsHeading, inCode);
				return res.some(function (re) {
					for (var i = 0; i < nodes.length; i++) {
						var mm = re.exec(nodes[i].nodeValue);
						if (mm) { hit = { node: nodes[i], m: mm }; return true; }
					}
					return false;
				});
			});
			if (hit) {
				var m = hit.m, node = hit.node, start = m.index + m[1].length;
				var tail = node.splitText(start);
				tail.splitText(m[2].length);
				var span = el('span', {
					'class': 'glossary-term', role: 'button', tabindex: '0', 'aria-expanded': 'false',
					'aria-haspopup': 'dialog', 'data-term': term, title: 'Definition'
				});
				span.appendChild(document.createTextNode(tail.nodeValue));
				tail.parentNode.replaceChild(span, tail);
				span.addEventListener('click', function (e) {
					var t = e.currentTarget;
					if (glossaryOpener === t) closeGlossaryPop(false); else openGlossaryPop(t);
				});
				span.addEventListener('keydown', function (e) {
					if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); }
				});
			}
		});
	}

	// Wikipedia-style "^" after each reference: one link back to every place the reference is cited.
	function addCitationBacklinks(body) {
		var uses = {};
		Array.prototype.forEach.call(body.querySelectorAll('sup > a[href^="#ref-"]'), function (a) {
			var n = a.getAttribute('href').slice(5), sup = a.parentNode;
			(uses[n] = uses[n] || []).push(sup);
			if (!sup.id) sup.id = 'cite-' + n + '-' + uses[n].length;
		});
		Object.keys(uses).forEach(function (n) {
			var li = document.getElementById('ref-' + n);
			if (!li || li.querySelector('.ref-backlinks')) return;
			var wrap = el('span', { 'class': 'ref-backlinks' });
			uses[n].forEach(function (sup, k) {
				wrap.appendChild(el('a', {
					href: '#' + sup.id,
					// The label starts with the visible number so speech-input users can say what they see (WCAG 2.5.3).
					'aria-label': (uses[n].length > 1 ? (k + 1) + ' of ' + uses[n].length + ': back' : 'Back') + ' to where reference ' + n + ' is cited',
					title: 'Back to the text',
					html: uses[n].length > 1 ? '&uarr;' + (k + 1) : '&uarr;'
				}));
			});
			li.appendChild(wrap);
		});
	}

	// The id a clicked link goes to when it points into this very page: "#section-3", or "robotics-1-3.html#section-3" from the search.
	function idHere(e) {
		var a = e.target.closest && e.target.closest('a[href*="#"]');
		if (!a || a.pathname !== location.pathname || a.search !== location.search || a.target === '_blank') return '';
		try { return decodeURIComponent(a.hash.slice(1)); } catch (err) { return ''; /* a malformed link */ }
	}
	// After a filter has brought most of the page back: Safari gives up its smooth scroll then, and first needs to draw the longer page.
	function goStraightTo(node) {
		requestAnimationFrame(function () { requestAnimationFrame(function () { node.scrollIntoView({ block: 'start', behavior: 'instant' }); }); });
	}
	function hashId() {
		try { return location.hash.length > 1 ? decodeURIComponent(location.hash.slice(1)) : ''; } catch (e) { return ''; }
	}

	// The reference list starts folded behind one bar (Gerald, 2026-12-02: "easier on the eyes"). A link into the list,
	// a page opened at #ref-N and printing all open it first, so nothing that points into it breaks. Without JS it stays open.
	function foldReferences(body) {
		var first = body.querySelector('li[id^="ref-"]');
		var list = first && first.parentNode;
		if (!list || list.tagName !== 'OL' || list.closest('details')) return;
		var n = list.querySelectorAll(':scope > li[id^="ref-"]').length;
		var fold = el('details', { 'class': 'ref-fold' });
		var summary = el('summary', {});
		function label() { summary.textContent = fold.open ? 'Hide the references' : 'Show all ' + n + ' references'; }
		list.parentNode.insertBefore(fold, list);
		fold.appendChild(summary);
		fold.appendChild(list);
		label();
		fold.addEventListener('toggle', label);
		function openFor(id) {
			var t = id ? document.getElementById(id) : null;
			if (!t || !fold.contains(t) || fold.open) return null;
			fold.open = true;
			return t;
		}
		// Capture phase: the list is open before the browser follows the link.
		document.addEventListener('click', function (e) { openFor(idHere(e)); }, true);
		window.addEventListener('hashchange', function () {
			var t = openFor(hashId());
			if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' });
		});
		openFor(hashId()); // holdPlace keeps the page there
		var wasOpen = false;
		window.addEventListener('beforeprint', function () { wasOpen = fold.open; fold.open = true; });
		window.addEventListener('afterprint', function () { fold.open = wasOpen; });
	}

	// Pointing at a [N] (or tabbing to it) shows that reference in a small box, so the reader keeps their place.
	// On touch screens a tap shows the box instead of jumping; the box links on to the list.
	function addReferencePreviews(body) {
		var links = body.querySelectorAll('sup > a[href^="#ref-"]');
		if (!links.length) return;
		var pop = el('div', { 'class': 'ref-pop', role: 'dialog', 'aria-label': 'Reference preview' });
		pop.hidden = true;
		document.body.appendChild(pop);
		var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
		var showTimer = 0, hideTimer = 0, current = null;
		function hide() { clearTimeout(showTimer); pop.hidden = true; current = null; }
		function show(a) {
			var id = a.getAttribute('href').slice(1), li = document.getElementById(id);
			if (!li) return;
			clearTimeout(hideTimer);
			current = a;
			var copy = li.cloneNode(true);
			Array.prototype.forEach.call(copy.querySelectorAll('.ref-backlinks'), function (x) { x.parentNode.removeChild(x); });
			Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
			var text = el('div', {});
			while (copy.firstChild) text.appendChild(copy.firstChild);
			var go = el('a', { 'class': 'ref-pop-go', href: '#' + id, text: 'Go to the reference list' });
			go.addEventListener('click', hide);
			pop.innerHTML = '';
			pop.appendChild(el('span', { 'class': 'ref-pop-n', text: 'Reference ' + id.slice(4) }));
			pop.appendChild(text);
			pop.appendChild(go);
			pop.hidden = false;
			var r = a.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
			var top = r.bottom + 8;
			if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
			pop.style.left = Math.min(Math.max(8, r.left - 20), document.documentElement.clientWidth - w - 8) + 'px';
			pop.style.top = top + 'px';
		}
		Array.prototype.forEach.call(links, function (a) {
			a.addEventListener('mouseenter', function () {
				if (!fine.matches) return;
				clearTimeout(showTimer);
				showTimer = setTimeout(function () { show(a); }, 250);
			});
			// Touch screens send emulated mouse and focus events around a tap; only a real mouse or keyboard closes on leave.
			a.addEventListener('mouseleave', function () { if (!fine.matches) return; clearTimeout(showTimer); hideTimer = setTimeout(hide, 250); });
			a.addEventListener('focus', function () { if (fine.matches) show(a); });
			a.addEventListener('blur', function () {
				if (!fine.matches) return;
				hideTimer = setTimeout(function () { if (!pop.contains(document.activeElement)) hide(); }, 200);
			});
			a.addEventListener('click', function (e) {
				if (fine.matches) { hide(); return; }
				e.preventDefault();
				if (current === a && !pop.hidden) hide(); else show(a);
			});
		});
		pop.addEventListener('mouseenter', function () { clearTimeout(hideTimer); });
		pop.addEventListener('mouseleave', function () { hideTimer = setTimeout(hide, 250); });
		document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) hide(); });
		document.addEventListener('click', function (e) {
			if (pop.hidden || pop.contains(e.target) || (e.target.closest && e.target.closest('sup > a[href^="#ref-"]'))) return;
			hide();
		});
		window.addEventListener('scroll', function () { if (!pop.hidden && fine.matches) hide(); }, { passive: true });
	}

	/* ---------- Lessons: "Check yourself" questions from the chapter quiz ---------- */

	// Goes just before the References heading, so the quiz comes before the source list; without one it stays before the complete panel.
	// The box arrives after the quiz file loads: keep a reader who is at or below the References where they were.
	function placeSelfCheck(body, check, panel) {
		var refs = null;
		Array.prototype.forEach.call(body.querySelectorAll('h2'), function (h) {
			if (!refs && /References\s*$/.test(h.textContent)) refs = h;
		});
		if (!refs) { body.insertBefore(check, panel); return; }
		var before = refs.getBoundingClientRect().top;
		body.insertBefore(check, refs);
		if (before < window.innerHeight) {
			var shift = refs.getBoundingClientRect().top - before;
			if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
		}
		if (window.roboticsTocRefresh) window.roboticsTocRefresh(); // its line in the contents list has a place to go now
	}

	function selfCheck(id) {
		var chapter = chapterOfLesson(id);
		var qs = ((chapter && course.quizzes[chapter.id]) || []).filter(function (q) { return q.lesson === id; });
		if (!qs.length) return null;
		var box = el('section', { 'class': 'article-callout self-check', id: 'check-yourself', 'aria-labelledby': 'check-yourself-title' }, [
			el('h2', { 'class': 'article-callout-header', id: 'check-yourself-title', html: '<i class="fas fa-clipboard-check" aria-hidden="true"></i> Check yourself' }),
			el('p', { html: 'Pick an answer to see if you got it<span class="kbd-hint"> (with a keyboard: the arrow keys, then Enter)</span>. These questions also appear in the Chapter ' + chapter.id + ' quiz.' })
		]);
		qs.forEach(function (q, qi) {
			var name = 'sc' + qi, noted = false;
			var fb = el('div', { 'class': 'quiz-feedback', 'aria-live': 'polite', hidden: '' });
			var fs = el('fieldset', { 'class': 'quiz-question' }, [el('legend', { text: (qi + 1) + '. ' + q.question })]);
			q.choices.forEach(function (c, ci) {
				fs.appendChild(el('label', { 'class': 'quiz-choice', 'for': name + '-' + ci }, [el('input', { type: 'radio', name: name, id: name + '-' + ci, value: String(ci) }), el('span', { text: ' ' + c })]));
			});
			onAnswer(fs, function (input) {
				var right = Number(input.value) === q.answer;
				if (!noted) { noted = true; noteAnswer(q, right); } // the first answer counts, not the second try
				fs.classList.toggle('is-right', right);
				fs.classList.toggle('is-wrong', !right);
				fb.hidden = false;
				fb.replaceChildren(el('strong', { text: right ? 'Correct. ' : 'Not quite. ' }), document.createTextNode(right ? q.explanation : 'Have another look at the lesson and try again.'));
			}, function () { fs.classList.remove('is-right', 'is-wrong'); fb.hidden = true; });
			fs.appendChild(fb);
			box.appendChild(fs);
		});
		return box;
	}

	/* ---------- Search: one engine for the navbar, the drawer and the hub box ----------
	   Lessons (title, key terms, objectives) and glossary terms come from the data every page has. The words of every
	   section come from assets/search-index.json (scripts/search_index.py), fetched when someone first opens a search box. */

	// For the map's filter. Lower case, punctuation to spaces (keeping "." so "4.4" works), so a word matches only at the
	// start of a word: "pid" finds "PID control" but not "rapid". + and # stay, so "C++" is not every word with a c.
	// "ROS 2" and "ros2" find each other.
	function searchNorm(t) { return (' ' + String(t).toLowerCase().replace(/[^a-z0-9.+#]+/g, ' ') + ' ').replace(/ ros ?2(?= )/g, ' ros 2 ros2'); }

	// Words that only hold a question together: "how to install ros" is about "install" and "ros".
	var FILLER = Object.create(null); // no built-in names in it: "constructor" is a word like any other
	('a about after again all also an and any are as at be been both but by can could did do does each else explain for from get give had has have how i if in into is it its ' +
		'just learn like may me mean means might more most much my need no not of off on one only or other our out over own per please same should show so some such tell than that ' +
		'the their them then there these they this those through to too under until up us use used uses using very want was we were what when where which while who why will with within ' +
		'without would you your vs versus between difference differences compare compared meaning definition define whats whos hows wheres whens im ive dont cant doesnt isnt wont please pls').split(' ').forEach(function (w) { FILLER[w] = 1; });
	// What people type for something the lessons call differently.
	var SAME = Object.assign(Object.create(null), { cobot: ['collaborative'], cobots: ['collaborative'], mac: ['macos'], macbook: ['mac', 'macos'], raspi: ['raspberry'], rpi: ['raspberry'], price: ['cost'], prices: ['cost'],
		estop: ['emergency'], axis: ['axes'], axes: ['axis'], job: ['jobs', 'employment'], salary: ['wage', 'wages'], ros2: ['ros'], cpp: ['c++'], error: ['errors', 'troubleshooting'] });
	// The pages that are not lessons: [address, name, words people look for them with]. A name's own words count only together ("open source map").
	var PAGES = [
		['robotics-quiz.html', 'Chapter Quizzes', 'quiz quizzes exam'],
		['robotics-glossary.html', 'Glossary', 'glossary dictionary vocabulary'],
		['robotics-start-here.html', 'Start Here', 'start begin beginner beginners newcomer path'],
		['robotics-how-to-contribute.html', 'How to Contribute to a Robotics Project', 'contribute contributing contribution contributor'],
		['robotics-oss-map.html', 'Robotics Open-Source Map', ''],
		['robotics-teaching.html', 'Using This in a Class', 'teach teacher teaching classroom syllabus'],
		['robotics-method.html', 'How This Course Was Made', ''],
		['robotics.html#first-questions', 'Questions Before You Start', 'certificate prerequisites free']
	];

	// "Install", "installing" and "installation" count as one word, and so do "tune" and "tuning".
	function stem(w) {
		if (w.length < 4 || /[0-9+#]/.test(w)) return w;
		function cut(end, keep) { var s = w.replace(end, ''); if (s.length >= keep) w = s; }
		w = w.replace(/ies$/, 'y').replace(/(ss|x|ch|sh)es$/, '$1').replace(/([^su])s$/, '$1');
		cut(/(ation|ator|ating|ated|ate|ative)$/, 4);
		cut(/(ing|ed|er)$/, 3);
		cut(/ic$/, 4);
		w = w.replace(/([bdfglmnprt])\1$/, '$1');
		cut(/e$/, 3);
		return w;
	}
	function searchWords(t) {
		var all = String(t).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().match(/[a-z0-9+#]+/g) || [];
		return all.filter(function (w) { return w.length > 1 && !/^\d{1,3}$/.test(w); });
	}
	function pairs(t) { return searchWords(t).map(function (w) { return [w, stem(w)]; }); }
	// How well a word [word, stem] fits what was typed: the word itself, another form of it, or the start of it.
	function fit(typed, word) { return word[0] === typed[0] ? 1 : word[1] === typed[1] ? 0.6 : typed[0].length > 1 && word[0].indexOf(typed[0]) === 0 ? 0.3 : 0; }
	function bestFit(forms, words) {
		var best = 0;
		words.forEach(function (w) { forms.forEach(function (f) { var v = fit(f, w) * f[2]; if (v > best) best = v; }); });
		return best;
	}

	var searchData = null; // lessons and terms, ready to compare
	function buildSearchData() {
		if (searchData) return searchData;
		searchData = {
			lessons: allLessons().map(function (l) { return { l: l, title: pairs(l.title), terms: pairs((l.keyTerms || []).join(' ')), goals: pairs((l.objectives || []).join(' ')) }; }),
			terms: Object.keys(glossary).map(function (t) { return { term: t, name: pairs(t), text: pairs(glossary[t]) }; })
		};
		return searchData;
	}

	var sectionIndex = null, indexAsked = false, indexWaiting = [];
	function loadSectionIndex(then) {
		if (sectionIndex || !window.fetch) return;
		if (then && indexWaiting.indexOf(then) === -1) indexWaiting.push(then);
		if (indexAsked) return;
		indexAsked = true;
		// no-cache: the browser asks whether its copy is still current, so the file needs no version in its address
		fetch('assets/search-index.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
			var last = '', sections = [], where = d.where.split('\n'), read = {};
			var words = d.words.split('\n').map(function (line) { last = last.slice(0, parseInt(line.charAt(0), 36)) + line.slice(1); return [last, stem(last)]; });
			Object.keys(d.lessons).forEach(function (id) { d.lessons[id].forEach(function (x) { sections.push({ lesson: id, anchor: x[0], title: x[1], words: pairs(x[1]) }); }); });
			sectionIndex = { sections: sections, words: words, at: function (i) { // [[section, used often], ...]
				if (read[i]) return read[i];
				var n = -1;
				return (read[i] = where[i].split(' ').map(function (g) { var v = parseInt(g, 36); n += v >> 1; return [n, v & 1]; }));
			} };
			indexWaiting.splice(0).forEach(function (fn) { fn(); });
		}).catch(function () { indexAsked = false; indexWaiting.splice(0).forEach(function (fn) { fn(); }); }); // offline, or opened from a folder: lessons and terms still work
	}

	// Letters to change, add, drop or swap to get from a to b, or 9 once it is more than `most`.
	function typoDistance(a, b, most) {
		if (Math.abs(a.length - b.length) > most) return 9;
		var before = [], row = [], next, i, j;
		for (j = 0; j <= b.length; j++) row[j] = j;
		for (i = 1; i <= a.length; i++) {
			next = [i];
			var low = i;
			for (j = 1; j <= b.length; j++) {
				next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
				if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
				if (next[j] < low) low = next[j];
			}
			if (low > most) return 9;
			before = row; row = next;
		}
		return row[b.length];
	}
	function nearestWord(t) {
		var most = t.length > 7 ? 2 : 1, best = null, bestAt = most + 1, uses = 0;
		sectionIndex.words.forEach(function (w, i) {
			var d = typoDistance(t, w[0], most);
			if (d > bestAt || d > most) return;
			var n = sectionIndex.at(i).length;
			if (d < bestAt || n > uses) { best = w[0]; bestAt = d; uses = n; }
		});
		return best;
	}

	// "4.4", "lesson 4.4", "chapter 3", "quiz 3", "chapter 3 quiz": the chapter's page and quiz, and the lessons with that number.
	function byNumber(query, out) {
		var m = query.trim().toLowerCase().match(/^(?:(quiz|test) )?(?:(chapter|ch\.?|unit|module) ?|lesson ?)?(\d{1,2})(?:[.-](\d{0,2}))?(?: (quiz|test))?$/);
		if (!m) return false;
		var ch = m[4] === undefined && getChapter(m[3]), quiz = m[1] || m[5], n = m[3] + '.' + (m[4] || '');
		if (ch && !quiz) out.pages.push([ch.url, 'Chapter', ch.id + ' ' + ch.title]);
		if (ch && (quiz || m[2])) out.pages.push(['robotics-quiz.html?chapter=' + ch.id, 'Quiz', 'Chapter ' + ch.id + ' quiz']);
		if (!quiz) out.lessons = allLessons().filter(function (l) { return l.id.replace('-', '.').indexOf(m[4] === undefined && !m[2] ? m[3] : n) === 0; });
		return true; // also when there is no such lesson: "lesson 12.9" is not about the word "lesson"
	}
	function pagesFor(words) {
		return PAGES.filter(function (p) {
			var known = pairs(p[2]), name = pairs(p[1]).filter(function (w) { return !FILLER[w[0]]; });
			function has(list, t) { return bestFit([[t, stem(t), 1]], list) >= 0.6; }
			return words.every(function (t) { return has(known, t) || has(name, t); }) && (words.some(function (t) { return has(known, t); }) || words.length > 1);
		}).map(function (p) { return [p[0], 'Page', p[1]]; });
	}

	// {pages, lessons, sections, terms, exact, fixed, partial}: best first. pages: [[address, kind, name], ...]. `exact`: the first
	// term is what was typed. `fixed`: the query with its typo corrected. `partial`: nothing has every word.
	function searchCourse(query, corrected) {
		var out = { pages: [], lessons: [], sections: [], terms: [], exact: false, fixed: null, partial: false };
		if (byNumber(query, out)) return out;
		var typed = searchWords(query.replace(/^\s*how (do|does|did) (.*)\bworks?\W*$/i, '$2')), words = typed.filter(function (w) { return !FILLER[w]; }); // "how does lidar work" is about lidar
		if (!words.length) words = typed;
		if (!words.length) return out;
		out.pages = pagesFor(words);
		var data = buildSearchData(), ix = sectionIndex, sections = {}, lost = null, leasts = [];
		var lessons = data.lessons.map(function (d) { return { l: d.l, score: 0, got: 0 }; });
		words.forEach(function (t) {
			var forms = [[t, stem(t), 1]].concat((SAME[t] || []).map(function (s) { return [s, stem(s), 0.7]; }));
			var fitting = [], hits = {}, count = 0;
			if (ix) ix.words.forEach(function (w, i) { var m = bestFit(forms, [w]); if (m) fitting.push([i, m]); });
			// "cost" is a word the lessons use, so it is not the start of "costmap"; "kal" is not, so it may become "Kalman".
			var sure = ix ? fitting.reduce(function (n, x) { return n + (x[1] > 0.3 ? ix.at(x[0]).length : 0); }, 0)
				: data.lessons.filter(function (d) { return bestFit(forms, d.title.concat(d.terms, d.goals)) > 0.3; }).length * 3;
			var least = sure > 2 ? 0.4 : 0.1;
			leasts.push(least);
			function good(words) { var m = bestFit(forms, words); return m >= least ? m : 0; }
			fitting.forEach(function (x) {
				if (x[1] >= least) ix.at(x[0]).forEach(function (p) {
					var v = x[1] * (p[1] ? 1.4 : 1);
					if (!hits[p[0]]) count++;
					if (!(hits[p[0]] >= v)) hits[p[0]] = v;
				});
			});
			var fits = data.lessons.map(function (d) { return Math.max(4 * good(d.title), 2.5 * good(d.terms), good(d.goals)); });
			var rare = ix ? Math.log(1 + ix.sections.length / Math.max(1, count)) : 1; // a word in few sections says more than one in many
			fits.forEach(function (v, i) { if (v) { lessons[i].score += rare * v; lessons[i].got++; } });
			Object.keys(hits).forEach(function (n) {
				var s = sections[n] = sections[n] || { score: 0, got: 0 };
				s.score += rare * hits[n] * (1 + 2 * good(ix.sections[n].words));
				s.got++;
			});
			if (ix && !count && !fits.some(Boolean) && t.length > 3 && !lost && !out.pages.length) lost = t;
		});
		if (lost && !corrected) {
			var near = nearestWord(lost);
			if (near) { out = searchCourse(words.map(function (w) { return w === lost ? near : w; }).join(' '), true); out.fixed = words.map(function (w) { return w === lost ? near : w; }).join(' '); return out; }
		}
		// Results with every word beat results with some of them; among equals the better score wins.
		function best(list, least) {
			var most = Math.max.apply(null, list.map(function (x) { return x.got; }).concat(0));
			list = list.filter(function (x) { return x.got === most && x.score; }).sort(function (a, b) { return b.score - a.score; });
			return { most: most, list: list.filter(function (x) { return x.score >= least * list[0].score; }) };
		}
		var byLesson = {};
		lessons.forEach(function (x) { byLesson[x.l.id] = x; });
		var secs = best(Object.keys(sections).map(function (n) {
			var s = sections[n], sec = ix.sections[n];
			var l = byLesson[sec.lesson], own = l.score;
			if (own && s.got === words.length) l.more = (l.more || 0) + s.score; // a lesson with many sections on it is about it
			return { sec: sec, got: s.got, score: s.score + 0.2 * own };
		}), 0.3);
		lessons.forEach(function (x) { if (x.more) x.score += 0.25 * x.more; });
		var ls = best(lessons, 0.35);
		// A lesson that only matches part of the question stays out when a section answers all of it.
		out.lessons = ls.most >= secs.most || !ix ? ls.list.map(function (x) { return x.l; }) : [];
		out.sections = secs.most >= ls.most ? secs.list.map(function (x) { return x.sec; }) : [];
		out.partial = Math.max(ls.most, secs.most) < words.length && Math.max(ls.most, secs.most) > 0;
		var forms = words.map(function (t) { return [[t, stem(t), 1]]; });
		function every(list, least) { return forms.every(function (f, i) { return bestFit(f, list) >= Math.max(least, leasts[i]); }); }
		var named = data.terms.filter(function (x) { return every(x.name, 0); }).sort(function (a, b) { return a.name.length - b.name.length; });
		out.exact = !!named[0] && named[0].name.length === words.length && every(named[0].name, 0.6);
		// Definitions that only mention the words help when little else was found.
		var told = named.length + out.lessons.length + out.sections.length > 3 ? [] : data.terms.filter(function (x) { return named.indexOf(x) === -1 && every(x.text, 0.6); });
		out.terms = named.concat(told).map(function (x) { return x.term; });
		out.words = words;
		return out;
	}

	function lessonLabel(l) { return l.id.replace('-', '.') + ' ' + l.title; }
	function sectionUrl(s) { return lessonUrl(s.lesson) + '#' + s.anchor; }

	// At most `each` sections of one lesson, so one lesson does not fill the list.
	function spread(sections, each, most) {
		var seen = {};
		return sections.filter(function (s) { seen[s.lesson] = (seen[s.lesson] || 0) + 1; return seen[s.lesson] <= each; }).slice(0, most);
	}

	// The line of a section that has the most of the words, read from the lesson page itself (which also makes the page quick to open).
	var lessonPages = {};
	function sectionLine(s, words) {
		lessonPages[s.lesson] = lessonPages[s.lesson] || fetch(lessonUrl(s.lesson)).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { return new DOMParser().parseFromString(t, 'text/html'); });
		return lessonPages[s.lesson].then(function (doc) {
			var head = doc.getElementById(s.anchor), forms = words.map(function (t) { return [t, stem(t), 1]; }), best = null, most = 0;
			for (var n = head && head.nextElementSibling; n && !n.matches('h2'); n = n.nextElementSibling) {
				if (n.matches('[data-widget], .oss-note, .wp-toc')) continue;
				Array.prototype.forEach.call(n.matches('p, li, pre') ? [n] : n.querySelectorAll('p, li, td, pre, figcaption, summary'), function (b) {
					Array.prototype.forEach.call(b.querySelectorAll('script, .wp-credit'), function (x) { x.remove(); });
					plainSup(b);
					(b.tagName === 'PRE' ? b.textContent.split('\n') : [b.textContent]).forEach(function (line) {
						var text = plainTex(line).replace(/\s+/g, ' ').trim(), w = pairs(text);
						var score = forms.reduce(function (sum, f) { return sum + bestFit([f], w); }, 0) - 0.3 * (text.match(/\(…\)/g) || []).length; // rather a sentence without a formula
						if (score && b.matches('p, li') && text.length > 40) score += 0.25; // a sentence says more than a label or a line of code
						score -= text.length / 4000;
						if (score > most) { most = score; best = text; }
					});
				});
			}
			return best;
		});
	}
	// Reference marks go; "10<sup>-8</sup>" becomes "10^-8" and "K<sub>p</sub>" "K_p", or the number would be another one.
	function plainSup(node) {
		Array.prototype.forEach.call(node.querySelectorAll('sup, sub'), function (x) {
			var t = x.textContent.replace(/\u2212/g, '-').trim();
			if (x.querySelector('a[href^="#ref-"]')) x.remove(); else x.replaceWith((x.tagName === 'SUP' ? '^' : '_') + (/\s/.test(t) ? '(' + t + ')' : t));
		});
	}
	// A page that has not run still has its formulas as TeX: a short one becomes "K_p = 0.6", a long one "(…)".
	var TEX = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', eta: 'η', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ', omega: 'ω', Omega: 'Ω',
		cdot: '·', times: '×', approx: '≈', le: '≤', leq: '≤', ge: '≥', geq: '≥', neq: '≠', pm: '±', circ: '°', to: '→', rightarrow: '→', infty: '∞', quad: ' ', left: '', right: '' };
	function plainTex(text) {
		return text.replace(/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g, function (m, a, b) {
			var f = (a || b || '').replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^{}]*)\}/g, '$1').replace(/\\([a-zA-Z]+) ?/g, function (w, n) { return Object.prototype.hasOwnProperty.call(TEX, n) ? TEX[n] : w; })
				.replace(/\\[,;! ]/g, ' ').replace(/\^°/g, '°').replace(/([_^])\{([^{}\s]{1,12})\}/g, '$1$2').trim();
			return /[\\{}]/.test(f) || f.length > 45 ? '(…)' : f;
		});
	}
	// Fills `box` with that line, cut to about 110 letters from just before the first word that matches (a phone shows some 60 of them), the words in bold.
	function showLine(box, text, words) {
		var forms = words.map(function (t) { return [t, stem(t), 1]; });
		var parts = text.split(/([A-Za-z0-9À-ɏ+#]+)/), first = -1, at = 0;
		parts.forEach(function (p) { if (first < 0 && pairs(p).some(function (w) { return bestFit(forms, [w]) >= 0.3; })) first = at; at += p.length; });
		var from = first > 28 ? text.indexOf(' ', first - 24) + 1 : 0, to = text.length > from + 115 ? text.lastIndexOf(' ', from + 110) : text.length;
		box.textContent = from ? '… ' : '';
		text.slice(from, to).split(/([A-Za-z0-9À-ɏ+#]+)/).forEach(function (p) {
			var hit = pairs(p).some(function (w) { return bestFit(forms, [w]) >= 0.3; });
			box.appendChild(hit ? el('mark', { text: p }) : document.createTextNode(p));
		});
		if (to < text.length) box.appendChild(document.createTextNode(' …'));
	}
	function slowOrSaving() { var c = navigator.connection; return !!c && (c.saveData || /2g/.test(c.effectiveType || '')); }
	function fillLines(rows, words, still) { // rows: [[section, element], ...]; `still` says whether the list is still the one on screen
		if (!window.fetch || !window.DOMParser || slowOrSaving()) return;
		setTimeout(function () {
			if (!still()) return;
			rows.forEach(function (r) { sectionLine(r[0], words).then(function (t) { if (t && still()) showLine(r[1], t, words); }).catch(function () { /* the lesson's name stays */ }); });
		}, 200);
	}

	function searchNote(hits) { return hits.fixed ? 'Showing results for \u201c' + hits.fixed + '\u201d.' : hits.partial && sectionIndex ? 'No lesson has all of these words. The closest:' : ''; }

	// Hub box ("Find a lesson"): lessons, then sections, matched like the navbar search.
	function initSearch() {
		var input = document.getElementById('lesson-search'), results = document.querySelector('.lesson-search-results');
		if (!input || !results) return;
		var turn = 0;
		function render() {
			var now = ++turn, rows = [];
			results.innerHTML = '';
			if (!input.value.trim()) return;
			var hits = searchCourse(input.value);
			var note = searchNote(hits);
			if (note) results.appendChild(el('li', { 'class': 'lesson-search-note', text: note }));
			hits.pages.forEach(function (p) { results.appendChild(el('li', {}, [el('a', { href: p[0], text: (p[1] === 'Chapter' ? 'Chapter ' : '') + p[2] })])); });
			hits.lessons.slice(0, hits.pages.length ? 12 : 6).forEach(function (l) { results.appendChild(el('li', {}, [el('a', { href: lessonUrl(l.id), text: lessonLabel(l) })])); });
			spread(hits.sections, 2, 8).forEach(function (s) {
				var line = el('span', { 'class': 'lesson-search-text', text: lessonLabel(getLesson(s.lesson)) });
				results.appendChild(el('li', {}, [el('a', { href: sectionUrl(s), text: s.lesson.replace('-', '.') + ' · ' + s.title }), line]));
				rows.push([s, line]);
			});
			if (!results.children.length) results.appendChild(el('li', { 'class': 'lesson-search-note', text: indexAsked && !sectionIndex ? 'Searching the lessons…' : 'Nothing matches. Try another word, or the glossary.' }));
			fillLines(rows, hits.words, function () { return now === turn; });
		}
		input.addEventListener('focus', function () { loadSectionIndex(render); });
		input.addEventListener('input', function () { loadSectionIndex(render); render(); });
		input.addEventListener('keydown', function (e) { // Enter opens the first one, as in the search at the top
			var first = e.key === 'Enter' && results.querySelector('a');
			if (first) { e.preventDefault(); location.href = first.getAttribute('href'); }
		});
	}

	/* ---------- Navbar and drawer search (markup generated by scripts/site_sync.py) ---------- */

	function initNavSearch() {
		var boxes = document.querySelectorAll('.nav-search');
		if (!boxes.length) return;
		var lastFocus = null;

		Array.prototype.forEach.call(boxes, function (box) {
			var input = box.querySelector('.nav-search-input');
			var list = box.querySelector('.nav-search-results');
			var status = box.querySelector('.nav-search-status');
			if (!input || !list) return;
			var options = [], active = -1, uid = input.id.replace('-input', '');
			box.hidden = false;

			function setActive(i) {
				if (options[active]) options[active].classList.remove('is-active');
				active = i;
				if (options[i]) {
					options[i].classList.add('is-active');
					input.setAttribute('aria-activedescendant', options[i].id);
					if (options[i].scrollIntoView && !list.hidden) options[i].scrollIntoView({ block: 'nearest' });
				} else {
					input.removeAttribute('aria-activedescendant');
				}
			}

			function close() {
				list.hidden = true;
				input.setAttribute('aria-expanded', 'false');
				setActive(-1);
			}

			function option(href, kind, label, line) {
				var a = el('a', { href: href, role: 'option', id: uid + '-opt-' + options.length, tabindex: '-1', 'aria-selected': 'false' }, [
					el('span', { 'class': 'nav-search-kind', text: kind }),
					el('span', { 'class': 'nav-search-label', text: label })
				]);
				if (line) a.lastChild.appendChild(line);
				options.push(a);
				a.insertBefore(document.createTextNode(' '), a.lastChild);
				list.appendChild(el('li', { role: 'presentation' }, [a]));
			}

			var turn = 0;
			function render() {
				var q = input.value.trim(), now = ++turn, rows = [];
				var kept = options[active] && options[active].getAttribute('href'); // sections arrive a moment later: keep the choice
				list.innerHTML = '';
				options = [];
				active = -1;
				input.removeAttribute('aria-activedescendant');
				if (!q) { close(); status.textContent = ''; return; }
				var hits = searchCourse(q);
				function terms(from, to) { hits.terms.slice(from, to).forEach(function (t) { option('robotics-glossary.html#' + termSlug(t), 'Glossary', t); }); }
				var note = searchNote(hits);
				if (note) list.appendChild(el('li', { role: 'presentation', 'class': 'nav-search-empty', text: note }));
				hits.pages.forEach(function (p) { option(p[0], p[1], p[2]); });
				if (hits.exact) terms(0, 1); // the word itself was typed, so its meaning comes first
				hits.lessons.slice(0, hits.pages.length ? 12 : 4).forEach(function (l) { option(lessonUrl(l.id), 'Lesson', lessonLabel(l)); });
				spread(hits.sections, 2, 5).forEach(function (s) {
					var line = el('span', { 'class': 'nav-search-text', text: lessonLabel(getLesson(s.lesson)) });
					option(sectionUrl(s), 'In ' + s.lesson.replace('-', '.'), s.title, line);
					rows.push([s, line]);
				});
				terms(hits.exact ? 1 : 0, 3);
				var waiting = indexAsked && !sectionIndex;
				if (!options.length) {
					list.appendChild(el('li', { role: 'presentation', 'class': 'nav-search-empty', text: waiting ? 'Searching the lessons\u2026' : 'Nothing matches. Try another word.' }));
					status.textContent = waiting ? '' : 'No results';
				} else {
					options.forEach(function (a, i) { if (a.getAttribute('href') === kept) setActive(i); });
					status.textContent = (note ? note + ' ' : '') + options.length + (options.length === 1 ? ' result' : ' results') + '. Use the up and down arrow keys, then Enter.';
				}
				fillLines(rows, hits.words, function () { return now === turn && !list.hidden; });
				list.hidden = false;
				input.setAttribute('aria-expanded', 'true');
			}

			function sectionsCame() { if (input.value.trim() && !list.hidden) render(); }
			input.addEventListener('input', function () { loadSectionIndex(sectionsCame); render(); });
			input.addEventListener('focus', function () { loadSectionIndex(sectionsCame); if (input.value.trim() && list.hidden) render(); });
			input.addEventListener('keydown', function (e) {
				if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
					if (list.hidden) render();
					if (!options.length) return;
					e.preventDefault();
					var n = options.length;
					setActive(e.key === 'ArrowDown' ? (active + 1) % n : (active - 1 + n) % n);
				} else if (e.key === 'Enter') {
					var pick = options[active] || options[0];
					if (pick && !list.hidden) { e.preventDefault(); window.location.href = pick.getAttribute('href'); }
				} else if (e.key === 'Escape') {
					e.preventDefault();
					close();
					// Back to the control the "/" shortcut came from; otherwise stay in the box, so focus is never dropped.
					if (lastFocus && document.contains(lastFocus) && lastFocus !== input) lastFocus.focus();
					lastFocus = null;
				}
			});
			// Keep focus in the input when a result is pressed; the link still opens on click.
			list.addEventListener('mousedown', function (e) { e.preventDefault(); });
			box.addEventListener('focusout', function (e) {
				if (!e.relatedTarget || !box.contains(e.relatedTarget)) close();
			});
			document.addEventListener('click', function (e) { if (!box.contains(e.target)) close(); });
			box._searchInput = input;
		});

		// "/" focuses the search (the drawer's, when the navbar row is replaced by the drawer button).
		document.addEventListener('keydown', function (e) {
			if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
			var t = e.target, tag = t && t.tagName;
			if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
			var target = null;
			Array.prototype.forEach.call(boxes, function (box) {
				if (!target && box._searchInput && !box.classList.contains('nav-search-drawer') && box.offsetParent !== null) target = box._searchInput;
			});
			if (!target) {
				var toggle = document.getElementById('thesis-mobile-btn');
				if (toggle && toggle.offsetParent !== null) {
					Array.prototype.forEach.call(boxes, function (box) {
						if (box.classList.contains('nav-search-drawer')) target = box._searchInput;
					});
					if (window.roboticsOpenDrawer) window.roboticsOpenDrawer(target);
				}
			}
			if (!target) return;
			e.preventDefault();
			lastFocus = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
			target.focus();
			target.select();
		});
	}

	/* ---------- Hub, chapter pages, Start Here and the list of quizzes: progress marks ---------- */

	/* For the Back button a browser shows a page as it was, without loading it again. So what these pages draw from the reader's
	   progress (check marks, numbers, the Continue button, the infobox) is drawn by functions that can run again, and they do when
	   the progress has changed since. Nothing else changes: the chapter that is open, the words in the search box, the keyboard's
	   place. Loading the page again would lose those, and without a connection the page itself. */
	var drawings = [], drawnFrom;
	function savedProgress() { try { return localStorage.getItem(STORAGE_KEY) + localStorage.getItem(REVIEW_KEY); } catch (e) { return null; } }
	function draw(part) { drawings.push(part); part(); drawnFrom = savedProgress(); }
	window.addEventListener('pageshow', function (e) {
		if (!e.persisted || !drawings.length || savedProgress() === drawnFrom) return;
		var place = reading();
		drawings.forEach(function (part) { part(); });
		if (place) putBack(place); // Safari does not keep the place when something above it changes its height
		drawnFrom = savedProgress();
	});
	// The infobox of a page, with the numbers of now. The box itself stays, and with it where it is and whether it is open.
	function drawInfoboxAgain(build) {
		drawings.push(function () {
			var box = document.getElementById('lesson-infobox'), now = build(), at = Array.prototype.indexOf.call(box.querySelectorAll('a, button'), document.activeElement);
			box.querySelector('.lay-sum-meta').textContent = now.querySelector('.lay-sum-meta').textContent;
			box.replaceChild(now.lastChild, box.lastChild);
			if (at >= 0) (box.querySelectorAll('a, button')[at] || box.firstChild).focus({ preventScroll: true });
		});
	}

	function markLessonLinks() {
		var p = loadProgress();
		var links = document.querySelectorAll('main a[href^="robotics-"]');
		Array.prototype.forEach.call(links, function (a) {
			if (a.closest('.article-footer-nav, .hub-tracks, .lay-infobox, .thesis-masthead-actions, .hub-review, .lesson-search-results')) return; // these say it themselves
			var m = (a.getAttribute('href') || '').match(/^robotics-(\d+-\d+)\.html$/), done = !!m && !!p.completed[m[1]], old = a.querySelector('.lesson-done-mark');
			a.classList.toggle('is-complete', done);
			if (old && !done) old.remove();
			if (old || !done) return;
			var mark = el('span', { 'class': 'lesson-done-mark', title: 'Completed' }, [
				el('i', { 'class': 'fas fa-check', 'aria-hidden': 'true' }),
				el('span', { 'class': 'sr-only', text: ' (completed)' })
			]);
			var title = a.querySelector('.hltv-row-title') || a.querySelector('strong') || a;
			title.appendChild(mark);
		});
	}

	function quizScoreText(chId) {
		var q = loadProgress().quizzes[chId];
		return q ? ' · quiz best ' + q.best + '/' + q.total : '';
	}

	function initHub() {
		draw(markLessonLinks);
		initSearch();
		// With progress, the one primary button becomes "Continue: <next lesson>"
		// (or a pointer to the capstones once every lesson is done).
		var start = document.querySelector('.thesis-masthead-actions .btn-read-case'); // "Start here", for a new visitor
		var meta = start && start.parentNode.querySelector('.hub-resume-meta'), startCards = document.querySelector('.hub-start');
		var forNew = start && { href: start.getAttribute('href'), html: start.innerHTML, meta: meta && meta.textContent };
		draw(function () {
			var started = Object.keys(loadProgress().completed).length > 0, next = nextLesson();
			document.body.classList.toggle('hub-started', started); // the page's inline script did this already, unless storage changed since
			// The three cards are for first-time visitors, like "Start here" above them; a returning reader gets the Continue button and a line of tracks (CSS, .hub-started).
			if (startCards) startCards.hidden = started;
			if (!start) return;
			start.classList.toggle('course-resume', started);
			if (!started) {
				start.setAttribute('href', forNew.href);
				start.innerHTML = forNew.html;
				if (meta) meta.textContent = forNew.meta;
			} else if (next) {
				start.setAttribute('href', lessonUrl(next.id));
				start.innerHTML = '<i class="fas fa-forward" aria-hidden="true"></i> ';
				start.appendChild(document.createTextNode('Continue: ' + next.id.replace('-', '.') + ' ' + next.title));
				// Where that lesson sits, under the button: "Chapter 1 · 13 min · lesson 4 of 7".
				var nch = chapterOfLesson(next.id);
				if (nch) {
					var pos = nch.lessons.map(function (l) { return l.id; }).indexOf(next.id) + 1;
					if (meta) meta.textContent = 'Chapter ' + nch.id + (next.minutes ? ' \u00b7 ' + next.minutes + ' min' : '') + ' \u00b7 lesson ' + pos + ' of ' + nch.lessons.length;
				}
			} else {
				start.setAttribute('href', 'robotics-capstone.html');
				start.innerHTML = '<i class="fas fa-flag-checkered" aria-hidden="true"></i> ';
				start.appendChild(document.createTextNode('All lessons complete: try a capstone project'));
				if (meta) meta.textContent = '\u00a0'; // that line was about "Start here"
			}
		});

		initReview();
		function received() { if (/^#p=/.test(location.hash)) withExtras(function (x) { if (x) x.receiveProgress(); }); }
		received();
		window.addEventListener('hashchange', received); // the link pasted into a tab that shows this page already

		// Only the chapter in progress starts open (Chapter 1 for a new visitor), unless the link points into another one.
		var upNext = nextLesson();
		var openCh = upNext ? chapterOfLesson(upNext.id) : null;
		var hashEl = null;
		try { hashEl = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (e) { hashEl = null; }
		course.chapters.forEach(function (ch) {
			var header = document.getElementById('chapter-' + ch.id + '-header');
			var kicker = header && header.querySelector('.hltv-chapter-kicker');
			if (!kicker) return;
			var pill = kicker.appendChild(el('span', { 'class': 'chapter-progress-pill' }));
			draw(function () { var cp = chapterProgress(ch); pill.textContent = (cp.done ? cp.done + ' of ' + cp.total + ' done' : cp.total + ' lessons') + quizScoreText(ch.id); });
			var block = header.closest('.hltv-chapter-block');
			if (!block || ch === openCh || (hashEl && block.contains(hashEl))) return;
			block.classList.add('is-collapsed');
			header.setAttribute('aria-expanded', 'false');
		});
		openSectionOf = function (node) {
			var block = node.closest('.hltv-chapter-block.is-collapsed');
			if (!block) return;
			block.classList.remove('is-collapsed');
			block.querySelector('[aria-expanded]').setAttribute('aria-expanded', 'true');
		};
		if (holding) holding();
	}

	// The daily review box (in the page, shown to returning readers by the CSS): what is due, and the button that starts it.
	function initReview() {
		var box = document.querySelector('.hub-review'), start = box && box.querySelector('.hub-review-start'), text = box && box.querySelector('.hub-review-text');
		if (!start) return;
		var says = text.textContent, begin = start.textContent;
		draw(function () {
			var r = loadReview(), day = today(), done = r.done || [], lessons = Object.keys(loadProgress().completed).length, body = box.querySelector('.hub-review-body');
			if (!body.hidden) { // a round is running, or its result shows. If it asked for another lesson and one was finished since, offer the new cards
				if (start.hidden && start.parentNode === body && done[2] !== lessons) { start.hidden = false; body.lastChild.remove(); }
				return;
			}
			var days = Object.keys(r.q).map(function (k) { return r.q[k][2]; }).concat(Object.keys(r.t).map(function (t) { return r.t[t][1]; }));
			var due = days.filter(function (d) { return d <= day; }).length;
			document.body.classList.toggle('hub-has-cards', !!days.length); // someone who only takes quizzes has cards too
			text.textContent = says; start.textContent = begin; start.hidden = false;
			if (due) text.textContent = due === 1 ? 'One card is due.' : due + ' cards are due. The ones you missed come first.';
			else if (!lessons || (done[1] > day && done[2] === lessons)) { text.textContent = nextCards(lessons ? done[1] : Math.min.apply(null, days)); start.hidden = true; }
			else if (done[0] === day) start.textContent = 'More cards';
		});
		start.addEventListener('click', function () {
			start.disabled = true;
			withExtras(function (x) { start.disabled = false; if (x) x.review(box); else text.textContent = 'The review could not be loaded. Check your connection and try again.'; });
		});
	}

	/* ---------- Lesson and chapter pages: reading time on the Next card, and a bottom bar on small screens ---------- */

	function nextCard() {
		var cards = document.querySelectorAll('.article-footer-nav a.article-nav-card');
		return cards.length ? cards[cards.length - 1] : null;
	}

	/* Start Here: a reader who opens a lesson from that page follows the path, so the Next button of the lesson goes to the
	   next stop and Previous to the one before. A line above them says where they are and names the next lesson of the chapter.
	   It holds for this tab, from stop to stop. Coming from a chapter, the course home or a lesson off the path, they read by
	   chapter, and nothing changes. */
	var PATH_KEY = 'robosstics-path';
	function followPath(id) {
		var path = course.startPath || { stops: [] }, at = path.stops.indexOf(id), card = nextCard();
		if (at < 0 || !card) return null;
		try {
			var from = document.referrer && new URL(document.referrer), page = from && from.host === location.host ? from.pathname.replace(/^.*\//, '').replace(/\.html$/, '') : null;
			var lesson = page && (page.match(/^robotics-(\d+-\d+)$/) || [])[1];
			var byChapter = page === '' || page === 'robotics' || (lesson && path.stops.indexOf(lesson) < 0) || course.chapters.some(function (c) { return c.url === page + '.html'; });
			if (page === 'robotics-start-here') sessionStorage.setItem(PATH_KEY, '1');
			else if (byChapter) sessionStorage.removeItem(PATH_KEY);
			if (!sessionStorage.getItem(PATH_KEY)) return null;
		} catch (e) { return null; } // no storage: the lesson keeps its own Next button
		var done = loadProgress().completed, next = path.stops.slice(at + 1).filter(function (s) { return !done[s]; })[0];
		var dir = card.querySelector('.article-nav-dir'), target = card.querySelector('.article-nav-target');
		var href = next ? 'robotics-' + next + '.html' : path.goal[0], same = card.getAttribute('href') === href;
		var line = el('p', { 'class': 'path-here' }, [
			document.createTextNode('Stop ' + (at + 1) + ' of ' + (path.stops.length + 1) + ' on the path from '),
			el('a', { href: 'robotics-start-here.html', text: 'Start Here' }), document.createTextNode('.')
		]);
		if (!same && target) {
			line.appendChild(document.createTextNode(' To read on in this chapter instead: '));
			var own = el('a', { href: card.getAttribute('href'), text: target.textContent.trim() });
			own.addEventListener('click', function () { try { sessionStorage.removeItem(PATH_KEY); } catch (e) { /* nothing was kept */ } });
			line.appendChild(own);
			line.appendChild(document.createTextNode('.'));
		}
		// Back at this stop after a detour by chapter: its buttons still say "stop", so the next lesson is on the path again
		window.addEventListener('pageshow', function (e) { if (e.persisted) try { sessionStorage.setItem(PATH_KEY, '1'); } catch (x) { /* storage blocked */ } });
		var back = document.querySelector('.article-footer-nav a.article-nav-card'), before = path.stops[at - 1];
		if (back && back !== card) { // Previous goes the same way back; the chapter's own one stays in the infobox
			back.setAttribute('href', before ? 'robotics-' + before + '.html' : 'robotics-start-here.html');
			back.querySelector('.article-nav-dir').textContent = '\u2190 Previous' + (before ? ' stop' : '');
			back.querySelector('.article-nav-target').textContent = before ? before.replace('-', '.') + ' ' + getLesson(before).title : 'Start Here';
		}
		card.setAttribute('href', href);
		if (dir) dir.textContent = 'Next stop \u2192';
		if (target) target.textContent = next ? next.replace('-', '.') + ' ' + getLesson(next).title : path.goal[1];
		return line;
	}

	function addNextReadingTime() {
		var card = nextCard();
		var m = card && (card.getAttribute('href') || '').match(/^robotics-(\d+-\d+)\.html$/);
		var lesson = m && getLesson(m[1]);
		var dir = card && card.querySelector('.article-nav-dir');
		if (lesson && lesson.minutes && dir && !dir.querySelector('.article-nav-time')) {
			dir.appendChild(el('span', { 'class': 'article-nav-time', text: ' \u00b7 ' + lesson.minutes + ' min' }));
		}
	}

	function addReadingProgress(body) {
		if (document.querySelector('.lesson-read-progress')) return;
		var bar = el('div', { 'class': 'lesson-read-progress', 'aria-hidden': 'true' }, [
			el('span', { 'class': 'lesson-read-progress-fill' })
		]);
		var fill = bar.firstChild;
		document.body.appendChild(bar);
		var ticking = false;
		function update() {
			ticking = false;
			var r = body.getBoundingClientRect();
			var total = Math.max(1, body.offsetHeight - window.innerHeight * 0.65);
			var pct = Math.max(0, Math.min(1, (-r.top + window.innerHeight * 0.15) / total));
			fill.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
		}
		window.addEventListener('scroll', function () {
			if (!ticking) { ticking = true; requestAnimationFrame(update); }
		}, { passive: true });
		update();
	}

	// Below 1200px there is no side contents panel: a fixed bar gives the chapter, the contents list, search and the next page.
	function addLessonBottomBar(chapter) {
		if (document.querySelector('.lesson-bottom-bar')) return;
		var card = nextCard();
		var bar = el('nav', { 'class': 'lesson-bottom-bar', 'aria-label': 'Lesson shortcuts' }, [
			// Name starts with the visible "Ch. N" (WCAG 2.5.3, label in name); "overview" is for screen readers only
			el('a', { href: chapter.url, 'class': 'lesson-bottom-link', html: '<span aria-hidden="true">&larr;</span> Ch. ' + chapter.id + '<span class="sr-only"> overview</span>' })
		]);
		// The contents list is built by robotics.js after this runs, so link to it and fall back to the top of the page.
		var toc = el('a', { href: '#contents', 'class': 'lesson-bottom-link', text: 'Contents' });
		toc.addEventListener('click', function (e) {
			var list = document.getElementById('contents');
			e.preventDefault();
			if (openLessonToc && openLessonToc(toc)) { e.stopPropagation(); return; }
			if (!list) { window.scrollTo(0, 0); return; }
			list.scrollIntoView({ block: 'start' });
			list.setAttribute('tabindex', '-1');
			list.focus({ preventScroll: true });
		});
		bar.appendChild(toc);
		var searchBtn = el('button', {
			type: 'button',
			'class': 'lesson-bottom-search',
			'aria-label': 'Search course',
			title: 'Search lessons and glossary',
			html: '<i class="fas fa-search" aria-hidden="true"></i>'
		});
		searchBtn.addEventListener('click', function () {
			var inp = document.querySelector('.nav-search-drawer input[type="search"]');
			if (inp && window.roboticsOpenDrawer) { window.roboticsOpenDrawer(inp); inp.select(); }
		});
		bar.appendChild(searchBtn);
		if (card) {
			var target = card.querySelector('.article-nav-target');
			var label = (target ? target.textContent : card.textContent).replace(/\s+/g, ' ').trim();
			// On narrow phones only "Next: 6.5" or "Next: Ch. 7" shows (CSS); the title stays in the link's name for screen readers.
			var num = label.match(/^(\d+\.\d+|Chapter \d+|Course home)([\s:].*)?$/i);
			var nextLabel = el('span', { 'class': 'lesson-bottom-next-label', text: num && /^course/i.test(num[1]) ? num[1] : 'Next: ' + (num ? num[1].replace('Chapter', 'Ch.') : label) }, num && num[2] ? [el('span', { 'class': 'lesson-bottom-next-title', text: num[2] })] : []);
			var next = el('a', { href: card.getAttribute('href'), 'class': 'lesson-bottom-next' }, [
				nextLabel,
				el('span', { 'aria-hidden': 'true', text: ' \u2192' })
			]);
			bar.appendChild(next);
		}
		document.body.appendChild(bar);
		document.body.classList.add('has-bottom-bar');
	}

	function initChapter(chId) {
		draw(markLessonLinks);
		addNextReadingTime();
		var ch = getChapter(chId);
		var cbody = document.querySelector('.robotics-article-body');
		if (ch && cbody) {
			var mins = ch.lessons.reduce(function (sum, l) { return sum + (l.minutes || 0); }, 0);
			var items = [];
			if (mins) items.push(el('li', { text: 'Time: about ' + mins + ' minutes of reading, plus the Try it activities and the quiz.' }));
			if (ch.prerequisites) items.push(el('li', { text: 'Before you start: ' + ch.prerequisites }));
			if (ch.handsOn) items.push(el('li', { text: 'Hands-on: ' + ch.handsOn }));
			if (items.length && !document.body.classList.contains('lesson-layout')) { // with the layout, the infobox has these
				cbody.insertBefore(el('div', { 'class': 'article-callout', role: 'note' }, [
					el('div', { 'class': 'article-callout-header', html: '<i class="fas fa-route" aria-hidden="true"></i> Plan for this chapter' }),
					el('ul', {}, items)
				]), cbody.firstChild);
			}
		}
		if (ch && cbody) whenContentsReady(function () { chapterLayout(ch, cbody); });
		else noLayout();
		var meta = document.querySelector('.robotics-article-meta-bar');
		if (!ch || !meta) return;
		var pill = meta.appendChild(el('span', { 'class': 'article-meta-item chapter-progress-pill' }));
		draw(function () { var cp = chapterProgress(ch); pill.textContent = cp.done + ' of ' + cp.total + ' lessons complete' + quizScoreText(ch.id); });
	}

	/* ---------- Quiz page ---------- */

	// Compare lesson ids like "6-2" and "6-10" by number, so 6.10 comes after 6.9
	function lessonOrder(a, b) {
		var x = a.split('-').map(Number), y = b.split('-').map(Number);
		return x[0] - y[0] || x[1] - y[1];
	}

	function initQuiz(done) {
		var root = document.getElementById('rise-quiz');
		if (!root) { done(); return; }
		var ch = getChapter(new URLSearchParams(location.search).get('chapter'));
		if (!ch) { renderQuiz(root, null); done(); return; }
		loadQuiz(ch.id, function (ok) {
			if (ok) renderQuiz(root, ch);
			else {
				var picker = document.getElementById('quiz-chapter-picker');
				document.body.classList.remove('quiz-open');
				if (picker) picker.hidden = false;
				root.replaceChildren(el('p', { 'class': 'quiz-load-error', role: 'alert', text: 'The quiz questions for Chapter ' + ch.id + ' could not be loaded. Check your connection, reload the page, or pick a chapter below.' }));
			}
			done();
		});
	}

	// The list of quizzes: how you did. The last card on the page would link to this same list, so here it goes to the glossary.
	function quizIndex(picker) {
		var p = loadProgress().quizzes;
		Array.prototype.forEach.call(picker.querySelectorAll('.quiz-chapter-list a'), function (a) {
			var q = p[new URLSearchParams(a.search).get('chapter')], score = a.parentNode.querySelector('.quiz-row-score');
			if (!q || !score) return;
			score.textContent = 'Best ' + q.best + '/' + q.total;
			score.classList.add('is-taken');
		});
		var card = document.querySelector('.article-footer-nav a[href="robotics-quiz.html"]');
		if (!card) return;
		card.setAttribute('href', 'robotics-glossary.html');
		card.querySelector('.article-nav-dir').textContent = 'Glossary \u2192';
		card.querySelector('.article-nav-target').textContent = 'Look up a term';
	}

	function renderQuiz(root, ch) {
		var questions = ch && course.quizzes[ch.id] && course.quizzes[ch.id].slice();
		// Ask questions in lesson order, keeping the data file's order within a lesson
		if (questions) questions = questions
			.map(function (q, i) { return { q: q, i: i }; })
			.sort(function (a, b) { return lessonOrder(a.q.lesson, b.q.lesson) || a.i - b.i; })
			.map(function (x) { return x.q; });
		var picker = document.getElementById('quiz-chapter-picker');

		if (!ch || !questions) {
			root.innerHTML = '';
			document.body.classList.remove('quiz-open');
			if (picker) { picker.hidden = false; draw(function () { quizIndex(picker); }); }
			return;
		}
		if (picker) picker.hidden = true;

		var headline = document.querySelector('.robotics-article-headline');
		if (headline) headline.textContent = 'Chapter ' + ch.id + ' Quiz: ' + ch.title;
		document.title = 'Chapter ' + ch.id + ' Quiz — robOSStics';

		root.innerHTML = '';
		var form = el('form', { 'class': 'quiz-form', novalidate: '' });
		root.appendChild(el('p', { 'class': 'quiz-intro', text: questions.length + ' questions on ' + ch.title + '. Pick one answer for each; you see straight away whether it is right.' },
			[el('span', { 'class': 'kbd-hint', text: ' With a keyboard, move between choices with the arrow keys and press Enter to check.' })]));
		var progress = el('p', { 'class': 'quiz-progress', 'aria-live': 'polite', text: '0 of ' + questions.length + ' answered.' });

		var picks = questions.map(function () { return null; });

		questions.forEach(function (q, qi) {
			var name = 'q' + qi;
			var fs = el('fieldset', { 'class': 'quiz-question', 'data-index': qi });
			fs.appendChild(el('legend', { text: (qi + 1) + '. ' + q.question }));
			q.choices.forEach(function (c, ci) {
				var id = name + '-' + ci;
				fs.appendChild(el('label', { 'class': 'quiz-choice', 'for': id }, [
					el('input', { type: 'radio', name: name, id: id, value: String(ci) }),
					el('span', { text: ' ' + c })
				]));
			});
			fs.appendChild(el('div', { 'class': 'quiz-feedback', tabindex: '-1', hidden: '' }));
			form.appendChild(fs);
		});

		var result = el('p', { 'class': 'quiz-result', 'aria-live': 'polite' });
		var retry = el('button', { type: 'button', 'class': 'btn-read-case', html: '<i class="fas fa-redo" aria-hidden="true"></i> Retry missed questions', hidden: '' });
		var restart = el('button', { type: 'button', 'class': 'btn-copy-bibtex', html: '<i class="fas fa-undo" aria-hidden="true"></i> Start over', hidden: '' });
		form.appendChild(el('div', { 'class': 'quiz-actions' }, [retry, restart]));
		form.appendChild(result);
		var onPaper = [['Print the questions', false], ['Print with the answers', true]].map(function (b) {
			var button = el('button', { type: 'button', 'class': 'btn-copy-bibtex', text: b[0] });
			button.addEventListener('click', function () { printQuiz(b[1]); });
			return button;
		});
		form.appendChild(el('div', { 'class': 'quiz-print' }, onPaper));
		root.appendChild(form);
		root.appendChild(progress); // after the form, so that sticky bottom keeps it in view while scrolling
		form.addEventListener('submit', function (e) { e.preventDefault(); });

		function questionBox(qi) { return form.querySelector('fieldset[data-index="' + qi + '"]'); }

		// On paper the choices get letters (CSS). The answers are a list after the questions, only when asked for.
		function printQuiz(withAnswers) {
			if (withAnswers && !root.querySelector('.quiz-key')) root.appendChild(el('section', { 'class': 'quiz-key' }, [
				el('h2', { 'class': 'article-section-title', text: 'Answers' }),
				el('ol', {}, questions.map(function (q) {
					return el('li', {}, [el('strong', { text: 'ABCDEFGH'.charAt(q.answer) + '. ' + q.choices[q.answer] }), document.createTextNode('. ' + q.explanation + ' (' + q.lesson.replace('-', '.') + ')')]);
				}))
			]));
			document.body.classList.add('print-sheet'); // a clean sheet: none of your own answers, and what they brought up
			document.body.classList.toggle('print-key', withAnswers);
			window.print();
		}
		window.addEventListener('afterprint', function () { document.body.classList.remove('print-sheet', 'print-key'); });

		function tally() {
			var answered = 0, correct = 0;
			picks.forEach(function (p, i) {
				if (p === null) return;
				answered++;
				if (p === questions[i].answer) correct++;
			});
			return { answered: answered, correct: correct };
		}

		function clearQuestion(qi) {
			var fs = questionBox(qi);
			picks[qi] = null;
			fs.classList.remove('is-right', 'is-wrong');
			var fb = fs.querySelector('.quiz-feedback');
			fb.hidden = true;
			fb.innerHTML = '';
			Array.prototype.forEach.call(fs.querySelectorAll('input'), function (inp) {
				inp.checked = false;
				inp.disabled = false;
			});
		}

		function finish(t) {
			var score = t.correct;
			var answers = questions.map(function (q, i) {
				return { lesson: q.lesson, question: q.question, picked: picks[i], correct: picks[i] === q.answer };
			});
			var p = loadProgress();
			var prev = p.quizzes[ch.id];
			p.quizzes[ch.id] = {
				last: score,
				best: Math.max(score, prev ? prev.best : 0),
				total: questions.length,
				at: new Date().toISOString()
			};
			saveProgress(p);
			result.textContent = 'Final score: ' + score + ' out of ' + questions.length + '.' +
				(score === questions.length ? ' Every answer is right.' : ' Use the lesson links under the missed questions, or retry them.');
			retry.hidden = score === questions.length;
			restart.hidden = false;
			emit('rise:quiz-submitted', { chapterId: ch.id, score: score, total: questions.length, answers: answers });
		}

		function update(announce) {
			var t = tally();
			progress.textContent = (announce ? announce + ' ' : '') + t.answered + ' of ' + questions.length + ' answered, ' + t.correct + ' correct.';
			if (t.answered === questions.length) finish(t);
			else { result.textContent = ''; retry.hidden = true; restart.hidden = t.answered === 0; }
		}

		// Check one question. Called when a choice is clicked, or on Enter/Space after moving with the arrow keys.
		function commit(input) {
			var fs = input.closest('.quiz-question');
			var qi = Number(fs.getAttribute('data-index'));
			if (picks[qi] !== null) return;
			var q = questions[qi];
			var choice = Number(input.value);
			var right = choice === q.answer;
			picks[qi] = choice;
			noteAnswer(q, right);
			Array.prototype.forEach.call(fs.querySelectorAll('input'), function (inp) { inp.disabled = true; });
			fs.classList.add(right ? 'is-right' : 'is-wrong');
			var fb = fs.querySelector('.quiz-feedback');
			fb.hidden = false;
			fb.innerHTML = '';
			fb.appendChild(el('strong', { text: right ? '✓ Correct. ' : '✗ Not quite. ' }));
			fb.appendChild(document.createTextNode(
				(right ? '' : 'The answer is "' + q.choices[q.answer] + '". ') + q.explanation + ' '
			));
			fb.appendChild(el('a', { href: lessonUrl(q.lesson), text: 'Review lesson ' + q.lesson.replace('-', '.') }));
			// Keep keyboard focus inside the question now that its radios are locked
			fb.focus({ preventScroll: true });
			update(); // the feedback box has focus, so a screen reader reads the result there
		}

		onAnswer(form, commit);
		// Safari does not scroll to a radio button that gets the focus
		function goTo(qi) {
			questionBox(qi).scrollIntoView({ block: 'start' });
			form.querySelector('input[name="q' + qi + '"]').focus({ preventScroll: true });
		}

		retry.addEventListener('click', function () {
			var first = -1;
			picks.forEach(function (p, i) {
				if (p !== questions[i].answer) { clearQuestion(i); if (first < 0) first = i; }
			});
			update('Retrying the missed questions.');
			if (first >= 0) goTo(first);
		});

		restart.addEventListener('click', function () {
			questions.forEach(function (q, i) { clearQuestion(i); });
			update('Started over.');
			goTo(0);
		});
	}

	/* ---------- Glossary page ---------- */

	// The terms, their lessons and the letters are in the page (site_sync.py); this makes the filter work.
	function initGlossary() {
		var root = document.getElementById('rise-glossary'), filter = root && root.querySelector('.glossary-filter');
		if (!filter) return;
		var found = root.querySelector('.map-filter-status');
		var rows = Array.prototype.map.call(root.querySelectorAll('dt'), function (dt) {
			var t = dt.textContent;
			return { term: (t + ' ' + (glossary[t] || '')).toLowerCase(), dt: dt, dd: dt.nextElementSibling };
		});
		filter.addEventListener('input', function () {
			var q = filter.value.trim().toLowerCase(), n = 0;
			rows.forEach(function (r) {
				var show = !q || r.term.indexOf(q) !== -1;
				r.dt.hidden = !show; r.dd.hidden = !show;
				if (show) n++;
			});
			found.textContent = !q ? '' : n ? n + (n === 1 ? ' term matches.' : ' terms match.') : 'No term matches. Try a shorter word.';
		});
		// A link to a term the filter hides (a letter, another page's link) shows every term again.
		document.addEventListener('click', function (e) {
			var t = document.getElementById(idHere(e));
			if (t && t.hidden) { filter.value = ''; filter.dispatchEvent(new Event('input')); goStraightTo(t); }
		}, true);
	}

	/* ---------- Phase 2 hook: window.RISEBot ---------- */

	// The lesson as plain text with headings, lists, code and tables. No references, widgets, quiz or page furniture.
	function lessonText() {
		var body = document.querySelector('.robotics-article-body'), out = [], done = false;
		if (!body) return '';
		function words(n) {
			var c = n.cloneNode(true);
			Array.prototype.forEach.call(c.querySelectorAll('.katex'), function (k) { var tex = k.querySelector('annotation'); k.replaceWith(tex ? tex.textContent : k.textContent); });
			Array.prototype.forEach.call(c.querySelectorAll('svg, script, .wp-credit, .code-copy'), function (x) { x.remove(); });
			Array.prototype.forEach.call(c.querySelectorAll('.check-answer > summary'), function (x) { x.textContent = ' Answer: '; });
			plainSup(c);
			return c.textContent;
		}
		function line(n) { return words(n).replace(/\s+/g, ' ').trim(); }
		function code(pre) { return '```\n' + words(pre).replace(/\s+$/, '') + '\n```'; }
		// A list, with the code and the lists inside its steps on lines of their own
		function list(n, indent) {
			return Array.prototype.map.call(n.children, function (li, i) {
				var c = li.cloneNode(true), parts = [];
				Array.prototype.forEach.call(c.querySelectorAll('pre, ul, ol'), function (x) {
					if (!c.contains(x)) return; // was inside one that is done
					parts.push(x.tagName === 'PRE' ? '\n' + code(x) + '\n' : '\n' + list(x, indent + '  ') + '\n');
					x.replaceWith(' \u0001 ');
				});
				return indent + (n.tagName === 'OL' ? i + 1 + '. ' : '- ') + line(c).split(/ ?\u0001 ?/).map(function (t, k) { return t + (parts[k] || ''); }).join('').replace(/\n+$/, '');
			}).join('\n');
		}
		function walk(n) {
			if (done || n.nodeType !== 1) return;
			if (n.matches('nav, script, style, svg, [data-widget], .rise-widget, .lay-infobox, .learning-objectives, .self-check, .oss-note, .references-note, .article-footer-nav, .lesson-complete-panel, .rise-tutor-slot, .code-run, .code-run-out')) return;
			var t;
			if (n.matches('h2, h3, h4')) {
				t = line(n);
				if (/^(\d+\.\s*)?References$/.test(t)) { done = true; return; }
				out.push((n.tagName === 'H2' ? '## ' : '### ') + t);
			} else if (n.tagName === 'PRE') out.push(code(n));
			else if (n.matches('ul, ol')) out.push(list(n, ''));
			else if (n.tagName === 'TABLE') out.push(Array.prototype.map.call(n.rows, function (r) { return Array.prototype.map.call(r.cells, line).join(' | '); }).join('\n'));
			else if (n.tagName === 'FIGURE') { t = n.querySelector('figcaption'); if (t) out.push('[Picture: ' + line(t) + ']'); }
			else if (n.matches('p, summary, .article-callout-header')) out.push(line(n));
			else Array.prototype.forEach.call(n.children, walk);
		}
		Array.prototype.forEach.call(body.children, walk);
		return out.filter(function (x) { return x.trim(); }).join('\n\n');
	}

	/* ---------- "Copy this lesson for an AI tutor", at the end of a lesson ----------
	   Works with any assistant the reader already uses: the lesson goes to the clipboard with instructions for a tutor.
	   This site sends nothing anywhere. */
	function tutorPrompt(lesson) {
		return [
			'Please be my tutor for one lesson of robOSStics, an open course in industrial robotics. The lesson is below.',
			'How to help me:\n' +
			'- First ask what I already know and what I find hard.\n' +
			'- Then ask me one question at a time about the lesson, and wait for my answer. If I am stuck, give a hint before the answer.\n' +
			'- Use plain words. When you say something that is not in the lesson, tell me so.\n' +
			'- You can be wrong. For anything about safety, send me back to the lesson and its sources.',
			'Lesson ' + lessonLabel(lesson) + '\nhttps://g34rmeister.github.io/' + lessonUrl(lesson.id) + '\nText: Gerald L\u00ea, CC BY-SA 4.0',
			'Goals:\n' + (lesson.objectives || []).map(function (o) { return '- ' + o; }).join('\n'),
			lessonText()
		].join('\n\n') + '\n';
	}
	function tutorCopy(lesson) {
		if (!navigator.clipboard) return null;
		var label = '<i class="fas fa-copy" aria-hidden="true"></i> Copy this lesson for an AI tutor';
		var btn = el('button', { type: 'button', 'class': 'btn-copy-bibtex lesson-tutor-btn', html: label });
		var say = el('span', { role: 'status', text: 'Paste it into any AI assistant to be quizzed on it. Its answers can be wrong; on safety, trust the lesson and its sources.' });
		btn.addEventListener('click', function () {
			navigator.clipboard.writeText(tutorPrompt(lesson)).then(function () {
				say.textContent = 'Copied. Now paste it into your assistant. Its answers can be wrong; on safety, trust the lesson and its sources.';
			}).catch(function () { say.textContent = 'Your browser did not allow copying.'; });
		});
		return el('div', { 'class': 'lesson-tutor' }, [btn, say]);
	}

	function getLessonContext() {
		var page = currentPage();
		var lesson = page.type === 'lesson' ? getLesson(page.id) : null;
		var chapter = lesson ? chapterOfLesson(page.id)
			: page.type === 'chapter' ? getChapter(page.id) : null;
		return {
			course: { id: course.id, title: course.title },
			page: page.type,
			chapter: chapter ? { id: chapter.id, title: chapter.title } : null,
			lesson: lesson ? {
				id: lesson.id,
				title: lesson.title,
				objectives: lesson.objectives.slice(),
				keyTerms: (lesson.keyTerms || []).slice(),
				url: lessonUrl(lesson.id)
			} : null,
			text: lesson ? lessonText() : '',
			progress: loadProgress()
		};
	}

	window.RISEBot = {
		course: course,
		getChapter: getChapter,
		getLesson: getLesson,
		getLessonContext: getLessonContext,
		getProgress: loadProgress,
		/*
			A tutor calls registerTutor(function (slot, context) { ... }).
			On lesson pages the slot (#rise-tutor-slot) is shown and handed to it
			with the lesson context. Listen for 'rise:lesson-complete' and
			'rise:quiz-submitted' on document to react to the learner.
		*/
		registerTutor: function (render) {
			tutorRenderer = render;
			var slot = document.getElementById('rise-tutor-slot');
			if (slot && typeof render === 'function') {
				slot.hidden = false;
				render(slot, getLessonContext());
			}
		}
	};

	/* ---------- "Suggest an edit" link in the meta bar ---------- */

	var REPO_EDIT = 'https://github.com/g34rmeister/g34rmeister.github.io/edit/main/';

	function addEditLink(page) {
		var meta = document.querySelector('.robotics-article-meta-bar');
		if (!meta || meta.querySelector('.edit-link')) return;
		var file = (location.pathname.split('/').pop() || 'robotics.html').replace(/\.html?$/, '') + '.html';
		// Glossary definitions and quiz questions live in data files, not in the page.
		if (page.type === 'glossary') file = 'assets/js/glossary-data.js';
		else if (page.type === 'quiz') {
			var qc = new URLSearchParams(location.search).get('chapter');
			file = /^\d+$/.test(qc || '') ? 'assets/js/quiz/ch' + qc + '.js' : 'assets/js/quiz/';
		}
		var a = el('a', {
			href: REPO_EDIT + file, target: '_blank', rel: 'noopener noreferrer',
			title: 'Opens this page in GitHub’s editor (free account needed). Lesson 3.4 walks through it.',
			html: '<i class="fas fa-pen" aria-hidden="true"></i> Suggest an edit'
		});
		meta.appendChild(el('span', { 'class': 'article-meta-item edit-link' }, [a]));
	}

	/* ---------- Print: "Show answer" and "For the curious" blocks print open ---------- */

	// Photos load when you scroll to them, but a print does not wait for that and leaves them blank. So once the page has
	// settled, a computer fetches the few that are left. Phones and data saver keep waiting, and ask for them on printing.
	function fetchPhotos() { Array.prototype.forEach.call(document.querySelectorAll('#main img[loading="lazy"]'), function (img) { img.loading = 'eager'; }); }
	window.addEventListener('load', function () {
		if (!window.matchMedia('(min-width: 1000px)').matches || (navigator.connection && navigator.connection.saveData)) return;
		setTimeout(fetchPhotos, 1500);
	});

	var openedForPrint = [];
	window.addEventListener('beforeprint', function () {
		fetchPhotos();
		// Paper shows the address after a reference's link, unless the link's text already is the address
		function plain(url) { try { url = decodeURI(url); } catch (e) { /* an odd address stays as it is */ } return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').replace(/\s+/g, ''); }
		Array.prototype.forEach.call(document.querySelectorAll('li[id^="ref-"] a[href^="http"]'), function (a) {
			a.classList.toggle('says-address', plain(a.textContent.trim()) === plain(a.getAttribute('href')));
		});
		Array.prototype.forEach.call(document.querySelectorAll('details.check-answer:not([open]), details.deeper:not([open]), details.hub-question:not([open])'), function (d) {
			d.setAttribute('open', '');
			openedForPrint.push(d);
		});
	});
	window.addEventListener('afterprint', function () {
		openedForPrint.forEach(function (d) { d.removeAttribute('open'); });
		openedForPrint = [];
	});

	/* ---------- Keeping the reader's place ----------
	   Browsers remember a place as a number of pixels. That is another place once sections have folded, widgets have grown or
	   the phone was turned. So the page remembers what was being read: the paragraph itself while the page is open, and for
	   Reload and Back the nearest heading (or other element with an id) and the distance to it, in this tab only. */

	var HEAD = 73; // px: the header, and some air. What is read starts there.
	var holding = null;       // while a page is being built: puts it back at the place it was opened for
	var openSectionOf = null; // unfolds the section (phones) or the chapter (course home) that a node is in

	function reading() { // {at: the paragraph, row or heading at the top of the window, top, height}
		var main = document.getElementById('main'), found = null;
		if (!main || window.scrollY < 5) return null;
		for (var y = HEAD + 3; !found && y < 300; y += 20) document.elementsFromPoint(document.documentElement.clientWidth / 2, y).some(function (n) {
			found = main.contains(n) && (n.closest('p, li, dt, dd, h1, h2, h3, h4, tr, pre, textarea, figure, summary, legend, .quiz-choice') || n.closest('main a, main button'));
			return found;
		});
		if (!found) return null;
		var r = found.getBoundingClientRect();
		return { at: found, top: r.top, height: r.height || 1 };
	}
	function putBack(p) {
		if (!p.at.getClientRects().length) return;
		var r = p.at.getBoundingClientRect(), top = p.top < HEAD ? HEAD - (HEAD - p.top) / p.height * r.height : p.top; // the same share of it is above the window
		if (Math.abs(r.top - top) > 1) window.scrollBy({ top: r.top - top, behavior: 'instant' });
	}

	// Reload and Back
	var PLACE = 'robosstics-place '; // and the address, which changes with every section you go to
	function marks() { return document.querySelectorAll('main :is(h1, h2, h3, dt, li, section, header, div)[id]:not([data-widget] *, .self-check *)'); }
	function savePlace() {
		if (holding) return; // still on its way: what was saved before stays
		var mark = null, y = window.scrollY;
		if (y > 4) Array.prototype.forEach.call(marks(), function (m) { if (m.getClientRects().length && m.getBoundingClientRect().top <= HEAD + 40) mark = m; });
		try {
			sessionStorage.setItem(PLACE + location.href, JSON.stringify(mark ? [mark.id, Math.round(mark.getBoundingClientRect().top), mark.closest('.is-folded, .is-collapsed') ? 1 : 0] : ['', -y])); // no heading above: the distance from the top
		} catch (e) { /* storage blocked: the browser does what it can */ }
	}
	window.addEventListener('pagehide', savePlace);
	document.addEventListener('visibilitychange', function () { if (document.hidden) savePlace(); }); // a phone may close the tab without another word

	// Turning a phone or resizing the window
	var lastRead = null, readTimer = 0, wide = document.documentElement.clientWidth; // not innerWidth, which zooming with two fingers changes too
	window.addEventListener('scroll', function () { clearTimeout(readTimer); readTimer = setTimeout(function () { lastRead = reading(); }, 120); }, { passive: true });
	window.addEventListener('resize', function () {
		if (document.documentElement.clientWidth === wide) return; // only its height changed (the phone's own bars), or a widget was told to measure again
		var p = lastRead;
		wide = document.documentElement.clientWidth;
		if (!p || (holding && !holding.saved)) return;
		if (holding) holding.stop(); // the saved distance was measured at the old width
		function back() { if (openSectionOf) openSectionOf(p.at); putBack(p); }
		requestAnimationFrame(back);
		setTimeout(back, 150); // the 3D pictures take their new size a little later
	});

	// Printing opens boxes and the reference list, and closes them again
	var beforePrint = null;
	window.addEventListener('beforeprint', function () { if (!beforePrint) beforePrint = reading(); }, true);
	window.addEventListener('afterprint', function () { var p = beforePrint; beforePrint = null; if (p) setTimeout(function () { putBack(p); }, 50); });

	// A link such as robotics-7-6.html#section-3 (every search result in a section is one) goes to its place while the page is
	// still being built. Sections fold, widgets and the self-check grow, and the place moves. So hold it until the page has been
	// complete, and in sight, for a while or the reader does something.
	function holdPlace() {
		var root = document.documentElement, visit = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
		var events = ['wheel', 'touchstart', 'touchmove', 'pointerdown', 'keydown', 'click', 'focusin'], watcher = null;
		var back = !!visit && visit.type !== 'navigate', saved = null; // Reload, Back or Forward. Nothing saved: the reader left while the page was still on its way
		try {
			if (back) saved = JSON.parse(sessionStorage.getItem(PLACE + location.href));
			else sessionStorage.removeItem(PLACE + location.href);
		} catch (e) { if (back) { root.classList.remove('is-arriving'); return; } } // storage blocked: the browser does what it can
		if (!saved && !root.classList.contains('is-arriving')) return;
		if (visit && /:~:/.test(visit.name) && !layoutPhone.matches) { root.classList.remove('is-arriving'); return; } // a link to a sentence: the browser shows that
		root.classList.add('is-arriving'); // no smooth scrolling meanwhile: a scroll that is still running would end up beside the place
		holding = function () {
			if (saved && !saved[0]) { if (Math.abs(window.scrollY + saved[1]) > 1) window.scrollTo({ top: -saved[1], behavior: 'instant' }); return; }
			var t = document.getElementById(saved ? saved[0] : hashId());
			if (!t) return;
			if (openSectionOf && !(saved && saved[2])) openSectionOf(t);
			var fold = t.closest('details:not([open])');
			if (fold) fold.open = true;
			if (!t.getClientRects().length) return;
			if (!saved) t.scrollIntoView({ block: 'start', behavior: 'instant' });
			else if (Math.abs(t.getBoundingClientRect().top - saved[1]) > 1) window.scrollBy({ top: t.getBoundingClientRect().top - saved[1], behavior: 'instant' });
		};
		function stop(e) {
			if (e && e.type === 'focusin' && e.target.id === hashId()) return; // the browser itself gives a target the focus
			if (watcher) watcher.disconnect();
			events.forEach(function (ev) { window.removeEventListener(ev, stop, true); });
			window.removeEventListener('scroll', again);
			root.classList.remove('is-arriving');
			holding = null;
		}
		function again() { if (holding) holding(); }
		function later() { // a tab opened in the background is not drawn, and does not grow, until it is shown
			setTimeout(function () { if (document.hidden) document.addEventListener('visibilitychange', later, { once: true }); else stop(); }, 2000);
			setTimeout(function () { window.removeEventListener('scroll', again); }, 700);
		}
		holding.saved = !!saved;
		holding.stop = stop;
		if (window.ResizeObserver) { watcher = new ResizeObserver(again); watcher.observe(document.body); }
		if (back) window.addEventListener('scroll', again, { passive: true }); // the browser puts back its own number of pixels, and Safari then goes to the section in the address
		events.forEach(function (ev) { window.addEventListener(ev, stop, { capture: true, passive: true }); });
		if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
	}

	// The header covers the top of the page, but a browser takes a link under it for visible. So when Shift+Tab ends on one, bring it out.
	document.addEventListener('focusin', function (e) {
		if (e.target.closest('main')) requestAnimationFrame(function () {
			var r = e.target.getBoundingClientRect();
			if (e.target === document.activeElement && r.bottom > 0 && r.bottom < 62 && e.target.matches(':focus-visible')) window.scrollBy({ top: r.top - HEAD, behavior: 'instant' });
		});
	});

	/* ---------- Boot ---------- */

	function boot() {
		var page = currentPage();
		holdPlace();
		function ready() {
			if (tutorRenderer) window.RISEBot.registerTutor(tutorRenderer);
			emit('rise:ready', { page: page });
		}
		addEditLink(page);
		initNavSearch();
		if (page.type === 'lesson') { initLesson(page.id, ready); return; }
		if (['chapter', 'hub', 'glossary', 'quiz', 'reference'].indexOf(page.type) === -1) noLayout(); // the course pages get the layout
		if (page.type === 'quiz') {
			whenContentsReady(function () { quizLayout(getChapter(new URLSearchParams(location.search).get('chapter'))); });
			initQuiz(ready);
			return;
		}
		if (page.type === 'hub') { initHub(); whenContentsReady(hubLayout); }
		else if (page.type === 'chapter') initChapter(page.id);
		else if (page.type === 'glossary') { initGlossary(); whenContentsReady(glossaryLayout); }
		else if (page.type === 'reference') initReference(REFERENCE_PAGES[page.id], page.id);
		ready();
	}

	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
	else boot();
})();
