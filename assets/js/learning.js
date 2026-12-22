/*
	robOSStics: learning features
	Reads window.RISE_COURSE (assets/js/course-data.js) and adds:
	  - "In this lesson" objectives at the top of each lesson
	  - "Mark as complete" progress, shown again on the hub and chapter pages
	  - chapter quizzes on robotics-quiz.html?chapter=N, and the same questions
	    as "Check yourself" boxes at the end of each lesson (the questions live in
	    assets/js/quiz/ch<N>.js, loaded on demand by loadQuiz())
	  - a search box in the navbar and drawer on every course page
	  - a lesson search box on the hub
	  - reading time, key terms linked to the glossary, a "Continue" button on
	    the hub, and a plan box on each chapter page
	  - the glossary page (robotics-glossary.html, from assets/js/glossary-data.js)
	  - window.RISEBot, the hook a phase 2 AI tutor plugs into

	Progress lives in this browser only (localStorage). Every feature degrades
	to the plain article when storage or the course data is missing.
*/
(function () {
	'use strict';

	var course = window.RISE_COURSE;
	if (!course) return;

	var STORAGE_KEY = 'rise-progress-v1';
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

	// Pages about the course rather than in it; they get the lesson layout too (referenceLayout).
	var REFERENCE_PAGES = {
		'robotics-oss-map.html': { tab: 'Map', second: { href: 'robotics-oss.html', text: 'Chapter 3' }, box: 'About this map' },
		'robotics-method.html': { tab: 'Method', second: { href: 'robotics-teaching.html', text: 'Using this in a class' }, box: 'The course in numbers' },
		'robotics-teaching.html': { tab: 'For teachers', second: { href: 'robotics-method.html', text: 'How it was made' }, box: 'The course in numbers' }
	};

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
		try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch (e) { /* ignore */ }
	}

	function isComplete(id) { return !!loadProgress().completed[id]; }

	function setComplete(id, done) {
		var p = loadProgress();
		if (done) p.completed[id] = new Date().toISOString();
		else delete p.completed[id];
		saveProgress(p);
		emit('rise:lesson-complete', { lessonId: id, complete: done });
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
		if (!lesson || !body) { document.body.classList.remove('lesson-layout'); done(); return; }

		document.body.setAttribute('data-lesson-id', id);
		addReadingTime(body, lesson.minutes);
		addCitationBacklinks(body);
		foldReferences(body);
		addReferencePreviews(body);
		initDiagrams(body);

		if (lesson.objectives && lesson.objectives.length) {
			var box = el('div', { 'class': 'article-callout learning-objectives', role: 'note' }, [
				el('div', { 'class': 'article-callout-header', html: '<i class="fas fa-bullseye" aria-hidden="true"></i> In this lesson you will' }),
				el('ul', {}, lesson.objectives.map(function (o) { return el('li', { text: o }); }))
			]);
			// Key terms are listed in the "About this lesson" box (lessonLayout); without it they stay here.
			var terms = (lesson.keyTerms || []).filter(function (t) { return glossary[t]; });
			if (terms.length && body.querySelectorAll('h2.article-section-title').length < 2) { // same test as robotics.js's contents
				var tp = el('p', { 'class': 'lesson-key-terms' }, [el('strong', { text: 'Key terms: ' })]);
				terms.forEach(function (t, i) {
					if (i) tp.appendChild(document.createTextNode(', '));
					tp.appendChild(el('a', { href: 'robotics-glossary.html#' + termSlug(t), title: glossary[t], text: t }));
				});
				box.appendChild(tp);
			}
			body.insertBefore(box, body.firstChild);
		}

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
			})
		]);

		// Phase 2: the AI tutor mounts here. Hidden until a tutor registers.
		var slot = el('aside', {
			id: 'rise-tutor-slot',
			'class': 'rise-tutor-slot',
			'data-lesson-id': id,
			'aria-label': 'AI tutor',
			hidden: ''
		});

		addNextReadingTime();
		addLessonBottomBar(chapter);
		addReadingProgress(body);

		if (footerNav) {
			body.insertBefore(panel, footerNav);
			body.insertBefore(slot, footerNav);
		} else {
			body.appendChild(panel);
			body.appendChild(slot);
		}
		whenContentsReady(function () { lessonLayout(id, lesson, chapter, body, btn); });

		// The inline self-check needs this chapter's quiz file; the lesson reads fine without it if the file fails to load.
		loadQuiz(chapter.id, function () {
			var check = selfCheck(id);
			if (check) placeSelfCheck(body, check, panel);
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
	var REPO_HISTORY = 'https://github.com/g34rmeister/g34rmeister.github.io/commits/main/';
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

	function quizTab(ch, text) {
		return { href: 'robotics-quiz.html?chapter=' + ch.id, title: 'The chapter ' + ch.id + ' self-check quiz', text: text };
	}

	function pageTabs(first, second) {
		var file = (location.pathname.split('/').pop() || '').replace(/\.html?$/, '') + '.html';
		var external = { target: '_blank', rel: 'noopener noreferrer' };
		function ext(attrs) { Object.keys(external).forEach(function (k) { attrs[k] = external[k]; }); return attrs; }
		var edit = el('a', ext({ href: REPO_EDIT + file, title: 'Opens this page in GitHub’s editor (free account needed). Lesson 3.4 walks through it.',
			html: layIcon('<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>') + '<span class="lay-tab-lbl">Edit on GitHub</span>' }));
		var hist = el('a', ext({ href: REPO_HISTORY + file, title: 'Every change to this page, on GitHub',
			html: layIcon('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>') + '<span class="lay-tab-lbl">History</span>' }));
		return el('nav', { 'class': 'lay-tabs', 'aria-label': 'Page tabs' }, [
			el('ul', {}, [el('li', {}, [el('a', { href: '#top', 'aria-current': 'page', text: first })])].concat(second ? [el('li', {}, [el('a', second)])] : [])),
			el('ul', { 'class': 'lay-tabs-right' }, [el('li', {}, [edit]), el('li', {}, [hist])])
		]);
	}

	function lessonLayout(id, lesson, chapter, body, completeBtn) {
		pageLayout(body, pageTabs('Lesson', quizTab(chapter, 'Self-check')), function () { return lessonInfobox(id, lesson, chapter, body, completeBtn); });
	}

	// Chapter pages get the same layout (prototype for Gerald, 2026-12-02); the infobox takes over the "Plan" callout.
	function chapterLayout(ch, body) {
		pageLayout(body, pageTabs('Chapter', quizTab(ch, 'Quiz')), function () { return chapterInfobox(ch); });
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
		if (!masthead || !container || !feed || masthead.parentNode !== container) { document.body.classList.remove('lesson-layout'); return; }
		var items = [];
		course.chapters.forEach(function (c) {
			var b = document.getElementById('chapter-' + c.id + '-header');
			if (b) items.push({ href: '#' + b.id, target: b, label: c.id + '. ' + c.title });
		});
		[['about-project', 'About the project'], ['thesis-cite', 'Citing this project']].forEach(function (x) {
			var t = document.getElementById(x[0]);
			if (t) items.push({ href: '#' + x[0], target: t, label: x[1] });
		});
		var s = sideNav(items, 'Chapters, follows your reading position');
		pageLayout(container, pageTabs('Course', { href: 'robotics-glossary.html', text: 'Glossary' }), function () {
			var dl = infoRows(), lessons = allLessons(), p = loadProgress();
			var mins = lessons.reduce(function (sum, l) { return sum + (l.minutes || 0); }, 0);
			var done = lessons.filter(function (l) { return p.completed[l.id]; }).length;
			dl.row('Chapters', [document.createTextNode(course.chapters.length + ' chapters')].concat(chapterPills('Chapters', function (c, d) { return c.id + '. ' + c.title + (d ? ' (completed)' : ''); })));
			dl.row('Lessons', lessons.length + ' lessons');
			if (mins) dl.row('Reading time', 'About ' + Math.round(mins / 60) + ' hours, plus the Try it activities and the quizzes');
			var next = nextLesson(), prog = [document.createTextNode(done + ' of ' + lessons.length + ' lessons complete')];
			if (next) prog.push(el('br'), el('a', { href: lessonUrl(next.id), text: (done ? 'Continue: ' : 'Start: ') + lessonLabel(next) + ' \u203a' }));
			dl.row('Your progress', prog, true);
			dl.row('Licence', LICENCE, true);
			dl.row('Source', el('a', { href: 'https://github.com/g34rmeister/g34rmeister.github.io', target: '_blank', rel: 'noopener noreferrer', text: 'The GitHub repository' }), true);
			var meta = [course.chapters.length + ' chapters', lessons.length + ' lessons'];
			if (mins) meta.push('about ' + Math.round(mins / 60) + ' h');
			meta.push(done + ' of ' + lessons.length + ' done');
			return makeInfobox('About robOSStics', meta, dl);
		}, { masthead: masthead, side: s.side, sections: s.sections, infoboxBefore: masthead, noTagline: true, sideTitle: 'Chapters', startLabel: 'Start here' });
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
		if (!body || !links.length) { document.body.classList.remove('lesson-layout'); return; }
		var items = Array.prototype.map.call(links, function (a) {
			var id = decodeURIComponent(a.getAttribute('href').slice(1));
			return { href: a.getAttribute('href'), target: document.getElementById(id), label: a.textContent.trim() };
		}).filter(function (it) { return it.target; });
		var s = sideNav(items, 'Glossary letters, follows your reading position');
		var count = document.querySelectorAll('#rise-glossary dt').length;
		pageLayout(body, pageTabs('Glossary', { href: 'robotics-quiz.html', text: 'Quizzes' }), function () {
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
		if (!body) { document.body.classList.remove('lesson-layout'); return; }
		var p = loadProgress();
		var s = sideNav(course.chapters.map(function (c) {
			return { href: 'robotics-quiz.html?chapter=' + c.id, label: c.id + '. ' + c.title, current: current === c };
		}), 'Chapter quizzes');
		pageLayout(body, pageTabs(current ? 'Quiz' : 'Quizzes', current ? { href: current.url, text: 'Chapter ' + current.id } : null), function () {
			var dl = infoRows();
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

	/* The Open-Source Map, How This Course Was Made and Using This in a Class. Numbered sections like a lesson, so they
	   use its contents list, phone folding and reference previews; the infobox only counts what the page or course has. */
	function initReference(conf, file) {
		var body = document.querySelector('.robotics-article-body');
		if (!body) { document.body.classList.remove('lesson-layout'); return; }
		document.body.classList.add('is-reference');
		var isMap = file === 'robotics-oss-map.html';
		var refs = body.querySelectorAll('li[id^="ref-"]').length;
		if (refs) { foldReferences(body); addReferencePreviews(body); }
		addReadingProgress(body);
		var projects = isMap ? mapProjects(body) : [];
		whenContentsReady(function () {
			pageLayout(body, pageTabs(conf.tab, conf.second), function () {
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
				dl.row('Around it', pager(['robotics.html', 'Course home'], isMap ? ['robotics-oss.html', 'Chapter 3'] : ['robotics-glossary.html', 'Glossary']), true);
				return makeInfobox(conf.box, meta, dl);
			});
			foldSections(body);
			if (isMap) mapFilter(body, projects);
		});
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

	function mapFilter(body, projects) {
		if (!projects.length) return;
		var input = el('input', { type: 'search', id: 'map-filter', 'class': 'glossary-filter', placeholder: 'e.g. Python, Apache, 6.4, simulator', autocomplete: 'off' });
		var status = el('p', { 'class': 'map-filter-status', role: 'status' });
		var box = el('div', { 'class': 'map-filter' }, [el('label', { 'for': 'map-filter', text: 'Filter the projects' }), input, status]);
		body.insertBefore(box, projects[0].h);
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
			if (p && p.h.classList.contains('map-filtered')) { input.value = ''; run(); }
		}
		document.addEventListener('click', function (e) {
			var a = e.target.closest && e.target.closest('a[href^="#"]');
			if (a) reveal(a.getAttribute('href').slice(1));
		}, true);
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

	function pageLayout(body, tabs, buildInfobox, opts) {
		opts = opts || {};
		var nav = document.querySelector('.thesis-navbar');
		var inner = nav && nav.querySelector('.thesis-navbar-inner');
		var actions = inner && inner.querySelector('.thesis-nav-actions');
		var main = document.getElementById('main');
		var masthead = opts.masthead || document.querySelector('.robotics-article-masthead');
		var h1 = masthead && masthead.querySelector('h1');
		var side = opts.side || document.querySelector('.wp-toc-side');
		// The page's inline script set .lesson-layout before the first paint; without these parts there is no layout.
		if (!actions || !main || !h1 || !side) { document.body.classList.remove('lesson-layout'); return; }
		applyAppearance();
		document.body.classList.add('lesson-layout');
		if (!document.getElementById('top')) masthead.id = 'top';

		// Masthead: tabs and the Wikipedia-style "From ..." line; the CSS moves the breadcrumb above the title.
		h1.parentNode.insertBefore(tabs, h1.nextSibling);
		if (!opts.noTagline) masthead.appendChild(el('p', { 'class': 'lay-tagline', text: 'From robOSStics, the open course in industrial robotics, by Gerald Lê' }));
		var infobox = buildInfobox();
		body.insertBefore(infobox, opts.infoboxBefore || body.firstChild);

		// Header: a Contents button (when the column is not showing), the condensed title, and Aa.
		var tocBtn = el('button', { type: 'button', 'class': 'lay-hdr-btn lay-toc-btn', 'aria-label': 'Contents', 'aria-expanded': 'false', 'aria-controls': 'lesson-toc',
			html: layIcon('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>') });
		inner.insertBefore(tocBtn, inner.firstChild);
		var hdrSection = el('span', { text: 'Start here' });
		var hdrTitle = el('div', { 'class': 'lay-hdr-title', 'aria-hidden': 'true' }, [el('b', { text: h1.textContent.replace(/\s+/g, ' ').trim() }), hdrSection]);
		var brand = inner.querySelector('.thesis-brand');
		inner.insertBefore(hdrTitle, brand ? brand.nextSibling : actions);
		var aa = el('button', { type: 'button', 'class': 'lay-hdr-btn lay-aa-btn', 'aria-label': 'Appearance: text size, width and colours', 'aria-expanded': 'false', 'aria-controls': 'lesson-appearance',
			html: '<span aria-hidden="true">Aa</span>' });
		actions.insertBefore(aa, actions.querySelector('.thesis-theme-toggle'));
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
		if (heads.length < 2 || !document.body.classList.contains('lesson-layout')) return;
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
		heads.forEach(function (h, i) { setOpen(h, i === 0); });
		fit();
		layoutPhone.addEventListener('change', fit);
		function openFor(target) {
			if (!target || !body.contains(target)) return;
			var h = heads.indexOf(target) !== -1 ? target : sectionHeadingOf(body, target);
			if (h && heads.indexOf(h) !== -1 && h.classList.contains('is-folded')) setOpen(h, true);
		}
		function openForHash() {
			var id = hashId();
			if (id) openFor(document.getElementById(id));
		}
		document.addEventListener('click', function (e) {
			var a = e.target.closest && e.target.closest('a[href^="#"]');
			if (!a || a.getAttribute('href').length < 2) return;
			// On touch screens a citation tap only shows the reference preview (addReferencePreviews), so nothing opens.
			if (a.closest('sup') && !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
			try { openFor(document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)))); } catch (err) { /* malformed link */ }
		}, true);
		window.addEventListener('hashchange', openForHash);
		openForHash();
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
		document.addEventListener('click', function (e) {
			var a = e.target.closest && e.target.closest('a[href^="#"]');
			if (a) { try { openFor(decodeURIComponent(a.getAttribute('href').slice(1))); } catch (err) { /* bad escape */ } }
		}, true);
		window.addEventListener('hashchange', function () {
			var t = openFor(hashId());
			if (t) t.scrollIntoView({ behavior: 'instant', block: 'start' });
		});
		var target = openFor(hashId());
		if (target) target.scrollIntoView({ behavior: 'instant', block: 'start' });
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
		// A page opened at #ref-N or #references may still be scrolling smoothly to it, so aim at the target again
		// (instantly) instead of trusting a measured shift; otherwise keep the reader's place by the measured shift.
		var target = null;
		try { target = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (e) { target = null; }
		var atOrAfterRefs = target && (target === refs || (refs.compareDocumentPosition(target) & 4));
		var toCheck = location.hash === '#' + check.id; // the section did not exist yet when the browser looked for it
		if ((atOrAfterRefs || toCheck) && !placeSelfCheck.userScrolled) {
			if (toCheck) target = check;
			target.scrollIntoView({ behavior: 'instant', block: 'start' });
		} else if (before < window.innerHeight) {
			var shift = refs.getBoundingClientRect().top - before;
			if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
		}
		if (window.roboticsTocAdd) window.roboticsTocAdd(check, 'Check yourself', refs);
	}

	['wheel', 'touchmove', 'keydown'].forEach(function (ev) {
		window.addEventListener(ev, function () { placeSelfCheck.userScrolled = true; }, { passive: true, once: true });
	});

	function selfCheck(id) {
		var chapter = chapterOfLesson(id);
		var qs = ((chapter && course.quizzes[chapter.id]) || []).filter(function (q) { return q.lesson === id; });
		if (!qs.length) return null;
		var box = el('section', { 'class': 'article-callout self-check', id: 'check-yourself', 'aria-labelledby': 'check-yourself-title' }, [
			el('h2', { 'class': 'article-callout-header', id: 'check-yourself-title', html: '<i class="fas fa-clipboard-check" aria-hidden="true"></i> Check yourself' }),
			el('p', { text: 'Pick an answer to see if you got it. These questions also appear in the Chapter ' + chapter.id + ' quiz.' })
		]);
		qs.forEach(function (q, qi) {
			var name = 'sc' + qi;
			var fb = el('div', { 'class': 'quiz-feedback', 'aria-live': 'polite', hidden: '' });
			var fs = el('fieldset', { 'class': 'quiz-question' }, [el('legend', { text: (qi + 1) + '. ' + q.question })]);
			q.choices.forEach(function (c, ci) {
				var input = el('input', { type: 'radio', name: name, id: name + '-' + ci, value: String(ci) });
				input.addEventListener('change', function () {
					var right = ci === q.answer;
					fs.classList.remove('is-right', 'is-wrong');
					fs.classList.add(right ? 'is-right' : 'is-wrong');
					fb.hidden = false;
					fb.innerHTML = '';
					fb.appendChild(el('strong', { text: right ? 'Correct. ' : 'Not quite. ' }));
					fb.appendChild(document.createTextNode(right ? q.explanation : 'Have another look at the lesson and try again.'));
				});
				fs.appendChild(el('label', { 'class': 'quiz-choice', 'for': name + '-' + ci }, [input, el('span', { text: ' ' + c })]));
			});
			fs.appendChild(fb);
			box.appendChild(fs);
		});
		return box;
	}

	/* ---------- Search: one index for the hub box and the navbar ---------- */

	var searchIndex = null;

	// Lower case, punctuation to spaces (keeping "." so "4.4" works), so a word matches only at the start of a word:
	// "pid" finds "PID control" but not "rapid".
	// + and # stay, so "C++" is not every word with a c. "ROS 2" and "ros2" find each other.
	function searchNorm(t) { return (' ' + String(t).toLowerCase().replace(/[^a-z0-9.+#]+/g, ' ') + ' ').replace(/ ros ?2(?= )/g, ' ros 2 ros2'); }

	function buildSearchIndex() {
		if (searchIndex) return searchIndex;
		searchIndex = {
			lessons: allLessons().map(function (l) {
				var head = searchNorm([l.id.replace('-', '.'), l.title].join(' '));
				return { l: l, head: head, text: head + searchNorm([].concat(l.objectives || [], l.keyTerms || []).join(' ')) };
			}),
			terms: Object.keys(glossary).map(function (t) {
				return { term: t, name: searchNorm(t), text: searchNorm(t + ' ' + glossary[t]) };
			})
		};
		return searchIndex;
	}

	// Every word must appear; title (or term name) matches come first, then course order.
	function searchCourse(query) {
		var words = searchNorm(query).split(' ').filter(Boolean);
		var out = { lessons: [], terms: [] };
		if (!words.length) return out;
		var idx = buildSearchIndex();
		function has(text, w) { return text.indexOf(' ' + w) !== -1; }
		function rank(list, headKey) {
			var strong = [], weak = [];
			list.forEach(function (x) {
				if (!words.every(function (w) { return has(x.text, w); })) return;
				(words.every(function (w) { return has(x[headKey], w); }) ? strong : weak).push(x);
			});
			return strong.concat(weak);
		}
		out.lessons = rank(idx.lessons, 'head').map(function (x) { return x.l; });
		out.terms = rank(idx.terms, 'name').map(function (x) { return x.term; });
		return out;
	}

	function lessonLabel(l) { return l.id.replace('-', '.') + ' ' + l.title; }

	// Hub box ("Find a lesson"): lessons only, same matching as the navbar search.
	function initSearch() {
		var section = document.querySelector('#fleet-grid .hltv-feed-section-header');
		if (!section) return;
		var input = el('input', { type: 'search', id: 'lesson-search', 'class': 'lesson-search-input', placeholder: 'Search lessons and key terms, e.g. PID, MoveIt, safety', autocomplete: 'off' });
		var results = el('ol', { 'class': 'lesson-search-results', 'aria-live': 'polite' });
		var wrap = el('div', { 'class': 'lesson-search' }, [
			el('label', { 'for': 'lesson-search', 'class': 'lesson-search-label', html: '<i class="fas fa-search" aria-hidden="true"></i> Find a lesson' }),
			input, results
		]);
		section.appendChild(wrap);
		input.addEventListener('input', function () {
			results.innerHTML = '';
			if (!input.value.trim()) return;
			var hits = searchCourse(input.value).lessons;
			if (!hits.length) { results.appendChild(el('li', { text: 'No lessons match. Try a shorter word, or the glossary.' })); return; }
			hits.slice(0, 12).forEach(function (l) {
				results.appendChild(el('li', {}, [el('a', { href: lessonUrl(l.id), text: lessonLabel(l) })]));
			});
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

			function option(href, kind, label) {
				var a = el('a', { href: href, role: 'option', id: uid + '-opt-' + options.length, tabindex: '-1', 'aria-selected': 'false' }, [
					el('span', { 'class': 'nav-search-kind', text: kind }),
					el('span', { 'class': 'nav-search-label', text: label })
				]);
				options.push(a);
				a.insertBefore(document.createTextNode(' '), a.lastChild);
				list.appendChild(el('li', { role: 'presentation' }, [a]));
			}

			function render() {
				var q = input.value.trim();
				list.innerHTML = '';
				options = [];
				active = -1;
				input.removeAttribute('aria-activedescendant');
				if (!q) { close(); status.textContent = ''; return; }
				var hits = searchCourse(q);
				hits.lessons.slice(0, 6).forEach(function (l) { option(lessonUrl(l.id), 'Lesson', lessonLabel(l)); });
				hits.terms.slice(0, 4).forEach(function (t) { option('robotics-glossary.html#' + termSlug(t), 'Glossary', t); });
				if (!options.length) {
					list.appendChild(el('li', { role: 'presentation', 'class': 'nav-search-empty', text: 'No matches. Try a shorter word.' }));
					status.textContent = 'No results';
				} else {
					var total = hits.lessons.length + hits.terms.length;
					status.textContent = options.length + (options.length === 1 ? ' result' : ' results') +
						(total > options.length ? ' shown of ' + total : '') + '. Use the up and down arrow keys, then Enter.';
				}
				list.hidden = false;
				input.setAttribute('aria-expanded', 'true');
			}

			input.addEventListener('input', render);
			input.addEventListener('focus', function () { if (input.value.trim() && list.hidden) render(); });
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
					toggle.click();
					Array.prototype.forEach.call(boxes, function (box) {
						if (box.classList.contains('nav-search-drawer')) target = box._searchInput;
					});
				}
			}
			if (!target) return;
			e.preventDefault();
			lastFocus = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
			target.focus();
			target.select();
		});
	}

	/* ---------- Hub and chapter pages: progress marks ---------- */

	function markLessonLinks() {
		var p = loadProgress();
		var links = document.querySelectorAll('main a[href^="robotics-"]');
		Array.prototype.forEach.call(links, function (a) {
			if (a.closest('.article-footer-nav')) return;
			var m = (a.getAttribute('href') || '').match(/^robotics-(\d+-\d+)\.html$/);
			if (!m || !p.completed[m[1]] || a.querySelector('.lesson-done-mark')) return;
			a.classList.add('is-complete');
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
		markLessonLinks();
		initSearch();
		// With progress, the one primary button becomes "Continue: <next lesson>"
		// (or a pointer to the capstones once every lesson is done).
		var start = document.querySelector('.thesis-masthead-actions a[href="robotics-intro.html"]');
		var started = Object.keys(loadProgress().completed).length > 0;
		if (start && started) {
			var next = nextLesson();
			start.classList.add('course-resume');
			if (next) {
				start.setAttribute('href', lessonUrl(next.id));
				start.innerHTML = '<i class="fas fa-forward" aria-hidden="true"></i> ';
				start.appendChild(document.createTextNode('Continue: ' + next.id.replace('-', '.') + ' ' + next.title));
				// Where that lesson sits, under the button: "Chapter 1 · 13 min · lesson 4 of 7".
				var nch = chapterOfLesson(next.id);
				if (nch) {
					var pos = nch.lessons.map(function (l) { return l.id; }).indexOf(next.id) + 1;
					start.parentNode.appendChild(el('p', {
						'class': 'hub-resume-meta',
						text: 'Chapter ' + nch.id + (next.minutes ? ' \u00b7 ' + next.minutes + ' min' : '') + ' \u00b7 lesson ' + pos + ' of ' + nch.lessons.length
					}));
				}
			} else {
				start.setAttribute('href', 'robotics-capstone.html');
				start.innerHTML = '<i class="fas fa-flag-checkered" aria-hidden="true"></i> ';
				start.appendChild(document.createTextNode('All lessons complete: try a capstone project'));
			}
		}
		// The "where to start" cards are for first-time visitors; a returning reader gets the Continue button + compact tracks bar.
		var startCards = document.querySelector('.hub-start');
		if (startCards && started) {
			startCards.hidden = true;
			var tracks = el('nav', { 'class': 'hub-tracks', 'aria-label': 'Learning tracks' }, [
				el('span', { 'class': 'hub-tracks-label', text: 'Tracks:' }),
				el('a', { href: 'robotics-1-1.html', text: 'New to robotics' }),
				el('a', { href: 'robotics-4-1.html', text: 'Software & ROS' }),
				el('a', { href: 'robotics-oss.html#oss-track', text: 'Open-Source Track' })
			]);
			startCards.parentNode.insertBefore(tracks, startCards.nextSibling);
		}

		// Only the chapter in progress starts open (Chapter 1 for a new visitor), unless the link points into another one.
		var upNext = nextLesson();
		var openCh = upNext ? chapterOfLesson(upNext.id) : null;
		var hashEl = null;
		try { hashEl = location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (e) { hashEl = null; }
		course.chapters.forEach(function (ch) {
			var header = document.getElementById('chapter-' + ch.id + '-header');
			var kicker = header && header.querySelector('.hltv-chapter-kicker');
			if (!kicker) return;
			var cp = chapterProgress(ch);
			kicker.appendChild(el('span', {
				'class': 'chapter-progress-pill',
				text: (cp.done ? cp.done + ' of ' + cp.total + ' done' : cp.total + ' lessons') + quizScoreText(ch.id)
			}));
			var block = header.closest('.hltv-chapter-block');
			if (!block || ch === openCh || (hashEl && block.contains(hashEl))) return;
			block.classList.add('is-collapsed');
			header.setAttribute('aria-expanded', 'false');
		});
	}

	/* ---------- Lesson and chapter pages: reading time on the Next card, and a bottom bar on small screens ---------- */

	function nextCard() {
		var cards = document.querySelectorAll('.article-footer-nav a.article-nav-card');
		return cards.length ? cards[cards.length - 1] : null;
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
			var toggle = document.getElementById('thesis-mobile-btn');
			if (toggle && toggle.offsetParent !== null) toggle.click();
			var inp = document.querySelector('.nav-search-drawer input[type="search"]') || document.querySelector('.nav-search input[type="search"]');
			if (inp) { inp.focus(); inp.select(); }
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
		markLessonLinks();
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
		else document.body.classList.remove('lesson-layout');
		var meta = document.querySelector('.robotics-article-meta-bar');
		if (!ch || !meta) return;
		var cp = chapterProgress(ch);
		meta.appendChild(el('span', {
			'class': 'article-meta-item chapter-progress-pill',
			text: cp.done + ' of ' + cp.total + ' lessons complete' + quizScoreText(ch.id)
		}));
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
				if (picker) picker.hidden = false;
				root.replaceChildren(el('p', { 'class': 'quiz-load-error', role: 'alert', text: 'The quiz questions for Chapter ' + ch.id + ' could not be loaded. Check your connection, reload the page, or pick a chapter below.' }));
			}
			done();
		});
	}

	// The list of quizzes: how long each one is and how you did. The last card on the page would link to this same
	// list, so here it goes to the glossary.
	function quizIndex(picker) {
		var p = loadProgress().quizzes, counts = course.quizCounts || {};
		Array.prototype.forEach.call(picker.querySelectorAll('.quiz-chapter-list a'), function (a) {
			var id = new URLSearchParams(a.search).get('chapter'), q = p[id], li = a.parentNode;
			if (li.querySelector('.quiz-row-count')) return;
			if (counts[id]) li.appendChild(el('span', { 'class': 'quiz-row-count', text: counts[id] + ' questions' }));
			li.appendChild(el('span', { 'class': 'quiz-row-score' + (q ? ' is-taken' : ''), text: q ? 'Best ' + q.best + '/' + q.total : 'Not taken' }));
		});
		picker.classList.add('has-rows');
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
			if (picker) { picker.hidden = false; quizIndex(picker); }
			return;
		}
		if (picker) picker.hidden = true;

		var headline = document.querySelector('.robotics-article-headline');
		if (headline) headline.textContent = 'Chapter ' + ch.id + ' Quiz: ' + ch.title.replace(/^Extra: /, '');
		document.title = 'Chapter ' + ch.id + ' Quiz — robOSStics';

		root.innerHTML = '';
		var form = el('form', { 'class': 'quiz-form', novalidate: '' });
		root.appendChild(el('p', {
			text: questions.length + ' questions on ' + ch.title.replace(/^Extra: /, '') + '. Pick one answer for each; you see straight away whether it is right. With a keyboard, move between choices with the arrow keys and press Enter to check.'
		}));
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
		root.appendChild(form);
		root.appendChild(progress); // after the form, so that sticky bottom keeps it in view while scrolling
		form.addEventListener('submit', function (e) { e.preventDefault(); });

		function questionBox(qi) { return form.querySelector('fieldset[data-index="' + qi + '"]'); }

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

		// Arrow keys move between the choices of a radio group and select as they go. That must not
		// count as an answer, or a keyboard user could never look through the choices first.
		var arrowNav = false;
		form.addEventListener('keydown', function (e) {
			var input = e.target;
			if (!input || input.type !== 'radio') return;
			arrowNav = e.key.indexOf('Arrow') === 0;
			if (e.key === 'Enter' || e.key === ' ') {
				var picked = input.closest('.quiz-question').querySelector('input:checked');
				if (picked && !picked.disabled) { e.preventDefault(); commit(picked); }
			}
		});
		form.addEventListener('pointerdown', function () { arrowNav = false; });
		form.addEventListener('click', function (e) {
			var input = e.target;
			if (!input || input.type !== 'radio' || input.disabled) return;
			if (arrowNav && e.detail === 0) return; // the click a browser fires for an arrow-key move
			commit(input);
		});

		retry.addEventListener('click', function () {
			var first = -1;
			picks.forEach(function (p, i) {
				if (p !== questions[i].answer) { clearQuestion(i); if (first < 0) first = i; }
			});
			update('Retrying the missed questions.');
			if (first >= 0) {
				var r = form.querySelector('input[name="q' + first + '"]');
				if (r) r.focus();
			}
		});

		restart.addEventListener('click', function () {
			questions.forEach(function (q, i) { clearQuestion(i); });
			update('Started over.');
			var r = form.querySelector('input[name="q0"]');
			if (r) r.focus();
		});
	}

	/* ---------- Glossary page ---------- */

	function initGlossary() {
		var root = document.getElementById('rise-glossary');
		if (!root) return;
		var terms = Object.keys(glossary).sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });
		var where = {};
		allLessons().forEach(function (l) {
			(l.keyTerms || []).forEach(function (t) { (where[t] = where[t] || []).push(l); });
		});
		var filter = el('input', { type: 'search', 'class': 'glossary-filter', placeholder: 'Filter terms', 'aria-label': 'Filter glossary terms' });
		var found = el('p', { 'class': 'map-filter-status', role: 'status' });
		var dl = el('dl', { 'class': 'glossary-list' });
		var rows = terms.map(function (t) {
			var dt = el('dt', { id: termSlug(t), text: t });
			var dd = el('dd', {}, [document.createTextNode(glossary[t] + ' ')]);
			(where[t] || []).forEach(function (l, i) {
				dd.appendChild(document.createTextNode(i ? ', ' : 'See '));
				dd.appendChild(el('a', { href: lessonUrl(l.id), text: 'lesson ' + l.id.replace('-', '.') }));
			});
			if ((where[t] || []).length) dd.appendChild(document.createTextNode('.'));
			dl.appendChild(dt); dl.appendChild(dd);
			return { term: t.toLowerCase() + ' ' + glossary[t].toLowerCase(), dt: dt, dd: dd };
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
			var a = e.target.closest && e.target.closest('a[href^="#"]'), t = a && document.getElementById(a.getAttribute('href').slice(1));
			if (t && t.hidden) { filter.value = ''; filter.dispatchEvent(new Event('input')); }
		}, true);
		// Letter index: one link per starting letter, to the first term with that letter. Terms that start with a symbol or digit go under "#".
		var letters = el('nav', { 'class': 'glossary-letters', 'aria-label': 'Glossary letters' });
		var seen = {};
		terms.forEach(function (t) {
			var c = t.charAt(0).toUpperCase();
			var key = /[A-Z]/.test(c) ? c : '#';
			if (seen[key]) return;
			seen[key] = true;
			letters.appendChild(el('a', { href: '#' + termSlug(t), text: key, 'aria-label': key === '#' ? 'Terms that start with a symbol' : 'Terms starting with ' + key }));
		});
		root.replaceChildren(el('p', { text: terms.length + ' terms used in the course. Each one links to the lessons that use it.' }), filter, found, letters, dl);
		if (location.hash) {
			var target = document.getElementById(location.hash.slice(1));
			if (target) target.scrollIntoView();
		}
	}

	/* ---------- Phase 2 hook: window.RISEBot ---------- */

	function lessonText() {
		var body = document.querySelector('.robotics-article-body');
		if (!body) return '';
		var copy = body.cloneNode(true);
		Array.prototype.forEach.call(
			copy.querySelectorAll('.article-footer-nav, .lesson-complete-panel, .rise-tutor-slot, .learning-objectives, .wp-toc, .lay-infobox, script'),
			function (n) { n.remove(); }
		);
		return copy.textContent.replace(/\s+\n/g, '\n').replace(/[ \t]+/g, ' ').trim();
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
		Array.prototype.forEach.call(document.querySelectorAll('details.check-answer:not([open]), details.deeper:not([open])'), function (d) {
			d.setAttribute('open', '');
			openedForPrint.push(d);
		});
	});
	window.addEventListener('afterprint', function () {
		openedForPrint.forEach(function (d) { d.removeAttribute('open'); });
		openedForPrint = [];
	});

	/* ---------- Boot ---------- */

	function boot() {
		var page = currentPage();
		function ready() {
			if (tutorRenderer) window.RISEBot.registerTutor(tutorRenderer);
			emit('rise:ready', { page: page });
		}
		addEditLink(page);
		initNavSearch();
		if (page.type === 'lesson') { initLesson(page.id, ready); return; }
		if (['chapter', 'hub', 'glossary', 'quiz', 'reference'].indexOf(page.type) === -1) document.body.classList.remove('lesson-layout'); // the course pages get the layout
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
