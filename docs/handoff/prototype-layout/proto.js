(function () {
	'use strict';
	const root = document.documentElement;
	const $ = (s, el) => (el || document).querySelector(s);
	const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
	const store = {
		get(k, d) { try { const v = localStorage.getItem('proto13.' + k); return v === null ? d : v; } catch (e) { return d; } },
		set(k, v) { try { localStorage.setItem('proto13.' + k, v); } catch (e) { /* private window */ } }
	};
	const phone = window.matchMedia('(max-width: 719px)');
	const narrow = window.matchMedia('(max-width: 1099px)');
	const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

	/* ---------- Appearance ---------- */
	function applyPrefs() {
		const text = store.get('text', 'standard'), width = store.get('width', 'standard'), theme = store.get('theme', 'auto'), toc = store.get('toc', 'shown');
		if (text === 'standard') delete root.dataset.text; else root.dataset.text = text;
		if (width === 'standard') delete root.dataset.width; else root.dataset.width = width;
		if (theme === 'auto') root.removeAttribute('data-theme'); else root.dataset.theme = theme;
		if (toc === 'shown') delete root.dataset.toc; else root.dataset.toc = toc;
		[['text', text], ['width', width], ['theme', theme], ['toc', toc]].forEach(([name, val]) => {
			const r = $$('input[name="' + name + '"]').find(i => i.value === val);
			if (r) r.checked = true;
		});
	}
	$$('#appearance-panel input[type="radio"]').forEach(r => r.addEventListener('change', () => {
		store.set(r.name, r.value);
		applyPrefs();
		queueUpdate();
	}));
	applyPrefs();

	/* ---------- Dropdown panels ---------- */
	const panels = [[$('#menu-btn'), $('#menu-panel')], [$('#appearance-btn'), $('#appearance-panel')]];
	function closePanels(except) {
		panels.forEach(([b, p]) => { if (p !== except) { p.hidden = true; b.setAttribute('aria-expanded', 'false'); } });
		if (except !== toc) closeToc();
	}
	panels.forEach(([btn, panel]) => btn.addEventListener('click', e => {
		e.stopPropagation();
		const open = panel.hidden;
		closePanels(panel);
		panel.hidden = !open;
		btn.setAttribute('aria-expanded', String(open));
	}));
	document.addEventListener('click', e => {
		if (e.target.closest('.panel, .toc.is-open, #toc-btn, #toc-btn-bottom, .search, #search-open, .ref-pop, sup a')) return;
		closePanels(null);
		hideResults();
		hideRef();
	});
	document.addEventListener('keydown', e => {
		if (e.key !== 'Escape') return;
		closePanels(null); hideResults(); hideRef();
		$('#hdr').classList.remove('search-open');
	});

	/* ---------- Sections: ids, contents list, phone folding ---------- */
	const article = $('#article');
	const headings = $$('h2.article-section-title', article);
	const tocList = $('#toc-list');
	const sections = headings.map((h, i) => {
		const m = h.textContent.trim().match(/^(\d+)\.\s*(.*)$/);
		const num = m ? m[1] : String(i + 1).padStart(2, '0');
		const title = m ? m[2] : h.textContent.trim();
		h.id = h.id || 's-' + num;
		const sec = document.createElement('section');
		sec.className = 'sec';
		h.before(sec);
		const body = document.createElement('div');
		body.className = 'sec-body';
		let n = h.nextSibling;
		while (n && !(n.nodeType === 1 && (n.matches('h2.article-section-title') || n.matches('.article-footer-nav')))) {
			const next = n.nextSibling;
			body.appendChild(n);
			n = next;
		}
		sec.append(h, body);
		const chev = document.createElement('button');
		chev.type = 'button';
		chev.className = 'sec-chev';
		chev.setAttribute('aria-label', 'Show or hide section ' + num);
		chev.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
		h.appendChild(chev);
		const li = document.createElement('li');
		li.innerHTML = '<a href="#' + h.id + '" data-idx="' + i + '"><span class="n">' + num + '</span><span></span></a>';
		li.querySelector('span:last-child').textContent = title;
		tocList.appendChild(li);
		return { h, sec, body, num, title, text: body.textContent.replace(/\s+/g, ' ') };
	});
	const tocLinks = $$('a', tocList);

	function setExpanded(s, open) {
		s.sec.classList.toggle('is-collapsed', !open);
		s.h.querySelector('.sec-chev').setAttribute('aria-expanded', String(open));
	}
	sections.forEach((s, i) => setExpanded(s, i === 0));
	sections.forEach(s => s.h.addEventListener('click', e => {
		if (!phone.matches || e.target.closest('a')) return;
		setExpanded(s, s.sec.classList.contains('is-collapsed'));
		queueUpdate();
	}));
	function openTarget(id) {
		const el = document.getElementById(id);
		if (!el) return;
		const s = sections.find(x => x.sec.contains(el));
		if (s) setExpanded(s, true);
		const d = el.closest('details');
		if (d) d.open = true;
	}

	/* ---------- References: folded by default, like a Wikipedia reflist ---------- */
	const refSec = sections.find(s => /^references$/i.test(s.title));
	const refOl = refSec && refSec.body.querySelector('ol');
	if (refOl) {
		const n = refOl.children.length;
		const d = document.createElement('details');
		d.className = 'reflist';
		const sum = document.createElement('summary');
		const label = () => { sum.textContent = d.open ? 'Hide the references' : 'Show all ' + n + ' references'; };
		refOl.before(d);
		d.append(sum, refOl);
		label();
		d.addEventListener('toggle', () => { label(); queueUpdate(); });
	}
	document.addEventListener('click', e => {
		const a = e.target.closest('a[href^="#"]');
		if (!a || a.closest('sup')) return;
		const id = a.getAttribute('href').slice(1);
		if (id) openTarget(id);
		if (a.closest('#toc')) closeToc();
	});

	/* ---------- Contents column / dropdown ---------- */
	const toc = $('#toc');
	const tocButtons = [$('#toc-btn'), $('#toc-btn-bottom')];
	function closeToc() { toc.classList.remove('is-open'); tocButtons.forEach(b => b.setAttribute('aria-expanded', 'false')); }
	tocButtons.forEach(b => b.addEventListener('click', e => {
		e.stopPropagation();
		const open = !toc.classList.contains('is-open');
		closePanels(toc);
		toc.classList.toggle('is-open', open);
		tocButtons.forEach(x => x.setAttribute('aria-expanded', String(open)));
		if (open) scrollTocToCurrent();
	}));
	$('#toc-hide').addEventListener('click', () => {
		if (toc.classList.contains('is-open')) { closeToc(); return; }
		store.set('toc', 'hidden');
		applyPrefs();
	});

	/* ---------- Reading position: header, contents, progress ---------- */
	const hdr = $('#hdr');
	const hdrSection = $('#hdr-section');
	const bar = $('#progress-bar');
	let current = -2, queued = false;
	function scrollTocToCurrent() {
		const a = tocLinks[current + 1];
		if (a && toc.scrollHeight > toc.clientHeight) toc.scrollTop = a.offsetTop - toc.clientHeight / 2;
	}
	function update() {
		queued = false;
		const line = hdr.getBoundingClientRect().bottom + 40;
		let idx = -1;
		sections.forEach((s, i) => { if (s.h.getBoundingClientRect().top <= line) idx = i; });
		if (idx !== current) {
			current = idx;
			tocLinks.forEach((a, i) => i === idx + 1 ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
			hdrSection.textContent = idx < 0 ? 'Start here' : sections[idx].num + '. ' + sections[idx].title;
			scrollTocToCurrent();
		}
		const r = article.getBoundingClientRect();
		const span = r.height - window.innerHeight * 0.6;
		const p = Math.min(1, Math.max(0, (line - r.top) / Math.max(span, 1)));
		bar.style.width = (p * 100).toFixed(2) + '%';
		const h1 = $('#lesson-title').getBoundingClientRect();
		hdr.classList.toggle('is-condensed', h1.bottom < hdr.getBoundingClientRect().bottom);
	}
	function queueUpdate() { if (!queued) { queued = true; requestAnimationFrame(update); } }
	window.addEventListener('scroll', queueUpdate, { passive: true });
	window.addEventListener('resize', queueUpdate);
	update();

	/* ---------- Search this lesson ---------- */
	const q = $('#q'), results = $('#q-results');
	const terms = $$('.chips span').map(s => s.textContent);
	function hideResults() { results.hidden = true; }
	function esc(s) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
	function search() {
		const term = q.value.trim().toLowerCase();
		if (term.length < 2) { hideResults(); return; }
		const hits = [];
		sections.forEach(s => {
			const inTitle = s.title.toLowerCase().includes(term);
			const at = s.text.toLowerCase().indexOf(term);
			if (!inTitle && at < 0) return;
			let snip = '';
			if (at >= 0) {
				const from = Math.max(0, at - 40);
				snip = (from ? '…' : '') + s.text.slice(from, at + term.length + 60).trim() + '…';
			}
			hits.push({ s, score: inTitle ? 0 : 1, snip });
		});
		hits.sort((a, b) => a.score - b.score);
		const isTerm = terms.find(t => t.toLowerCase() === term);
		let html = hits.slice(0, 8).map(h => '<li><a href="#' + h.s.h.id + '">' + esc(h.s.num + '. ' + h.s.title) + (h.snip ? '<small>' + esc(h.snip) + '</small>' : '') + '</a></li>').join('');
		if (!html) html = '<li class="empty">Nothing in this lesson matches “' + esc(q.value.trim()) + '”. Searching the whole course works on the live site.</li>';
		if (isTerm) html = '<li class="empty">“' + esc(isTerm) + '” is a key term of this lesson.</li>' + html;
		results.innerHTML = html;
		results.hidden = false;
	}
	q.addEventListener('input', search);
	q.addEventListener('focus', search);
	$('#search-form').addEventListener('submit', e => {
		e.preventDefault();
		const first = results.querySelector('a');
		if (first) first.click();
	});
	results.addEventListener('click', e => {
		const a = e.target.closest('a');
		if (!a) return;
		hideResults();
		hdr.classList.remove('search-open');
	});
	$('#search-open').addEventListener('click', e => {
		e.stopPropagation();
		hdr.classList.add('search-open');
		q.focus();
	});
	q.addEventListener('blur', () => setTimeout(() => {
		if (!q.value && !results.matches(':hover')) hdr.classList.remove('search-open');
	}, 150));

	/* ---------- Reference previews ---------- */
	const pop = $('#ref-pop');
	let showTimer = 0, hideTimer = 0, popFor = null;
	function hideRef() { clearTimeout(showTimer); pop.hidden = true; popFor = null; }
	function showRef(a) {
		const id = a.getAttribute('href').slice(1);
		const li = document.getElementById(id);
		if (!li) return;
		clearTimeout(hideTimer);
		popFor = a;
		pop.innerHTML = '<span class="ref-n">Reference ' + id.replace('ref-', '') + '</span>';
		const body = document.createElement('div');
		body.innerHTML = li.innerHTML;
		$$('[id]', body).forEach(n => n.removeAttribute('id'));
		pop.appendChild(body);
		const go = document.createElement('a');
		go.className = 'ref-go';
		go.href = '#' + id;
		go.textContent = 'Go to the reference list';
		go.addEventListener('click', () => { openTarget(id); hideRef(); });
		pop.appendChild(go);
		pop.hidden = false;
		if (phone.matches) return;
		const r = a.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
		let left = Math.min(Math.max(12, r.left - 20), window.innerWidth - w - 12);
		let top = r.bottom + 8;
		if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 8);
		pop.style.left = left + 'px';
		pop.style.top = top + 'px';
	}
	$$('sup a[href^="#ref-"]', article).forEach(a => {
		a.addEventListener('mouseenter', () => { if (!finePointer.matches) return; clearTimeout(showTimer); showTimer = setTimeout(() => showRef(a), 250); });
		a.addEventListener('mouseleave', () => { clearTimeout(showTimer); hideTimer = setTimeout(hideRef, 250); });
		a.addEventListener('focus', () => showRef(a));
		a.addEventListener('blur', () => { hideTimer = setTimeout(() => { if (!pop.contains(document.activeElement)) hideRef(); }, 200); });
		a.addEventListener('click', e => {
			if (phone.matches || !finePointer.matches) {
				e.preventDefault();
				if (popFor === a && !pop.hidden) hideRef(); else showRef(a);
			} else {
				openTarget(a.getAttribute('href').slice(1));
				hideRef();
			}
		});
	});
	pop.addEventListener('mouseenter', () => clearTimeout(hideTimer));
	pop.addEventListener('mouseleave', () => { hideTimer = setTimeout(hideRef, 250); });
	window.addEventListener('scroll', () => { if (!pop.hidden && !phone.matches) hideRef(); }, { passive: true });

	/* ---------- Infobox, read button, note ---------- */
	const info = $('#infobox');
	function infoState() { info.open = !phone.matches; }
	infoState();
	phone.addEventListener('change', () => { infoState(); queueUpdate(); });
	narrow.addEventListener('change', closeToc);
	info.querySelector('summary').addEventListener('click', e => { if (!phone.matches) e.preventDefault(); });

	const dotsLabel = $('#dots-label');
	$$('.dots a').forEach(a => {
		const show = () => { dotsLabel.textContent = a.dataset.name; };
		const clear = () => { dotsLabel.textContent = ''; };
		a.addEventListener('mouseenter', show);
		a.addEventListener('focus', show);
		a.addEventListener('mouseleave', clear);
		a.addEventListener('blur', clear);
	});

	const readBtn = $('#read-btn');
	function readState(on) { readBtn.setAttribute('aria-pressed', String(on)); readBtn.textContent = on ? '✓ Read' : 'Mark as read'; }
	readState(store.get('read', '0') === '1');
	readBtn.addEventListener('click', () => { const on = readBtn.getAttribute('aria-pressed') !== 'true'; store.set('read', on ? '1' : '0'); readState(on); });

	const note = $('#proto-note');
	if (store.get('note', 'shown') === 'hidden') note.hidden = true;
	$('#proto-hide').addEventListener('click', () => { note.hidden = true; store.set('note', 'hidden'); queueUpdate(); });
})();
