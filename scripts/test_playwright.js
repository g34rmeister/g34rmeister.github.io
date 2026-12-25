// Layout and quiz checks for every course page, in a real browser.
// Runs locally (node scripts/test_playwright.js) and in CI (.github/workflows/site-hygiene.yml).
// Playwright is loaded from the project, then from the global npm folder.
const fs = require('fs');
const http = require('http');
const path = require('path');

function loadPlaywright() {
  try { return require('playwright'); } catch (e) { /* fall through */ }
  const root = require('child_process').execSync('npm root -g').toString().trim();
  return require(path.join(root, 'playwright'));
}
const { chromium } = loadPlaywright();

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.pdf': 'application/pdf',
  '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.zip': 'application/zip' };

// Small static server, so pages load the same way they do on GitHub Pages.
function serve() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
    let file = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
    if (!fs.existsSync(file) && fs.existsSync(file + '.html')) file += '.html'; // GitHub Pages does this too
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end(); return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

const pages = fs.readdirSync(ROOT).filter(f => /^robotics.*\.html$/.test(f)).sort();
const viewports = [
  { width: 1280, height: 800, name: '1280px desktop' },
  { width: 375, height: 667, name: '375px mobile' },
  { width: 320, height: 568, name: '320px mobile' }
];

(async () => {
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
  // A page that hangs while it opens gets one more try. It happened once in 200 runs on GitHub's machines, and a failed run holds back publishing.
  const first = await browser.newPage(), Page = Object.getPrototypeOf(first), open = Page.goto;
  Page.goto = function (url, how) {
    return open.call(this, url, how).catch(async e => {
      if (e.name !== 'TimeoutError') throw e;
      console.log(`(second try: ${url})`);
      await open.call(this, 'about:blank'); // else a link with a # only scrolls the page that hangs
      return open.call(this, url, how);
    });
  };
  await first.close();
  let totalErrors = 0;

  for (const vp of viewports) {
    console.log(`\n=== ${vp.name}: ${pages.length} pages ===`);
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    for (const name of pages) {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
      await page.goto(base + name, { waitUntil: 'networkidle' });
      const widths = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      if (errors.length) { console.error(`FAIL: ${name} had JS errors:`, errors); totalErrors++; }
      if (widths[0] > widths[1] + 1) { console.error(`FAIL: ${name} scrolls sideways (scrollWidth=${widths[0]}, clientWidth=${widths[1]})`); totalErrors++; }
      if (!errors.length && widths[0] <= widths[1] + 1) process.stdout.write('.');
      await page.close();
    }
    await context.close();
  }

  // Every chapter quiz should score full marks when the answers from course-data.js are picked.
  console.log('\n\n=== Chapter quizzes (full marks) ===');
  const sandbox = { window: {} };
  new Function('window', fs.readFileSync(path.join(ROOT, 'assets/js/course-data.js'), 'utf8'))(sandbox.window);
  // Questions live in assets/js/quiz/ch<N>.js (each adds itself to window.RISE_COURSE.quizzes); the answers are read from there.
  for (const f of fs.readdirSync(path.join(ROOT, 'assets/js/quiz')).filter(n => /^ch\d+\.js$/.test(n)).sort()) {
    new Function('window', fs.readFileSync(path.join(ROOT, 'assets/js/quiz', f), 'utf8'))(sandbox.window);
  }
  const quizzes = sandbox.window.RISE_COURSE.quizzes;
  const quizPage = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  for (const ch of Object.keys(quizzes)) {
    await quizPage.goto(`${base}robotics-quiz.html?chapter=${ch}`, { waitUntil: 'networkidle' });
    // Same order as learning.js: by lesson number, keeping data order within a lesson
    const order = id => id.split('-').map(Number);
    const questions = quizzes[ch].map((q, i) => ({ q, i }))
      .sort((a, b) => order(a.q.lesson)[0] - order(b.q.lesson)[0] || order(a.q.lesson)[1] - order(b.q.lesson)[1] || a.i - b.i)
      .map(x => x.q);
    for (let i = 0; i < questions.length; i++) {
      await quizPage.check(`input[name="q${i}"][value="${questions[i].answer}"]`);
    }
    const status = await quizPage.locator('.quiz-result').textContent();
    const wrong = await quizPage.locator('.quiz-question.is-wrong').count();
    const full = `Final score: ${questions.length} out of ${questions.length}.`;
    if (wrong || !status.includes(full)) { console.error(`FAIL: chapter ${ch} quiz: ${wrong} wrong, result "${status}"`); totalErrors++; }
    else console.log(`PASS: chapter ${ch} quiz, ${questions.length} questions`);
  }

  // One wrong answer first: feedback must name the correct choice, and retry must reset only that question
  {
    const ch = Object.keys(quizzes)[0];
    await quizPage.goto(`${base}robotics-quiz.html?chapter=${ch}`, { waitUntil: 'networkidle' });
    const text = await quizPage.locator('.quiz-question').first().locator('.quiz-choice span').allTextContents();
    // Find the correct choice text for question 0 by answering wrongly: the feedback reveals it
    await quizPage.locator('input[name="q0"][value="0"]').check();
    let fb = await quizPage.locator('.quiz-question').first().locator('.quiz-feedback').textContent();
    if (/Correct\./.test(fb)) {
      await quizPage.goto(`${base}robotics-quiz.html?chapter=${ch}`, { waitUntil: 'networkidle' });
      await quizPage.locator('input[name="q0"][value="1"]').check();
      fb = await quizPage.locator('.quiz-question').first().locator('.quiz-feedback').textContent();
    }
    const named = text.some(t => fb.includes(`The answer is "${t.trim()}"`));
    const locked = await quizPage.locator('input[name="q0"]').first().isDisabled();
    const prog = await quizPage.locator('.quiz-progress').textContent();
    if (!named || !locked || !/1 of \d+ answered, 0 correct/.test(prog)) { console.error(`FAIL: chapter ${ch} wrong-answer feedback ("${fb}", locked=${locked}, "${prog}")`); totalErrors++; }
    else console.log(`PASS: chapter ${ch} wrong answer names the correct choice, locks, shows progress`);
  }

  // Lessons: "Check yourself" sits before the References heading, is a real h2 and is listed in both contents lists.
  console.log('\n=== Check yourself placement ===');
  {
    const pg = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    for (const name of ['robotics-1-1.html', 'robotics-4-4.html', 'robotics-3-5.html']) {
      await pg.goto(base + name, { waitUntil: 'networkidle' });
      await pg.waitForSelector('#check-yourself', { timeout: 10000 }).catch(() => {});
      const r = await pg.evaluate(() => {
        const box = document.getElementById('check-yourself');
        const refs = [...document.querySelectorAll('.robotics-article-body h2')].find(h => /References\s*$/.test(h.textContent));
        const toc = sel => [...document.querySelectorAll(sel + ' a')].map(a => a.getAttribute('href'));
        return { box: !!box, h2: !!(box && box.querySelector('h2')), before: !!(box && refs && (box.compareDocumentPosition(refs) & Node.DOCUMENT_POSITION_FOLLOWING)),
          kp: !!document.querySelector('.key-points') && !!box && !!(document.querySelector('.key-points').compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING),
          main: toc('nav.wp-toc').includes('#check-yourself'), side: toc('nav.wp-toc-side').includes('#check-yourself'),
          order: toc('nav.wp-toc').indexOf('#check-yourself') === toc('nav.wp-toc').length - 2 };
      });
      if (!r.box || !r.h2 || !r.before || !r.kp || !r.main || !r.side || !r.order) { console.error(`FAIL: ${name} check-yourself ${JSON.stringify(r)}`); totalErrors++; }
      else console.log(`PASS: ${name} Check yourself after Key points, before References, in both contents lists`);
    }
    // With the keyboard: the arrow keys only look through the choices, Enter answers, and that answer is noted for the review.
    await pg.goto(base + 'robotics-1-1.html', { waitUntil: 'networkidle' }); await pg.locator('#sc0-0').focus(); await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('ArrowDown');
    const sc = () => pg.evaluate(() => [document.querySelector('.self-check .quiz-feedback').hidden, Object.values((JSON.parse(localStorage.getItem('robosstics-review-v1')) || { q: {} }).q).length]);
    const looking = await sc(); await pg.keyboard.press('Enter'); const answered = await sc();
    if (looking.join() === 'true,0' && answered.join() === 'false,1') console.log('PASS: Check yourself: arrow keys look, Enter answers and is noted'); else { console.error('FAIL: Check yourself with the keyboard: ' + JSON.stringify([looking, answered])); totalErrors++; }
    // Layout round: hub starts with one chapter open and start cards; lessons get a bottom bar below 1200px and a filled Next card.
    {
      const hp = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      await hp.goto(base + 'robotics.html', { waitUntil: 'networkidle' });
      const hub = await hp.evaluate(() => ({ open: document.querySelectorAll('.hltv-chapter-block:not(.is-collapsed)').length,
        pills: document.querySelectorAll('.chapter-progress-pill').length, blocks: document.querySelectorAll('.hltv-chapter-block').length,
        cards: document.querySelectorAll('.hub-start:not([hidden]) .hub-start-card').length,
        // One button above the cards. initHub turns it into "Continue" for a returning reader.
        button: [...document.querySelectorAll('.thesis-masthead-actions a')].filter(a => a.offsetParent).map(a => a.textContent.trim() + ' ' + a.getAttribute('href')).join(),
        // The chapter list sits in a centred column: a dropped .robotics-container rule once let it run edge to edge.
        gutter: Math.round(document.querySelector('.robotics-container').getBoundingClientRect().left) }));
      await hp.evaluate(() => localStorage.setItem('rise-progress-v1', JSON.stringify({ migrated: 3, completed: { '1-1': 1 }, quizzes: {} }))); await hp.reload({ waitUntil: 'networkidle' });
      const back = await hp.evaluate(() => ({ button: [...document.querySelectorAll('.thesis-masthead-actions a')].map(a => a.textContent.trim() + ' ' + a.getAttribute('href')).join(), line: document.querySelector('.hub-resume-meta').textContent, cards: [...document.querySelectorAll('.hub-start-card')].filter(a => a.offsetParent).length }));
      await hp.evaluate(() => { const all = {}; RISE_COURSE.chapters.forEach(c => c.lessons.forEach(l => { all[l.id] = 1; })); localStorage.setItem('rise-progress-v1', JSON.stringify({ migrated: 3, completed: all, quizzes: {} })); }); await hp.reload({ waitUntil: 'networkidle' });
      const end = await hp.evaluate(() => document.querySelector('.thesis-masthead-actions').innerText.trim());
      await hp.evaluate(() => localStorage.removeItem('rise-progress-v1'));
      if (end !== 'All lessons complete: try a capstone project' || hub.button !== 'Start here robotics-start-here.html' || !/^Continue: 1\.2 .* robotics-1-2\.html$/.test(back.button) || !/lesson 2 of 7$/.test(back.line) || back.cards) { console.error(`FAIL: the button of the course home ${JSON.stringify([hub.button, back, end])}`); totalErrors++; }
      else console.log('PASS: the course home has one button: Start here for a new visitor, Continue for a returning reader, a capstone at the end');
      if (hub.open !== 1 || hub.pills !== hub.blocks || hub.cards !== 3 || hub.gutter < 40) { console.error(`FAIL: hub layout ${JSON.stringify(hub)}`); totalErrors++; }
      else console.log('PASS: hub opens one chapter, labels every chapter and shows three start cards to a new visitor');
      await hp.setViewportSize({ width: 375, height: 760 });
      await hp.goto(base + 'robotics-4-4.html', { waitUntil: 'networkidle' });
      const bar = await hp.evaluate(() => { const b = document.querySelector('.lesson-bottom-bar'); const n = document.querySelector('.article-footer-nav a.article-nav-card:last-child');
        return { shown: !!b && getComputedStyle(b).display !== 'none', links: b ? b.querySelectorAll('a').length : 0, next: b && b.querySelector('.lesson-bottom-next') ? b.querySelector('.lesson-bottom-next').getAttribute('href') : '',
          time: !!(n && n.querySelector('.article-nav-time')), overflow: document.documentElement.scrollWidth - window.innerWidth }; });
      if (!bar.shown || bar.links !== 3 || bar.next !== 'robotics-4-5.html' || !bar.time || bar.overflow > 0) { console.error(`FAIL: lesson bottom bar ${JSON.stringify(bar)}`); totalErrors++; }
      else console.log('PASS: phone lesson has the bottom bar (chapter, contents, next) and a reading time on the Next card');
      await hp.close();
    }
    // Opened at #ref-3 the page must still show that reference after the box is inserted.
    await pg.goto(base + 'robotics-1-1.html#ref-3', { waitUntil: 'networkidle' });
    await pg.waitForSelector('#check-yourself');
    // The browser scrolls smoothly to the fragment, so wait for it to arrive.
    await pg.waitForFunction(() => { const t = document.getElementById('ref-3').getBoundingClientRect().top; return t > 60 && t < 400; }, null, { timeout: 8000 }).catch(() => {});
    const top = await pg.evaluate(() => document.getElementById('ref-3').getBoundingClientRect().top);
    if (top < 60 || top > 400) { console.error(`FAIL: #ref-3 at ${top}px after the quiz box loaded`); totalErrors++; }
    else console.log('PASS: page opened at #ref-3 still shows that reference');
    // Wayfinding: breadcrumb nav, position line with previous/next, citation backlinks, icons hidden from assistive tech.
    await pg.goto(base + 'robotics-4-4.html', { waitUntil: 'networkidle' });
    const w = await pg.evaluate(() => ({
      crumb: !!document.querySelector('nav[aria-label="Breadcrumb"] [aria-current="page"]'),
      quick: /lesson 4 of \d+/.test((document.querySelector('.lesson-quicknav') || {}).textContent || '') && document.querySelectorAll('.lesson-quicknav a').length === 2,
      back: document.querySelectorAll('li[id^="ref-"] .ref-backlinks a').length > 0,
      icons: document.querySelectorAll('i.fas:not([aria-hidden]), i.far:not([aria-hidden]), i.fab:not([aria-hidden])').length,
      navCurrent: !!document.querySelector('.nav-menu-list a[aria-current="page"]')
    }));
    if (!w.crumb || !w.quick || !w.back || w.icons || !w.navCurrent) { console.error(`FAIL: wayfinding ${JSON.stringify(w)}`); totalErrors++; }
    else console.log('PASS: breadcrumb nav, position line, citation backlinks, hidden icons, aria-current in menu');
    // Lesson layout (2026-12-02, the approved 1.3 prototype): infobox in the right rail, page tabs, contents as a sticky
    // column, a header that condenses to the lesson and section; on phones folded sections and a contents sheet.
    {
      const lp = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await lp.goto(base + 'robotics-1-3.html', { waitUntil: 'networkidle' });
      await lp.evaluate(() => window.scrollTo({ top: 2500, behavior: 'instant' }));
      await lp.waitForTimeout(300);
      const d = await lp.evaluate(() => {
        const info = document.getElementById('lesson-infobox'), toc = document.getElementById('lesson-toc');
        const body = document.querySelector('.robotics-article-body').getBoundingClientRect();
        return { layout: document.body.classList.contains('lesson-layout'),
          info: !!info && info.open && info.querySelectorAll('.lay-dots a').length === 7 && !!info.querySelector('.lay-dots a.here[aria-current="page"]'),
          rail: !!info && info.getBoundingClientRect().left >= body.right, tabs: document.querySelectorAll('.lay-tabs a').length,
          column: !!toc && toc.parentElement.id === 'main' && getComputedStyle(toc).position === 'sticky',
          condensed: document.querySelector('.thesis-navbar').classList.contains('is-condensed') && /^\d\d\. /.test(document.querySelector('.lay-hdr-title span').textContent) };
      });
      if (!d.layout || !d.info || !d.rail || d.tabs !== 4 || !d.column || !d.condensed) { console.error(`FAIL: lesson layout ${JSON.stringify(d)}`); totalErrors++; }
      else console.log('PASS: lesson layout has the infobox in the rail, four tabs, a contents column and a condensed header');
      await lp.setViewportSize({ width: 390, height: 800 });
      await lp.goto(base + 'robotics-1-3.html', { waitUntil: 'networkidle' });
      await lp.waitForSelector('.is-folded', { timeout: 10000 }).catch(() => {});
      const m = await lp.evaluate(() => {
        const hs = [...document.querySelectorAll('.robotics-article-body > h2.article-section-title')];
        return { first: !hs[0].classList.contains('is-folded'), rest: hs.length > 2 && hs.slice(1).every(h => h.classList.contains('is-folded')),
          infoClosed: !document.getElementById('lesson-infobox').open };
      });
      await lp.click('.lesson-bottom-bar a[href="#contents"]');
      await lp.click('#lesson-toc ol li:last-child a');
      await lp.waitForTimeout(600);
      const opened = await lp.evaluate(() => { const hs = [...document.querySelectorAll('.robotics-article-body > h2.article-section-title')];
        return !hs[hs.length - 1].classList.contains('is-folded') && !document.getElementById('lesson-toc').classList.contains('is-open'); });
      if (!m.first || !m.rest || !m.infoClosed || !opened) { console.error(`FAIL: phone lesson layout ${JSON.stringify(Object.assign(m, { opened }))}`); totalErrors++; }
      else console.log('PASS: phone lesson folds all but the first section, and a contents link opens its section and closes the sheet');
      await lp.close();
    }
    // Reference pages in the lesson layout, the Open-Source Map filter, the quiz list, the footer column and the short
    // "Next" label on phones (step 101, 2026-12-21).
    {
      const rp = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      for (const name of ['robotics-start-here.html', 'robotics-how-to-contribute.html', 'robotics-oss-map.html', 'robotics-method.html', 'robotics-teaching.html', 'robotics-quiz.html', 'robotics-1-3.html']) {
        await rp.goto(base + name, { waitUntil: 'networkidle' });
        const r = await rp.evaluate(() => {
          const x = q => Math.round(document.querySelector(q).getBoundingClientRect().left);
          return { layout: document.body.classList.contains('lesson-layout'), info: !!document.querySelector('#lesson-infobox[open]'),
            column: document.getElementById('lesson-toc')?.parentElement.id === 'main', title: x('h1'), footer: x('#copyright') };
        });
        if (!r.layout || !r.info || !r.column || Math.abs(r.title - r.footer) > 1) { console.error(`FAIL: ${name} page layout ${JSON.stringify(r)}`); totalErrors++; }
        else console.log(`PASS: ${name} has the layout and its footer lines up with the text`);
      }
      // The guided path: each lesson with its time, a check mark on what this browser knows to be done, and the way on from there
      const walk = async (completed, width) => { await rp.setViewportSize({ width, height: 900 }); await rp.goto(base + 'robotics-start-here.html', { waitUntil: 'networkidle' });
        await rp.evaluate(c => localStorage.setItem('rise-progress-v1', JSON.stringify({ migrated: 3, completed: c, quizzes: {} })), completed); await rp.reload({ waitUntil: 'networkidle' });
        return rp.evaluate(() => { const s = [...document.querySelectorAll('.path-stop')], l = s.filter(x => x.dataset.lesson), min = {}; RISE_COURSE.chapters.forEach(c => c.lessons.forEach(x => { min[x.id] = x.minutes; }));
          return { stops: s.length, goal: s[s.length - 1].querySelector('a').getAttribute('href'), times: l.every(x => x.querySelector('.path-time').textContent === min[x.dataset.lesson] + ' min'), done: s.filter(x => x.classList.contains('is-done') && /\(completed\)/.test(x.querySelector('.path-name').textContent)).map(x => x.dataset.lesson).join(),
            line: document.querySelector('#lesson-infobox .lay-sum-meta').textContent, next: document.querySelector('.article-footer-nav a:last-child').getAttribute('href'), shown: l.every(x => x.offsetParent), folded: document.querySelectorAll('h2.is-folded').length }; }); };
      const fresh = await walk({}, 1440), halfway = await walk({ '1-1': 1, '3-1': 1, '2-1': 1 }, 390), arrived = await walk(Object.fromEntries(['1-1', '1-3', '1-4', '3-1', '3-2', '3-4', '4-3', '4-4', '3-3'].map(id => [id, 1])), 1440); await rp.evaluate(() => localStorage.removeItem('rise-progress-v1')); await rp.setViewportSize({ width: 1440, height: 900 });
      if (fresh.stops !== 10 || fresh.goal !== 'robotics-oss-map.html#first-issues' || !fresh.times || fresh.done || !/ 0 of 9 done$/.test(fresh.line) || fresh.next !== 'robotics-1-1.html' || halfway.done !== '1-1,3-1' || !/ 2 of 9 done$/.test(halfway.line) || halfway.next !== 'robotics-1-3.html' || !halfway.shown || !halfway.folded || !/ 9 of 9 done$/.test(arrived.line) || arrived.next !== arrived.goal) { console.error(`FAIL: the guided path ${JSON.stringify([fresh, halfway, arrived])}`); totalErrors++; }
      else console.log('PASS: the guided path has every lesson\'s time, marks the done ones, leads to the next stop, and is open on a phone');
      // From Start Here the Next button of every lesson leads along the path, to the first issue; for a reader who comes from a chapter it stays the chapter's own
      const pathCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), pp = await pathCtx.newPage();
      const lessonEnd = () => pp.evaluate(() => { const c = [...document.querySelectorAll('.article-footer-nav a.article-nav-card')].pop(), h = document.querySelector('.path-here'), bar = document.querySelector('.lesson-bottom-next');
        const b = document.querySelector('.article-footer-nav a.article-nav-card'), l = RISE_COURSE.chapters.flatMap(x => x.lessons).find(x => b.getAttribute('href') === `robotics-${x.id}.html`); return { back: b.textContent.replace(/\s+/g, ' ').trim() === (l ? `\u2190 Previous stop ${l.id.replace('-', '.')} ${l.title}` : '\u2190 Previous Start Here'), at: location.pathname.split('/').pop(), prev: document.querySelector('.article-footer-nav a.article-nav-card').getAttribute('href'), next: c.getAttribute('href'), word: c.querySelector('.article-nav-dir').textContent.split(' \u2192')[0], line: h ? h.textContent : '', bar: bar.getAttribute('href') }; });
      const follow = async (from, click) => { if (from) await pp.goto(base + from, { waitUntil: 'networkidle' }); await Promise.all([pp.waitForNavigation({ waitUntil: 'networkidle' }), pp.evaluate(s => [...document.querySelectorAll(s)].pop().click(), click)]); };
      const trail = []; await follow('robotics-start-here.html', '.path-stop[data-lesson="1-1"] a');
      for (let i = 0; i < 10 && /robotics-\d+-\d+/.test(pp.url()); i++) { trail.push(await lessonEnd()); await follow(null, '.article-footer-nav a.article-nav-card'); }
      const goal = pp.url().split('/').pop(), wayBack = []; await follow('robotics-start-here.html', '.path-stop[data-lesson="3-3"] a'); // and Previous leads along it too, to Start Here
      for (let i = 0; i < 10 && /robotics-\d+-\d+/.test(pp.url()); i++) { wayBack.push(await lessonEnd()); await follow(null, '.article-footer-nav a.article-nav-card:first-of-type'); }
      const start = pp.url().split('/').pop(); await follow('robotics-intro.html', 'a[href="robotics-1-1.html"]'); const byChapter = await lessonEnd();
      await follow('robotics-start-here.html', '.path-stop[data-lesson="1-4"] a'); await follow(null, '.path-here a'); const left = await lessonEnd(); await pathCtx.close();
      const stops = ['1-1', '1-3', '1-4', '3-1', '3-2', '3-4', '4-3', '4-4', '3-3'].map(x => `robotics-${x}.html`);
      if (trail.map(t => t.at).join() !== stops.join() || wayBack.map(t => t.at).reverse().join() !== stops.join() || !wayBack.every((t, i) => t.line.startsWith(`Stop ${9 - i} of 10 `)) || !wayBack.every(t => t.back) || start !== 'robotics-start-here.html' || byChapter.prev !== 'robotics-intro.html' || goal !== 'robotics-oss-map.html#first-issues' || !trail.every((t, i) => t.word === 'Next stop' && t.bar === t.next && t.line.startsWith(`Stop ${i + 1} of 10 `)) || !/chapter instead: 1\.5 /.test(trail[2].line) || /instead/.test(trail[1].line)
        || byChapter.next !== 'robotics-1-2.html' || byChapter.word !== 'Next' || byChapter.line || left.at !== 'robotics-1-5.html' || left.line || left.next !== 'robotics-1-6.html') { console.error(`FAIL: the way along the path ${JSON.stringify([trail, goal, wayBack.map(t => t.at), start, byChapter, left])}`); totalErrors++; }
      else console.log('PASS: from Start Here the Next buttons lead along the path to the first issue, Previous leads back along it, and by chapter nothing changes');
      // Back to a page the browser kept in memory (this browser keeps none, so the event is sent by hand). It is not loaded again: the chapter that was open
      // stays open. And everything that depends on the progress reads like the same page freshly loaded, also after a lesson was unticked or a quiz taken.
      const says = () => { const all = s => [...document.querySelectorAll(s)], text = e => e.textContent.replace(/\s+/g, ' ').trim();
        return [...document.body.classList].filter(c => /^hub-/.test(c)).sort().concat(all('.thesis-masthead-actions .btn-read-case, .article-footer-nav a').map(a => `${text(a)} -> ${a.getAttribute('href')}`),
          all('.hub-resume-meta, .chapter-progress-pill, .lay-sum-meta, .path-stop, .hub-review-text, .quiz-row-score').map(text), all('.hub-start, .hub-tracks, .hub-review, .hub-review-start').map(e => `${e.className} ${e.getClientRects().length > 0}`),
          all('#lesson-infobox .lay-row').map(r => `${text(r)} ${[...r.querySelectorAll('a')].map(a => a.className + a.getAttribute('href'))}`), all('main .lesson-done-mark').map(m => 'mark: ' + m.closest('a').getAttribute('href')), all('.path-stop.is-done, main a.is-complete').map(e => `done: ${e.dataset.lesson || e.getAttribute('href')}`)); };
      const ids = (...x) => Object.fromEntries(x.map(id => [id, 1])), ch1 = [1, 2, 3, 4, 5, 6].map(n => `1-${n}`), stops8 = ['1-1', '1-3', '1-4', '3-1', '3-2', '3-4', '4-3', '4-4'], old = [], lost = [];
      const bc = await browser.newContext({ viewport: { width: 1440, height: 900 } }), bp = await bc.newPage(), save = (c, q) => bp.evaluate(p => localStorage.setItem('rise-progress-v1', JSON.stringify(p)), { migrated: 3, completed: c, quizzes: q || {} });
      for (const [page, before, after, quiz] of [['robotics.html', ids(), ids('1-1')], ['robotics.html', ids('1-1'), ids('1-1', '4-1'), { 1: { best: 5, total: 32 } }], ['robotics.html', ids('1-1'), ids()], ['robotics-intro.html', ids(), ids('1-1')], ['robotics-intro.html', ids(...ch1), ids(...ch1, '1-7'), { 1: { best: 5, total: 32 } }],
        ['robotics-intro.html', ids('1-1'), ids()], ['robotics-start-here.html', ids(), ids('1-1')], ['robotics-start-here.html', ids(...stops8), ids(...stops8, '3-3')], ['robotics-start-here.html', ids('1-1'), ids()], ['robotics-quiz.html', ids(), ids(), { 1: { best: 5, total: 32 } }]]) {
        await bp.goto(base + page, { waitUntil: 'load' }); await save(before); await bp.reload({ waitUntil: 'networkidle' }); const what = `${page} ${Object.keys(before)} -> ${Object.keys(after)}`;
        const back = () => bp.evaluate(() => { window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }).then(() => bp.waitForTimeout(250));
        const open = () => bp.evaluate(() => [!!window.asBefore, ...[...document.querySelectorAll('.hltv-chapter-block')].map((c, i) => (c.classList.contains('is-collapsed') ? 0 : i + 1)).filter(Boolean)].join());
        const first = await bp.evaluate(says); await bp.evaluate(() => { window.asBefore = 1; const c = document.getElementById('chapter-4-header'); if (c) c.click(); });
        const opened = await open(); await back(); if (JSON.stringify(await bp.evaluate(says)) !== JSON.stringify(first)) old.push(`${what}: changed though nothing was done`);
        await save(after, quiz); await back(); if (await open() !== opened) lost.push(`${what}: ${opened} became ${await open()}`);
        const now = await bp.evaluate(says); await bp.reload({ waitUntil: 'networkidle' }); const fresh = await bp.evaluate(says); fresh.forEach((x, i) => { if (x !== now[i]) old.push(`${what}: "${now[i]}", not "${x}"`); }); if (now.length !== fresh.length) old.push(`${what}: ${now.length} things, not ${fresh.length}`); }
      await bc.close();
      if (old.length || lost.length) { console.error(`FAIL: the Back button after a finished lesson ${JSON.stringify([old.slice(0, 6), lost])}`); totalErrors++; }
      else console.log('PASS: after a finished lesson the Back button shows the page as it was left, and everything that depends on the progress as on a fresh page');
      // Five projects compared: a table on a laptop, a card for each project on a phone, where every line names its column
      const cards = async width => { await rp.setViewportSize({ width, height: 900 }); await rp.goto(base + 'robotics-how-to-contribute.html#compare', { waitUntil: 'networkidle' }); return rp.evaluate(() => {
        const t = document.querySelector('.article-table.is-cards'), c = [...t.querySelectorAll('td')], h = [...t.querySelectorAll('thead th')].slice(1).map(x => x.textContent), top = x => Math.round(x.getBoundingClientRect().top);
        return { row: top(c[0]) === top(c[1]), label: getComputedStyle(c[0], '::before').content, named: c.length === 25 && c.every((x, i) => x.dataset.label === h[i % h.length]), wide: t.scrollWidth - t.clientWidth }; }); };
      const onLaptop = await cards(1440), onPhone = await cards(390); await rp.setViewportSize({ width: 1440, height: 900 });
      if (!onLaptop.row || onLaptop.label !== 'none' || onPhone.row || !onPhone.label.startsWith('"First issues"') || !onPhone.named || onLaptop.wide > 0 || onPhone.wide > 0) { console.error(`FAIL: five projects compared ${JSON.stringify([onLaptop, onPhone])}`); totalErrors++; }
      else console.log('PASS: the five projects are a table on a laptop and cards with named lines on a phone');
      await rp.goto(base + 'robotics-oss-map.html', { waitUntil: 'networkidle' });
      const shown = () => rp.evaluate(() => ({ heads: [...document.querySelectorAll('h2.article-section-title')].filter(h => h.offsetParent && h.nextElementSibling.matches('table')).length,
        links: [...document.querySelectorAll('#lesson-toc ol li')].filter(l => l.offsetParent).length, status: document.querySelector('.map-filter-status').textContent }));
      const all = await shown();
      await rp.fill('#map-filter', 'arduino');
      const some = await shown();
      await rp.click('#lesson-infobox a[href="#nav2"]'); // a link to a hidden project brings every project back
      const again = await shown();
      if (!all.heads || some.heads < 1 || some.heads >= all.heads || some.links !== all.links - (all.heads - some.heads) || !some.status.startsWith(some.heads + ' of ') || again.heads !== all.heads) {
        console.error(`FAIL: map filter ${JSON.stringify({ all, some, again })}`); totalErrors++;
      } else console.log(`PASS: map filter narrows ${all.heads} projects to ${some.heads}, in the page and the contents, and links undo it`);
      await rp.evaluate(() => localStorage.setItem('rise-progress-v1', JSON.stringify({ migrated: 3, completed: {}, quizzes: { 1: { best: 28, total: 32 } } })));
      await rp.goto(base + 'robotics-quiz.html', { waitUntil: 'networkidle' });
      const q = await rp.evaluate(() => { const li = [...document.querySelectorAll('.quiz-chapter-list > li')];
        return { rows: li.length, counts: li.every(x => /^\d+ questions$/.test(x.querySelector('.quiz-row-count')?.textContent)), first: li[0].querySelector('.quiz-row-score').textContent, second: li[1].querySelector('.quiz-row-score').textContent }; });
      if (q.rows !== 11 || !q.counts || q.first !== 'Best 28/32' || q.second !== 'Not taken') { console.error(`FAIL: quiz list ${JSON.stringify(q)}`); totalErrors++; }
      else console.log('PASS: the quiz list shows each length and the best score');
      for (const [w, name] of [[320, 'robotics-6-4.html'], [360, 'robotics-10-5.html'], [390, 'robotics-11-4.html']]) {
        await rp.setViewportSize({ width: w, height: 760 });
        await rp.goto(base + name, { waitUntil: 'networkidle' });
        const b = await rp.evaluate(() => { const l = document.querySelector('.lesson-bottom-next-label'), c = document.querySelector('.article-breadcrumb-bar');
          const toc = document.querySelector('nav.wp-toc:not(.wp-toc-side)');
          return { text: l.textContent, cut: l.scrollWidth > l.clientWidth + 1, crumb: c.offsetHeight, toc: !!toc && toc.offsetHeight > 0 }; });
        if (b.cut || b.crumb > 34 || b.toc) { console.error(`FAIL: ${name} at ${w}px ${JSON.stringify(b)}`); totalErrors++; }
        else console.log(`PASS: ${name} at ${w}px shows its Next label whole, a one-line breadcrumb and no second contents list`);
      }
      await rp.close();
    }
    // 3D widgets (step 102): each one draws, its part names stay apart and inside the picture, a name opens its card,
    // and the arrow keys turn the view. Then the features that once broke without a test: 10.1's click on the floor,
    // 5.4's two worked examples, and the drawing without WebGL 2.
    {
      const W3 = [['1-3', 'robot-arm-3d'], ['1-3', 'robot-configs-3d'], ['1-6', 'frames-3d'], ['2-9', 'pallet-3d'], ['5-4', 'safety-cell-3d'], ['6-1', 'arduino-uno-3d'], ['7-6', 'pinhole-projection'], ['10-1', 'amr-frames-3d']];
      const open3 = async (ctx, lesson, name) => {
        const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
        await p.goto(base + `robotics-${lesson}.html`, { waitUntil: 'networkidle' });
        await p.evaluate(() => document.querySelectorAll('.is-folded .lay-fold-btn').forEach(b => b.click()));
        const w = p.locator(`[data-widget="${name}"]`); await w.scrollIntoViewIfNeeded(); await w.locator('.w3d-view').scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
        return [p, w];
      };
      const ink = w => w.evaluate(e => { const c = e.querySelector('canvas'), t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const x = t.getContext('2d'); x.drawImage(c, 0, 0);
        const d = x.getImageData(0, 0, t.width, t.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 250) n++; return n / (t.width * t.height); });
      for (const [vw, phone] of [[1280, false], [360, true]]) {
        const ctx = await browser.newContext({ viewport: { width: vw, height: 900 }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' });
        for (const [lesson, name] of W3) {
          const [p, w] = await open3(ctx, lesson, name);
          const r = await w.evaluate(e => {
            const v = e.querySelector('.w3d-view').getBoundingClientRect(), b = [...e.querySelectorAll('.w3d-tag')].filter(x => x.style.visibility !== 'hidden').map(x => x.getBoundingClientRect());
            const hit = b.some((a, i) => b.some((c, j) => j > i && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1));
            return { names: b.length, hit, inside: b.every(a => a.left >= v.left && a.right <= v.right && a.top >= v.top && a.bottom <= v.bottom), small: [...e.querySelectorAll('.w3d-label')].some(t => t.getBoundingClientRect().height < 10) };
          });
          r.ink = +(await ink(w)).toFixed(3);
          const shot = () => w.evaluate(e => [...e.querySelectorAll('.w3d-pin')].map(c => c.getAttribute('cx')).join());
          const before = await shot();
          await w.locator('.w3d-canvas').focus(); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(150);
          r.turns = before !== await shot();
          await w.locator('.w3d-tag').first()[phone ? 'tap' : 'click'](); await p.waitForTimeout(150); // a real tap: it once went to the drawing behind
          r.card = await w.locator('.w3d-card').isVisible();
          if (r.names < 3 || r.hit || !r.inside || r.small || r.ink < 0.01 || !r.turns || !r.card || p.errs.length) { console.error(`FAIL: ${name} at ${vw}px ${JSON.stringify(Object.assign(r, { errs: p.errs }))}`); totalErrors++; }
          else console.log(`PASS: ${name} at ${vw}px draws, turns, opens a part card; ${r.names} names, none overlapping`);
          await p.close();
        }
        await ctx.close();
      }
      const calm = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const [am, aw] = await open3(calm, '10-1', 'amr-frames-3d');
      const v = await aw.locator('.w3d-canvas').boundingBox();
      await am.mouse.click(v.x + v.width * 0.62, v.y + v.height * 0.52); await am.waitForTimeout(1500);
      const went = await aw.locator('.w3d-nums dd').nth(1).textContent();
      if (am.errs.length || /^\+0\.00, \+0\.00/.test(went)) { console.error(`FAIL: 10.1 click on the floor: robot at ${went} ${am.errs}`); totalErrors++; }
      else console.log('PASS: 10.1 a click on the floor sends the robot there');
      const [cp, cw] = await open3(calm, '5-4', 'safety-cell-3d'), S = [];
      for (const n of ['Worked example 1', 'Worked example 2']) { await cw.getByRole('button', { name: n }).click(); await cp.waitForTimeout(200); S.push(await cw.locator('.w3d-nums dd').last().textContent()); }
      if (S.join() !== '319.4 mm,500 mm') { console.error(`FAIL: 5.4 worked examples give ${S}`); totalErrors++; } else console.log('PASS: 5.4 the worked examples give S = 319.4 mm and 500 mm');
      // 2.9: the builder must give the lesson's own numbers: slot centres 200 and 600 mm, 200 to 1,000 mm, 24 boxes of 60 kg, and a fifth layer too many.
      const [pp, pw] = await open3(calm, '2-9', 'pallet-3d');
      const cells = async () => (await pw.locator('.w3d-nums dd').allTextContents()).join(' | '), at = async n => { await pw.locator('#pal3d-n').fill(String(n)); await pp.waitForTimeout(120); return cells(); };
      const seen = [await at(1), await at(4), await at(24)];
      await pw.getByRole('button', { name: 'Add a fifth layer' }).click(); await pp.waitForTimeout(150);
      const heavy = await cells() + ' ' + await pw.locator('.w3d-status').textContent(), warned = await pw.locator('.w3d-status.is-warn').count();
      await pw.getByRole('tab', { name: 'Compare patterns' }).click(); await pw.getByRole('button', { name: 'Interlocked' }).click(); await pp.waitForTimeout(150);
      const inter = await pw.locator('.w3d-status').textContent();
      const want = ['0, 0, 0 | 200 mm | 200 mm | 394 mm | 24 | 1,440 kg', '1, 0, 0 | 600 mm | 200 mm | 394 mm | 24 | 1,440 kg', '1, 2, 3 | 600 mm | 1,000 mm | 1,144 mm | 24 | 1,440 kg'];
      if (seen.join() !== want.join() || !/30 × 60 = 1,800 kg is over/.test(heavy) || !warned || !/Only 4 of the 20/.test(inter) || pp.errs.length) { console.error(`FAIL: 2.9 pallet builder: ${JSON.stringify([seen, heavy, inter, pp.errs])}`); totalErrors++; }
      else console.log("PASS: 2.9 the pallet builder gives the lesson's numbers, and a fifth layer is too heavy");
      await calm.close();
      const old = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await old.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === 'webgl2' ? null : g.call(this, t, ...a); }; });
      const [op, ow] = await open3(old, '1-6', 'frames-3d'), flat = await ink(ow);
      if (flat < 0.01 || op.errs.length) { console.error(`FAIL: 3D without WebGL 2 (ink ${flat}) ${op.errs}`); totalErrors++; } else console.log('PASS: the 3D widgets draw without WebGL 2');
      await old.close();
    }
    // Bugs found by the step 103 hunt; each of these once failed.
    {
      const expect = (ok, what, got) => { if (ok) console.log(`PASS: ${what}`); else { console.error(`FAIL: ${what}: ${JSON.stringify(got)}`); totalErrors++; } };
      const cx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }), t = await cx.newPage();
      await t.goto(base + 'robotics-quiz?chapter=2', { waitUntil: 'networkidle' });
      const n = await t.locator('.quiz-form fieldset').count(); expect(n > 40, 'an address without .html still loads its quiz', n);
      await t.goto(base + 'robotics-1-3', { waitUntil: 'networkidle' });
      expect(await t.locator('#lesson-infobox').count() === 1, 'an address without .html still gets the lesson layout', 'no infobox');
      const arm = t.locator('[data-widget="robot-arm-3d"]'); await arm.locator('.w3d-view').scrollIntoViewIfNeeded(); await t.waitForTimeout(500);
      await arm.getByRole('button', { name: 'Home', exact: true }).click(); await t.waitForTimeout(200);
      expect(await arm.locator('.w3d-grab').count() === 1, 'reduced motion: the gripper keeps its ring after a move', 'no ring');
      const g = await arm.locator('.w3d-grab').boundingBox(); await t.mouse.click(g.x + g.width / 2, g.y + g.height / 2); await t.waitForTimeout(150);
      expect(await arm.locator('.w3d-card').isVisible(), 'clicking the gripper opens its card', 'no card');
      await t.goto(base + 'robotics-1-3.html#check-yourself', { waitUntil: 'networkidle' }); await t.waitForTimeout(500);
      const top = await t.evaluate(() => Math.round(document.getElementById('check-yourself').getBoundingClientRect().top)); expect(top >= 0 && top < 300, 'a link to #check-yourself scrolls there', top);
      await t.goto(base + 'robotics-oss-map.html', { waitUntil: 'networkidle' }); await t.fill('#map-filter', 'c++');
      const c = await t.textContent('.map-filter-status'); expect(/^[1-9] of/.test(c), 'searching for C++ is not a search for every c', c);
      // Paper: 302 "For the curious" boxes, 10.3's table, closed chapters and the 3D names once went missing when printed.
      const paper = async (page, check) => {
        await t.setViewportSize({ width: 1280, height: 900 }); await t.emulateMedia({ media: 'screen', colorScheme: 'dark' });
        await t.goto(base + page, { waitUntil: 'networkidle' }); await t.waitForTimeout(300);
        await t.setViewportSize({ width: 680, height: 900 }); await t.emulateMedia({ media: 'print' });
        await t.evaluate(() => window.dispatchEvent(new Event('beforeprint'))); await t.waitForTimeout(200);
        const r = await t.evaluate(check); await t.evaluate(() => window.dispatchEvent(new Event('afterprint'))); return r;
      };
      const six = await paper('robotics-1-6.html', () => { const v = document.querySelector('[data-widget="frames-3d"] .w3d-view').getBoundingClientRect(), box = e => e.getBoundingClientRect();
        return { shut: [...document.querySelectorAll('details.deeper')].filter(d => !d.open || !box(d.querySelector('summary')).height || !box(d.lastElementChild).height).length, boxes: document.querySelectorAll('details.deeper').length,
          cut: [...document.querySelectorAll('[data-widget="frames-3d"] .w3d-tag')].filter(e => box(e).left < v.left || box(e).right > v.right || !box(e).width).length, wide: Math.round(v.right) }; });
      expect(six.boxes > 0 && !six.shut && !six.cut && six.wide <= 680, 'on paper: "For the curious" boxes are open and the 3D names are whole', six);
      await t.setViewportSize({ width: 1280, height: 900 }); await t.goto(base + 'robotics-5-4.html', { waitUntil: 'load' }); await t.waitForTimeout(2500);
      const blank = await t.evaluate(() => [...document.querySelectorAll('#main img')].filter(i => !i.complete || !i.naturalWidth).length); expect(!blank, 'on paper: photos nobody scrolled to are loaded', blank);
      const wide = await paper('robotics-10-3.html', () => [...document.querySelectorAll('.article-table *')].filter(e => e.getBoundingClientRect().right > 680.6).length); expect(!wide, 'on paper: tables stay on the page', wide);
      const chapters = await paper('robotics.html', () => [...document.querySelectorAll('.hltv-feed-list')].filter(e => e.getBoundingClientRect().height > 40).length); expect(chapters === 11, 'on paper: the course home lists every chapter', chapters);
      await cx.close();
      const shut = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      await shut.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }));
      const s = await shut.newPage(); await s.goto(base + 'robotics-1-3.html', { waitUntil: 'networkidle' });
      expect(await s.locator('.lay-aa-btn').count() === 1 && await s.locator('#lesson-infobox').count() === 1, 'a lesson works with browser storage blocked', 'no layout');
      await shut.close();
    }
    await pg.goto(base + 'robotics-4-4.html#ref-3', { waitUntil: 'networkidle' });
    const hl = await pg.evaluate(() => getComputedStyle(document.getElementById('ref-3')).outlineStyle);
    if (hl === 'none') { console.error('FAIL: targeted reference is not highlighted'); totalErrors++; } else console.log('PASS: targeted reference is highlighted');
    await pg.close();
  }

  // Lessons with LaTeX (\( \) or \[ \]) outside code must render with the vendored KaTeX: no errors, no raw delimiters.
  console.log('\n=== Math rendering (KaTeX) ===');
  const mathPages = pages.filter(name => {
    const html = fs.readFileSync(path.join(ROOT, name), 'utf8').replace(/<(pre|code|script|style)[^>]*>[\s\S]*?<\/\1>/g, ' ');
    return /\\[(\[]/.test(html);
  });
  const mathContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  for (const name of mathPages) {
    const page = await mathContext.newPage();
    await page.goto(base + name, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.documentElement.hasAttribute('data-math'), null, { timeout: 15000 }).catch(() => {});
    const r = await page.evaluate(() => {
      const body = document.querySelector('.robotics-article-body');
      const raw = [];
      const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT, null, false);
      let n;
      while ((n = walker.nextNode())) {
        if (n.parentNode.closest('code,pre,script,style')) continue;
        if (/\\[(\[]/.test(n.nodeValue)) raw.push(n.nodeValue.trim().slice(0, 60));
      }
      return { state: document.documentElement.getAttribute('data-math'), formulas: document.querySelectorAll('.katex').length,
        errors: [...document.querySelectorAll('.katex-error')].map(e => e.getAttribute('title') || e.textContent), raw };
    });
    if (r.state !== 'ready' || !r.formulas || r.errors.length || r.raw.length) {
      console.error(`FAIL: ${name} math: state=${r.state}, ${r.formulas} formulas, errors=${JSON.stringify(r.errors)}, raw=${JSON.stringify(r.raw)}`);
      totalErrors++;
    } else console.log(`PASS: ${name} ${r.formulas} formulas, 0 errors`);
    await page.close();
  }
  await mathContext.close();
  if (!mathPages.length) { console.error('FAIL: no page with math found'); totalErrors++; }

  // The first screen is in the pages (scripts/site_sync.py), so nothing may move when the scripts arrive. On a slow phone
  // lessons once scored 0.5 and the glossary 0.74; Google calls 0.1 good. Slow 4G; the speed is raised because this server does not compress.
  console.log('\n=== The page stays still while it loads ===');
  {
    const ok = (pass, what, got) => { if (pass) console.log(`PASS: ${what}`); else { console.error(`FAIL: ${what}: ${JSON.stringify(got)}`); totalErrors++; } };
    const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
    const kinds = ['robotics-1-1.html', 'robotics-4-6.html', 'robotics-intro.html', 'robotics.html', 'robotics-glossary.html', 'robotics-quiz.html', 'robotics-quiz.html?chapter=2', 'robotics-oss-map.html'];
    for (const [name, opts] of [['phone', phone], ['tablet', { viewport: { width: 820, height: 1180 } }], ['computer', { viewport: { width: 1440, height: 900 } }]]) {
      const moved = {};
      for (const page of kinds) {
        const cx = await browser.newContext(opts), t = await cx.newPage(), cdp = await cx.newCDPSession(t);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 700e3, uploadThroughput: 94e3 });
        await t.addInitScript(() => { window.moved = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) window.moved += e.value; })).observe({ type: 'layout-shift', buffered: true }); });
        await t.goto(base + page, { waitUntil: 'load' }); await t.waitForTimeout(900);
        moved[page] = +(await t.evaluate(() => window.moved)).toFixed(3); await cx.close();
      }
      ok(Object.values(moved).every(v => v <= 0.05), `${name}: nothing moves on eight kinds of page (worst ${Math.max(...Object.values(moved))})`, moved);
    }
    // Folded from the start, but never for good: without learning.js everything opens after 8 seconds.
    const cx = await browser.newContext(phone), t = await cx.newPage();
    await t.route(/learning\.js/, r => r.abort()); await t.goto(base + 'robotics-3-2.html', { waitUntil: 'load' });
    const shown = () => t.evaluate(() => { const p = [...document.querySelectorAll('.robotics-article-body > p')]; return [p.filter(e => e.offsetHeight).length, p.length]; });
    const early = await shown(); await t.waitForTimeout(8300); const late = await shown();
    ok(early[0] < early[1] && late[0] === late[1], 'a lesson whose script never comes opens its sections', [early, late]);
    await cx.close();
    const plain = await browser.newContext({ javaScriptEnabled: false }), n = await plain.newPage();
    await n.goto(base + 'robotics-glossary.html'); const terms = await n.locator('dt:visible').count(), tools = await n.locator('.glossary-filter:visible, .lay-tabs:visible, .lay-infobox:visible').count();
    ok(terms > 500 && !tools, 'without scripts the glossary shows its terms, and no control that needs them', [terms, tools]);
    await plain.close();
  }

  // Links to a part of a page (every search result in a section is one) end exactly there, just below the 57 px header, although
  // the page still folds and grows after the browser has gone to it. On a slow connection, or the browser does not get there first.
  console.log('\n=== Opening a page at one of its sections ===');
  {
    const ok = (pass, what, got) => { if (pass) console.log(`PASS: ${what}`); else { console.error(`FAIL: ${what}: ${JSON.stringify(got)}`); totalErrors++; } };
    const slow = async t => { const n = await t.context().newCDPSession(t); await n.send('Network.enable'); await n.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: 1.2e6, uploadThroughput: 2e5 }); };
    const at = () => { const e = document.getElementById(location.hash.slice(1)); return e ? Math.round(e.getBoundingClientRect().top) : 'missing'; };
    for (const [name, opt] of [['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['laptop', { viewport: { width: 1280, height: 900 } }]]) {
      const cx = await browser.newContext(opt), far = {}, errs = [];
      const links = ['robotics-7-6.html#section-3', 'robotics-9-4.html#section-5', 'robotics-1-3.html#section-4', 'robotics-4-3.html#section-12', 'robotics-1-6.html#ref-9', 'robotics-1-1.html#check-yourself',
        'robotics.html#chapter-6-header', 'robotics.html#first-questions', 'robotics-glossary.html#term-lidar', 'robotics-oss-map.html#moveit-2', 'robotics-oss-map.html#first-issues'];
      for (const link of links) {
        const t = await cx.newPage(); t.on('pageerror', e => errs.push(e.message)); await slow(t);
        await t.goto(base + link); await t.waitForTimeout(700);
        const y = await t.evaluate(at); if (!(y >= 57 && y <= 90)) far[link] = y;
        await t.close();
      }
      ok(!Object.keys(far).length && !errs.length, `${name}: ${links.length} links to a part of a page end exactly there`, [far, errs]);

      const t = await cx.newPage(); await t.goto(base + 'robotics-7-6.html#section-3'); await t.waitForTimeout(300);
      if (opt.hasTouch) await t.touchscreen.tap(200, 400); else { await t.mouse.move(600, 500); await t.mouse.wheel(0, 40); }
      await t.evaluate(() => window.scrollBy({ top: 700, behavior: 'instant' })); await t.waitForTimeout(100);
      const y = () => t.evaluate(() => Math.round(scrollY)), was = await y();
      await t.evaluate(() => { document.querySelector('.article-footer-nav').style.paddingBottom = '300px'; }); await t.waitForTimeout(300);
      const now = await y(); await t.reload(); await t.waitForTimeout(1200); const again = await y();
      ok(Math.abs(now - was) <= 2 && Math.abs(again - was) <= 2, `${name}: a reader who has moved on is not pulled back, also after a reload`, { was, now, again });
      await cx.close();
    }
    // The place is what was being read, not a number of pixels. So it survives a reload, Back and turning the phone, in a section that
    // was opened by hand (they fold again) and after a touch while the page is still loading (here the quiz file is late).
    const px = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), r = await px.newPage();
    const line = text => r.evaluate(text => {
      let n = text && [...document.querySelectorAll('main p, main li')].find(e => e.textContent.trim().slice(0, 50) === text);
      for (let y = 80; !text && !n && y < 300; y += 20) n = document.elementsFromPoint(195, y).map(e => e.closest('main p, main li')).find(Boolean);
      const b = n && n.getClientRects().length && n.getBoundingClientRect(); return b ? { text: n.textContent.trim().slice(0, 50), top: Math.round(b.top), bottom: Math.round(b.bottom) } : { text, top: 'folded' };
    }, text);
    await r.goto(base + 'robotics-9-4.html', { waitUntil: 'networkidle' }); await r.waitForTimeout(400);
    const fifth = r.locator('.lay-fold-btn').nth(4); await fifth.scrollIntoViewIfNeeded(); await fifth.tap(); await r.evaluate(() => { document.querySelectorAll('.lay-fold-btn')[4].scrollIntoView({ block: 'start', behavior: 'instant' }); window.scrollBy({ top: 500, behavior: 'instant' }); }); await r.waitForTimeout(300);
    const read = await line(); await r.reload(); await r.waitForTimeout(1300); const again = await line(read.text);
    await r.goto(base + 'robotics-1-2.html'); await r.waitForTimeout(300); await r.goBack(); await r.waitForTimeout(1300); const back = await line(read.text);
    await r.setViewportSize({ width: 844, height: 390 }); await r.waitForTimeout(600); const turned = await line(read.text);
    ok(Math.abs(again.top - read.top) <= 3 && Math.abs(back.top - read.top) <= 3 && turned.top < 140 && turned.bottom > 57, 'phone: a reload, Back and turning the phone keep the line you were reading', [read, again, back, turned]);
    await r.setViewportSize({ width: 390, height: 844 }); await r.route(/quiz\/ch7\.js/, async x => { await new Promise(f => setTimeout(f, 1800)); await x.continue(); });
    await r.goto(base + 'robotics-7-6.html#section-3', { waitUntil: 'commit' }); await r.waitForFunction(() => window.RISEBot); await r.waitForTimeout(500); await r.touchscreen.tap(180, 420);
    await r.waitForLoadState('load'); await r.waitForTimeout(900); const touched = await r.evaluate(at); ok(touched >= 57 && touched <= 90, 'phone: a touch while the page is loading does not lose the section', touched); await px.close();
    // The header must not cover what has the keyboard's focus, and going through the header must not move the page.
    const t = await browser.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }), hidden = []; await t.goto(base + 'robotics-1-3.html', { waitUntil: 'networkidle' });
    await t.evaluate(() => [...document.querySelectorAll('.robotics-article-body :is(p, li) a')].filter(a => a.getClientRects().length)[30].focus());
    for (let i = 0; i < 25; i++) { await t.keyboard.press('Shift+Tab'); await t.waitForTimeout(60); const r = await t.evaluate(() => { const a = document.activeElement, b = a.getBoundingClientRect(); return a.closest('main') && b.bottom <= 57 ? a.textContent.trim().slice(0, 40) : ''; }); if (r) hidden.push(r); }
    const y = await t.evaluate(() => { scrollTo(0, 3000); document.querySelector('.thesis-navbar a').focus(); return scrollY; }); for (let i = 0; i < 5; i++) await t.keyboard.press('Tab');
    const after = await t.evaluate(() => scrollY); ok(!hidden.length && y === 3000 && after === 3000, 'the header never covers the focused link, and tabbing through the header leaves the page where it is', [hidden, y, after]); await t.close();
  }

  // The Open-Source Map asks GitHub for beginner issues, but only when the reader presses the button. GitHub's answer is made up here.
  console.log('\n=== Beginner issues on the map ===');
  {
    const ok = (pass, what, got) => { if (pass) console.log(`PASS: ${what}`); else { console.error(`FAIL: ${what}: ${JSON.stringify(got)}`); totalErrors++; } };
    const cx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), t = await cx.newPage(), asked = []; let status = 200;
    const issue = (repo, title, n) => ({ repository_url: 'https://api.github.com/repos/' + repo, title, html_url: `https://github.com/${repo}/issues/${n}`, created_at: '2026-11-05T10:00:00Z', comments: 1 });
    await t.route(/api\.github\.com/, r => { asked.push(decodeURIComponent(r.request().url())); r.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ total_count: 3, items: [issue('ros2/rviz', 'Fix <b>a</b> label', 1), issue('ros-navigation/navigation2', 'Add a test', 2), issue('ros2/demos', 'Write a page', 3)] }) }); });
    await t.goto(base + 'robotics-oss-map.html', { waitUntil: 'networkidle' });
    const early = asked.length; await t.click('#first-issues-ask'); await t.waitForSelector('.first-issues-list details');
    const groups = await t.locator('.first-issues-list summary').allTextContents(), titles = await t.locator('.first-issues-list a').allTextContents();
    ok(early === 0 && asked.length === 1 && /good first issue/.test(asked[0]) && /org:ros2 /.test(asked[0]), 'the map asks GitHub once, and only when the button is pressed', [early, asked]);
    ok(groups.join() === 'ROS 2 2,Nav2 1' && titles.includes('Fix <b>a</b> label'), 'issues are grouped by project, titles shown as plain text', [groups, titles]);
    status = 403; await t.click('#first-issues-ask'); await t.waitForFunction(() => /ten such questions/.test(document.querySelector('.first-issues-status').textContent), null, { timeout: 4000 }).catch(() => {});
    ok(/ten such questions/.test(await t.locator('.first-issues-status').textContent()), 'when GitHub has had enough, the map says what to do', await t.locator('.first-issues-status').textContent());
    await cx.close();
  }

  // End of a lesson: the whole lesson goes to the clipboard, with instructions for an AI tutor.
  console.log('\n=== Copy for an AI tutor, and first questions ===');
  {
    const ok = (pass, what, got) => { if (pass) console.log(`PASS: ${what}`); else { console.error(`FAIL: ${what}: ${JSON.stringify(got)}`); totalErrors++; } };
    const cx = await browser.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }), t = await cx.newPage();
    // 5.2 has a powers of ten (one probability per hour), 4.7 a launch file inside a numbered step.
    for (const [lesson, has] of [['4-3', /sudo apt install ros-lyrical-desktop/], ['6-10', /cos/], ['5-2', /between 10\^-8 and 10\^-7 per hour/], ['4-7', /\n {4}return LaunchDescription\(|\n +Node\(\n/]]) {
      await t.goto(`${base}robotics-${lesson}.html`, { waitUntil: 'networkidle' }); await t.waitForTimeout(600);
      await t.click('.lesson-tutor-btn'); await t.waitForFunction(() => /^Copied/.test(document.querySelector('.lesson-tutor span').textContent), null, { timeout: 3000 }).catch(() => {});
      const text = await t.evaluate(() => navigator.clipboard.readText());
      const sections = (text.match(/^## \d+\. /gm) || []).length, real = await t.locator('.robotics-article-body h2.article-section-title').count();
      ok(/^Please be my tutor/.test(text) && has.test(text) && sections === real - 1 && !/Check yourself|Mark lesson|References$/m.test(text) && !/\[\d+\]/.test(text),
        `${lesson}: the copied text has the instructions and every section, without references or buttons`, [sections, real, text.slice(0, 80)]);
    }
    await t.goto(base + 'robotics.html', { waitUntil: 'networkidle' }); await t.click('.hub-quicklinks a[href="#first-questions"]'); await t.waitForTimeout(300);
    const q = t.locator('.hub-question'); await q.nth(1).locator('summary').click();
    ok(await q.count() === 6 && await q.nth(1).locator('p').isVisible() && await t.evaluate(() => document.getElementById('first-questions').getBoundingClientRect().top < innerHeight), 'the course home answers six first questions', await q.count());
    await cx.close();
  }

  // Practice widgets: every right answer is accepted, every wrong one is turned down with a reason, and the toy policy
  // gets better with more demonstrations and worse when the camera moves.
  console.log('\n=== Practice widgets ===');
  {
    const ok = (pass, what, got) => { if (pass) console.log(`PASS: ${what}`); else { console.error(`FAIL: ${what}: ${JSON.stringify(got)}`); totalErrors++; } };
    const cx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' }), t = await cx.newPage(), errs = [];
    t.on('pageerror', e => errs.push(e.message));
    const open = async (lesson, name) => { await t.goto(`${base}robotics-${lesson}.html`, { waitUntil: 'networkidle' }); const w = t.locator(`[data-widget="${name}"]`); await w.scrollIntoViewIfNeeded(); return w; };
    const said = w => w.locator('.pw-say').textContent();
    let w = await open('4-5', 'which-tool'); const tools = await w.locator('.pw-tools button').count(), found = [], odd = [];
    for (let i = 0; i < 9; i++) {
      let yes = 0;
      for (let k = 0; k < tools; k++) {
        await w.locator('.pw-tools button').nth(k).click(); const s = await said(w);
        if (/^Yes, /.test(s)) { yes++; found.push(k); if (!/\(Section 0\d\)$/.test(s)) odd.push(s); } else if (!/does not answer the question/.test(s)) odd.push(s);
        if (await w.locator('.pw-view svg > *').count() < 4) odd.push('no picture ' + k);
        if (/^Yes, /.test(s)) { const pic = await w.locator('.pw-view svg').textContent(); if (/a typo/.test(pic) !== (i === 1) || /QoS/.test(pic) !== (i === 7) || /base_link/.test(pic) !== (i === 8)) odd.push(['the picture tells another story', i, pic]); }
      }
      if (yes !== 1) odd.push([i, yes]);
      await w.getByRole('button', { name: 'Next ›' }).click();
    }
    ok(tools === 7 && found.length === 9 && new Set(found).size === 7 && !odd.length && /^9 of 9/.test(await w.locator('.widget-note').last().textContent()), '4.5: each situation has one right tool, and every tool is the answer once', [found, odd]);

    w = await open('3-3', 'pr-check'); const verdicts = [];
    for (let i = 0; i < 6; i++) {
      await w.getByRole('button', { name: 'Check', exact: true }).click();
      const none = await said(w), blocks = await w.locator('.pw-lines > li').evaluateAll(l => l.map((x, n) => x.className === 'is-block' ? n : -1).filter(n => n >= 0));
      await w.getByRole('button', { name: 'Next ›' }).click(); await w.getByRole('button', { name: '‹ Back' }).click();
      for (const n of blocks) await w.locator('.pw-line').nth(n).click();
      await w.getByRole('button', { name: 'Check', exact: true }).click();
      verdicts.push([blocks.length, blocks.length ? /^Not ready/.test(none) : /^Right/.test(none), /^Right/.test(await said(w)), await w.locator('.pw-why:visible').count() === await w.locator('.pw-line').count()]);
      await w.getByRole('button', { name: 'Next ›' }).click();
    }
    ok(verdicts.map(v => v[0]).join('') === '102210' && verdicts.every(v => v[1] && v[2] && v[3]), '3.3: the blocking lines are found, two pull requests pass, and every line says why', verdicts);
    await w.getByRole('button', { name: 'Check', exact: true }).press('Enter'); ok(await t.evaluate(() => document.activeElement.textContent) === 'Check', '3.3: the Check button keeps the focus after it was used');

    w = await open('9-4', 'find-the-fault'); const cases = [], meter = [], names = [], hints = [];
    const probes = w.getByRole('group', { name: 'Measure', exact: true }).getByRole('button'), picks = w.getByRole('group', { name: 'What is the fault?' }).getByRole('button');
    for (let i = 0; i < 6; i++) {
      const early = []; for (let k = 0; k < 6; k++) { await picks.nth(k).click(); early.push(await said(w)); }
      await w.getByRole('button', { name: 'Next ›' }).click(); await w.getByRole('button', { name: '‹ Back' }).click();
      meter[i] = {}; for (let k = 0; k < await probes.count(); k++) { await probes.nth(k).click(); meter[i][await probes.nth(k).textContent()] = await w.locator('.pw-digits').textContent(); }
      const late = []; for (let k = 0; k < 6; k++) {
        await picks.nth(k).click(); const s = await said(w), name = await picks.nth(k).textContent(), hint = s.match(/With that fault, “(.+?)” would not read (.+)\.$/);
        late.push(s); if (/^Right/.test(s)) names[i] = name; if (hint) hints.push([name, hint[1], hint[2]]);
      }
      cases.push([early.filter(x => /that was a guess/.test(x)).length, early.filter(x => /^Measure first/.test(x)).length, late.filter(x => /^Right: .*You took 7 measurements/.test(x)).length, late.filter(x => /^Not this one/.test(x)).length, /undefined/.test(early.concat(late).join())]);
      await w.getByRole('button', { name: 'Next ›' }).click();
    }
    const untrue = hints.filter(h => meter[names.indexOf(h[0])][h[1]] === h[2]); // "a blown fuse would not read No path", when that is just what it reads
    ok(cases.every(c => c.join() === '1,5,1,5,false') && hints.length > 15 && !untrue.length, '9.4: each fault can be found by measuring, and every wrong guess gets a reason that is true', [cases, hints.length, untrue]);

    w = await open('4-11', 'teach-by-showing'); const press = n => w.getByRole('button', { name: n, exact: true }).click(), reach = async () => Number((await said(w)).match(/reaches (\d+) of 49/)[1]);
    await press('Test the policy'); const empty = await said(w);
    await press('Show it 10 times'); await press('Test the policy'); const one = await reach(); await press('Cube at spot 1'); const moved = await said(w);
    await press('10 at each of the 5 spots'); await press('Test the policy'); const five = await reach();
    await w.locator('#teach-camera').check(); const shifted = await reach();
    await press('Reset'); const pic = await w.locator('svg.pw-pic').boundingBox(), at = (x, y) => [pic.x + x / 300 * pic.width, pic.y + y / 190 * pic.height];
    await t.mouse.move(...at(34, 95)); await t.mouse.down(); await t.mouse.move(...at(110, 80), { steps: 8 }); await t.mouse.move(...at(200, 95), { steps: 8 }); await t.mouse.up(); const drawn = await said(w);
    ok(/nothing to copy/.test(empty) && one < 5 && five > 35 && shifted < 5 && /^Recorded\. 1 demonstration at 1 spot/.test(drawn) && /has moved/.test(moved), '4.11: more places teach more, a moved camera breaks it, a dragged path is a demonstration, and a moved cube ends the last verdict', [empty, one, five, shifted, drawn, moved]);
    w = await open('2-9', 'pallet-3d'); const load = () => w.locator('.w3d-status').textContent(), tap = n => w.getByRole('button', { name: n }).click(); await t.waitForTimeout(500);
    await tap('Add a fifth layer'); await tap('Run the program'); await t.waitForTimeout(200); const heavy = await load();
    await tap('48×40 (GMA)'); await w.getByRole('tab', { name: 'Compare patterns' }).click(); await w.getByRole('tab', { name: 'Plan the slots' }).click(); await t.waitForTimeout(200); const back = await load();
    ok(/^Done: 30 boxes.*But 30 × 60 = 1,800 kg is over/.test(heavy) && /no load limit for the 48×40/.test(back), '2.9: a stack that is too heavy says so after the program too, and the pallet you picked stays', [heavy, back]);
    ok(!errs.length, 'no script errors in the practice widgets', errs);
    await cx.close();
    // A finger drags the gripper without scrolling the page; beside it, the same finger scrolls. (Chromium only: real touch events come from its debugger.)
    const mx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), m = await mx.newPage();
    await m.goto(base + 'robotics-4-11.html', { waitUntil: 'networkidle' });
    await m.evaluate(() => { document.querySelectorAll('.is-folded .lay-fold-btn').forEach(b => b.click()); document.querySelector('.pw-pic').scrollIntoView({ block: 'center', behavior: 'instant' }); }); await m.waitForTimeout(400);
    const cdp = await mx.newCDPSession(m), box = await m.locator('.pw-pic').boundingBox(), spot = (x, y) => ({ x: box.x + x / 300 * box.width, y: box.y + y / 190 * box.height });
    const finger = async (from, to) => {
      const y0 = await m.evaluate(() => scrollY);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [spot(...from)] });
      for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [spot(from[0] + (to[0] - from[0]) * i / 12, from[1] + (to[1] - from[1]) * i / 12)] }); await m.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await m.waitForTimeout(400);
      return Math.abs(await m.evaluate(() => scrollY) - y0);
    };
    const held = await finger([34, 95], [196, 99]), kept = await m.locator('.pw-say').first().textContent(), swiped = await finger([110, 172], [110, 40]);
    ok(held < 2 && /^Recorded/.test(kept) && swiped > 40, '4.11: a finger drags the gripper, and a swipe beside it scrolls the page', [held, kept, swiped]);
    // On a phone the picture sticks to the top while you use the controls. What they lead to must not end up behind it.
    await m.goto(base + 'robotics-2-9.html', { waitUntil: 'networkidle' }); await m.evaluate(() => { document.querySelectorAll('.is-folded .lay-fold-btn').forEach(b => b.click()); }); await m.waitForTimeout(400);
    const fifth = m.getByRole('button', { name: 'Add a fifth layer' }); await fifth.evaluate(b => b.scrollIntoView({ block: 'end', behavior: 'instant' })); await m.waitForTimeout(400); await fifth.tap(); await m.waitForTimeout(500);
    const warned = await m.evaluate(() => { const s = document.querySelector('.w3d-status'), r = s.getBoundingClientRect(); return [s.textContent.slice(0, 40), document.elementFromPoint(r.left + 12, r.top + 12) === s]; });
    ok(/1,800 kg is over/.test(warned[0]) && warned[1], '2.9: on a phone the warning is in sight, below the picture', warned);
    await mx.close();
  }

  // Paper: a quiz prints with letters and, only when asked, its answers; a reference's address is not printed twice.
  console.log('\n=== Printing ===');
  {
    const ok = (pass, what, got) => { if (pass) console.log(`PASS: ${what}`); else { console.error(`FAIL: ${what}: ${JSON.stringify(got)}`); totalErrors++; } };
    const cx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await cx.addInitScript(() => { window.prints = []; window.print = () => window.prints.push(document.body.className.includes('print-key')); });
    const t = await cx.newPage();
    await t.goto(base + 'robotics-quiz.html?chapter=7', { waitUntil: 'networkidle' });
    const key = t.locator('.quiz-key'); await t.locator('input[name=q0]').nth(0).click(); await t.locator('input[name=q1]').nth(1).click(); // answered on the screen, but not on the sheet
    await t.getByRole('button', { name: 'Print the questions' }).click(); await t.getByRole('button', { name: 'Print with the answers' }).click();
    const onScreen = await key.isVisible(); await t.emulateMedia({ media: 'print' });
    const paper = await t.evaluate(() => {
      const qs = window.RISE_COURSE.quizzes[7], shown = [...document.querySelectorAll('.quiz-question')], keys = [...document.querySelectorAll('.quiz-key li')];
      const right = shown.filter((f, i) => {
        const q = qs.find(x => f.querySelector('legend').textContent === (i + 1) + '. ' + x.question), said = keys[i].textContent;
        return q && f.querySelectorAll('.quiz-choice')[said.charCodeAt(0) - 65].textContent.trim() === q.choices[q.answer] && said.includes(q.explanation);
      }).length;
      return { prints: window.prints, questions: qs.length, right, letters: getComputedStyle(shown[0].querySelector('label'), '::before').content, controls: [...document.querySelectorAll('.quiz-print, .quiz-progress, .quiz-intro, .quiz-choice input, .quiz-feedback')].filter(e => e.offsetWidth).length };
    });
    ok(!onScreen && await key.isVisible() && paper.prints.join() === 'false,true' && paper.right === paper.questions && /upper-alpha/.test(paper.letters) && !paper.controls, 'a quiz prints with letters, and the key names the right letter for every question', paper);
    await t.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    ok(!await key.isVisible() && await t.locator('.quiz-feedback:visible').count() === 2, 'after that, a plain print leaves the key out, and has what you answered yourself');
    await t.goto(base + 'robotics-4-1.html', { waitUntil: 'networkidle' }); await t.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    const refs = await t.evaluate(() => [...document.querySelectorAll('li[id^="ref-"] a[href^="http"]')].map(a => [a.textContent.trim(), a.href, getComputedStyle(a, '::after').content]));
    const twice = refs.filter(r => r[1].replace(/^https?:\/\/(www\.)?/, '') === r[0].replace(/^https?:\/\/(www\.)?/, '') && r[2] !== 'none' && r[2] !== 'normal'), none = refs.filter(r => !r[0].includes('/') && !/http/.test(r[2]));
    ok(refs.length > 25 && !twice.length && !none.length, "a reference's address is printed once", [refs.length, twice.slice(0, 2), none.slice(0, 2)]);
    await cx.close();
  }

  // Daily review: a missed question is due the next day and comes first; a right answer doubles the wait. Then the link that
  // carries progress to another device: it asks first, only adds, and a damaged one changes nothing.
  console.log('\n=== Daily review, and moving progress ===');
  {
    const ok = (pass, what, got) => { if (pass) console.log(`PASS: ${what}`); else { console.error(`FAIL: ${what}: ${JSON.stringify(got)}`); totalErrors++; } };
    const cx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), t = await cx.newPage(), errs = [];
    t.on('pageerror', e => errs.push(e.message));
    const T0 = Date.UTC(2027, 0, 5, 18), DAY = 86400000;
    const open = async (day, url = 'robotics.html') => { await t.clock.setFixedTime(T0 + day * DAY); await t.goto(base + url, { waitUntil: 'networkidle' }); await t.waitForTimeout(400); };
    const notes = () => t.evaluate(() => Object.values(JSON.parse(localStorage.getItem('robosstics-review-v1')).q).map(n => n[1] + ':' + (n[2] - JSON.parse(localStorage.getItem('test-day0')))).sort().join(' '));
    await t.goto(base + 'robotics.html'); await t.evaluate(d => localStorage.setItem('test-day0', d), Math.floor((T0 - new Date(T0).getTimezoneOffset() * 60000) / DAY));
    await open(0);
    ok(!await t.locator('.hub-review').isVisible(), 'a new visitor does not see the daily review');
    await t.evaluate(() => localStorage.setItem('rise-progress-v1', JSON.stringify({ completed: { '1-1': 'x', '4-1': 'x' }, quizzes: {}, migrated: 3 })));
    await open(0, 'robotics-quiz.html?chapter=1');
    const missed = await t.locator('.quiz-question legend').first().textContent();
    const answer = async (n, right) => {
      const i = await t.evaluate(([n, right]) => {
        const f = document.querySelectorAll('.quiz-question')[n], text = f.querySelector('legend').textContent.replace(/^\d+\. /, '');
        const q = Object.values(window.RISE_COURSE.quizzes).flat().find(x => x.question === text);
        return [...f.querySelectorAll('input')].findIndex(c => (Number(c.value) === q.answer) === right);
      }, [n, right]);
      await t.locator('.quiz-question').nth(n).locator('label').nth(i).click();
    };
    await answer(0, false); await answer(1, true);
    ok(await notes() === '1:1 2:2', 'a wrong answer is due tomorrow, a right one the day after', await notes());
    await open(1);
    const due = await t.locator('.hub-review-text').textContent();
    await t.click('.hub-review-start'); await t.waitForSelector('.hub-review legend');
    const first = await t.locator('.hub-review legend').textContent();
    ok(/^One card is due/.test(due) && missed.endsWith(first), 'the next day the missed question is the first card', [due, missed, first]);
    await t.locator('.hub-review input').first().focus(); await t.keyboard.press('ArrowDown');
    ok(await t.locator('.hub-review .is-right, .hub-review .is-wrong').count() === 0, 'arrow keys look through the choices without answering');
    await answer(0, true);
    ok(/(^| )2:3( |$)/.test(await notes()), 'answered right, it waits two days', await notes());
    const round = async answered => { let n = answered;
      for (; n < 15 && !/^Done/.test(await t.locator('.hub-review-count').textContent()); n++) {
        if (await t.locator('.hub-review-term').count()) { await t.click('.hub-review-body .btn-read-case'); await t.click('.hub-review-buttons .btn-read-case'); }
        else { if (n > answered || !answered) await answer(0, true); await t.click('.hub-review-buttons button'); }
      }
      return n; };
    const cards = await round(1);
    ok(cards === 11 && /10 of 10 right/.test(await t.locator('.hub-review-count').textContent()), 'a round has ten cards', [cards, await t.locator('.hub-review-count').textContent()]);
    // All of today's cards done: the result asks for another lesson. Whoever finishes one and comes with the Back button gets its cards (the event is sent by hand)
    for (let r = 0; r < 8 && await t.locator('.hub-review-start').isVisible(); r++) { await t.click('.hub-review-start'); await t.waitForFunction(() => /^Card/.test((document.querySelector('.hub-review-count') || {}).textContent)); await round(0); }
    const second = done => t.evaluate(d => { const p = JSON.parse(localStorage.getItem('rise-progress-v1')); if (d) p.completed['1-2'] = 'x'; else delete p.completed['1-2']; localStorage.setItem('rise-progress-v1', JSON.stringify(p)); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }, done);
    const reviewSays = () => t.locator('.hub-review').evaluate(b => `${b.querySelector('.hub-review-start').hidden ? 'no button' : b.querySelector('.hub-review-start').textContent} | ${/Finish another lesson/.test(b.querySelector('.hub-review-body').textContent)}`);
    const asked = await reviewSays(); await second(true); const offered = await reviewSays(); await second(false);
    ok(asked === 'no button | true' && offered === 'More cards | false', 'the review that asked for another lesson offers its cards after the Back button', [asked, offered]);

    await t.click('.lay-aa-btn'); await t.locator('#lesson-appearance .lay-move-btn').click(); await t.waitForSelector('.lay-qr svg');
    const link = await t.locator('.lay-dialog input').inputValue();
    ok(/robotics\.html#p=2\.c1-1\.c4-1\.x[0-9a-z]{3}$/.test(link), 'the link carries the finished lessons', link);
    // Fingerprints of codes that OpenCV read back correctly (all lengths up to 425 characters were checked on 2026-12-22).
    const prints = await t.evaluate(texts => texts.map(x => { const m = window.RISEExtras({}).qrCode(x); let s = 5381; m.forEach(r => r.forEach(c => { s = (s * 33 ^ (c ? 1 : 0)) >>> 0; })); return m.length + ' ' + s; }),
      ['https://g34rmeister.github.io/robotics.html#p=1.c1-1', 'https://g34rmeister.github.io/robotics.html#p=1.c1-3j.c2-e7.c3-v.c4-1kv.c5-v.c6-sf.c7-1r.c8-1r.c9-1r.c10-v.c11-f.q1-32-32.q2-45-45.q3-30-30.q4-57-57.q5-24-24.q6-50-50.q7-24-24.q8-26-26.q9-24-24.q10-29-29.q11-19-19']);
    ok(prints.join() === '29 2882011748,53 3497180485', 'QR codes are the ones a reader could scan', prints);
    await t.keyboard.press('Escape'); await t.waitForFunction(() => !document.querySelector('.lay-dialog'), null, { timeout: 3000 }).catch(() => {}); // it leaves a moment after the key
    ok(await t.locator('.lay-dialog').count() === 0 && await t.evaluate(() => document.activeElement.classList.contains('lay-aa-btn')), 'Escape closes the dialog and the cursor is back on the Aa button');

    const cx2 = await browser.newContext({ viewport: { width: 390, height: 844 } }), o = await cx2.newPage();
    o.on('pageerror', e => errs.push(e.message));
    const saved = () => o.evaluate(() => { const p = JSON.parse(localStorage.getItem('rise-progress-v1')); return Object.keys(p.completed).sort().join() + ' ' + JSON.stringify(Object.keys(p.quizzes).map(c => [c, p.quizzes[c].best])); });
    await o.goto(base + 'robotics.html'); await o.evaluate(() => localStorage.setItem('rise-progress-v1', JSON.stringify({ completed: { '2-2': 'mine' }, quizzes: { 1: { last: 9, best: 30, total: 32, at: 'x' } }, migrated: 3 })));
    const visit = async hash => { await o.goto('about:blank'); await o.goto(base + 'robotics.html' + hash, { waitUntil: 'networkidle' }); await o.waitForSelector('.lay-dialog', { timeout: 4000 }).catch(() => {}); return o.locator('.lay-dialog p').first().textContent(); };
    const more = '#p=' + await t.evaluate(() => window.RISEExtras({ getLesson: () => true, getChapter: () => true }).pack({ completed: { '1-1': 'x', '4-1': 'x' }, quizzes: { 1: { best: 12, total: 32 } } })); // a worse quiz score with it
    const asks = await visit(more), before = await saved();
    await o.getByRole('button', { name: 'No, thanks' }).click(); await o.waitForFunction(() => !location.hash, null, { timeout: 2000 }).catch(() => {});
    ok(/2 finished lessons that are not/.test(asks) && before === '2-2 [["1",30]]' && await saved() === before && !/#p=/.test(o.url()), 'the other device asks first, and "No, thanks" changes nothing', [asks, before, await saved(), o.url()]);
    await visit(more); await Promise.all([o.waitForEvent('load'), o.getByRole('button', { name: 'Add it' }).click()]);
    ok(await saved() === '1-1,2-2,4-1 [["1",30]]', '"Add it" adds the lessons and keeps the better score', await saved());
    ok(/already here/.test(await visit(link.slice(link.indexOf('#')))) && /not complete/.test(await visit('#p=2.c1-1.c4%%')) && /not complete/.test(await visit(link.slice(link.indexOf('#'), -1))) && await saved() === '1-1,2-2,4-1 [["1",30]]', 'a second visit or a damaged link changes nothing', await saved());
    // Someone who only takes quizzes has cards too. A damaged note, or one written while the clock was wrong, does not get in the way.
    const cx3 = await browser.newContext({ viewport: { width: 1280, height: 900 } }), q = await cx3.newPage(); q.on('pageerror', e => errs.push(e.message)); await q.goto(base + 'robotics.html');
    const see = async kept => {
      await q.evaluate(n => { const d = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5); localStorage.setItem('robosstics-review-v1', n.replace(/D(\d+)/g, (m, x) => d + Number(x))); }, kept);
      await q.reload({ waitUntil: 'networkidle' }); return [await q.locator('.hub-review').isVisible(), (await q.locator('.hub-review-text').textContent()).slice(0, 50), await q.locator('.wp-toc-side').count() > 0].join(' | ');
    };
    const box = { due: await see('{"q":{"a":["1-1",1,D0]},"t":{}}'), later: await see('{"q":{"a":["1-1",1,D1]},"t":{}}'), clock: await see('{"q":{"a":["1-1",2,D102]},"t":{}}'), broken: await see('{"q":{"a":null,"b":["1-1",1]},"t":{}}') };
    ok(/^true \| One card is due.* true$/.test(box.due) && /^true \| The next cards come back tomorrow.* true$/.test(box.later) && box.clock === box.due && /^false .* true$/.test(box.broken), 'cards for someone who only takes quizzes; wrong clocks and damaged notes', box);
    await q.evaluate(h => { location.hash = h; }, link.slice(link.indexOf('#'))); await q.waitForSelector('.lay-dialog', { timeout: 4000 }).catch(() => {});
    ok(await q.locator('.lay-dialog').count() === 1 && /2 finished lessons/.test(await q.locator('.lay-dialog p').first().textContent()), 'a link pasted into a tab that shows the course home is read too'); await cx3.close();
    ok(!errs.length, 'no script errors in the review or the dialogs', errs);
    await cx2.close(); await cx.close();
  }

  // Search: what beginners type, and the page that must be among the first four results. The first group found nothing useful
  // before the section index (assets/search-index.json).
  console.log('\n=== Search ===');
  {
    const ok = (pass, what, got) => { if (pass) console.log(`PASS: ${what}`); else { console.error(`FAIL: ${what}: ${JSON.stringify(got)}`); totalErrors++; } };
    const asks = { 'how to install ros': '4-3', 'what is a cobot': 'term-cobot', 'raspberry pi': '4-6', 'pid tuning': '6-4', 'path planning': '10-3', 'how much does a robot cost': '1-7', 'mac': '4-3',
      'how does lidar work': '7-4', 'ISO 10218': '5-1', 'kalmn filter': '6-8', 'grippper': '2-5',
      'inverse kinematics': '6-10', 'install ros 2': '4-3', 'docker': '2-6', 'singularity': '6-9', 'arduino': '6-1', 'python': '4-6', 'camera calibration': '7-6', 'slam': '10-1', 'pull request': '3-4',
      'emergency stop': '5-4', 'jobs': '5-3', 'gripper': '2-5', 'urdf': '4-8', 'colcon build': '4-6', 'lidar': '7-4', 'modbus': '8-3', 'kalman filter': '6-8', 'moveit': '4-8', 'turtlesim': '4-4',
      'gazebo': '4-5', 'wsl': '4-3', 'windows': '4-3', 'C++': '1-4', '4.4': '4-4', 'kal': '6-8', 'lesson 4.4': '4-4', 'chapter 3': 'robotics-oss.html', 'quiz 3': 'quiz.html?chapter=3', 'quizzes': 'robotics-quiz.html',
      'whats singularity': 'term-singularity', 'agv vs amr': '1-3', 'constructor': '11-2', 'certificate': '#first-questions' };
    const cx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), t = await cx.newPage(), errs = [];
    t.on('pageerror', e => errs.push(e.message));
    await t.goto(base + 'robotics.html', { waitUntil: 'networkidle' });
    const box = t.locator('#nav-search-input'), hrefs = (n = 4) => t.evaluate(n => [...document.querySelectorAll('#nav-search-list a')].slice(0, n).map(a => a.getAttribute('href')), n);
    const loaded = t.waitForResponse(/search-index\.json/); await box.focus(); await loaded; await t.waitForTimeout(300);
    const missed = {};
    for (const [q, page] of Object.entries(asks)) { await box.fill(q); const got = await hrefs(); if (!got.some(h => h.includes(page))) missed[q] = got; }
    ok(!Object.keys(missed).length, `${Object.keys(asks).length} beginner searches find their lesson`, missed);
    await box.fill('kalmn filter'); ok(/Showing results for .kalman filter/.test(await t.locator('#nav-search-list').textContent()), 'a typo is corrected, and search says so', await t.locator('#nav-search-list').textContent());
    await box.fill('lesson 12.9'); ok(!(await hrefs()).length, 'a lesson that does not exist is not found', await hrefs());
    await box.fill('quantum banana'); ok(/Nothing matches/.test(await t.locator('#nav-search-list').textContent()), 'nonsense finds nothing', await hrefs());
    await box.fill('pid tuning'); await t.waitForFunction(() => document.querySelector('.nav-search-text mark'), null, { timeout: 5000 }).catch(() => {});
    ok(await t.locator('.nav-search-text mark').count() > 0, 'a section shows the line with the words in it', await t.locator('.nav-search-text').allTextContents());
    await box.press('ArrowDown'); await box.press('Enter'); await t.waitForURL(/robotics-6-4\.html#section-/); await t.waitForTimeout(600);
    const top = await t.evaluate(() => Math.round(document.getElementById(location.hash.slice(1)).getBoundingClientRect().top));
    ok(top > 40 && top < 140 && !errs.length, 'Enter opens the section itself', [t.url(), top, errs]);
    await cx.close();
    // Without the index (offline, or pages opened from a folder) lessons and terms are still found.
    const off = await browser.newContext(), o = await off.newPage(); await o.route(/search-index/, r => r.abort()); await o.goto(base + 'robotics-1-1.html', { waitUntil: 'networkidle' });
    await o.locator('#nav-search-input').fill('kalman filter'); ok((await o.locator('#nav-search-list a').first().getAttribute('href') || '').includes('kalman'), 'search works without the section index', 'nothing'); await off.close();
    // The search button of the phone's bottom bar once put the cursor on the menu's Close button.
    const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), h = await ph.newPage(); await h.goto(base + 'robotics-1-1.html', { waitUntil: 'networkidle' });
    await h.locator('.lesson-bottom-search').tap(); const active = await h.evaluate(() => document.activeElement.id);
    await h.waitForTimeout(500); await h.keyboard.type('gripper'); await h.waitForTimeout(500);
    ok(active === 'drawer-search-input' && await h.locator('#drawer-search-list a').count() > 3, 'phone: the search button puts the cursor in the search field', [active]);
    // The line under a result: no TeX, and the word itself in sight, also in the narrow menu.
    const poor = []; let lines = 0;
    for (const q of ['integral', 'covariance', 'jacobian', 'light curtain', 'duty cycle']) {
      await h.locator('#drawer-search-input').fill(q); await h.waitForFunction(() => document.querySelector('#drawer-search-list mark'), null, { timeout: 5000 }).catch(() => {}); await h.waitForTimeout(400);
      const got = await h.evaluate(() => [...document.querySelectorAll('#drawer-search-list .nav-search-text')].map(l => { const m = l.querySelector('mark'), a = l.getBoundingClientRect(), b = m && m.getBoundingClientRect(); return [l.textContent, !!m && b.right <= a.right + 1 && b.bottom <= a.bottom + 2 && !/\\[a-zA-Z(\[]/.test(l.textContent)]; }));
      lines += got.length; got.filter(g => !g[1]).forEach(g => poor.push(q + ': ' + g[0].slice(0, 80)));
    }
    ok(lines > 15 && !poor.length, `phone: ${lines} preview lines show the word, without TeX`, poor);
    // A result in the lesson on screen: the menu closes, the folded section opens, and the page is there.
    await h.goto(base + 'robotics-1-3.html', { waitUntil: 'networkidle' }); await h.locator('.lesson-bottom-search').tap(); await h.waitForTimeout(300); await h.keyboard.type('cobot'); await h.waitForTimeout(700);
    await h.locator('#drawer-search-list a[href^="robotics-1-3.html#"]').first().tap(); await h.waitForTimeout(1400);
    const here = await h.evaluate(() => [document.body.classList.contains('thesis-drawer-open'), Math.round(document.getElementById(location.hash.slice(1)).getBoundingClientRect().top)]);
    ok(!here[0] && here[1] >= 57 && here[1] <= 90, 'phone: a result in this very lesson closes the menu and goes there', here); await ph.close();
  }

  // Python programs with a Run button (python.js): each prints what its lesson says it prints, and nothing of Python loads before the first click.
  console.log('\n=== Programs with a Run button ===');
  {
    const ok = (pass, what, got) => { if (pass) console.log(`PASS: ${what}`); else { console.error(`FAIL: ${what}: ${JSON.stringify(got)}`); totalErrors++; } };
    const over = b => b.waitForFunction(() => [...document.querySelectorAll('.code-run-note')].some(n => /^(Done|Stopped|Python could)/.test(n.textContent)), null, { timeout: 60000 }).catch(() => {});
    const lessons = fs.readdirSync(ROOT).filter(f => /^robotics-\d+-\d+\.html$/.test(f) && fs.readFileSync(path.join(ROOT, f), 'utf8').includes('data-run="python"'));
    ok(lessons.length >= 4, 'at least four lessons have a program to run', lessons);
    for (const file of lessons) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }), asked = [];
      page.on('request', r => { if (/python\.js|pyodide/.test(r.url())) asked.push(r.url()); });
      await page.goto(base + file, { waitUntil: 'networkidle' });
      ok(!asked.length, `${file}: nothing of Python is loaded before the first click`, asked);
      await page.locator('.code-run-go').first().click();
      await over(page);
      // What the lesson says: in comments after print(...), or in an output block of its own
      const r = await page.evaluate(() => {
        const tidy = t => t.split('\n').map(l => l.trimEnd()).join('\n').trimEnd(), bar = document.querySelector('.code-run');
        const out = tidy((document.querySelector('.code-run-out') || bar).textContent), lines = out.split('\n');
        const said = [...bar.previousElementSibling.querySelector('code').textContent.matchAll(/^[ \t]*print\(.*\)[ \t]+# (.+)$/gm)].map(m => m[1].trim());
        return { out, said, same: said.length ? said.length === lines.length && said.every((s, i) => lines[i].endsWith(s)) : [...document.querySelectorAll('pre.article-code code')].some(c => tidy(c.textContent) === out) };
      });
      ok(r.same, `${file}: the program prints what the lesson says`, r);
      await page.close();
    }
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(base + 'robotics-1-4.html#sec-1', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.querySelectorAll('.is-folded .lay-fold-btn').forEach(b => b.click()));
    const bar = page.locator('.code-run').first(), note = () => bar.locator('.code-run-note').textContent(), hint = await note();
    const run = async code => { await page.locator('.code-edit').fill(code); await page.locator('.code-edit').press('Control+Enter'); await over(page); return [await note(), await page.evaluate(() => (document.querySelector('.code-run-out') || {}).textContent || '')]; };
    await bar.locator('.code-run-edit').click();
    await page.waitForSelector('.code-edit');
    ok(await page.evaluate(() => { const f = document.querySelector('.code-edit'); return document.activeElement === f && f.scrollLeft === 0 && f.value.includes('print(') && !document.querySelector('pre[data-run]').offsetParent; }), 'Edit puts the program in an editor, from its first letter', null);
    let r = await run('def f(a):\n    return a / 0\nprint("before")\nf(1)');
    ok(/^Stopped at an error/.test(r[0]) && /^before\n/.test(r[1]) && /line 2, in f/.test(r[1]) && /ZeroDivisionError: division by zero$/.test(r[1].trim()) && !/pyodide|webloop/i.test(r[1]), 'a mistake shows Python\'s own message and the reader\'s lines only', r);
    r = await run('import numpy');
    ok(/No module named 'numpy'\nOnly Python’s own modules/.test(r[1]), 'a module that is not there is explained', r);
    r = await run('input("Name? ")');
    ok(/input\(\) does not work here/.test(r[1]), 'input() is explained', r);
    r = [await run('print("a", end="")\nprint("b", end="")'), await run('print("c")')].map(x => x[1]);
    ok(r[0] === 'ab' && r[1] === 'c\n', 'a line without an end is shown, and not in the next run', r);
    await page.locator('.code-edit').fill('import time\ntime.sleep(1)\nprint("slept")');
    await bar.locator('.code-run-go').dblclick();
    await over(page);
    ok((await page.locator('.code-run-out').textContent()) === 'slept\n', 'a double click on Run does not stop the program', await note());
    await page.locator('.code-edit').fill('while True:\n    print("spam")');
    await page.locator('.code-edit').press('Control+Enter');
    await page.waitForFunction(() => /not shown/.test(document.querySelector('.code-run-out').textContent), null, { timeout: 30000 }).catch(() => {});
    const long = await page.locator('.code-run-out').evaluate(n => n.textContent.length);
    await bar.locator('.code-run-go').click();
    ok(long < 21000 && await note() === 'Stopped.', 'an endless program can be stopped, and its output has an end', [long, await note()]);
    await page.waitForTimeout(600); // a double click would not count
    await bar.locator('.code-run-go').click();
    ok(/^Starting Python again/.test(await note()), 'after Stop it does not say that it loads 6 MB again', await note());
    r = await run('print("again")');
    ok(/^Done/.test(r[0]) && r[1].trim() === 'again', 'after Stop, the next program runs', r);
    // Found by a fresh pair of eyes on 2026-12-23. In Chrome this kind of mistake ends Python itself, and that was reported as a lost connection.
    r = await run('class Motor:\n    @property\n    def rpm(self):\n        return 1\n    @rpm.setter\n    def rpm(self, v):\n        self.rpm = v\nprint("start")\nMotor().rpm = 3');
    ok(/^Stopped at an error/.test(r[0]) && /^start\nTraceback/.test(r[1]) && /line 7, in rpm\n    self\.rpm = v/.test(r[1]) && /RecursionError: maximum recursion depth exceeded\nSomething here calls itself/.test(r[1]), 'a setter that sets itself gives a RecursionError with its line', r);
    r = await run('print("still here")');
    ok(r[1] === 'still here\n', 'and the next program runs', r);
    await page.locator('.code-edit').fill('print("start")\nwhile True:\n    pass');
    await page.locator('.code-edit').press('Control+Enter');
    const early = await page.waitForFunction(() => document.querySelector('.code-run-out').textContent === 'start\n', null, { timeout: 15000 }).then(() => true, () => false);
    ok(early && /^Running/.test(await note()), 'what a program prints before an endless loop is shown', [early, await note()]);
    await bar.locator('.code-run-go').click();
    r = await run('print("ha" * 5000000)');
    ok(r[1].length < 21000 && /not shown/.test(r[1]), 'one enormous print is cut too', r[1].length);
    r = [await run('import turtle'), await run('import maths'), await run('import sys\nprint("a")\nsys.exit("no motor found")'), await run('x = 5\nprint(x is 5)')].map(x => x[1]);
    ok(/turtle comes with Python, but it does not work on this page/.test(r[0]) && /Check the spelling/.test(r[1]) && r[2] === 'a\nno motor found\n' && /SyntaxWarning.*\n  print\(x is 5\)/.test(r[3]), 'turtle, a wrong name, sys.exit with a text, and a warning say the right thing', r);
    r = [await run('class Arm:\n    def __del__(self):\n        print("gone")\na = Arm()\nprint("end")\nexit()'), await run('input()')].map(x => x[1]);
    ok(r[0] === 'end\ngone\n' && /input\(\) does not work here/.test(r[1]), 'a program is cleared away when it ends (__del__ runs), and exit() does no harm to the next one', r);
    r = [await run('import math, random, time\ntime.sleep = 2\nmath.pi = 3\nrandom.seed(1)\ntime.sleep(1)'), await run('import math, random, time\ntime.sleep(0.01)\nprint(math.pi, random.random())'), await run('import random\nrandom.seed(1)'), await run('import random\nprint(random.random())')].map(x => x[1]);
    ok(/'int' object is not callable/.test(r[0]) && /^3\.14159\d+ 0\./.test(r[1]) && !r[1].includes('0.8474337369372327') && r[3] !== '0.13436424411240122\n', 'a corrected mistake is gone: each run starts with fresh modules, as on a computer', r);
    // Typing: indents, and Undo knows about them
    const text = () => page.locator('.code-edit').inputValue(), typed = '# My numbers:\nfor d in [1, 2]:\n    print(d)', before = await text(), states = [];
    await page.locator('.code-edit').press('Control+a');
    await page.keyboard.type('# My numbers:\nfor d in [1, 2]:\nprint(d)');
    const got = await text();
    for (let i = 0; i < 12 && await text() !== before; i++) { await page.keyboard.press('Control+z'); states.push(await text()); }
    ok(got === typed && states.pop() === before && states.every(x => typed.startsWith(x)), 'a new line is indented after a colon, not after a comment, and Undo goes back step by step', [got, states]);
    await page.locator('.code-edit').fill('if True:\n\tfor d in [1, 2]:');
    await page.locator('.code-edit').press('Control+End');
    await page.keyboard.type('\nprint(d)');
    ok((await text()).endsWith(':\n\t\tprint(d)'), 'a program with tabs gets a tab', await text());
    await page.locator('.code-edit').fill(Array.from({ length: 30 }, (_, i) => `x${i} = ${i}`).join('\n') + '\n    y = 1');
    await page.locator('.code-edit').press('Control+End');
    await page.keyboard.press('Enter');
    ok(await page.locator('.code-edit').evaluate(f => f.scrollTop + f.clientHeight >= f.scrollHeight - 20), 'the cursor stays in sight at the end of a long program', await page.locator('.code-edit').evaluate(f => [f.scrollTop, f.clientHeight, f.scrollHeight]));
    // Turning the phone, and Reload: the place and the program stay
    const top = q => page.locator(q).first().evaluate(n => Math.round(n.getBoundingClientRect().top)), at = (q, y) => page.locator(q).first().evaluate((n, y) => window.scrollBy({ top: n.getBoundingClientRect().top - y, behavior: 'instant' }), y);
    await page.locator('.code-edit').evaluate(f => { f.style.height = '600px'; }); // as high as the programs in 2.8 and 6.10
    await at('.code-edit', 10);
    await page.waitForTimeout(400);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(600);
    const turned = await top('.code-edit');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    ok(Math.abs(turned - 10) < 40, 'turning the phone keeps the editor in sight', turned);
    await run('print("mine")\nprint(1 / 0)');
    const after = '.code-run-out + p, .code-run-out + pre + p', saved = await page.locator('.code-run-out').textContent();
    await at(after, 200);
    await page.waitForTimeout(400);
    const was = await top(after);
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('.code-edit', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(1500);
    r = await page.evaluate(q => { const f = document.querySelector('.code-edit'), o = document.querySelector('.code-run-out'), n = document.querySelector(q); return [f && f.value, o && o.textContent, o ? o.querySelectorAll('.is-error').length : 0, document.querySelector('.code-run-note').textContent, n && Math.round(n.getBoundingClientRect().top)]; }, after);
    ok(r[0] === 'print("mine")\nprint(1 / 0)' && r[1] === saved && r[2] === 1 && /^Stopped at an error/.test(r[3]) && Math.abs(r[4] - was) < 8, 'Reload keeps the reader\'s program, its output and the place', [was, ...r]);
    await bar.locator('.code-run-edit').click();
    ok(!(await page.locator('.code-edit, .code-run-out').count()) && await page.locator('pre[data-run]').first().isVisible() && /^This is the lesson’s program again/.test(await note()), 'Reset brings the lesson\'s program back', await note());
    await bar.locator('.code-run-note button').click();
    ok(await text() === 'print("mine")\nprint(1 / 0)', 'and Undo the reader\'s own', null);
    await page.waitForTimeout(600);
    await bar.locator('.code-run-edit').click();
    await page.reload({ waitUntil: 'networkidle' });
    ok(!(await page.locator('.code-edit').count()) && await note() === hint, 'after Reset, Reload finds the lesson\'s program', await note());
    await page.evaluate(() => document.querySelectorAll('.is-folded .lay-fold-btn').forEach(b => b.click()));
    await bar.locator('.code-run-edit').click();
    await page.waitForSelector('.code-edit');
    await page.waitForTimeout(170);
    await bar.locator('.code-run-edit').click();
    ok(await page.locator('.code-edit').count() === 1, 'a double click on Edit does not close the editor again', null);
    // Loading goes wrong
    for (const [how, said] of [[x => x.abort(), /^Python could not be loaded\. Check your connection/], [x => x.fulfill({ status: 404, body: 'no' }), /^Python could not be loaded\. Check your connection/], [x => x.fulfill({ status: 200, contentType: 'application/wasm', body: 'something else' }), /^Python could not start in this browser/]]) {
      await page.route(/pyodide\.asm\.wasm/, how);
      await page.reload({ waitUntil: 'networkidle' });
      await page.evaluate(() => document.querySelectorAll('.is-folded .lay-fold-btn').forEach(b => b.click()));
      await bar.locator('.code-run-go').click();
      await page.waitForFunction(() => /^Python could/.test(document.querySelector('.code-run-note').textContent), null, { timeout: 20000 }).catch(() => {});
      ok(said.test(await note()), `when Python does not load, the reader is told why (${said.source.slice(-12)})`, await note());
      await page.unroute(/pyodide\.asm\.wasm/);
    }
    // Python itself breaks down while it starts, as in Safari now and then: the page starts it again, twice at most
    const breaks = `export async function loadPyodide() { await WebAssembly.instantiateStreaming(new Response(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]), { headers: { 'Content-Type': 'application/wasm' } })); throw new WebAssembly.RuntimeError('Out of bounds memory access'); }`;
    for (const [times, said, what] of [[2, /^Done/, 'when Python breaks down while it starts, the page starts it again and the program runs'], [9, /^Python could not start in this browser/, 'after the third breakdown the reader is told']]) {
      let starts = 0;
      await page.route(/pyodide\.mjs/, x => ++starts <= times ? x.fulfill({ status: 200, contentType: 'text/javascript', body: breaks }) : x.continue());
      await page.reload({ waitUntil: 'networkidle' });
      await page.evaluate(() => document.querySelectorAll('.is-folded .lay-fold-btn').forEach(b => b.click()));
      await bar.locator('.code-run-go').click();
      await over(page);
      ok(said.test(await note()) && starts === 3, what, [await note(), starts]);
      await page.unroute(/pyodide\.mjs/);
    }
    await page.close();
    // On paper: the whole program and a part of a long output
    const sheet = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await sheet.goto(base + 'robotics-1-4.html', { waitUntil: 'networkidle' });
    await sheet.locator('.code-run-edit').first().click();
    await sheet.locator('.code-edit').fill(Array.from({ length: 30 }, (_, i) => `x${i} = ${i}`).join('\n') + '\nfor i in range(80):\n    print("line", i)');
    await sheet.locator('.code-edit').press('Control+Enter');
    await over(sheet);
    await sheet.emulateMedia({ media: 'print' });
    const paper = await sheet.evaluate(() => { window.dispatchEvent(new Event('beforeprint')); const o = document.querySelector('.code-run-out'); return { editor: getComputedStyle(document.querySelector('.code-edit')).display, program: getComputedStyle(document.querySelector('.code-edit-box'), '::after').content, out: o.dataset.paper, high: [o.clientHeight, o.scrollHeight] }; });
    ok(paper.editor === 'none' && /x0 = 0/.test(paper.program) && /print\(/.test(paper.program) && /^line 0\n/.test(paper.out) && /\(30 more lines\)/.test(paper.out) && /line 79$/.test(paper.out) && paper.high[0] >= paper.high[1], 'on paper: the whole program, and not more than fifty lines of output', paper);
    await sheet.close();
  }

  // Accessibility (axe-core). Optional: runs only when AXE_PATH points at an axe.min.js (not vendored, not needed in CI).
  console.log('\n=== Accessibility (axe-core) ===');
  if (!process.env.AXE_PATH || !fs.existsSync(process.env.AXE_PATH)) {
    console.log('Skipped: set AXE_PATH to an axe.min.js file to run the axe accessibility check.');
  } else {
    const axePages = ['robotics.html', 'robotics-1-1.html', 'robotics-quiz.html?chapter=1', 'robotics-quiz.html', 'robotics-glossary.html', 'robotics-start-here.html', 'robotics-how-to-contribute.html', 'robotics-oss-map.html', 'robotics-teaching.html', 'robotics-1-3.html', 'robotics-10-1.html'];
    const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
    for (const scheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme });
      await ctx.addInitScript(t => { try { localStorage.setItem('theme', t); } catch (e) { /* storage blocked */ } }, scheme);
      for (const name of axePages) {
        const page = await ctx.newPage();
        await page.goto(base + name, { waitUntil: 'networkidle' });
        await page.addScriptTag({ path: process.env.AXE_PATH });
        const bad = await page.evaluate(async t => {
          const r = await axe.run(document, { runOnly: { type: 'tag', values: t }, resultTypes: ['violations'] });
          return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical')
            .map(v => v.id + ' (' + v.impact + ', ' + v.nodes.length + ' nodes, e.g. ' + v.nodes[0].target.join(' ') + ')');
        }, tags);
        if (bad.length) { console.error(`FAIL: ${name} (${scheme}) axe: ${bad.join('; ')}`); totalErrors++; }
        else console.log(`PASS: ${name} (${scheme}) no serious or critical axe violations`);
        await page.close();
      }
      await ctx.close();
    }
  }

  await browser.close();
  server.close();
  if (totalErrors) { console.error(`\nFAILED with ${totalErrors} errors.`); process.exit(1); }
  console.log('\nAll layout and quiz checks passed.');
})();
