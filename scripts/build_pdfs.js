#!/usr/bin/env node
/*
	One PDF per chapter: a cover with the contents, every lesson, then the quiz and its answers.

	  node scripts/build_pdfs.js OUTDIR [chapter ...]

	Needs Playwright with Chromium. .github/workflows/chapter-pdfs.yml runs this when the course changes and keeps the
	files on the release "pdf"; the chapter pages link to them (pdf_url in site_sync.py).

	How: each lesson opens in the browser, its scripts run, and what it would print is copied into one page per chapter
	("the book"). Being one document gives it continuous page numbers, bookmarks, and links between its lessons that work
	inside the file. The look comes from the print rules in robotics.css; only the cover and a smaller type are set here.
	The book is printed twice: the first time tells on which page each lesson starts.
*/
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const LIVE = 'https://g34rmeister.github.io/';
const OUT = path.resolve(process.argv[2] || 'pdf');
const ONLY = process.argv.slice(3).map(Number);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
	'.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
// 210 x 279.4 mm: as wide as A4 and as high as US Letter, so it fits on both without being scaled
const PAPER = { width: '210mm', height: '279.4mm' };
const STYLE = `
	body.is-book { font-size: 10pt; line-height: 1.42; }
	body.is-book .robotics-article-body { font-size: 10pt; }
	.book-part { break-before: page; }
	.book-part ol:has(> li[id^="ref-"]) { font-size: 8pt; line-height: 1.35; }
	.book-cover { display: flex; flex-direction: column; min-height: 243mm; }
	.book-cover .book-brand { margin: 22mm 0 0; font-family: var(--wp-serif); font-size: 15pt; }
	.book-cover h1 { margin: 4mm 0 2mm; border: 0; font-family: var(--wp-serif); font-size: 27pt; font-weight: 400; line-height: 1.2; }
	.book-cover .book-line { margin: 0 0 12mm; padding: 0 0 5mm; border-bottom: 1px solid #777; color: #333; }
	.book-contents { margin: 0; padding: 0; list-style: none; font-size: 11pt; }
	.book-contents li { display: flex; align-items: baseline; gap: 2mm; margin: 0 0 2.6mm; }
	.book-contents a { text-decoration: none; }
	.book-contents li::before { content: ""; order: 1; flex: 1; border-bottom: 1px dotted #777; }
	.book-contents b { order: 2; min-width: 2.2em; font-weight: 400; text-align: right; }
	.book-about { margin: auto 0 0; padding: 4mm 0 0; border-top: 1px solid #bbb; font-size: 8.5pt; line-height: 1.5; color: #333; }
	.book-about p { margin: 0 0 1mm; }`;

const course = (() => {
	const window = {};
	new Function('window', fs.readFileSync(path.join(ROOT, 'assets/js/course-data.js'), 'utf8'))(window);
	return window.RISE_COURSE;
})();
const escape = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pageOfLesson = lesson => `robotics-${lesson.id}.html`;
const label = lesson => `${lesson.id.replace('-', '.')} ${lesson.title.replace(/^\d+\.\d+\s+/, '')}`;

const books = {}; // the books, served next to the site's own files
const server = http.createServer((req, res) => {
	const name = decodeURIComponent(req.url.split('?')[0]), file = path.join(ROOT, name);
	if (books[name]) { res.writeHead(200, { 'Content-Type': TYPES['.html'] }); res.end(books[name]); return; }
	if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
	res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
	fs.createReadStream(file).pipe(res);
});

/* Runs in a lesson's own page, in print mode: the HTML of what it prints. `mark` goes behind every id so that lessons do not
   clash (behind, because the CSS looks for ids that start with "ref-"); `marks` has the mark of each page of this chapter. */
function copyPage({ mark, marks, live }) {
	window.dispatchEvent(new Event('beforeprint')); // opens the folds and draws the 3D pictures at paper size
	const page = document.querySelector('.robotics-article-container'), copy = page.cloneNode(true);
	const real = [...page.querySelectorAll('*')], twin = [...copy.querySelectorAll('*')];
	const drop = '.article-breadcrumb-bar, .lay-tagline, .robotics-article-meta-bar, .lay-infobox, script, noscript, link, template';
	real.forEach((e, i) => {
		// A hidden <summary> stays: without one the browser prints its own, "Details"
		if (e.matches(drop) || (getComputedStyle(e).display === 'none' && !e.closest('svg, .katex, summary'))) { twin[i].setAttribute('data-gone', ''); return; }
		if (e.tagName !== 'CANVAS') return;
		const img = document.createElement('img');
		img.src = e.toDataURL('image/png'); img.alt = e.getAttribute('aria-label') || ''; img.className = e.className;
		img.setAttribute('style', (e.getAttribute('style') || '') + `;width:${e.getBoundingClientRect().width}px;max-width:100%;height:auto`);
		twin[i].replaceWith(img);
	});
	copy.querySelectorAll('[data-gone]').forEach(e => e.remove());
	const here = location.href.split('#')[0];
	copy.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => {
		let v = a.value;
		if (a.name === 'id') v += mark;
		else if (/^(for|headers|aria-(labelledby|describedby|controls|owns|details))$/.test(a.name)) v = v.trim().split(/\s+/).map(x => x + mark).join(' ');
		else if (v.includes('url(#')) v = v.replace(/url\(#([^)]+)\)/g, `url(#$1${mark})`);
		else if (/^(xlink:)?href$/.test(a.name) && v[0] === '#' && e.tagName !== 'A') v += mark;
		else if (a.name === 'loading') v = 'eager';
		else if (a.name === 'href' && e.tagName === 'A') {
			const to = new URL(v, here), name = to.pathname.split('/').pop();
			const near = to.href.split('#')[0] === here ? mark : to.origin === location.origin && !to.search && marks[name];
			if (near) v = (to.hash.length > 1 ? to.hash : '#top') + near;
			else if (to.origin === location.origin) v = live + name + to.search + to.hash;
		}
		if (v !== a.value) e.setAttribute(a.name, v);
	}));
	return copy.innerHTML;
}

/* The page on which each marked id lands, read from the PDF: Chromium writes pages and named targets as plain text. */
function pageOf(pdf, id) {
	const text = pdf.toString('latin1');
	const pages = [...text.matchAll(/(?:^|\n)(\d+) 0 obj\s*<<\/Type \/Page\b(?!s)/g)].map(m => +m[1]).sort((a, b) => a - b);
	const target = text.match(new RegExp(`/${id} \\[(\\d+) 0 R`));
	return target ? pages.indexOf(+target[1]) + 1 : 0;
}

(async () => {
	fs.mkdirSync(OUT, { recursive: true });
	await new Promise(r => server.listen(0, '127.0.0.1', r));
	const base = `http://127.0.0.1:${server.address().port}/`;
	const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
	const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light', deviceScaleFactor: 2 });
	await context.addInitScript(() => { window.print = () => {}; }); // the quiz's print button opens a dialog
	const problems = [];

	async function take(url, mark, marks, prepare) {
		const page = await context.newPage();
		page.on('pageerror', e => problems.push(`${url}: ${e.message}`));
		page.on('response', r => { if (r.status() >= 400) problems.push(`${url}: ${r.status()} for ${r.url()}`); });
		await page.goto(base + url, { waitUntil: 'networkidle' });
		if (prepare) await prepare(page);
		await page.emulateMedia({ media: 'print', colorScheme: 'light' });
		await page.waitForTimeout(250);
		const html = await page.evaluate(copyPage, { mark, marks, live: LIVE });
		await page.close();
		return `<div class="book-part robotics-article-container">${html}</div>`;
	}

	const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
	for (const ch of course.chapters.filter(c => !ONLY.length || ONLY.includes(c.id))) {
		const started = Date.now(), name = `Chapter ${ch.id}: ${ch.title.replace(/^Extra: /, '')}`, marks = {};
		ch.lessons.forEach(l => { marks[pageOfLesson(l)] = '--' + l.id; });
		const parts = [];
		for (const l of ch.lessons) parts.push(await take(pageOfLesson(l), '--' + l.id, marks));
		parts.push(await take(`robotics-quiz.html?chapter=${ch.id}`, '--quiz', marks, p => p.getByRole('button', { name: 'Print with the answers' }).click()));
		const minutes = ch.lessons.reduce((n, l) => n + l.minutes, 0);
		const lines = ch.lessons.map(l => ['--' + l.id, label(l)]).concat([['--quiz', `Quiz, with answers (${course.quizCounts[ch.id]} questions)`]]);

		const compose = pages => `<!doctype html>
<html lang="en" data-theme="light"><head><meta charset="utf-8"><title>${escape(name)} - robOSStics</title>
<link rel="stylesheet" href="assets/css/fontawesome-all.min.css"><link rel="stylesheet" href="assets/vendor/katex/katex.min.css"><link rel="stylesheet" href="assets/css/robotics.css">
<style>${STYLE}</style></head>
<body class="lesson-layout quiz-open print-key is-book"><div id="page-wrapper"><main id="main">
<div class="book-cover robotics-article-container">
<p class="book-brand">robOSStics</p>
<h1>${escape(name)}</h1>
<p class="book-line">Learn to program robots, with open-source software. ${ch.lessons.length} lessons, about ${minutes} minutes of reading.</p>
<ol class="book-contents">${lines.map(([mark, text], i) => `<li><a href="#top${mark}">${escape(text)}</a><b>${pages[i] || ''}</b></li>`).join('')}</ol>
<div class="book-about">
<p>By Gerald L&ecirc;, Louisiana State University. Made from the course pages on ${today}. The pages online are kept up to date, and their drawings and simulators can be tried out: <a href="${LIVE}${ch.url}">${LIVE.slice(8)}${ch.url}</a></p>
<p>Text: <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Code: Apache 2.0. Photos: the licence named under each one.</p>
</div></div>
${parts.join('\n')}
</main></div></body></html>`;

		async function print(pages) {
			books[`/book-${ch.id}.html`] = compose(pages);
			const book = await context.newPage();
			await book.goto(`${base}book-${ch.id}.html`, { waitUntil: 'networkidle' });
			const blank = await book.evaluate(async () => {
				await document.fonts.ready;
				await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
				return [...document.images].filter(i => !i.naturalWidth).map(i => i.src.slice(0, 120));
			});
			blank.forEach(src => problems.push(`chapter ${ch.id}: image did not load: ${src}`));
			const pdf = await book.pdf({ ...PAPER, printBackground: true, outline: true, tagged: true, displayHeaderFooter: true, headerTemplate: '<span></span>',
				footerTemplate: `<div style="width:100%;padding:0 15mm;font:8px Helvetica,Arial,sans-serif;color:#444;display:flex;justify-content:space-between"><span>robOSStics &middot; ${escape(name)}</span><span class="pageNumber"></span></div>` });
			await book.close();
			return pdf;
		}
		const find = pdf => lines.map(([mark]) => pageOf(pdf, 'top' + mark));
		const pages = find(await print([])), pdf = await print(pages);
		if (pages.some(n => !n) || find(pdf).join() !== pages.join()) problems.push(`chapter ${ch.id}: page numbers in the contents are not certain: ${pages.join()} then ${find(pdf).join()}`);
		const file = `robosstics-chapter-${ch.id}.pdf`;
		fs.writeFileSync(path.join(OUT, file), pdf);
		console.log(`${file}: ${(pdf.toString('latin1').match(/\/Type \/Page\b(?!s)/g) || []).length} pages, ${(pdf.length / 1e6).toFixed(1)} MB, ${Math.round((Date.now() - started) / 1000)} s`);
	}
	await browser.close();
	server.close();
	if (problems.length) { console.error('\nProblems:\n' + [...new Set(problems)].join('\n')); process.exit(1); }
})();
