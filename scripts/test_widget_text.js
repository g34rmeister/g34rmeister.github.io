// Clicks through every button of every widget and reports SVG text that spills out of the box it sits in,
// text outside the SVG's viewBox, and text drawn over other text. Exits 1 if it finds any.
// usage: NODE_PATH=<playwright>/node_modules node scripts/test_widget_text.js "$PWD" [width=1280] [pages|-] [widgets]
//   pages: comma list like 8-2,7-5 (or - for all); widgets: comma list of data-widget names
// Skipped: 3D widgets (widgets-3d.js moves their labels apart itself; test_playwright.js checks the part names) and the two
// markers of the 1-6 arm, which overlap only when B is placed on A.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const [root, w = '1280', onlyP, onlyW] = process.argv.slice(2);
  if (!root) { console.error('usage: node scripts/test_widget_text.js REPO [width] [pages|-] [widgets]'); process.exit(2); }
  const pages = onlyP && onlyP !== '-' ? onlyP.split(',').map(x => `robotics-${x}.html`)
    : fs.readdirSync(root).filter(f => /^robotics-\d+-\d+\.html$/.test(f) && fs.readFileSync(path.join(root, f), 'utf8').includes('data-widget='));
  const skip = k => /-3d$/.test(k) || k === 'pinhole-projection';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: 900 } });
  const check = (k) => p.evaluate(k => {
    const out = []; const wdg = document.querySelector(`[data-widget="${k}"]`);
    for (const svg of wdg.querySelectorAll('svg')) {
      if (!svg.getBoundingClientRect().width || !svg.viewBox.baseVal) continue; const vb = svg.viewBox.baseVal;
      const box = el => { // bbox in the SVG's own coordinates (follows transforms)
        const bb = el.getBBox(); const rel = svg.getCTM().inverse().multiply(el.getCTM());
        const pts = [[bb.x, bb.y], [bb.x + bb.width, bb.y + bb.height]].map(([x, y]) => { const q = svg.createSVGPoint(); q.x = x; q.y = y; return q.matrixTransform(rel); });
        return { x0: Math.min(pts[0].x, pts[1].x), y0: Math.min(pts[0].y, pts[1].y), x1: Math.max(pts[0].x, pts[1].x), y1: Math.max(pts[0].y, pts[1].y) };
      };
      const rects = [...svg.querySelectorAll('rect')].filter(r => r.getBoundingClientRect().width > 2).map(r => { const q = box(r); q.a = (q.x1 - q.x0) * (q.y1 - q.y0); return q; });
      const ts = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && t.getBoundingClientRect().width).map(t => Object.assign(box(t), { t: t.textContent.trim().slice(0, 60) }));
      for (const a of ts) {
        if (a.x0 < vb.x - 0.5 || a.x1 > vb.x + vb.width + 0.5 || a.y0 < vb.y - 0.5 || a.y1 > vb.y + vb.height + 0.5) out.push('outside the viewBox: "' + a.t + '"');
        const cx = (a.x0 + a.x1) / 2, cy = (a.y0 + a.y1) / 2, ta = (a.x1 - a.x0) * (a.y1 - a.y0);
        const inside = rects.filter(r => cx > r.x0 && cx < r.x1 && cy > r.y0 && cy < r.y1 && r.a > ta * 1.05).sort((x, y) => x.a - y.a)[0];
        if (inside) { const sp = Math.max(inside.x0 - a.x0, a.x1 - inside.x1); if (sp > 1.5) out.push('spills ' + sp.toFixed(0) + ' units out of its box: "' + a.t + '"'); }
      }
      for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
        const a = ts[i], c = ts[j]; const ox = Math.min(a.x1, c.x1) - Math.max(a.x0, c.x0), oy = Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0);
        if (ox > 1.5 && oy > 2) out.push('overlaps: "' + a.t + '" / "' + c.t + '"');
      }
    }
    return out;
  }, k);
  let n = 0, bad = 0;
  for (const f of pages) {
    await p.goto('file://' + path.join(root, f)); await p.waitForTimeout(350);
    const keys = await p.evaluate(() => [...document.querySelectorAll('[data-widget]')].map(e => e.dataset.widget));
    for (const k of keys) {
      if (skip(k) || (onlyW && !onlyW.split(',').includes(k))) continue;
      n++; const seen = new Map(); const add = (lst, how) => { for (const x of lst) if (!seen.has(x)) seen.set(x, how); };
      add(await check(k), 'first view');
      const btns = await p.$$(`[data-widget="${k}"] button`);
      for (let i = 0; i < btns.length && i < 40; i++) {
        const name = (await btns[i].innerText()).trim().slice(0, 40);
        if (/reset|clear|play|pause|step|run|start/i.test(name)) continue;
        try { await btns[i].click({ timeout: 1000 }); await p.waitForTimeout(80); add(await check(k), name); } catch (e) { /* hidden or disabled button */ }
      }
      for (const [x, how] of seen) {
        if (k === 'arm' && /overlaps: "A" \/ "B"/.test(x)) continue;
        bad++; console.log(`${f.slice(9, -5)} ${k}: ${x} [after: ${how}]`);
      }
    }
  }
  console.log(`${n} widgets at ${w} px: ${bad ? bad + ' text problems' : 'no text spills, overflows or overlaps'}`);
  await b.close(); process.exit(bad ? 1 : 0);
})();
