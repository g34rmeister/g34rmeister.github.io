// Measures every figure and simulator of the course as a browser draws it, and fails when
//   text leaves the box it is written in, or lies on other text
//   a line, an arrowhead or the edge of a box runs through text
//   an arrowhead is longer than its arrow, so that it reaches back into the box it comes from
//   the edge that keeps a label free of lines (d-halo) has another colour than the box behind it
//   something is drawn outside the picture (the page does not cut it off: it would lie on the text around the figure)
// Figures are measured with text 6% wider than here, because every computer uses its own font (Apple's is wider than Arial).
// Simulators are measured after using every slider, list, checkbox, button and clickable part of a drawing, on a laptop and on a phone (in dark mode).
// The 3D simulators are left out: they move their labels apart themselves, and test_playwright.js checks them.
//
// usage: NODE_PATH=<playwright>/node_modules node scripts/test_figures.js [REPO] [pages]      pages: a comma list such as 7-6,1-7
// A label on top of a line is fine when it has the class d-halo (an edge in the colour behind it) and comes after the line.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || '.'), only = process.argv[3] ? process.argv[3].split(',') : null;
const VIEWS = {
	laptop: { viewport: { width: 1280, height: 1000 }, reducedMotion: 'reduce' },
	phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', colorScheme: 'dark' }
};
const pages = fs.readdirSync(root).filter(f => /^robotics.*\.html$/.test(f) && (!only || only.includes(f.replace(/^robotics-|\.html$/g, '')))).sort();

/* Runs in the page. what: 'figures' (all drawings outside the simulators) or the number of a simulator. Returns [{name, bad: [...]}]. */
function measure(what) {
	const sims = [...document.querySelectorAll('[data-widget]')], sim = typeof what === 'number' ? sims[what] : null;
	const isSim = svg => svg.closest('[data-widget]');
	const out = [];
	[...(sim || document).querySelectorAll('svg')].forEach(function (svg, number) {
		if (svg.getAttribute('focusable') === 'false' || svg.closest('button, a, nav') || (!sim && isSim(svg))) return; // icons
		const vb = svg.viewBox.baseVal, ctm = svg.getScreenCTM();
		if (!ctm || !vb || !vb.width || !svg.getBoundingClientRect().width) return;
		const back = ctm.inverse(), order = new Map([...svg.querySelectorAll('*')].map((e, i) => [e, i]));
		const css = new Map(), style = e => { if (!css.has(e)) css.set(e, getComputedStyle(e)); return css.get(e); };
		const shown = e => { for (let x = e; x && x !== svg; x = x.parentNode) { const s = style(x); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } return !e.closest('defs, marker, clipPath, mask, pattern, symbol'); };
		const toDrawing = (e, x, y) => new DOMPoint(x, y).matrixTransform(back.multiply(e.getScreenCTM())); // follows transforms
		const box = (e, q = e.getBBox()) => { const p = [[0, 0], [1, 0], [0, 1], [1, 1]].map(k => toDrawing(e, q.x + k[0] * q.width, q.y + k[1] * q.height)), xs = p.map(a => a.x), ys = p.map(a => a.y); return { x: Math.min(...xs), y: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) }; };
		const alpha = c => c === 'none' || c === 'transparent' ? 0 : /^rgba\(/.test(c) ? +c.split(',')[3].replace(')', '') : 1;
		const strokeOf = e => { const s = style(e); return alpha(s.stroke) * s.strokeOpacity < 0.05 ? 0 : parseFloat(s.strokeWidth) || 0; };
		const filled = e => { const s = style(e); return alpha(s.fill) * s.fillOpacity * s.opacity > 0.9; };

		// Every line of text: the ink, from about a fifth below the top of the line box to a fifth above its end
		const texts = [];
		[...svg.querySelectorAll('text')].filter(e => shown(e) && e.textContent.trim()).forEach(function (e) {
			const rows = [...e.children].filter(c => c.tagName === 'tspan' && c.hasAttribute('x')), s = style(e);
			const halo = /^stroke/.test(s.paintOrder) && s.stroke !== 'none' && parseFloat(s.strokeWidth) >= 3;
			(rows.length > 1 ? rows : [e]).forEach(function (t) {
				if (!t.textContent.trim()) return;
				let q;
				if (t === e) q = e.getBBox();
				else { // one row of a wrapped text: from its first to its last character
					let at = 0; for (const c of e.childNodes) { if (c === t) break; at += c.textContent.length; }
					const n = Math.min(e.getNumberOfChars(), at + t.textContent.length), a = e.getExtentOfChar(Math.min(at, n - 1)), z = e.getExtentOfChar(n - 1);
					q = { x: Math.min(a.x, z.x), y: a.y, width: Math.max(a.x + a.width, z.x + z.width) - Math.min(a.x, z.x), height: a.height };
				}
				const z = box(e, q), hgt = z.b - z.y;
				texts.push({ t: t.textContent.trim().replace(/\s+/g, ' ').slice(0, 48), x: z.x, r: z.r, y: z.y + hgt * 0.2, b: z.b - hgt * 0.22, halo, edge: s.stroke, at: order.get(e) });
			});
		});
		const shapes = [...svg.querySelectorAll('rect, circle, ellipse')].filter(shown).map(e => Object.assign(box(e), { round: e.tagName !== 'rect', stroke: strokeOf(e), filled: filled(e), colour: style(e).fill, at: order.get(e) })).filter(z => (z.stroke || z.filled) && z.r - z.x > 0.5);
		const lines = [...svg.querySelectorAll('line, path, polyline, polygon')].filter(shown).filter(e => strokeOf(e)).map(e => ({ e, stroke: strokeOf(e), at: order.get(e), L: e.getTotalLength ? e.getTotalLength() : 0 })).filter(z => z.L);
		const area = z => (z.r - z.x) * (z.b - z.y), holds = (s, x, y) => !s.round ? x > s.x && x < s.r && y > s.y && y < s.b : ((x - (s.x + s.r) / 2) / ((s.r - s.x) / 2)) ** 2 + ((y - (s.y + s.b) / 2) / ((s.b - s.y) / 2)) ** 2 < 1;
		const bad = new Set(), q = s => '“' + s + '”';
		// Is this point behind something that was painted over it before the text was written?
		const covered = (x, y, after, before) => shapes.some(s => s.filled && s.at > after && s.at < before && holds(s, x, y));

		// 1. outside the picture
		const far = z => Math.max(vb.x - z.x, vb.y - z.y, z.r - vb.x - vb.width, z.b - vb.y - vb.height);
		texts.forEach(z => { if (far(z) > 2) bad.add(q(z.t) + ' is drawn outside the picture'); });
		shapes.forEach(z => { if (far(z) > 3) bad.add('a shape is drawn outside the picture'); });
		lines.forEach(z => { if (far(box(z.e)) > 3) bad.add('a line is drawn outside the picture'); });

		texts.forEach(function (z, i) {
			const cx = (z.x + z.r) / 2, cy = (z.y + z.b) / 2;
			// 2. text and the box it is written in: the last filled one painted behind its middle
			const home = shapes.filter(s => s.filled && s.at < z.at && holds(s, cx, cy) && area(s) > area(z) * 0.5).sort((a, b) => b.at - a.at)[0];
			if (home && !(home.round && z.halo)) { // a name with its own edge may stand on a joint of an arm
				const rx = (home.r - home.x) / 2, ry = (home.b - home.y) / 2;
				const room = home.round ? (1 - Math.max(...[z.x, z.r].map(x => Math.hypot((x - home.x - rx) / rx, (cy - home.y - ry) / ry)))) * Math.min(rx, ry) : Math.min(z.x - home.x, home.r - z.r, z.y - home.y, home.b - z.b);
				if (room < home.stroke / 2) bad.add(q(z.t) + ' does not fit in its box');
				if (z.halo && z.edge !== home.colour) bad.add(q(z.t) + ' has an edge in another colour than its box');
			}
			// 3. the edge of another box through text
			shapes.forEach(function (s) {
				if (s === home || !s.stroke || (z.halo && z.at > s.at)) return;
				let cut;
				if (s.round) { const r = (s.r - s.x) / 2, mx = s.x + r, my = (s.y + s.b) / 2, near = Math.hypot(Math.max(z.x - mx, 0, mx - z.r), Math.max(z.y - my, 0, my - z.b)), farc = Math.max(...[z.x, z.r].map(x => Math.max(...[z.y, z.b].map(y => Math.hypot(x - mx, y - my))))); cut = near < r - 1 && farc > r + 1; }
				else cut = z.x < s.r - 1 && z.r > s.x + 1 && z.y < s.b - 1 && z.b > s.y + 1 && !(z.x >= s.x && z.r <= s.r && z.y >= s.y && z.b <= s.b);
				if (cut && !(home && home.at > s.at) && !covered(cx, cy, s.at, z.at)) bad.add('the edge of a box runs through ' + q(z.t));
			});
			// 4. text on text
			texts.slice(i + 1).forEach(function (o) { if (Math.min(z.r, o.r) - Math.max(z.x, o.x) > 1.2 && Math.min(z.b, o.b) - Math.max(z.y, o.y) > 1.2) bad.add(q(z.t) + ' and ' + q(o.t) + ' lie on each other'); });
		});

		// 5. lines through text
		lines.forEach(function (l) {
			const m = back.multiply(l.e.getScreenCTM()), hit = new Map(), n = Math.min(1500, Math.ceil(l.L / 0.8)), w = l.stroke / 2;
			for (let i = 0; i <= n; i++) {
				const g = l.e.getPointAtLength(l.L * i / n), c = new DOMPoint(g.x, g.y).matrixTransform(m);
				for (const z of texts) if (c.x > z.x + 0.6 - w && c.x < z.r - 0.6 + w && c.y > z.y + 0.6 - w && c.y < z.b - 0.6 + w && !(z.halo && z.at > l.at) && !covered(c.x, c.y, l.at, z.at)) hit.set(z, (hit.get(z) || 0) + 1);
			}
			hit.forEach((k, z) => { if (k > 1) bad.add('a line runs through ' + q(z.t)); });
		});

		// 6. arrowheads
		lines.filter(l => l.e.hasAttribute('marker-end') || l.e.hasAttribute('marker-start')).forEach(function (l) {
			const m = back.multiply(l.e.getScreenCTM()), at = d => { const g = l.e.getPointAtLength(d); return new DOMPoint(g.x, g.y).matrixTransform(m); };
			['end', 'start'].forEach(function (which) {
				const ref = l.e.getAttribute('marker-' + which); if (!ref) return;
				const mk = document.getElementById(ref.replace(/^url\(["']?#|["']?\)$/g, '')); if (!mk) { bad.add('an arrow has no head: ' + ref); return; }
				const view = mk.getAttribute('viewBox').split(/[ ,]+/).map(Number), k = +mk.getAttribute('markerWidth') / view[2] * (mk.getAttribute('markerUnits') === 'userSpaceOnUse' ? 1 : l.stroke);
				const behind = +mk.getAttribute('refX') * k, ahead = (view[2] - mk.getAttribute('refX')) * k, half = view[3] / 2 * k;
				if (l.L < behind - 0.7) bad.add('an arrow of ' + l.L.toFixed(0) + ' units has a head of ' + (behind + ahead).toFixed(0) + ', which reaches back into the box it comes from');
				const tip = at(which === 'end' ? l.L : 0), near = at(which === 'end' ? Math.max(0, l.L - 0.5) : Math.min(l.L, 0.5)), d = Math.hypot(tip.x - near.x, tip.y - near.y) || 1, ux = (tip.x - near.x) / d, uy = (tip.y - near.y) / d;
				texts.forEach(function (z) { // points of the head, inside the ink of the text?
					for (let a = -behind; a <= ahead; a += 0.7) { const wide = half * (ahead - a) / (behind + ahead); for (let s = -wide; s <= wide; s += 0.7) { const x = tip.x + ux * a - uy * s, y = tip.y + uy * a + ux * s; if (x > z.x + 0.4 && x < z.r - 0.4 && y > z.y + 0.4 && y < z.b - 0.4) { bad.add('an arrowhead lies on ' + q(z.t)); return; } } }
				});
			});
		});
		if (bad.size) out.push({ name: sim ? 'simulator ' + sim.dataset.widget : 'figure “' + (svg.getAttribute('aria-label') || number).slice(0, 60) + '”', bad: [...bad] });
	});
	return out;
}

(async () => {
	const b = await chromium.launch();
	const found = new Map(); let figures = 0, sims = 0, states = 0;
	const note = (page, view, list, when) => list.forEach(x => x.bad.forEach(function (y) { const key = `${page.slice(9, -5) || 'course home'}, ${x.name}: ${y}`; if (!found.has(key)) found.set(key, `[${view}, ${when}]`); }));
	for (const [view, options] of Object.entries(VIEWS)) {
		const c = await b.newContext(options), p = await c.newPage(); p.setDefaultTimeout(20000);
		await p.addInitScript(`window.measureDrawings = ${measure}`);
		for (const page of pages) {
			await p.goto('file://' + path.join(root, page), { waitUntil: 'load' }); await p.waitForTimeout(200);
			// A phone folds the sections: open them. Then draw the simulators that wait until they are seen.
			await p.evaluate(async () => { document.querySelectorAll('.is-folded .lay-fold-btn').forEach(x => x.click()); for (const w of document.querySelectorAll('[data-widget]')) { w.scrollIntoView(); await new Promise(r => setTimeout(r, 40)); } });

			const wide = await p.addStyleTag({ content: 'svg text { letter-spacing: 0.033em; }' });
			figures += await p.evaluate(() => document.querySelectorAll('figure.lesson-diagram > svg').length);
			note(page, view, await p.evaluate(() => measureDrawings('figures')), 'with text 6% wider');
			await wide.evaluate(e => e.remove());

			const names = await p.evaluate(() => [...document.querySelectorAll('[data-widget]')].map(e => e.dataset.widget));
			for (let i = 0; i < names.length; i++) {
				if (/-3d$/.test(names[i]) || names[i] === 'pinhole-projection') continue;
				sims++;
				// One call per simulator: move a control, let it draw, measure
				const r = await p.evaluate(async function (i) {
					const w = document.querySelectorAll('[data-widget]')[i], out = [], wait = ms => new Promise(r => setTimeout(r, ms));
					let n = 0; const look = when => { n++; const l = measureDrawings(i); if (l.length) out.push([l, when]); };
					const fire = e => { e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
					const ranges = () => [...w.querySelectorAll('input[type="range"]')].slice(0, 8), to = (e, q) => { const lo = +e.min || 0, hi = +(e.max || 100); e.value = lo + (hi - lo) * q; fire(e); };
					const label = e => { const l = e.id && w.querySelector('label[for="' + e.id + '"]'); return (l ? l.textContent : e.getAttribute('aria-label') || 'a slider').trim().slice(0, 40); };
					look('at first');
					const first = ranges().map(e => e.value);
					for (const e of ranges()) for (const q of [0, 0.2, 0.4, 0.6, 0.8, 1]) { to(e, q); await wait(12); look(label(e) + ' at ' + e.value); }
					if (first.length > 1) for (const q of [0.35, 0.65]) { ranges().forEach(e => to(e, q)); await wait(12); look('all sliders at ' + q * 100 + '%'); }
					// and every combination of their ends
					if (first.length > 1 && first.length < 6) for (let k = 0; k < 2 ** first.length; k++) { ranges().forEach((e, j) => to(e, k >> j & 1)); await wait(12); look('sliders at ' + ranges().map(e => e.value).join(', ')); }
					ranges().forEach((e, k) => { e.value = first[k]; fire(e); });
					for (const e of w.querySelectorAll('select')) { const was = e.selectedIndex; for (let o = 0; o < Math.min(e.options.length, 10); o++) { e.selectedIndex = o; fire(e); await wait(15); look('“' + e.options[o].textContent.trim() + '” chosen'); } e.selectedIndex = was; fire(e); }
					for (const e of [...w.querySelectorAll('input[type="checkbox"], input[type="radio"]')].slice(0, 10)) { if (e.disabled) continue; e.click(); await wait(15); look('“' + label(e) + '” ticked'); }
					for (let k = 0; k < Math.min(w.querySelectorAll('button').length, 24); k++) { const e = w.querySelectorAll('button')[k]; if (!e || e.disabled) continue; const name = (e.textContent.trim() || e.getAttribute('aria-label') || '').slice(0, 40); e.click(); await wait(40); look('after “' + name + '”'); }
					for (let k = 0; k < Math.min(w.querySelectorAll('svg [role="button"]').length, 24); k++) { const e = w.querySelectorAll('svg [role="button"]')[k]; if (!e) continue; const name = (e.getAttribute('aria-label') || '').slice(0, 40); e.dispatchEvent(new MouseEvent('click', { bubbles: true })); await wait(40); look('after a click on “' + name + '”'); }
					return { out, n };
				}, i);
				states += r.n; r.out.forEach(([l, when]) => note(page, view, l, when));
			}
		}
		await c.close();
	}
	await b.close();
	found.forEach((when, key) => console.log(key + ' ' + when));
	console.log(`${figures} figures and ${sims} simulators in ${states} positions, on a laptop and on a phone: ${found.size ? found.size + ' problems' : 'nothing lies on anything else'}`);
	process.exit(found.size ? 1 : 0);
})();
