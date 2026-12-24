/*
	robOSStics: interactive widgets
	Any element with data-widget="pwm" | "encoder" | "pid" | "arm" | "blocks" |
	"odometry" | "fsm" | "kalman" | "rosgraph" | "movejl" | "threshold" | "prflow" |
	"modbus" | "trapezoid" | "zones" | "qos" | "dashboard" | "agv-vs-amr" |
	"cycle-time-positioner" | "vacuum-cup-sizing" | "offs-vs-reltool" |
	"pallet-indexing" | "vision-frame-shift" | "ros-domain-id" | "square-fsm" |
	"stereo-disparity" | "dlr-ring-recovery" |
	"edge-case-classifier" | "ultrasonic-distance" | "gyro-drift" |
	"jacobian-singularity" | "f-number-aperture" |
	"presence-area-check" | "ethernet-ip-messaging" | "fov" | "vlan" |
	"costmap-inflation" | "launch-tree" | "moveit-pipeline" | "lighting-angles" |
	"troubleshoot-steps" is turned into a small simulator. Plain JS and inline SVG, no libraries. Without JS the
	placeholder's own text is shown instead. The helpers are in widgets-core.js, loaded first. More widgets are in
	widgets-3d.js and widgets-practice.js; each lesson loads only the files it needs.
*/
(function () {
	'use strict';

	var K = window.RoboWidgets; // widgets-core.js
	if (!K) return;
	var h = K.h, s = K.s, slider = K.slider, frame = K.frame, button = K.button, start = K.start;

	/* True when a widget is too narrow for its wide drawing (phones). A widget that is not laid out yet
	   (width 0, for example inside a closed box) falls back to the window width. */
	function isNarrowWidget(root) {
		return (root.getBoundingClientRect().width || window.innerWidth) < 460;
	}

	/* Width of a string in an SVG <text>'s own font, in viewBox units (canvas measureText, so it works before layout).
	   Falls back to the site's sans font at 12 px when the text is not in the document yet. */
	var measureCtx = null;
	function svgTextWidth(t, str) {
		var cs = t.isConnected ? getComputedStyle(t) : null;
		measureCtx = measureCtx || document.createElement('canvas').getContext('2d');
		measureCtx.font = ((cs && cs.fontWeight) || '400') + ' ' + ((cs && cs.fontSize) || '12px') + ' ' +
			((cs && cs.fontFamily) || "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif");
		return measureCtx.measureText(str == null ? t.textContent : str).width;
	}

	/* Breaks an SVG <text> (already appended) into <tspan> lines no wider than maxW, lineH apart.
	   Returns the number of lines, so the caller can move what comes below. */
	function wrapSvgText(t, maxW, lineH) {
		var words = t.textContent.split(/ +/), lines = [], cur = ''; // ordinary spaces only: a no-break space keeps words together
		words.forEach(function (w) {
			var next = cur ? cur + ' ' + w : w;
			if (cur && svgTextWidth(t, next) > maxW) { lines.push(cur); cur = w; } else cur = next;
		});
		if (cur) lines.push(cur);
		if (lines.length < 2) return 1;
		var x = t.getAttribute('x');
		t.textContent = '';
		lines.forEach(function (ln, i) {
			var sp = s('tspan', { x: x, dy: i ? lineH : 0 });
			sp.textContent = ln + (i < lines.length - 1 ? ' ' : ''); // keeps the words apart in textContent (accessible names)
			t.appendChild(sp);
		});
		return lines.length;
	}

	/* A label that moves with the drawing takes the first of its places that is free. A place is [x, y] or [x, y, 'end' or 'middle'],
	   y being the baseline. taken holds what is there already: [left, top, right, bottom] for a text or a shape, [x1, y1, x2, y2, 'line']
	   for a line. If no place is free, the label takes the one with the fewest things in the way. Its own box is added to taken. */
	function freePlace(t, places, taken) {
		var w = svgTextWidth(t), size = parseFloat(t.isConnected ? getComputedStyle(t).fontSize : 12) || 12, best = null, least = Infinity;
		var view = t.ownerSVGElement && t.ownerSVGElement.viewBox.baseVal;
		function hits(k, b) {
			if (k[4] !== 'line') return k[0] < b[2] && k[2] > b[0] && k[1] < b[3] && k[3] > b[1];
			for (var i = 0; i <= 60; i++) {
				var x = k[0] + (k[2] - k[0]) * i / 60, y = k[1] + (k[3] - k[1]) * i / 60;
				if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return true;
			}
			return false;
		}
		places.some(function (p) {
			var left = p[2] === 'end' ? p[0] - w : p[2] === 'middle' ? p[0] - w / 2 : p[0];
			var b = [left - 2, p[1] - size * 0.8, left + w + 2, p[1] + size * 0.24];
			var n = taken.filter(function (k) { return hits(k, b); }).length;
			if (view && view.width && (b[0] < 0 || b[1] < 0 || b[2] > view.width || b[3] > view.height)) n += 2; // out of the picture
			if (n < least) { least = n; best = [p, b]; }
			return !n;
		});
		t.setAttribute('x', best[0][0]); t.setAttribute('y', best[0][1]); t.setAttribute('text-anchor', best[0][2] || 'start');
		taken.push(best[1]);
	}

	/* The places around a point, clear of a mark of radius r: right above, right below, left above, left below, above, below; then the same, further out. */
	function around(x, y, r) {
		var a = x + r + 4, b = x - r - 4;
		return [[a, y - 4], [a, y + 14], [b, y - 4, 'end'], [b, y + 14, 'end'], [x, y - r - 6, 'middle'], [x, y + r + 16, 'middle'],
			[a, y - 18], [a, y + 28], [b, y - 18, 'end'], [b, y + 28, 'end'], [a + 24, y + 5], [b - 24, y + 5, 'end'], [x, y - r - 22, 'middle'], [x, y + r + 32, 'middle']];
	}

	/* A box whose lines ([class, text, optional style]) flow down and wrap inside it; the box grows to fit.
	   Returns the y just below the box. opts: boxClass, center, pad. */
	function flowCard(svg, x, top, w, lines, opts) {
		opts = opts || {};
		var pad = opts.pad || 10, center = !!opts.center, y = top + 6;
		var rect = s('rect', { 'class': opts.boxClass || 'd-box', x: x, y: top, width: w, height: 10, rx: 4 });
		svg.appendChild(rect);
		lines.forEach(function (ln) {
			if (!ln) return;
			var lh = ln[0] === 'd-muted' ? 15 : 18;
			y += lh + 3; // baseline of this item's first line
			var attrs = { 'class': ln[0], x: center ? x + w / 2 : x + pad, y: y };
			if (center) attrs['text-anchor'] = 'middle';
			if (ln[2]) attrs.style = ln[2];
			var t = s('text', attrs);
			t.textContent = ln[1];
			svg.appendChild(t);
			y += (wrapSvgText(t, w - 2 * pad, lh) - 1) * lh;
		});
		rect.setAttribute('height', y + 12 - top);
		return y + 12;
	}

	/* Desktop canvases 360-400 units wide get widget-plot-compact: CSS caps them at the 560-unit
	   widgets' scale (650 px / 560), read from --plot-w, so their text matches. Narrow phone
	   variants (260-300 units) stay uncapped, and the square plots replace the class. */
	function plotFrame(w, hgt, label) {
		var compact = w >= 360 && w <= 400;
		var svg = s('svg', { viewBox: '0 0 ' + w + ' ' + hgt, 'class': 'widget-plot lesson-diagram' + (compact ? ' widget-plot-compact' : ''), role: 'img', 'aria-label': label });
		if (compact) svg.style.setProperty('--plot-w', w);
		return svg;
	}

	/* ---------- PWM ---------- */

	function initPwm(root) {
		var duty = slider('Duty cycle', 'pwm-duty', 0, 100, 1, 25, '%');
		var volts = slider('Supply voltage', 'pwm-volts', 3, 24, 1, 12, ' V');
		// Phones get a narrower drawing (three periods) so the labels stay readable.
		var narrow = isNarrowWidget(root);
		var W = narrow ? 300 : 560, H = 150, top = 20, bottom = 120, periods = narrow ? 3 : 4, left = 40, right = W - 20;
		var svg = plotFrame(W, H, 'PWM waveform');
		var wave = s('polyline', { 'class': 'plot-line', fill: 'none' });
		var avg = s('line', { 'class': 'plot-ref', x1: left, x2: right });
		var avgLabel = s('text', { 'class': 'plot-label d-halo', x: right - 4, 'text-anchor': 'end' });
		svg.appendChild(s('line', { 'class': 'plot-axis', x1: left, y1: bottom, x2: right, y2: bottom }));
		svg.appendChild(s('line', { 'class': 'plot-axis', x1: left, y1: top, x2: left, y2: bottom }));
		var t0 = s('text', { 'class': 'plot-label', x: left - 6, y: bottom + 4, 'text-anchor': 'end' }); t0.textContent = '0 V';
		var tv = s('text', { 'class': 'plot-label', x: left - 6, y: top + 4, 'text-anchor': 'end' });
		svg.appendChild(t0); svg.appendChild(tv);
		svg.appendChild(wave); svg.appendChild(avg); svg.appendChild(avgLabel);
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		function draw() {
			var d = Number(duty.input.value) / 100;
			var v = Number(volts.input.value);
			duty.out.textContent = duty.input.value + '%';
			volts.out.textContent = v + ' V';
			tv.textContent = v + ' V';
			var per = (right - left) / periods, pts = [];
			for (var i = 0; i < periods; i++) {
				var x = left + i * per, xOn = x + per * d;
				if (d === 0) { pts.push([x, bottom], [x + per, bottom]); continue; }
				if (d === 1) { pts.push([x, top], [x + per, top]); continue; }
				pts.push([x, bottom], [x, top], [xOn, top], [xOn, bottom], [x + per, bottom]);
			}
			wave.setAttribute('points', pts.map(function (p) { return p.join(','); }).join(' '));
			var yAvg = bottom - (bottom - top) * d;
			avg.setAttribute('y1', yAvg); avg.setAttribute('y2', yAvg);
			avgLabel.setAttribute('y', yAvg - 5);
			avgLabel.textContent = 'average ' + (d * v).toFixed(2) + ' V';
			readout.textContent = 'V_avg = ' + d.toFixed(2) + ' × ' + v + ' V = ' + (d * v).toFixed(2) +
				' V. On an Arduino this is analogWrite(pin, ' + Math.round(d * 255) + ').';
		}
		[duty, volts].forEach(function (c) { c.input.addEventListener('input', draw); });
		root.replaceChildren(frame('PWM duty cycle', [duty.row, volts.row, svg, readout]));
		draw();
	}

	/* ---------- Quadrature encoder ---------- */

	function initEncoder(root) {
		var ppr = slider('Pulses per revolution (PPR)', 'enc-ppr', 4, 48, 4, 12, '');
		var dia = slider('Wheel diameter', 'enc-dia', 20, 120, 5, 65, ' mm');
		var count = 0, history = [];
		// Phones get a narrower drawing (fewer steps on screen) so the labels stay readable.
		var narrow = isNarrowWidget(root);
		var W = narrow ? 300 : 560, H = 130, left = 40, right = W - 20, N = narrow ? 20 : 32;
		var svg = plotFrame(W, H, 'Encoder channels A and B');
		var lineA = s('polyline', { 'class': 'plot-line', fill: 'none' });
		var lineB = s('polyline', { 'class': 'plot-line plot-line-b', fill: 'none' });
		var la = s('text', { 'class': 'plot-label', x: left - 6, y: 38, 'text-anchor': 'end' }); la.textContent = 'A';
		var lb = s('text', { 'class': 'plot-label', x: left - 6, y: 98, 'text-anchor': 'end' }); lb.textContent = 'B';
		[la, lb, lineA, lineB].forEach(function (n) { svg.appendChild(n); });
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var back = h('button', { type: 'button', 'class': 'btn-copy-bibtex', text: '◀ Turn back' });
		var fwd = h('button', { type: 'button', 'class': 'btn-copy-bibtex', text: 'Turn forward ▶' });
		var reset = h('button', { type: 'button', 'class': 'btn-copy-bibtex', text: 'Reset' });
		var buttons = h('div', { 'class': 'widget-buttons' }, [back, fwd, reset]);

		// Quadrature sequence for counts 0,1,2,3: A B = 00, 10, 11, 01
		function levels(c) {
			var p = ((c % 4) + 4) % 4;
			return [p === 1 || p === 2 ? 1 : 0, p === 2 || p === 3 ? 1 : 0];
		}
		function trace(idx, y0) {
			var step = (right - left) / N, pts = [], prevY = null;
			for (var i = 0; i < N; i++) {
				var c = history[history.length - N + i];
				var lv = c === undefined ? 0 : levels(c)[idx];
				var y = lv ? y0 - 24 : y0;
				var x = left + i * step;
				if (prevY !== null && prevY !== y) pts.push([x, prevY]);
				pts.push([x, y], [x + step, y]);
				prevY = y;
			}
			return pts.map(function (p) { return p.join(','); }).join(' ');
		}
		function draw() {
			ppr.out.textContent = ppr.input.value;
			dia.out.textContent = dia.input.value + ' mm';
			lineA.setAttribute('points', trace(0, 50));
			lineB.setAttribute('points', trace(1, 110));
			var cpr = Number(ppr.input.value) * 4;
			var revs = count / cpr;
			var dist = revs * Math.PI * Number(dia.input.value);
			var lv = levels(count);
			readout.textContent = 'A=' + lv[0] + ' B=' + lv[1] + ' · count ' + count + ' · CPR = ' + ppr.input.value +
				' × 4 = ' + cpr + ' · ' + revs.toFixed(3) + ' rev · ' + dist.toFixed(1) + ' mm traveled';
		}
		function step(dir) {
			count += dir; history.push(count);
			if (history.length > 200) history.shift();
			draw();
		}
		back.addEventListener('click', function () { step(-1); });
		fwd.addEventListener('click', function () { step(1); });
		reset.addEventListener('click', function () { count = 0; history = []; draw(); });
		[ppr, dia].forEach(function (c) { c.input.addEventListener('input', draw); });
		root.replaceChildren(frame('quadrature encoder', [ppr.row, dia.row, buttons, svg, readout,
			h('p', { 'class': 'widget-note', text: 'Turn forward and A changes before B; turn back and B changes first. Each edge of either channel is one count.' })]));
		history.push(0);
		draw();
	}

	/* ---------- PID playground ---------- */

	// A DC motor (20 ms loop delay) turning an arm to 1 rad against an adjustable load.
	// Output is clamped to ±12 V like a real motor driver.
	function simulate(Kp, Ki, Kd, antiWindup, load) {
		var dt = 0.01, T = 6, tau = 0.4, b = 8, umax = 12, sp = 1;
		var th = 0, w = 0, I = 0, prev = sp, out = [], uBuf = [0, 0];
		for (var t = 0; t < T; t += dt) {
			var e = sp - th;
			var d = (e - prev) / dt; prev = e;
			var uRaw = Kp * e + Ki * (I + e * dt) + Kd * d;
			var u = Math.max(-umax, Math.min(umax, uRaw));
			if (!antiWindup || u === uRaw) I += e * dt;
			uBuf.push(u);
			var uDel = uBuf.shift();
			w += ((b * (uDel - load) - w) / tau) * dt;
			th += w * dt;
			out.push(th);
		}
		return out;
	}

	function initPid(root) {
		var kp = slider('Kp', 'pid-kp', 0, 10, 0.1, 3, '');
		var ki = slider('Ki', 'pid-ki', 0, 15, 0.1, 0, ''); // Ziegler-Nichols PID for this loop needs about 13.5 (Ku ≈ 6.3, Pu ≈ 0.56 s)
		var kd = slider('Kd', 'pid-kd', 0, 1, 0.01, 0, '');
		var ld = slider('Load disturbance', 'pid-load', 0, 4, 0.2, 0.6, ' V');
		var aw = h('input', { type: 'checkbox', id: 'pid-aw' });
		var awRow = h('div', { 'class': 'widget-control widget-check' }, [aw, h('label', { 'for': 'pid-aw', text: 'Clamp the integral (anti-windup)' })]);
		var W = isNarrowWidget(root) ? 320 : 560, H = 220, left = 44, right = W - 12, top = 14, bottom = 190, yMax = 2; // narrower on phones so labels stay readable
		var svg = plotFrame(W, H, 'Step response');
		function y(v) { return bottom - (Math.max(-0.2, Math.min(yMax, v)) / yMax) * (bottom - top); }
		svg.appendChild(s('line', { 'class': 'plot-axis', x1: left, y1: bottom, x2: right, y2: bottom }));
		svg.appendChild(s('line', { 'class': 'plot-axis', x1: left, y1: top, x2: left, y2: bottom }));
		svg.appendChild(s('line', { 'class': 'plot-ref', x1: left, x2: right, y1: y(1), y2: y(1) }));
		var line = s('polyline', { 'class': 'plot-line', fill: 'none' });
		svg.appendChild(line); // before the labels, so that they stay readable when it swings through them
		var spl = s('text', { 'class': 'plot-label d-halo', x: right - 2, y: y(1) - 5, 'text-anchor': 'end' }); spl.textContent = 'setpoint';
		svg.appendChild(spl);
		[0, 1, 2].forEach(function (v) {
			var t = s('text', { 'class': 'plot-label d-halo', x: left - 6, y: y(v) + 4, 'text-anchor': 'end' }); t.textContent = v + ' rad';
			svg.appendChild(t);
		});
		[0, 2, 4, 6].forEach(function (sec) {
			var t = s('text', { 'class': 'plot-label d-halo', x: left + (right - left) * sec / 6, y: bottom + 16, 'text-anchor': 'middle' }); t.textContent = sec + ' s';
			svg.appendChild(t);
		});
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var presets = h('div', { 'class': 'widget-buttons' });
		[['P only', 3, 0, 0], ['Too much P', 10, 0, 0], ['PD', 3, 0, 0.2], ['PID', 3, 2, 0.2]].forEach(function (p) {
			var b = h('button', { type: 'button', 'class': 'btn-copy-bibtex', text: p[0] });
			b.addEventListener('click', function () { kp.input.value = p[1]; ki.input.value = p[2]; kd.input.value = p[3]; draw(); });
			presets.appendChild(b);
		});

		function draw() {
			[kp, ki, kd, ld].forEach(function (c) { c.out.textContent = Number(c.input.value).toFixed(c === kd ? 2 : 1) + (c === ld ? ' V' : ''); });
			var data = simulate(Number(kp.input.value), Number(ki.input.value), Number(kd.input.value), aw.checked, Number(ld.input.value));
			var n = data.length;
			line.setAttribute('points', data.map(function (v, i) {
				return (left + (right - left) * i / (n - 1)).toFixed(1) + ',' + y(v).toFixed(1);
			}).join(' '));
			var max = Math.max.apply(null, data), last = data[n - 1];
			var settle = null;
			for (var i = n - 1; i >= 0; i--) { if (Math.abs(data[i] - 1) > 0.02) { settle = i < n - 1 ? (i + 1) * 0.01 : null; break; } }
			readout.textContent = 'Overshoot ' + Math.max(0, (max - 1) * 100).toFixed(0) + '% · final position ' + last.toFixed(3) +
				' rad (error ' + (1 - last).toFixed(3) + ') · ' +
				(settle === null ? 'does not settle within 2% in 6 s' : 'settles within 2% after ' + settle.toFixed(2) + ' s');
		}
		[kp, ki, kd, ld].forEach(function (c) { c.input.addEventListener('input', draw); });
		aw.addEventListener('change', draw);
		root.replaceChildren(frame('PID tuning', [
			h('p', { 'class': 'widget-note', text: 'A motor (20 ms loop delay) turns an arm to 1 rad against an adjustable load disturbance, with the output limited to ±12 V. Start with P only, then add D and I.' }),
			kp.row, ki.row, kd.row, ld.row, awRow, presets, svg, readout
		]));
		draw();
	}

	/* ---------- Helpers for the newer widgets ---------- */

	var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	function pts(list) {
		return list.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
	}

	// Small seeded random generator so "Reset" replays the same noise.
	function rng(seed) {
		return function () {
			seed |= 0; seed = seed + 0x6D2B79F5 | 0;
			var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
			t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
			return ((t ^ t >>> 14) >>> 0) / 4294967296;
		};
	}

	function gauss(rand) {
		var u = 1 - rand(), v = rand();
		return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
	}

	/* ---------- Two-link arm: forward and inverse kinematics, MoveJ vs MoveL ---------- */

	// Same arm as the worked example in lesson 1.6: L1 = 0.4 m, L2 = 0.3 m.
	function initArm(root) {
		var L1 = 0.4, L2 = 0.3, S = 230, C = 200, DEG = Math.PI / 180;
		var t1 = slider('Joint 1 angle θ1', 'arm-t1', -180, 180, 1, 30, '°');
		var t2 = slider('Joint 2 angle θ2', 'arm-t2', -180, 180, 1, 45, '°');
		var svg = plotFrame(400, 400, 'Two-link arm seen from above, with its reachable ring between 0.1 m and 0.7 m');
		svg.setAttribute('class', 'widget-plot widget-plot-square');
		function px(x, y) { return [C + x * S, C - y * S]; }
		svg.appendChild(s('circle', { 'class': 'plot-ref', cx: C, cy: C, r: (L1 + L2) * S, fill: 'none' }));
		svg.appendChild(s('circle', { 'class': 'plot-ref', cx: C, cy: C, r: Math.abs(L1 - L2) * S, fill: 'none' }));
		svg.appendChild(s('line', { 'class': 'plot-axis', x1: 20, y1: C, x2: 380, y2: C }));
		svg.appendChild(s('line', { 'class': 'plot-axis', x1: C, y1: 20, x2: C, y2: 380 }));
		var lx = s('text', { 'class': 'plot-label', x: 378, y: C - 6, 'text-anchor': 'end' }); lx.textContent = 'x';
		var ly = s('text', { 'class': 'plot-label', x: C + 6, y: 30 }); ly.textContent = 'y';
		var lr = s('text', { 'class': 'plot-label d-halo', x: C + 8, y: C + (L1 + L2) * S + 14 }); lr.textContent = 'reach: 0.1 m to 0.7 m';
		[lx, ly].forEach(function (n) { svg.appendChild(n); });
		var trace = s('polyline', { 'class': 'plot-line plot-line-b plot-trace', fill: 'none' });
		var link = s('polyline', { 'class': 'plot-line arm-link', fill: 'none' });
		svg.appendChild(trace); svg.appendChild(link);
		var markA = s('circle', { 'class': 'arm-mark', r: 6 });
		var markB = s('circle', { 'class': 'arm-mark', r: 6 });
		var tA = s('text', { 'class': 'plot-label d-halo' }); tA.textContent = 'A';
		var tB = s('text', { 'class': 'plot-label d-halo' }); tB.textContent = 'B';
		[markA, markB].forEach(function (n) { svg.appendChild(n); });
		var joints = [0, 1, 2].map(function () { var c = s('circle', { 'class': 'arm-joint', r: 6 }); svg.appendChild(c); return c; });
		[lr, tA, tB].forEach(function (n) { svg.appendChild(n); }); // above the arm, wherever it goes
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var moveOut = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var branch = 1; // +1: θ2 ≥ 0 (solution A in the lesson), -1: θ2 < 0 (solution B)
		var A = [30, 45], B = [-10, 100], anim = null;

		function fk(a, b) {
			var q1 = a * DEG, q2 = b * DEG;
			var ex = L1 * Math.cos(q1), ey = L1 * Math.sin(q1);
			return { elbow: [ex, ey], tip: [ex + L2 * Math.cos(q1 + q2), ey + L2 * Math.sin(q1 + q2)] };
		}
		function ik(x, y, sign) {
			var c2 = (x * x + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2);
			if (Math.abs(c2) > 1) return null;
			var q2 = sign * Math.acos(c2);
			var q1 = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
			var a = q1 / DEG;
			if (a > 180) a -= 360; if (a < -180) a += 360;
			return [a, q2 / DEG];
		}
		function setPose(a, b) {
			t1.input.value = Math.round(a); t2.input.value = Math.round(b);
			draw(a, b);
		}
		function draw(a, b) {
			if (a === undefined) { a = Number(t1.input.value); b = Number(t2.input.value); }
			t1.out.textContent = Math.round(a) + '°'; t2.out.textContent = Math.round(b) + '°';
			var k = fk(a, b), p0 = px(0, 0), p1 = px(k.elbow[0], k.elbow[1]), p2 = px(k.tip[0], k.tip[1]);
			link.setAttribute('points', pts([p0, p1, p2]));
			[p0, p1, p2].forEach(function (p, i) { joints[i].setAttribute('cx', p[0]); joints[i].setAttribute('cy', p[1]); });
			var r = Math.sqrt(k.tip[0] * k.tip[0] + k.tip[1] * k.tip[1]);
			readout.textContent = 'θ1 = ' + Math.round(a) + '°, θ2 = ' + Math.round(b) + '° → tool at x = ' + k.tip[0].toFixed(4) +
				' m, y = ' + k.tip[1].toFixed(4) + ' m, ' + r.toFixed(3) + ' m from the base, tool angle φ = ' + Math.round(a + b) + '°' +
				(Math.abs(b) < 1 ? '. Arm fully stretched: a singularity.' : '.');
			[[A, markA, tA], [B, markB, tB]].forEach(function (m) {
				var p = fk(m[0][0], m[0][1]).tip, q = px(p[0], p[1]);
				m[1].setAttribute('cx', q[0]); m[1].setAttribute('cy', q[1]);
				m[2].setAttribute('x', q[0] + 9); m[2].setAttribute('y', q[1] + (m[2] === tA ? -8 : 17)); // A above, B below: the two can be the same point
			});
		}
		function toWorld(evt) {
			var m = svg.getScreenCTM();
			if (!m) return null;
			var p = svg.createSVGPoint(); p.x = evt.clientX; p.y = evt.clientY;
			p = p.matrixTransform(m.inverse());
			return [(p.x - C) / S, (C - p.y) / S];
		}
		var dragging = false;
		function pointTo(evt) {
			var w = toWorld(evt);
			if (!w) return;
			var q = ik(w[0], w[1], branch);
			if (!q) { readout.textContent = 'x = ' + w[0].toFixed(3) + ' m, y = ' + w[1].toFixed(3) + ' m is out of reach: |cos θ2| > 1, so there is no solution.'; return; }
			stop(); setPose(q[0], q[1]);
		}
		svg.addEventListener('pointerdown', function (e) { dragging = true; svg.setPointerCapture && svg.setPointerCapture(e.pointerId); pointTo(e); });
		svg.addEventListener('pointermove', function (e) { if (dragging) pointTo(e); });
		svg.addEventListener('pointerup', function () { dragging = false; });
		svg.addEventListener('pointercancel', function () { dragging = false; });

		function stop() { if (anim) { cancelAnimationFrame(anim); anim = null; } }
		function play(kind) {
			stop();
			var path = [], fail = null, N = 60;
			var pa = fk(A[0], A[1]).tip, pb = fk(B[0], B[1]).tip;
			var signA = A[1] >= 0 ? 1 : -1;
			for (var i = 0; i <= N; i++) {
				var u = i / N, q;
				if (kind === 'J') q = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];
				else {
					q = ik(pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u, signA);
					if (!q) { fail = i; break; }
				}
				path.push(q);
			}
			var tipPts = path.map(function (q) { var t = fk(q[0], q[1]).tip; return px(t[0], t[1]); });
			var len = 0;
			for (var j = 1; j < path.length; j++) {
				var t0 = fk(path[j - 1][0], path[j - 1][1]).tip, t1p = fk(path[j][0], path[j][1]).tip;
				len += Math.hypot(t1p[0] - t0[0], t1p[1] - t0[1]);
			}
			var straight = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
			var msg = kind === 'J'
				? 'MoveJ: both joints start and stop together. The tool travels ' + len.toFixed(3) + ' m on a curve; the straight line is ' + straight.toFixed(3) + ' m.'
				: (fail === null
					? 'MoveL: the tool travels the straight line (' + straight.toFixed(3) + ' m). The controller solves inverse kinematics at every point along the way.'
					: 'MoveL fails: the straight line leaves the reachable ring, so inverse kinematics has no solution partway along. A MoveJ can still get there.');
			if (reduceMotion || !path.length) {
				trace.setAttribute('points', pts(tipPts));
				var last = path[path.length - 1] || A; setPose(last[0], last[1]);
				moveOut.textContent = msg; return;
			}
			var k = 0;
			moveOut.textContent = kind === 'J' ? 'Playing MoveJ…' : 'Playing MoveL…';
			(function frameStep() {
				k = Math.min(path.length - 1, k + 1);
				setPose(path[k][0], path[k][1]);
				trace.setAttribute('points', pts(tipPts.slice(0, k + 1)));
				if (k < path.length - 1) anim = requestAnimationFrame(frameStep);
				else { anim = null; moveOut.textContent = msg; }
			})();
		}
		var sol = h('div', { 'class': 'widget-buttons' }, [
			button('Solution A (θ2 ≥ 0)', function () { branch = 1; flip(); }),
			button('Solution B (θ2 < 0)', function () { branch = -1; flip(); })
		]);
		function flip() {
			var p = fk(Number(t1.input.value), Number(t2.input.value)).tip, q = ik(p[0], p[1], branch);
			if (q) setPose(q[0], q[1]);
		}
		var moves = h('div', { 'class': 'widget-buttons' }, [
			button('Set A here', function () { A = [Number(t1.input.value), Number(t2.input.value)]; trace.setAttribute('points', ''); draw(); }),
			button('Set B here', function () { B = [Number(t1.input.value), Number(t2.input.value)]; trace.setAttribute('points', ''); draw(); }),
			button('Play MoveJ A → B', function () { play('J'); }),
			button('Play MoveL A → B', function () { play('L'); })
		]);
		[t1, t2].forEach(function (c) { c.input.addEventListener('input', function () { stop(); draw(); }); });
		root.replaceChildren(frame('two-link arm', [
			h('p', { 'class': 'widget-note', text: 'The arm from section 10 (L1 = 0.4 m, L2 = 0.3 m). Move the sliders for forward kinematics, or tap or drag inside the ring to place the tool and let inverse kinematics find the angles.' }),
			t1.row, t2.row, sol, svg, readout,
			h('p', { 'class': 'widget-note', text: 'Then compare motion types: pick two poses A and B and play a joint move and a linear move between them.' }),
			moves, moveOut
		]));
		draw();
	}

	/* ---------- Block-based programming: blocks to RAPID and URScript ---------- */

	var TARGETS = [
		['home', 'home', 'pHome', 'p_home'],
		['abovePick', 'above pick', 'Offs(pPick, 0, 0, 100)', 'pose_add(p_pick, p[0, 0, 0.100, 0, 0, 0])'],
		['pick', 'pick', 'pPick', 'p_pick'],
		['aboveDrop', 'above drop', 'Offs(pDrop, 0, 0, 100)', 'pose_add(p_drop, p[0, 0, 0.100, 0, 0, 0])'],
		['drop', 'drop', 'pDrop', 'p_drop']
	];

	function initBlocks(root) {
		var lang = 'rapid';
		var program = [
			{ type: 'move', kind: 'joint', target: 'home', exact: false },
			{ type: 'waitPart' },
			{ type: 'move', kind: 'linear', target: 'abovePick', exact: false },
			{ type: 'move', kind: 'linear', target: 'pick', exact: true },
			{ type: 'grip', close: true },
			{ type: 'wait', secs: 0.3 },
			{ type: 'move', kind: 'linear', target: 'abovePick', exact: false },
			{ type: 'move', kind: 'joint', target: 'aboveDrop', exact: false },
			{ type: 'move', kind: 'linear', target: 'drop', exact: true },
			{ type: 'grip', close: false },
			{ type: 'move', kind: 'joint', target: 'home', exact: true }
		];
		var list = h('ol', { 'class': 'block-program', 'aria-label': 'Program blocks' });
		var code = h('code');
		var pre = h('pre', { 'class': 'article-code block-code' }, [code]);
		var warn = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var tabR = button('RAPID (ABB)', function () { lang = 'rapid'; render(); });
		var tabU = button('URScript (UR)', function () { lang = 'ur'; render(); });
		function target(id) { return TARGETS.filter(function (t) { return t[0] === id; })[0]; }
		function select(options, value, label, onChange) {
			var el = h('select', { 'aria-label': label });
			options.forEach(function (o) {
				var opt = h('option', { value: o[0], text: o[1] });
				if (String(o[0]) === String(value)) opt.selected = true;
				el.appendChild(opt);
			});
			el.addEventListener('change', function () { onChange(el.value); render(); });
			return el;
		}
		function blockUi(b, i) {
			var parts = [];
			if (b.type === 'move') {
				parts.push(h('span', { text: 'Move' }),
					select([['joint', 'joint'], ['linear', 'linear']], b.kind, 'Move type', function (v) { b.kind = v; }),
					h('span', { text: 'to' }),
					select(TARGETS.map(function (t) { return [t[0], t[1]]; }), b.target, 'Target', function (v) { b.target = v; }),
					select([['blend', 'and blend'], ['exact', 'and stop exactly']], b.exact ? 'exact' : 'blend', 'Stop or blend', function (v) { b.exact = v === 'exact'; }));
			} else if (b.type === 'grip') {
				parts.push(select([['close', 'Close'], ['open', 'Open']], b.close ? 'close' : 'open', 'Gripper action', function (v) { b.close = v === 'close'; }),
					h('span', { text: 'gripper' }));
			} else if (b.type === 'wait') {
				var n = h('input', { type: 'number', min: '0.1', max: '5', step: '0.1', value: b.secs, 'aria-label': 'Seconds to wait' });
				n.addEventListener('change', function () { b.secs = Math.max(0.1, Math.min(5, Number(n.value) || 0.1)); render(); });
				parts.push(h('span', { text: 'Wait' }), n, h('span', { text: 's' }));
			} else {
				parts.push(h('span', { text: 'Wait until a part is in position' }));
			}
			var tools = h('span', { 'class': 'block-tools' }, [
				button('↑', function () { if (i > 0) { program.splice(i - 1, 0, program.splice(i, 1)[0]); render(); } }, 'Move block ' + (i + 1) + ' up'),
				button('↓', function () { if (i < program.length - 1) { program.splice(i + 1, 0, program.splice(i, 1)[0]); render(); } }, 'Move block ' + (i + 1) + ' down'),
				button('✕', function () { program.splice(i, 1); render(); }, 'Delete block ' + (i + 1))
			]);
			return h('li', { 'class': 'block block-' + b.type }, [h('span', { 'class': 'block-body' }, parts), tools]);
		}
		function line(b) {
			var t = b.target && target(b.target);
			if (lang === 'rapid') {
				if (b.type === 'move') return (b.kind === 'joint' ? 'MoveJ ' : 'MoveL ') + t[2] + ', ' + (b.kind === 'joint' ? 'v1000' : 'v200') + ', ' + (b.exact ? 'fine' : (b.kind === 'joint' ? 'z50' : 'z10')) + ', tGripper;';
				if (b.type === 'grip') return 'SetDO doGripClose, ' + (b.close ? 1 : 0) + ';';
				if (b.type === 'wait') return 'WaitTime ' + b.secs + ';';
				return 'WaitDI diPartInPosition, 1;';
			}
			if (b.type === 'move') return (b.kind === 'joint' ? 'movej(' : 'movel(') + t[3] + (b.kind === 'joint' ? ', a=1.4, v=1.05' : ', a=1.2, v=0.25') + (b.exact ? '' : (b.kind === 'joint' ? ', r=0.05' : ', r=0.01')) + ')';
			if (b.type === 'grip') return 'set_digital_out(0, ' + (b.close ? 'True' : 'False') + ')';
			if (b.type === 'wait') return 'sleep(' + b.secs + ')';
			return 'while get_digital_in(0) == False:\n    sync()\n  end';
		}
		function render() {
			list.replaceChildren.apply(list, program.map(blockUi));
			var body = program.map(line);
			code.textContent = lang === 'rapid'
				? '! pHome, pPick, pDrop and tGripper are defined as in lesson 2.3\nPROC main()\n' + body.map(function (l) { return '    ' + l; }).join('\n') + '\nENDPROC'
				: 'def block_program():\n  # p_home, p_pick and p_drop are defined as in lesson 2.3\n' + body.map(function (l) { return '  ' + l; }).join('\n') + '\nend';
			tabR.setAttribute('aria-pressed', String(lang === 'rapid'));
			tabU.setAttribute('aria-pressed', String(lang === 'ur'));
			var issues = [];
			program.forEach(function (b, i) {
				var prev = program[i - 1];
				if (b.type === 'grip' && prev && prev.type === 'move' && !prev.exact)
					issues.push('Block ' + (i + 1) + ': the gripper acts right after a blended move, so the robot may not be exactly at the point. Set the move before it to "stop exactly".');
			});
			warn.textContent = issues.length ? issues.join(' ') : 'No problems found. ' + program.length + ' blocks become ' + body.length + ' instructions.';
		}
		var add = h('div', { 'class': 'widget-buttons' }, [
			button('+ Move', function () { program.push({ type: 'move', kind: 'linear', target: 'home', exact: false }); render(); }),
			button('+ Gripper', function () { program.push({ type: 'grip', close: true }); render(); }),
			button('+ Wait', function () { program.push({ type: 'wait', secs: 0.5 }); render(); }),
			button('+ Wait for part', function () { program.push({ type: 'waitPart' }); render(); })
		]);
		root.replaceChildren(frame('blocks to robot code', [
			h('p', { 'class': 'widget-note', text: 'A pick-and-place program as blocks, like the ones in ABB Wizard or a PolyScope program tree. Change a block and watch the generated code update, as Wizard converts blocks into RAPID.' }),
			list, add, h('div', { 'class': 'widget-buttons', role: 'group', 'aria-label': 'Language' }, [tabR, tabU]), pre, warn
		]));
		render();
	}

	/* ---------- Odometry: the UMBmark square with systematic errors ---------- */

	function initOdometry(root) {
		var ed = slider('Wheel diameter mismatch (right vs left)', 'odo-ed', -2, 2, 0.1, 0.5, '%');
		var eb = slider('Wheelbase error', 'odo-eb', -5, 5, 0.5, 0, '%');
		var SIDE = 4, BNOM = 0.3, SC = 45, OX = 60, OY = 286; // over both sliders the paths reach from -1.02 m to 5.89 m, both ways
		var svg = plotFrame(340, 340, 'Top view of the 4 m square: the path odometry reports, and the real clockwise and counter-clockwise paths');
		svg.setAttribute('class', 'widget-plot widget-plot-square');
		function px(x, y) { return [OX + x * SC, OY - y * SC]; }
		svg.appendChild(s('polyline', { 'class': 'plot-ref', fill: 'none', points: pts([px(0, 0), px(4, 0), px(4, 4), px(0, 4), px(0, 0)]) }));
		var ccw = s('polyline', { 'class': 'plot-line', fill: 'none' });
		var cw = s('polyline', { 'class': 'plot-line plot-line-b', fill: 'none' });
		svg.appendChild(ccw); svg.appendChild(cw);
		var start = px(0, 0);
		svg.appendChild(s('circle', { 'class': 'arm-joint', cx: start[0], cy: start[1], r: 5 }));
		var lab = s('text', { 'class': 'plot-label d-halo', x: start[0] - 8, y: start[1] + 16, 'text-anchor': 'end' }); lab.textContent = 'start';
		svg.appendChild(lab);
		var key = s('text', { 'class': 'plot-label d-halo', x: 332, y: 16, 'text-anchor': 'end' }); key.textContent = 'dashed: what odometry reports';
		svg.appendChild(key);
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var legend = h('p', { 'class': 'widget-note', text: 'Blue: counter-clockwise run. Gold: clockwise run. Both runs start at the bottom-left corner.' });

		// The controller drives what its encoders say is a perfect square; the real wheels differ.
		function run(dir) {
			var e = Number(ed.input.value) / 100, b = BNOM * (1 + Number(eb.input.value) / 100);
			var x = 0, y = 0, th = dir > 0 ? 0 : Math.PI / 2, out = [px(0, 0)], n = 80;
			function move(dL, dR) {
				for (var i = 0; i < n; i++) {
					var l = dL / n * (1 - e / 2), r = dR / n * (1 + e / 2);
					var dc = (l + r) / 2, dth = (r - l) / b;
					x += dc * Math.cos(th + dth / 2); y += dc * Math.sin(th + dth / 2); th += dth;
				}
				out.push(px(x, y));
			}
			var turn = dir * BNOM * Math.PI / 4;
			for (var side = 0; side < 4; side++) { move(SIDE, SIDE); move(-turn, turn); }
			return { pts: out, err: Math.hypot(x, y) };
		}
		function draw() {
			ed.out.textContent = Number(ed.input.value).toFixed(1) + '%';
			eb.out.textContent = Number(eb.input.value).toFixed(1) + '%';
			var a = run(1), c = run(-1);
			ccw.setAttribute('points', pts(a.pts));
			cw.setAttribute('points', pts(c.pts));
			readout.textContent = 'Odometry says both runs end at the start. Real end-point error: counter-clockwise ' +
				(a.err * 100).toFixed(0) + ' cm, clockwise ' + (c.err * 100).toFixed(0) + ' cm.';
		}
		[ed, eb].forEach(function (c) { c.input.addEventListener('input', draw); });
		root.replaceChildren(frame('UMBmark square', [
			h('p', { 'class': 'widget-note', text: 'A robot with a 0.3 m wheelbase drives a 4 m square by its own odometry, once each way. Add one error at a time: unequal wheel diameters make the robot curve, adding to its turns one way and subtracting from them the other way; a wheelbase error changes the total rotation in both runs.' }),
			ed.row, eb.row, svg, legend, readout
		]));
		draw();
	}

	/* ---------- State machine: the line follower from lesson 6.7 ---------- */

	var FSM = {
		FOLLOW_LINE: { obstacle: ['AVOID_OBSTACLE', 'Record state entry timestamp; command right spin.'], lineLost: ['SEARCH', 'Record state entry timestamp; command arc sweep.'] },
		AVOID_OBSTACLE: { turnDone: ['SEARCH', 'Transition to search mode to locate line.'] },
		SEARCH: { lineFound: ['FOLLOW_LINE', 'Resume closed-loop differential line tracking.'], searchTimeout: ['STOP', 'Halt all motors; lock system in safe state.'] },
		STOP: {}
	};
	var FSM_EVENTS = [
		['obstacle', 'Obstacle closer than 20 cm'],
		['lineLost', 'Both sensors off the tape'],
		['turnDone', '600 ms passed and path clear'],
		['lineFound', 'A sensor sees the tape'],
		['searchTimeout', '5 s without the line'],
		['estop', 'Press the E-stop']
	];

	/* Phones: the lesson's 680-unit state diagram shrinks its labels to about 5 px, so draw the same
	   states and arrows stacked in one column (same data-state groups, same labels). */
	function fsmNarrowSvg(label) {
		var svg = s('svg', { viewBox: '0 0 320 446', role: 'img', 'aria-label': label });
		var defs = s('defs'), mk = s('marker', { id: 'arrow-fsm-narrow', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' });
		mk.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', 'class': 'd-fill' }));
		defs.appendChild(mk); svg.appendChild(defs);
		function text(cls, x, y, str, extra) {
			var t = s('text', Object.assign({ 'class': cls, x: x, y: y, 'text-anchor': 'middle' }, extra || {}));
			t.textContent = str; svg.appendChild(t); return t;
		}
		var HALO = 'paint-order: stroke; stroke: var(--wp-bg); stroke-width: 5px; stroke-linejoin: round;';
		[['FOLLOW_LINE', 14, 'd-box'], ['AVOID_OBSTACLE', 114, 'd-box'], ['SEARCH', 214, 'd-box'], ['STOP', 314, 'd-box-gold']].forEach(function (b) {
			var g = s('g', { 'data-state': b[0] });
			g.appendChild(s('rect', { 'class': b[2], x: 85, y: b[1], width: 150, height: 40, rx: 6 }));
			svg.appendChild(g);
			var t = s('text', { 'class': 'd-title', x: 160, y: b[1] + 25, 'text-anchor': 'middle', style: 'font-size: 14px;' });
			t.textContent = b[0]; g.appendChild(t);
		});
		function line(d, dashed) {
			var p = s('path', { 'class': 'd-line', d: d, 'marker-end': 'url(#arrow-fsm-narrow)' });
			if (dashed) p.setAttribute('stroke-dasharray', '5 4');
			svg.appendChild(p);
		}
		line('M160,54 L160,112'); text('d-muted', 160, 88, 'obstacle < 20 cm', { style: HALO });
		line('M160,154 L160,212'); text('d-muted', 160, 188, '≥ 600 ms and clear', { style: HALO });
		line('M160,254 L160,312'); text('d-muted', 160, 288, '> 5 s', { style: HALO });
		line('M85,34 C30,34 30,234 83,234'); text('d-muted', 44, 138, 'line lost', { style: HALO });
		line('M235,234 C290,234 290,34 237,34'); text('d-muted', 276, 138, 'line found', { style: HALO });
		line('M160,380 L160,356', true); text('d-muted', 160, 394, 'E-stop (any state)');
		text('d-muted', 160, 420, 'Gold: the fail-safe state.');
		text('d-muted', 160, 436, 'Leaving STOP needs a manual reset.');
		return svg;
	}

	function initFsm(root) {
		var fig = root.querySelector('figure');
		var wideSvg = fig.querySelector('svg'), narrowSvg = fsmNarrowSvg(wideSvg.getAttribute('aria-label'));
		wideSvg.after(narrowSvg);
		function fit() {
			var narrow = isNarrowWidget(root);
			wideSvg.style.display = narrow ? 'none' : '';
			narrowSvg.style.display = narrow ? '' : 'none';
		}
		var state = 'FOLLOW_LINE';
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var log = h('ol', { 'class': 'fsm-log', 'aria-label': 'Transition log' });
		function show(msg) {
			Array.prototype.forEach.call(fig.querySelectorAll('[data-state]'), function (g) {
				g.classList.toggle('d-active', g.getAttribute('data-state') === state);
			});
			readout.textContent = 'Current state: ' + state + '. ' + msg;
		}
		function fire(ev, label) {
			var from = state, t;
			if (ev === 'estop') t = from === 'STOP' ? null : ['STOP', 'Instantly cut PWM to all motors; require manual reset.'];
			else t = FSM[from][ev] || null;
			if (!t) { show('"' + label + '" has no transition from ' + from + ', so nothing happens.'); return; }
			state = t[0];
			var li = h('li', { text: from + ' → ' + state + ' (' + label + '): ' + t[1] });
			log.insertBefore(li, log.firstChild);
			while (log.children.length > 6) log.removeChild(log.lastChild);
			show(t[1]);
		}
		var buttons = h('div', { 'class': 'widget-buttons' }, FSM_EVENTS.map(function (e) {
			return button(e[1], function () { fire(e[0], e[1]); });
		}).concat([button('Manual reset', function () { state = 'FOLLOW_LINE'; log.replaceChildren(); show('Reset by hand; the simulation starts again in FOLLOW_LINE.'); })]));
		root.replaceChildren(frame('state machine', [
			h('p', { 'class': 'widget-note', text: 'Send events to the robot and watch the highlighted state. An event with no row for the current state changes nothing, which is how a missing row can leave the robot stuck in a state.' }),
			fig, buttons, readout, log
		]));
		fit();
		show('Waiting for an event.');
		if (window.ResizeObserver) new ResizeObserver(fit).observe(root);
	}

	/* ---------- Kalman filter: the 1D hallway robot from lesson 6.8 ---------- */

	function initKalman(root) {
		var qs = slider('Filter process noise Q', 'kf-q', 0.001, 0.1, 0.001, 0.01, ' m²');
		var rs = slider('Filter measurement noise R', 'kf-r', 0.005, 0.5, 0.005, 0.05, ' m²');
		var TRUE_Q = 0.01, TRUE_R = 0.05, U = 0.5, STEPS = 20;
		var W = isNarrowWidget(root) ? 320 : 560, H = 230, left = 46, right = W - 12, top = 14, bottom = 196, YM = 1; // narrower on phones so labels stay readable
		var svg = plotFrame(W, H, 'Position error over 20 steps for odometry alone, raw sensor readings and the Kalman estimate');
		function X(k) { return left + (right - left) * k / STEPS; }
		function Y(v) { return top + (bottom - top) * (YM - Math.max(-YM, Math.min(YM, v))) / (2 * YM); }
		svg.appendChild(s('line', { 'class': 'plot-axis', x1: left, y1: Y(0), x2: right, y2: Y(0) }));
		svg.appendChild(s('line', { 'class': 'plot-axis', x1: left, y1: top, x2: left, y2: bottom }));
		[-1, -0.5, 0, 0.5, 1].forEach(function (v) {
			var t = s('text', { 'class': 'plot-label', x: left - 6, y: Y(v) + 4, 'text-anchor': 'end' }); t.textContent = v + ' m'; svg.appendChild(t);
		});
		[0, 5, 10, 15, 20].forEach(function (k) {
			var t = s('text', { 'class': 'plot-label', x: X(k), y: bottom + 16, 'text-anchor': k === 0 ? 'start' : (k === STEPS ? 'end' : 'middle') }); t.textContent = 'step ' + k; svg.appendChild(t); // end ticks stay inside the plot
		});
		var band = s('polygon', { 'class': 'plot-band' });
		var odo = s('polyline', { 'class': 'plot-line plot-line-c', fill: 'none' });
		var meas = s('polyline', { 'class': 'plot-line plot-line-b', fill: 'none' });
		var est = s('polyline', { 'class': 'plot-line', fill: 'none' });
		[band, odo, meas, est].forEach(function (n) { svg.appendChild(n); });
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var seed = 7, k = 0, world;

		function reset() {
			var rand = rng(seed), truth = 2 + 0.2 * gauss(rand), odoX = 2;
			world = { truth: [truth], odo: [odoX], z: [null] };
			for (var i = 1; i <= STEPS; i++) {
				truth += U + Math.sqrt(TRUE_Q) * gauss(rand);
				odoX += U;
				world.truth.push(truth); world.odo.push(odoX);
				world.z.push(truth + Math.sqrt(TRUE_R) * gauss(rand));
			}
			k = 0; draw();
		}
		function filter() {
			var Q = Number(qs.input.value), R = Number(rs.input.value), x = 2, P = 0.04, out = [{ x: x, P: P }];
			for (var i = 1; i <= STEPS; i++) {
				var xp = x + U, Pp = P + Q, K = Pp / (Pp + R);
				x = xp + K * (world.z[i] - xp); P = (1 - K) * Pp;
				out.push({ x: x, P: P, xp: xp, Pp: Pp, K: K });
			}
			return out;
		}
		function draw() {
			qs.out.textContent = Number(qs.input.value).toFixed(3);
			rs.out.textContent = Number(rs.input.value).toFixed(3);
			var f = filter(), up = [], down = [], e = [], o = [], m = [];
			for (var i = 0; i <= k; i++) {
				var t = world.truth[i], sd = 2 * Math.sqrt(f[i].P);
				up.push([X(i), Y(f[i].x - t + sd)]); down.unshift([X(i), Y(f[i].x - t - sd)]);
				e.push([X(i), Y(f[i].x - t)]); o.push([X(i), Y(world.odo[i] - t)]);
				if (i > 0) m.push([X(i), Y(world.z[i] - t)]);
			}
			band.setAttribute('points', pts(up.concat(down)));
			est.setAttribute('points', pts(e)); odo.setAttribute('points', pts(o)); meas.setAttribute('points', pts(m));
			if (k === 0) { readout.textContent = 'Step 0: x = 2.00 m, P = 0.040 m². Press Step to drive 0.50 m and take a reading.'; return; }
			var c = f[k];
			readout.textContent = 'Step ' + k + ': x_pred = ' + (c.xp - U).toFixed(2) + ' + 0.50 = ' + c.xp.toFixed(2) + ' m, P_pred = ' + c.Pp.toFixed(3) +
				', K = ' + c.K.toFixed(2) + ', z = ' + world.z[k].toFixed(2) + ' m → x = ' + c.x.toFixed(2) + ' m, P = ' + c.P.toFixed(3) +
				' m². Errors now: odometry ' + (world.odo[k] - world.truth[k]).toFixed(2) + ' m, Kalman ' + (c.x - world.truth[k]).toFixed(2) + ' m.';
		}
		var btns = h('div', { 'class': 'widget-buttons' }, [
			button('Step', function () { if (k < STEPS) { k++; draw(); } }),
			button('Run all 20', function () { k = STEPS; draw(); }),
			button('Reset', function () { reset(); }),
			button('New noise', function () { seed++; reset(); })
		]);
		[qs, rs].forEach(function (c) { c.input.addEventListener('input', draw); });
		root.replaceChildren(frame('1D Kalman filter', [
			h('p', { 'class': 'widget-note', text: 'The hallway robot from section 04: it starts at x = 2.00 m with P = 0.04 m², drives 0.50 m per step and reads a wall sensor. The simulated world uses Q = 0.01 and R = 0.05; the sliders set what the filter assumes, so you can see what mis-tuning does.' }),
			qs.row, rs.row, btns, svg,
			h('p', { 'class': 'widget-note', text: 'Each line is an error from the true position. Gray: odometry alone. Gold: raw sensor. Blue: Kalman estimate, with its ±2σ band.' }),
			readout
		]));
		reset();
	}

	/* ---------- ROS graph: Turtlesim nodes and topics from lesson 4.4 ---------- */

	function initRosgraph(root) {
		var W = 380, H = 320;
		var svg = plotFrame(W, H, 'ROS node and topic graph for Turtlesim');

		var defs = s('defs', {});
		var mk1 = s('marker', { id: 'arrow-ros', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
		mk1.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', 'class': 'd-fill' }));
		var mk2 = s('marker', { id: 'arrow-ros-gold', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
		mk2.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'var(--wp-gold-text)' }));
		defs.appendChild(mk1); defs.appendChild(mk2);
		svg.appendChild(defs);

		var ITEMS = [
			{ id: 'teleop', kind: 'node', label: '/teleop_turtle', sub: 'node', x: 100, y: 15, w: 180, h: 52, rx: 4 },
			{ id: 'cmd_vel', kind: 'topic', label: '/turtle1/cmd_vel', sub: 'geometry_msgs/msg/Twist', x: 80, y: 90, w: 220, h: 52, rx: 16 },
			{ id: 'turtlesim', kind: 'node', label: '/turtlesim', sub: 'node', x: 100, y: 165, w: 180, h: 52, rx: 4 },
			{ id: 'pose', kind: 'topic', label: '/turtle1/pose', sub: 'turtlesim_msgs/msg/Pose', x: 8, y: 250, w: 178, h: 52, rx: 16 },
			{ id: 'color_sensor', kind: 'topic', label: '/turtle1/color_sensor', sub: 'turtlesim_msgs/msg/Color', x: 194, y: 250, w: 178, h: 52, rx: 16 }
		];

		var ARROWS = [
			{ id: 'a-teleop-cmd', from: 'teleop', to: 'cmd_vel', type: 'line', x1: 190, y1: 67, x2: 190, y2: 88 },
			{ id: 'a-cmd-sim', from: 'cmd_vel', to: 'turtlesim', type: 'line', x1: 190, y1: 142, x2: 190, y2: 163 },
			{ id: 'a-sim-pose', from: 'turtlesim', to: 'pose', type: 'path', d: 'M 150,217 C 150,238 97,232 97,248' },
			{ id: 'a-sim-color', from: 'turtlesim', to: 'color_sensor', type: 'path', d: 'M 230,217 C 230,238 283,232 283,248' }
		];

		var arrowEls = {};
		ARROWS.forEach(function (a) {
			var el;
			if (a.type === 'line') {
				el = s('line', { 'class': 'd-line', x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, 'marker-end': 'url(#arrow-ros)' });
			} else {
				el = s('path', { 'class': 'd-line', d: a.d, fill: 'none', 'marker-end': 'url(#arrow-ros)' });
			}
			svg.appendChild(el);
			arrowEls[a.id] = el;
		});

		var itemEls = {};
		var selected = null;
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		function update() {
			ITEMS.forEach(function (item) {
				var g = itemEls[item.id];
				var isSel = selected === item.id;
				var isConn = false;
				if (selected === 'teleop') isConn = item.id === 'cmd_vel';
				else if (selected === 'cmd_vel') isConn = item.id === 'teleop' || item.id === 'turtlesim';
				else if (selected === 'turtlesim') isConn = item.id === 'cmd_vel' || item.id === 'pose' || item.id === 'color_sensor';
				else if (selected === 'pose' || selected === 'color_sensor') isConn = item.id === 'turtlesim';

				g.classList.toggle('d-active', isSel || isConn);
				g.setAttribute('aria-pressed', isSel ? 'true' : 'false');
			});

			ARROWS.forEach(function (a) {
				var el = arrowEls[a.id];
				var active = false;
				if (selected === 'teleop' && a.id === 'a-teleop-cmd') active = true;
				else if (selected === 'cmd_vel' && (a.id === 'a-teleop-cmd' || a.id === 'a-cmd-sim')) active = true;
				else if (selected === 'turtlesim' && (a.id === 'a-cmd-sim' || a.id === 'a-sim-pose' || a.id === 'a-sim-color')) active = true;
				else if (selected === 'pose' && a.id === 'a-sim-pose') active = true;
				else if (selected === 'color_sensor' && a.id === 'a-sim-color') active = true;

				if (active) {
					el.setAttribute('class', 'd-strong');
					el.setAttribute('style', 'stroke: var(--wp-gold-text);');
					el.setAttribute('marker-end', 'url(#arrow-ros-gold)');
				} else {
					el.setAttribute('class', 'd-line');
					el.removeAttribute('style');
					el.setAttribute('marker-end', 'url(#arrow-ros)');
				}
			});

			if (!selected) {
				readout.textContent = 'Click or select a node (box) or topic (rounded box) to inspect connections.';
			} else if (selected === 'teleop') {
				readout.textContent = 'teleop_turtle publishes /turtle1/cmd_vel';
			} else if (selected === 'cmd_vel') {
				readout.textContent = '/turtle1/cmd_vel [geometry_msgs/msg/Twist]: published by /teleop_turtle, subscribed by /turtlesim';
			} else if (selected === 'turtlesim') {
				readout.textContent = 'turtlesim subscribes to /turtle1/cmd_vel; publishes /turtle1/color_sensor and /turtle1/pose';
			} else if (selected === 'pose') {
				readout.textContent = '/turtle1/pose [turtlesim_msgs/msg/Pose]: published by /turtlesim';
			} else if (selected === 'color_sensor') {
				readout.textContent = '/turtle1/color_sensor [turtlesim_msgs/msg/Color]: published by /turtlesim';
			}
		}

		function select(id) {
			selected = (selected === id) ? null : id;
			update();
		}

		ITEMS.forEach(function (item) {
			var g = s('g', {
				tabindex: '0',
				role: 'button',
				'aria-label': (item.kind === 'node' ? 'Node ' : 'Topic ') + item.label + ' (' + item.sub + ')',
				style: 'cursor: pointer;'
			});
			var rect = s('rect', { 'class': 'd-box', x: item.x, y: item.y, width: item.w, height: item.h, rx: item.rx });
			var t1 = s('text', { 'class': 'd-title', x: item.x + item.w / 2, y: item.y + 23, 'text-anchor': 'middle' });
			t1.textContent = item.label;
			var t2 = s('text', { 'class': 'd-muted', x: item.x + item.w / 2, y: item.y + 41, 'text-anchor': 'middle' });
			t2.textContent = item.sub;
			g.appendChild(rect); g.appendChild(t1); g.appendChild(t2);

			g.addEventListener('click', function () { select(item.id); });
			g.addEventListener('keydown', function (e) {
				if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
					e.preventDefault();
					select(item.id);
				}
			});
			svg.appendChild(g);
			itemEls[item.id] = g;
		});

		var resetBtn = button('Clear selection', function () { selected = null; update(); });
		var wrap = h('figure', { 'class': 'lesson-diagram', style: 'margin: 8px 0; padding: 0; border: 0;' }, [svg]);

		root.replaceChildren(frame('ROS 2 node and topic graph', [
			h('p', { 'class': 'widget-note', text: 'Nodes are boxes; topics are rounded boxes. Click or focus any item (Enter or Space) to highlight its publisher and subscriber connections.' }),
			wrap,
			h('div', { 'class': 'widget-buttons' }, [resetBtn]),
			readout
		]));
		update();
	}

	/* ---------- MoveJ vs MoveL: joint vs linear interpolation from lesson 2.3 ---------- */

	function initMovejl(root) {
		var L1 = 0.4, L2 = 0.3, S = 230, C = 200, DEG = Math.PI / 180;
		var svg = plotFrame(400, 400, 'Two-link arm comparing MoveJ curved path and MoveL straight-line path');
		svg.setAttribute('class', 'widget-plot widget-plot-square');

		function px(x, y) { return [C + x * S, C - y * S]; }

		svg.appendChild(s('circle', { 'class': 'plot-ref', cx: C, cy: C, r: (L1 + L2) * S, fill: 'none' }));
		svg.appendChild(s('circle', { 'class': 'plot-ref', cx: C, cy: C, r: Math.abs(L1 - L2) * S, fill: 'none' }));
		svg.appendChild(s('line', { 'class': 'plot-axis', x1: 20, y1: C, x2: 380, y2: C }));
		svg.appendChild(s('line', { 'class': 'plot-axis', x1: C, y1: 20, x2: C, y2: 380 }));

		var traceJ = s('polyline', { 'class': 'plot-line plot-line-b plot-trace', fill: 'none' });
		var traceL = s('polyline', { 'class': 'plot-line plot-trace', fill: 'none' });
		var link = s('polyline', { 'class': 'plot-line arm-link', fill: 'none' });
		svg.appendChild(traceJ);
		svg.appendChild(traceL);
		svg.appendChild(link);

		var markA = s('circle', { 'class': 'arm-mark', r: 6 });
		var markB = s('circle', { 'class': 'arm-mark', r: 6 });
		var tA = s('text', { 'class': 'plot-label d-halo' }); tA.textContent = 'A';
		var tB = s('text', { 'class': 'plot-label d-halo' }); tB.textContent = 'B';
		[markA, markB].forEach(function (n) { svg.appendChild(n); });

		var joints = [0, 1, 2].map(function () {
			var c = s('circle', { 'class': 'arm-joint', r: 6 });
			svg.appendChild(c);
			return c;
		});
		[tA, tB].forEach(function (n) { svg.appendChild(n); }); // above the arm and its paths

		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var A = [30, 45], B = [-10, 100];
		var anim = null;
		var jPts = [], lPts = [];

		function fk(a, b) {
			var q1 = a * DEG, q2 = b * DEG;
			var ex = L1 * Math.cos(q1), ey = L1 * Math.sin(q1);
			return { elbow: [ex, ey], tip: [ex + L2 * Math.cos(q1 + q2), ey + L2 * Math.sin(q1 + q2)] };
		}

		function ik(x, y, sign) {
			var c2 = (x * x + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2);
			if (Math.abs(c2) > 1) return null;
			var q2 = sign * Math.acos(c2);
			var q1 = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
			var a = q1 / DEG;
			if (a > 180) a -= 360; if (a < -180) a += 360;
			return [a, q2 / DEG];
		}

		function drawPose(a, b) {
			var k = fk(a, b), p0 = px(0, 0), p1 = px(k.elbow[0], k.elbow[1]), p2 = px(k.tip[0], k.tip[1]);
			link.setAttribute('points', pts([p0, p1, p2]));
			[p0, p1, p2].forEach(function (p, i) { joints[i].setAttribute('cx', p[0]); joints[i].setAttribute('cy', p[1]); });
		}

		function setupTargets() {
			[[A, markA, tA], [B, markB, tB]].forEach(function (m) {
				var p = fk(m[0][0], m[0][1]).tip, q = px(p[0], p[1]);
				m[1].setAttribute('cx', q[0]); m[1].setAttribute('cy', q[1]);
				m[2].setAttribute('x', q[0] + 9); m[2].setAttribute('y', q[1] - 8);
			});
		}

		function stop() {
			if (anim) { cancelAnimationFrame(anim); anim = null; }
		}

		function runMove(kind) {
			stop();
			var N = 60, path = [];
			var pa = fk(A[0], A[1]).tip, pb = fk(B[0], B[1]).tip;
			var signA = A[1] >= 0 ? 1 : -1;

			for (var i = 0; i <= N; i++) {
				var u = i / N, q;
				if (kind === 'J') {
					q = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];
				} else {
					q = ik(pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u, signA);
					if (!q) break;
				}
				path.push(q);
			}

			var tipScreenPts = path.map(function (q) {
				var t = fk(q[0], q[1]).tip;
				return px(t[0], t[1]);
			});

			var straightDist = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
			var curveDist = 0;
			for (var j = 1; j < path.length; j++) {
				var t0 = fk(path[j - 1][0], path[j - 1][1]).tip, t1p = fk(path[j][0], path[j][1]).tip;
				curveDist += Math.hypot(t1p[0] - t0[0], t1p[1] - t0[1]);
			}

			var msg = kind === 'J'
				? 'MoveJ: the joints move freely, so the tool tip traces a curved path (' + curveDist.toFixed(3) + ' m; straight line is ' + straightDist.toFixed(3) + ' m).'
				: 'MoveL: tool position interpolates in a straight line (' + straightDist.toFixed(3) + ' m).';

			if (reduceMotion || !path.length) {
				if (kind === 'J') {
					jPts = tipScreenPts;
					traceJ.setAttribute('points', pts(jPts));
				} else {
					lPts = tipScreenPts;
					traceL.setAttribute('points', pts(lPts));
				}
				var last = path[path.length - 1];
				drawPose(last[0], last[1]);
				readout.textContent = msg;
				return;
			}

			var k = 0;
			readout.textContent = kind === 'J' ? 'Running MoveJ A → B…' : 'Running MoveL A → B…';
			(function frameStep() {
				k = Math.min(path.length - 1, k + 1);
				drawPose(path[k][0], path[k][1]);
				if (kind === 'J') {
					jPts = tipScreenPts.slice(0, k + 1);
					traceJ.setAttribute('points', pts(jPts));
				} else {
					lPts = tipScreenPts.slice(0, k + 1);
					traceL.setAttribute('points', pts(lPts));
				}
				if (k < path.length - 1) anim = requestAnimationFrame(frameStep);
				else { anim = null; readout.textContent = msg; }
			})();
		}

		function reset() {
			stop();
			jPts = []; lPts = [];
			traceJ.setAttribute('points', '');
			traceL.setAttribute('points', '');
			drawPose(A[0], A[1]);
			readout.textContent = 'Arm at target A. Press MoveJ or MoveL to trace motion to target B.';
		}

		var btnJ = button('MoveJ', function () { runMove('J'); });
		var btnL = button('MoveL', function () { runMove('L'); });
		var btnReset = button('Reset', reset);

		var controls = h('div', { 'class': 'widget-buttons' }, [btnJ, btnL, btnReset]);
		var legend = h('p', { 'class': 'widget-note', text: 'The gold dashed trace is MoveJ (joint move, curved path); the other dashed trace is MoveL (linear move, straight line). Both stay visible for comparison.' });

		root.replaceChildren(frame('MoveJ vs MoveL motion interpolation', [
			h('p', { 'class': 'widget-note', text: 'Compare MoveJ and MoveL between the same two fixed targets A and B. MoveJ moves the arm without forcing a straight-line path; MoveL moves the tool in a straight line.' }),
			controls,
			svg,
			legend,
			readout
		]));

		setupTargets();
		reset();
	}

	/* ---------- Image thresholding: grayscale to binary from lesson 7.3 ---------- */

	function initThreshold(root) {
		var W_CELLS = 32, H_CELLS = 24, TOTAL = W_CELLS * H_CELLS;
		var CSIZE = 8;
		var W_IMG = W_CELLS * CSIZE, H_IMG = H_CELLS * CSIZE;
		// Wide screens: the two images side by side. Phones: the binary result below the original.
		var narrow = isNarrowWidget(root);
		var X_ORIG = 15, Y_TOP = 26, X_BIN = narrow ? 15 : 305, Y_BIN = narrow ? Y_TOP + H_IMG + 34 : Y_TOP;
		var svg = plotFrame(narrow ? 286 : 580, narrow ? Y_BIN + H_IMG + 10 : 230, 'Original grayscale image next to binary threshold result');

		var raw = [];
		for (var y = 0; y < H_CELLS; y++) {
			for (var x = 0; x < W_CELLS; x++) {
				var bg = Math.round(35 + 45 * (x / (W_CELLS - 1)) + 25 * (y / (H_CELLS - 1)));
				var dx = (x - 15) / 7.5;
				var dy = (y - 11) / 5.5;
				var d = Math.sqrt(dx * dx + dy * dy);
				var val;
				if (d <= 1.0 && d >= 0.35) {
					val = Math.round(180 + 40 * (1 - Math.abs(d - 0.65) / 0.35));
				} else {
					val = bg;
				}
				raw.push(Math.max(0, Math.min(255, val)));
			}
		}

		var tOrig = s('text', { 'class': 'd-title', x: X_ORIG + W_IMG / 2, y: 18, 'text-anchor': 'middle' });
		tOrig.textContent = 'Original grayscale';
		var tBin = s('text', { 'class': 'd-title', x: X_BIN + W_IMG / 2, y: Y_BIN - 8, 'text-anchor': 'middle' });
		tBin.textContent = 'Binary result (cv.THRESH_BINARY)';
		svg.appendChild(tOrig); svg.appendChild(tBin);

		svg.appendChild(s('rect', { 'class': 'd-line', x: X_ORIG - 1, y: Y_TOP - 1, width: W_IMG + 2, height: H_IMG + 2, fill: 'none' }));
		svg.appendChild(s('rect', { 'class': 'd-line', x: X_BIN - 1, y: Y_BIN - 1, width: W_IMG + 2, height: H_IMG + 2, fill: 'none' }));

		for (var i = 0; i < TOTAL; i++) {
			var cx = i % W_CELLS, cy = Math.floor(i / W_CELLS);
			var v = raw[i];
			var hex = v.toString(16);
			if (hex.length < 2) hex = '0' + hex;
			svg.appendChild(s('rect', {
				x: X_ORIG + cx * CSIZE,
				y: Y_TOP + cy * CSIZE,
				width: CSIZE,
				height: CSIZE,
				fill: '#' + hex + hex + hex
			}));
		}

		var binCells = [];
		for (var j = 0; j < TOTAL; j++) {
			var bx = j % W_CELLS, by = Math.floor(j / W_CELLS);
			var bRect = s('rect', {
				x: X_BIN + bx * CSIZE,
				y: Y_BIN + by * CSIZE,
				width: CSIZE,
				height: CSIZE,
				fill: '#000000'
			});
			svg.appendChild(bRect);
			binCells.push(bRect);
		}

		var sl = slider('Threshold value', 'thresh-val', 0, 255, 1, 127, '');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		function draw() {
			var th = Number(sl.input.value);
			sl.out.textContent = th;
			var onCount = 0;
			for (var k = 0; k < TOTAL; k++) {
				var on = raw[k] > th;
				if (on) onCount++;
				binCells[k].setAttribute('fill', on ? '#ffffff' : '#000000');
			}
			readout.textContent = 'Threshold: ' + th + ' · On pixels (white, 255): ' + onCount + ' of ' + TOTAL +
				' (' + (onCount * 100 / TOTAL).toFixed(1) + '%) · Background pixels (black, 0): ' + (TOTAL - onCount) + '.';
		}

		sl.input.addEventListener('input', draw);
		root.replaceChildren(frame('image thresholding', [
			h('p', { 'class': 'widget-note', text: 'Binarization converts an 8-bit grayscale image into a 1-bit binary image. In simple thresholding with cv.threshold and cv.THRESH_BINARY, pixels smaller than or equal to the threshold are set to 0 (black background) while all others are set to 255 (white foreground).' }),
			sl.row,
			svg,
			readout
		]));
		draw();
	}

	/* ---------- Pull request workflow from lesson 3.2 ---------- */

	function initPrflow(root) {
		var W = 380, H = 400;
		var svg = plotFrame(W, H, 'Fork and pull request workflow step-through diagram');

		var defs = s('defs', {});
		var mk1 = s('marker', { id: 'arrow-pr', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
		mk1.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', 'class': 'd-fill' }));
		var mk2 = s('marker', { id: 'arrow-pr-gold', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
		mk2.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'var(--wp-gold-text)' }));
		defs.appendChild(mk1); defs.appendChild(mk2);
		svg.appendChild(defs);

		var gUpstream = s('g', { id: 'pr-upstream' });
		gUpstream.appendChild(s('rect', { 'class': 'd-box', x: 30, y: 15, width: 320, height: 80, rx: 6 }));
		var tU1 = s('text', { 'class': 'd-title', x: 190, y: 36, 'text-anchor': 'middle' }); tU1.textContent = 'Upstream repository';
		var tU2 = s('text', { 'class': 'd-muted', x: 190, y: 53, 'text-anchor': 'middle' }); tU2.textContent = 'official project (GitHub)';
		gUpstream.appendChild(tU1); gUpstream.appendChild(tU2);
		svg.appendChild(gUpstream);

		var gFork = s('g', { id: 'pr-fork' });
		gFork.appendChild(s('rect', { 'class': 'd-box', x: 50, y: 160, width: 280, height: 60, rx: 6 }));
		var tF1 = s('text', { 'class': 'd-title', x: 190, y: 186, 'text-anchor': 'middle' }); tF1.textContent = 'Your fork';
		var tF2 = s('text', { 'class': 'd-muted', x: 190, y: 206, 'text-anchor': 'middle' }); tF2.textContent = 'personal copy (GitHub)';
		gFork.appendChild(tF1); gFork.appendChild(tF2);
		svg.appendChild(gFork);

		var gLocal = s('g', { id: 'pr-local' });
		gLocal.appendChild(s('rect', { 'class': 'd-box', x: 30, y: 285, width: 320, height: 100, rx: 6 }));
		var tL1 = s('text', { 'class': 'd-title', x: 190, y: 310, 'text-anchor': 'middle' }); tL1.textContent = 'Your local clone';
		var tL2 = s('text', { 'class': 'd-muted', x: 190, y: 330, 'text-anchor': 'middle' }); tL2.textContent = 'local computer (Git workspace)';
		gLocal.appendChild(tL1); gLocal.appendChild(tL2);
		svg.appendChild(gLocal);

		var bBranch = s('g', { id: 'badge-branch' });
		bBranch.appendChild(s('rect', { 'class': 'd-box', x: 45, y: 345, width: 130, height: 26, rx: 3 }));
		var tB = s('text', { 'class': 'd-muted', x: 110, y: 362, 'text-anchor': 'middle' }); tB.textContent = 'edit branch';
		bBranch.appendChild(tB);
		svg.appendChild(bBranch);

		var bCommit = s('g', { id: 'badge-commit' });
		bCommit.appendChild(s('rect', { 'class': 'd-box', x: 205, y: 345, width: 130, height: 26, rx: 3 }));
		var tC = s('text', { 'class': 'd-muted', x: 270, y: 362, 'text-anchor': 'middle' }); tC.textContent = 'commits';
		bCommit.appendChild(tC);
		svg.appendChild(bCommit);

		var aFork = s('line', { 'class': 'd-line', x1: 120, y1: 97, x2: 120, y2: 158, 'marker-end': 'url(#arrow-pr)' });
		var lFork = s('text', { 'class': 'd-muted', x: 108, y: 132, 'text-anchor': 'end' }); lFork.textContent = 'fork';

		var aClone = s('line', { 'class': 'd-line', x1: 120, y1: 222, x2: 120, y2: 283, 'marker-end': 'url(#arrow-pr)' });
		var lClone = s('text', { 'class': 'd-muted', x: 108, y: 257, 'text-anchor': 'end' }); lClone.textContent = 'clone';

		var aBranch = s('line', { 'class': 'd-line', x1: 177, y1: 358, x2: 203, y2: 358, 'marker-end': 'url(#arrow-pr)' });

		var aPush = s('line', { 'class': 'd-line', x1: 260, y1: 283, x2: 260, y2: 222, 'marker-end': 'url(#arrow-pr)' });
		var lPush = s('text', { 'class': 'd-muted', x: 272, y: 257, 'text-anchor': 'start' }); lPush.textContent = 'push';

		var aPR = s('line', { 'class': 'd-line', x1: 260, y1: 158, x2: 260, y2: 97, 'marker-end': 'url(#arrow-pr)' });
		var lPR = s('text', { 'class': 'd-muted', x: 272, y: 132, 'text-anchor': 'start' }); lPR.textContent = 'pull request';

		var bReview = s('g', { id: 'badge-review' });
		bReview.appendChild(s('rect', { 'class': 'd-box', x: 80, y: 62, width: 100, height: 24, rx: 3 }));
		var tRev = s('text', { 'class': 'd-muted', x: 130, y: 78, 'text-anchor': 'middle' }); tRev.textContent = 'review';
		bReview.appendChild(tRev);

		var bMerge = s('g', { id: 'badge-merge' });
		bMerge.appendChild(s('rect', { 'class': 'd-box', x: 200, y: 62, width: 100, height: 24, rx: 3 }));
		var tMrg = s('text', { 'class': 'd-muted', x: 250, y: 78, 'text-anchor': 'middle' }); tMrg.textContent = 'merge';
		bMerge.appendChild(tMrg);

		[aFork, lFork, aClone, lClone, aBranch, aPush, lPush, aPR, lPR, bReview, bMerge].forEach(function (el) {
			svg.appendChild(el);
		});

		var STEPS = [
			{
				title: 'Upstream repository',
				note: 'The original project repository is called the upstream repository, where the official codebase lives.',
				box: gUpstream,
				arrow: null
			},
			{
				title: 'Your fork',
				note: 'A fork is a personal copy of the repository hosted on your GitHub account, letting you make changes without affecting the original project.',
				box: gFork,
				arrow: aFork
			},
			{
				title: 'Your local clone',
				note: 'Cloning copies the files from your remote GitHub fork to your local computer so that you can edit files and run tests.',
				box: gLocal,
				arrow: aClone
			},
			{
				title: 'An edit branch',
				note: 'Rather than modifying the main branch directly, you create a dedicated branch for your edits to keep changes isolated.',
				box: bBranch,
				arrow: aBranch
			},
			{
				title: 'Commit changes',
				note: 'Make your edits and commit them to your local edit branch.',
				box: bCommit,
				arrow: aBranch
			},
			{
				title: 'Push to your fork',
				note: 'Push the branch with your commits from your local computer to your fork on GitHub.',
				box: gFork,
				arrow: aPush
			},
			{
				title: 'Open a pull request',
				note: 'Open a pull request from your branch on your fork to the upstream repository to propose your changes.',
				box: gUpstream,
				arrow: aPR
			},
			{
				title: 'Review',
				note: 'Maintainers and community members review open pull requests to evaluate proposed changes and suggest improvements.',
				box: bReview,
				arrow: aPR
			},
			{
				title: 'Merge',
				note: 'Once approved, maintainers merge the pull request into the upstream repository.',
				box: bMerge,
				arrow: null
			}
		];

		var curStep = 0;
		var stepCounter = h('span', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		function highlight(el, active, isArrow) {
			if (!el) return;
			if (isArrow) {
				if (active) {
					el.setAttribute('class', 'd-strong');
					el.setAttribute('style', 'stroke: var(--wp-gold-text); stroke-width: 3;');
					el.setAttribute('marker-end', 'url(#arrow-pr-gold)');
				} else {
					el.setAttribute('class', 'd-line');
					el.removeAttribute('style');
					el.setAttribute('marker-end', 'url(#arrow-pr)');
				}
			} else {
				el.classList.toggle('d-active', active);
			}
		}

		var prevBtn = button('◀ Back', function () { if (curStep > 0) { curStep--; render(); } });
		var nextBtn = button('Next ▶', function () { if (curStep < STEPS.length - 1) { curStep++; render(); } });
		var resetBtn = button('Reset', function () { curStep = 0; render(); });

		function render() {
			var sInfo = STEPS[curStep];
			[gUpstream, gFork, gLocal, bBranch, bCommit, bReview, bMerge].forEach(function (b) { highlight(b, false, false); });
			[aFork, aClone, aBranch, aPush, aPR].forEach(function (a) { highlight(a, false, true); });

			highlight(sInfo.box, true, false);
			if (sInfo.arrow) highlight(sInfo.arrow, true, true);

			stepCounter.textContent = 'Step ' + (curStep + 1) + ' of ' + STEPS.length + ': ' + sInfo.title;
			readout.textContent = sInfo.note;

			prevBtn.disabled = curStep === 0;
			nextBtn.disabled = curStep === STEPS.length - 1;
		}

		var btnRow = h('div', { 'class': 'widget-buttons' }, [prevBtn, nextBtn, resetBtn, stepCounter]);

		root.replaceChildren(frame('fork and pull request workflow', [
			h('p', { 'class': 'widget-note', text: 'Step through the fork, clone, branch, push, and pull request workflow using the controls below.' }),
			btnRow,
			svg,
			readout
		]));
		render();
	}

	/* ---------- Modbus TCP request explorer from lesson 8.3 ---------- */

	function initModbus(root) {
		var CODES = [
			{ code: '0x03', name: 'Read Holding Registers', fn: 'read_holding_registers', kind: 'read' },
			{ code: '0x06', name: 'Write Single Register', fn: 'write_register', kind: 'write_single' },
			{ code: '0x10', name: 'Write Multiple Registers', fn: 'write_registers', kind: 'write_multi' }
		];

		var curCode = CODES[0];
		var addrSlider = slider('Start / Register address', 'modbus-addr', 128, 255, 1, 128, '');
		var qtySlider = slider('Quantity of registers', 'modbus-qty', 1, 8, 1, 3, '');
		var valInput = h('input', { type: 'number', id: 'modbus-val', min: '0', max: '65535', value: '1', style: 'width: 6em; font: inherit; padding: 2px 4px;' });
		var valRow = h('div', { 'class': 'widget-control' }, [
			h('label', { 'for': 'modbus-val', text: 'Value to write (16-bit)' }),
			valInput
		]);

		// Wide screens: the three request fields in one row. Phones: stacked, so the text keeps its size.
		var narrowMb = isNarrowWidget(root);
		var svg = plotFrame(narrowMb ? 260 : 560, narrowMb ? 190 : 70, 'Modbus request fields');
		var codePre = h('pre', { 'class': 'article-code' });
		var codeEl = h('code');
		codePre.appendChild(codeEl);
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var FIELDS = narrowMb ? [[10, 10, 240], [10, 70, 240], [10, 130, 240]] : [[2, 10, 160], [172, 10, 160], [342, 10, 216]];
		function fieldBox(f) { return s('rect', { 'class': 'd-box', x: f[0], y: f[1], width: f[2], height: 50, rx: 4 }); }
		function fieldText(f, cls, dy) { return s('text', { 'class': cls, x: f[0] + f[2] / 2, y: f[1] + dy, 'text-anchor': 'middle' }); }
		var box1 = fieldBox(FIELDS[0]), t1Title = fieldText(FIELDS[0], 'd-title', 21), t1Sub = fieldText(FIELDS[0], 'd-muted', 39);
		var box2 = fieldBox(FIELDS[1]), t2Title = fieldText(FIELDS[1], 'd-title', 21), t2Sub = fieldText(FIELDS[1], 'd-muted', 39);
		var box3 = fieldBox(FIELDS[2]), t3Title = fieldText(FIELDS[2], 'd-title', 21), t3Sub = fieldText(FIELDS[2], 'd-muted', 39);

		[box1, t1Title, t1Sub, box2, t2Title, t2Sub, box3, t3Title, t3Sub].forEach(function (n) { svg.appendChild(n); });

		function update() {
			var addr = Number(addrSlider.input.value);
			var qty = Number(qtySlider.input.value);
			var val = Math.max(0, Math.min(65535, Number(valInput.value) || 0));
			addrSlider.out.textContent = addr;
			qtySlider.out.textContent = qty;

			qtySlider.row.style.display = (curCode.kind === 'read' || curCode.kind === 'write_multi') ? '' : 'none';
			valRow.style.display = (curCode.kind === 'write_single') ? '' : 'none';

			t1Title.textContent = 'Function code: ' + curCode.code;
			t1Sub.textContent = curCode.name;

			t2Title.textContent = (curCode.kind === 'write_single' ? 'Register: ' : 'Start address: ') + addr;
			t2Sub.textContent = 'General-purpose (0-based)';

			var multiVals = [250, 7, 12, 45, 99, 1, 0, 15].slice(0, qty);
			var valsStr = '[' + multiVals.join(', ') + ']';

			if (curCode.kind === 'read') {
				t3Title.textContent = 'Quantity: ' + qty + ' registers';
				t3Sub.textContent = 'Addresses ' + addr + ' to ' + (addr + qty - 1);
				codeEl.textContent = 'rr = client.' + curCode.fn + '(' + addr + ', count=' + qty + ')';
			} else if (curCode.kind === 'write_single') {
				t3Title.textContent = 'Register value: ' + val;
				t3Sub.textContent = '16-bit integer (0–65535)';
				codeEl.textContent = 'client.write_register(' + addr + ', ' + val + ')';
			} else {
				t3Title.textContent = 'Quantity: ' + qty + ' registers';
				t3Sub.textContent = 'Values: ' + valsStr;
				codeEl.textContent = 'client.write_registers(' + addr + ', ' + valsStr + ')';
			}

			var lastAddr = curCode.kind === 'write_single' ? addr : (addr + qty - 1);
			if (lastAddr > 255) {
				readout.textContent = 'Address ' + lastAddr + ' is outside the general-purpose range 128 to 255, so the server answers with exception code 2 (ILLEGAL DATA ADDRESS).';
			} else if (curCode.kind === 'read') {
				readout.textContent = 'Request: read ' + qty + ' register(s) starting at address ' + addr + ' (addresses ' + addr + ' to ' + lastAddr + ').';
			} else if (curCode.kind === 'write_single') {
				readout.textContent = 'Request: write value ' + val + ' into holding register ' + addr + '.';
			} else {
				readout.textContent = 'Request: write ' + qty + ' register(s) starting at address ' + addr + ' with values ' + valsStr + '.';
			}
		}

		var codeButtons = h('div', { 'class': 'widget-buttons', role: 'group', 'aria-label': 'Function code' });
		CODES.forEach(function (c) {
			var b = button(c.code + ' ' + c.name, function () {
				curCode = c;
				Array.prototype.forEach.call(codeButtons.children, function (btn) {
					btn.setAttribute('aria-pressed', String(btn === b));
				});
				if (c.kind === 'write_multi' && Number(qtySlider.input.value) < 2) {
					qtySlider.input.value = 2;
				}
				update();
			});
			b.setAttribute('aria-pressed', String(c === curCode));
			codeButtons.appendChild(b);
		});

		addrSlider.input.addEventListener('input', update);
		qtySlider.input.addEventListener('input', update);
		valInput.addEventListener('input', update);

		root.replaceChildren(frame('Modbus request explorer', [
			h('p', { 'class': 'widget-note', text: 'Select a function code from this lesson and set the address and quantity to inspect the request fields and matching pymodbus code from the lesson.' }),
			codeButtons,
			addrSlider.row,
			qtySlider.row,
			valRow,
			svg,
			codePre,
			readout
		]));
		update();
	}

	/* ---------- Trapezoidal and triangular velocity profiles from lesson 6.9 ---------- */

	function initTrapezoid(root) {
		var dSlider = slider('Distance (D)', 'trap-d', 0.01, 1.0, 0.01, 0.5, ' m');
		var vSlider = slider('Max velocity (v_max)', 'trap-vmax', 0.05, 0.5, 0.01, 0.25, ' m/s');
		var aSlider = slider('Max acceleration (a_max)', 'trap-amax', 0.1, 1.0, 0.05, 0.5, ' m/s²');

		var W = isNarrowWidget(root) ? 300 : 380, H = 200; // narrower on phones so labels stay readable
		var left = 45, right = W - 25, top = 25, bottom = 160;
		var yVmax = top + 15;

		var svg = plotFrame(W, H, 'Velocity against time profile');

		svg.appendChild(s('line', { 'class': 'plot-axis', x1: left, y1: bottom, x2: right + 10, y2: bottom }));
		svg.appendChild(s('line', { 'class': 'plot-axis', x1: left, y1: top - 5, x2: left, y2: bottom }));

		var yAxisLabel = s('text', { 'class': 'plot-label', x: left - 6, y: top, 'text-anchor': 'end' });
		yAxisLabel.textContent = 'v (m/s)';
		var xAxisLabel = s('text', { 'class': 'plot-label' });
		xAxisLabel.textContent = 't (s)';
		svg.appendChild(yAxisLabel);
		svg.appendChild(xAxisLabel);

		var vMaxLine = s('line', { 'class': 'plot-ref', x1: left, y1: yVmax, x2: right, y2: yVmax });
		var vMaxText = s('text', { 'class': 'plot-label', x: right, y: yVmax - 5, 'text-anchor': 'end' });
		svg.appendChild(vMaxLine);
		svg.appendChild(vMaxText);

		var areaPoly = s('polygon', { 'class': 'plot-band' });
		svg.appendChild(areaPoly);

		var vLine = s('polyline', { 'class': 'plot-line', fill: 'none' });
		svg.appendChild(vLine);

		var t0Label = s('text', { 'class': 'plot-label', x: left, y: bottom + 14, 'text-anchor': 'middle' });
		t0Label.textContent = '0';
		var taLabel = s('text', { 'class': 'plot-label', y: bottom + 14, 'text-anchor': 'middle' });
		var tcLabel = s('text', { 'class': 'plot-label', y: bottom + 14, 'text-anchor': 'middle' });
		var tEndLabel = s('text', { 'class': 'plot-label', x: right, y: bottom + 14, 'text-anchor': 'middle' });
		[t0Label, taLabel, tcLabel, tEndLabel].forEach(function (el) { svg.appendChild(el); });

		var zeroVLabel = s('text', { 'class': 'plot-label', x: left - 6, y: bottom + 4, 'text-anchor': 'end' });
		zeroVLabel.textContent = '0';
		var peakVLabel = s('text', { 'class': 'plot-label', x: left - 6, 'text-anchor': 'end' });
		[zeroVLabel, peakVLabel].forEach(function (el) { svg.appendChild(el); });

		var taLine = s('line', { 'class': 'plot-axis', stroke: 'var(--wp-border)', 'stroke-dasharray': '2 3' });
		var tcLine = s('line', { 'class': 'plot-axis', stroke: 'var(--wp-border)', 'stroke-dasharray': '2 3' });
		svg.appendChild(taLine);
		svg.appendChild(tcLine);

		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		function draw() {
			var D = Number(dSlider.input.value);
			var v_max = Number(vSlider.input.value);
			var a_max = Number(aSlider.input.value);

			dSlider.out.textContent = D.toFixed(2) + ' m';
			vSlider.out.textContent = v_max.toFixed(2) + ' m/s';
			aSlider.out.textContent = a_max.toFixed(2) + ' m/s²';

			var isTrapezoid = D >= (v_max * v_max) / a_max;
			var t_a, t_c, T, v_peak, area;

			if (isTrapezoid) {
				t_a = v_max / a_max;
				v_peak = v_max;
				t_c = (D - (v_max * v_max) / a_max) / v_max;
				T = 2 * t_a + t_c;
				area = v_max * (t_a + t_c);
			} else {
				t_a = Math.sqrt(D / a_max);
				v_peak = Math.sqrt(D * a_max);
				t_c = 0;
				T = 2 * t_a;
				area = 0.5 * T * v_peak;
			}

			function yMap(v) {
				return bottom - (v / v_max) * (bottom - yVmax);
			}
			function xMap(t) {
				return left + (t / T) * (right - left);
			}

			var xTa = xMap(t_a);
			var xTc = xMap(t_a + t_c);
			var yPeak = yMap(v_peak);

			var curvePts = [];
			var bandPts = [];

			if (isTrapezoid) {
				curvePts = [
					[left, bottom],
					[xTa, yVmax],
					[xTc, yVmax],
					[right, bottom]
				];
				bandPts = [
					[left, bottom],
					[xTa, yVmax],
					[xTc, yVmax],
					[right, bottom]
				];
				taLine.style.display = '';
				tcLine.style.display = '';
				taLine.setAttribute('x1', xTa); taLine.setAttribute('y1', yVmax);
				taLine.setAttribute('x2', xTa); taLine.setAttribute('y2', bottom);
				tcLine.setAttribute('x1', xTc); tcLine.setAttribute('y1', yVmax);
				tcLine.setAttribute('x2', xTc); tcLine.setAttribute('y2', bottom);

				taLabel.style.display = '';
				tcLabel.style.display = '';
				taLabel.setAttribute('x', xTa);
				taLabel.textContent = t_a.toFixed(2) + 's';
				tcLabel.setAttribute('x', xTc);
				tcLabel.textContent = (t_a + t_c).toFixed(2) + 's';
			} else {
				curvePts = [
					[left, bottom],
					[xTa, yPeak],
					[right, bottom]
				];
				bandPts = [
					[left, bottom],
					[xTa, yPeak],
					[right, bottom]
				];
				taLine.style.display = '';
				tcLine.style.display = 'none';
				taLine.setAttribute('x1', xTa); taLine.setAttribute('y1', yPeak);
				taLine.setAttribute('x2', xTa); taLine.setAttribute('y2', bottom);

				taLabel.style.display = '';
				tcLabel.style.display = 'none';
				taLabel.setAttribute('x', xTa);
				taLabel.textContent = t_a.toFixed(2) + 's';
			}

			vLine.setAttribute('points', pts(curvePts));
			areaPoly.setAttribute('points', pts(bandPts));

			vMaxText.textContent = 'v_max = ' + v_max.toFixed(2) + ' m/s';
			tEndLabel.textContent = 'T=' + T.toFixed(2) + 's';
			// Times close together: the inner ones move to a second row, and 't (s)' to where that row is free
			var taken = [], row1 = bottom + 14, row2 = bottom + 28;
			freePlace(t0Label, [[left, row1, 'middle']], taken);
			freePlace(tEndLabel, [[right, row1, 'middle']], taken);
			freePlace(taLabel, [[xTa, row1, 'middle'], [xTa, row2, 'middle']], taken);
			if (isTrapezoid) freePlace(tcLabel, [[xTc, row1, 'middle'], [xTc, row2, 'middle']], taken);
			freePlace(xAxisLabel, [[right + 10, bottom + 32, 'end'], [(left + right) / 2, bottom + 32, 'middle'], [left + 60, bottom + 32]], taken);

			if (!isTrapezoid) {
				peakVLabel.style.display = '';
				peakVLabel.setAttribute('y', yPeak + 4);
				peakVLabel.textContent = v_peak.toFixed(2);
			} else {
				peakVLabel.style.display = 'none';
			}

			var caseName = isTrapezoid ? 'trapezoidal' : 'triangular';
			readout.textContent = 'Profile: ' + caseName + ' · t_a = ' + t_a.toFixed(3) + ' s, t_c = ' + t_c.toFixed(3) +
				' s, T = ' + T.toFixed(3) + ' s · peak velocity = ' + v_peak.toFixed(3) +
				' m/s · area under curve = ' + area.toFixed(3) + ' m (D = ' + D.toFixed(3) + ' m).';
		}

		[dSlider, vSlider, aSlider].forEach(function (c) {
			c.input.addEventListener('input', draw);
		});

		var presetWorked = button('Worked example (0.5 m)', function () {
			dSlider.input.value = 0.5;
			vSlider.input.value = 0.25;
			aSlider.input.value = 0.5;
			draw();
		});
		var presetShort = button('Short move (0.05 m)', function () {
			dSlider.input.value = 0.05;
			vSlider.input.value = 0.25;
			aSlider.input.value = 0.5;
			draw();
		});

		var presets = h('div', { 'class': 'widget-buttons' }, [presetWorked, presetShort]);

		root.replaceChildren(frame('trapezoidal and triangular velocity profiles', [
			h('p', { 'class': 'widget-note', text: 'Adjust distance (D), speed limit (v_max), and acceleration (a_max). If D >= v_max² / a_max the profile reaches cruise speed (trapezoid); shorter moves must brake before reaching v_max (triangle).' }),
			dSlider.row,
			vSlider.row,
			aSlider.row,
			presets,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Network segmentation: zones, conduits, and the DMZ from lesson 8.6 ---------- */

	function initZones(root) {
		var W = 380, H = 455;
		var svg = plotFrame(W, H, 'Interactive network segmentation diagram showing zones, conduits and DMZ');

		var defs = s('defs', {});
		var mk1 = s('marker', { id: 'arrow-zone', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
		mk1.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', 'class': 'd-fill' }));
		var mk2 = s('marker', { id: 'arrow-zone-gold', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
		mk2.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'var(--wp-gold-text)' }));
		defs.appendChild(mk1); defs.appendChild(mk2);
		svg.appendChild(defs);

		var ITEMS = {
			'zone-corp': {
				label: 'Enterprise (corporate) network',
				note: 'The enterprise corporate network is on the far side of the DMZ, which sits between it and the industrial control network.'
			},
			'zone-dmz': {
				label: 'DMZ (Demilitarized Zone)',
				note: 'A demilitarized zone is a physical and logical subnet that acts as an intermediary so connected devices avoid direct exposure to untrusted networks.'
			},
			'zone-cell': {
				label: 'Cell Security Zone',
				note: 'The Cell Security Zone contains Level 2 area control, Level 1 controller LANs, and Level 0 field basic input/output devices such as sensors and actuators. A robot cell, with its PLC, robot controller and I/O, is one such zone.'
			},
			'dev-office': {
				label: 'Office application',
				note: 'If an enterprise accounting application requires production data, it connects only to a database or reporting server located inside the DMZ. It never touches a robot controller or safety PLC directly.'
			},
			'dev-remote': {
				label: 'Remote user',
				note: 'Remote access into industrial control systems should be routed through hardened intermediary authentication jump boxes in the DMZ using multifactor authentication.'
			},
			'dev-db': {
				label: 'Database / reporting server',
				note: 'Placing corporate-accessible components in a DMZ ensures that no direct communication paths are required from the corporate network to the control network.'
			},
			'dev-jump': {
				label: 'Jump box',
				note: 'A jump box is a computer in the DMZ that a remote user must log in to before reaching the cell.'
			},
			'dev-l2': {
				label: 'Level 2 area control',
				note: 'Level 2 area control is one of the tiers inside the Cell Security Zone.'
			},
			'dev-l1': {
				label: 'Level 1 controller LANs',
				note: 'Level 1 controller LANs are one of the tiers inside the Cell Security Zone.'
			},
			'dev-l0': {
				label: 'Level 0 field basic I/O (Sensors and actuators)',
				note: 'Level 0 holds field basic input/output devices such as sensors and actuators.'
			},
			'cond-push': {
				label: 'Conduit: Push production records',
				note: 'Secure DMZ communication models require control zones to push data to the DMZ: the cell sends its production records to a server in the DMZ.'
			},
			'cond-pull': {
				label: 'Conduit: Pull data from DMZ',
				note: 'Enterprise users pull data from DMZ application servers: an office application reads the records from that server, so nothing in the office ever connects to the robot.'
			},
			'cond-remote': {
				label: 'Conduit: Authenticated remote access',
				note: 'Remote access into industrial control systems should be routed through hardened intermediary authentication jump boxes in the DMZ using multifactor authentication.'
			},
			'cond-direct': {
				label: 'Direct path (not needed)',
				note: 'Placing corporate-accessible components in a DMZ ensures that no direct communication paths are required from the corporate network to the control network. The office only talks to the DMZ.'
			}
		};

		var selected = null;
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var itemEls = {};
		var lineEls = {};
		var zoneNames = {};

		function makeInteractive(g, id, label) {
			g.setAttribute('tabindex', '0');
			g.setAttribute('role', 'button');
			g.setAttribute('aria-label', label);
			g.style.cursor = 'pointer';
			g.addEventListener('click', function () { select(id); });
			g.addEventListener('keydown', function (e) {
				if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
					e.preventDefault();
					select(id);
				}
			});
			itemEls[id] = g;
			return g;
		}

		function select(id) {
			selected = (selected === id) ? null : id;
			update();
		}

		function update() {
			Object.keys(ITEMS).forEach(function (id) {
				var g = itemEls[id];
				var isSel = (selected === id);
				if (g) {
					g.classList.toggle('d-active', isSel);
					g.setAttribute('aria-pressed', isSel ? 'true' : 'false');
				}
				if (zoneNames[id]) zoneNames[id].classList.toggle('is-active', isSel); // its edge takes the gold of the zone
			});

			['cond-push', 'cond-pull', 'cond-remote', 'cond-direct'].forEach(function (cid) {
				var lines = lineEls[cid] || [];
				var isSel = (selected === cid);
				lines.forEach(function (ln) {
					if (cid === 'cond-direct') {
						if (isSel) {
							ln.setAttribute('class', 'd-strong');
							ln.setAttribute('style', 'stroke: #d33; stroke-width: 2.5; stroke-dasharray: 4 4;');
						} else {
							ln.setAttribute('class', 'd-line');
							ln.setAttribute('style', 'stroke: var(--wp-text-muted); stroke-dasharray: 4 4;');
						}
					} else {
						if (isSel) {
							ln.setAttribute('class', 'd-strong');
							ln.setAttribute('style', 'stroke: var(--wp-gold-text); stroke-width: 2.5;');
							ln.setAttribute('marker-end', 'url(#arrow-zone-gold)');
						} else {
							ln.setAttribute('class', 'd-line');
							ln.removeAttribute('style');
							ln.setAttribute('marker-end', 'url(#arrow-zone)');
						}
					}
				});
			});

			if (!selected) {
				readout.textContent = 'Click or select any zone, conduit, or device to inspect its role.';
			} else {
				readout.textContent = ITEMS[selected].note;
			}
		}

		// --- Layer 1: Zones ---
		var gCorp = s('g', {});
		var rCorp = s('rect', { 'class': 'd-box', x: 10, y: 8, width: 360, height: 66, rx: 6, fill: 'var(--wp-bg)' });
		var tCorp = s('text', { 'class': 'd-title', x: 20, y: 24, 'font-size': '12' });
		tCorp.textContent = 'Enterprise (Corporate) Network';
		gCorp.appendChild(rCorp);
		gCorp.appendChild(tCorp);
		makeInteractive(gCorp, 'zone-corp', ITEMS['zone-corp'].label);
		svg.appendChild(gCorp);

		var gDmz = s('g', {});
		var rDmz = s('rect', { 'class': 'd-box', x: 10, y: 122, width: 285, height: 74, rx: 6, fill: 'var(--wp-bg)' });
		var tDmz = s('text', { 'class': 'd-title d-halo d-halo-box', x: 20, y: 138 });
		tDmz.textContent = 'DMZ (Demilitarized Zone)';
		gDmz.appendChild(rDmz);
		makeInteractive(gDmz, 'zone-dmz', ITEMS['zone-dmz'].label);
		svg.appendChild(gDmz);

		var gCell = s('g', {});
		var rCell = s('rect', { 'class': 'd-box', x: 10, y: 246, width: 360, height: 196, rx: 6, fill: 'var(--wp-bg)' });
		var tCell = s('text', { 'class': 'd-title d-halo d-halo-box', x: 20, y: 262 });
		tCell.textContent = 'Cell Security Zone';
		gCell.appendChild(rCell);
		makeInteractive(gCell, 'zone-cell', ITEMS['zone-cell'].label);
		svg.appendChild(gCell);

		// --- Layer 2: Conduits ---
		var gCondDirect = s('g', {});
		var lineDirect = s('line', { 'class': 'd-line', x1: 335, y1: 74, x2: 335, y2: 246, 'stroke-dasharray': '4 4' });
		var hitDirect = s('line', { x1: 335, y1: 74, x2: 335, y2: 246, stroke: 'transparent', 'stroke-width': '16' });
		var badgeDirectRect = s('rect', { 'class': 'd-box', x: 300, y: 140, width: 72, height: 40, rx: 3 });
		var badgeDirectText = s('text', { 'class': 'd-muted', x: 336, y: 156, 'text-anchor': 'middle', 'font-weight': 'bold' });
		badgeDirectText.textContent = '✕ no direct path';
		gCondDirect.appendChild(lineDirect);
		gCondDirect.appendChild(hitDirect);
		gCondDirect.appendChild(badgeDirectRect);
		gCondDirect.appendChild(badgeDirectText);
		wrapSvgText(badgeDirectText, 64, 16);
		makeInteractive(gCondDirect, 'cond-direct', ITEMS['cond-direct'].label);
		svg.appendChild(gCondDirect);
		lineEls['cond-direct'] = [lineDirect];

		var gCondPull = s('g', {});
		var linePull = s('line', { 'class': 'd-line', x1: 88, y1: 148, x2: 88, y2: 73, 'marker-end': 'url(#arrow-zone)' });
		var hitPull = s('line', { x1: 88, y1: 148, x2: 88, y2: 73, stroke: 'transparent', 'stroke-width': '16' });
		var badgePullRect = s('rect', { 'class': 'd-box', x: 64, y: 94, width: 48, height: 20, rx: 3 });
		var badgePullText = s('text', { 'class': 'd-muted', x: 88, y: 108, 'text-anchor': 'middle', 'font-size': '10.5' });
		badgePullText.textContent = 'pull';
		gCondPull.appendChild(linePull);
		gCondPull.appendChild(hitPull);
		gCondPull.appendChild(badgePullRect);
		gCondPull.appendChild(badgePullText);
		makeInteractive(gCondPull, 'cond-pull', ITEMS['cond-pull'].label);
		svg.appendChild(gCondPull);
		lineEls['cond-pull'] = [linePull];

		var gCondPush = s('g', {});
		var linePush = s('line', { 'class': 'd-line', x1: 88, y1: 272, x2: 88, y2: 194, 'marker-end': 'url(#arrow-zone)' });
		var hitPush = s('line', { x1: 88, y1: 272, x2: 88, y2: 194, stroke: 'transparent', 'stroke-width': '16' });
		var badgePushRect = s('rect', { 'class': 'd-box', x: 64, y: 215, width: 48, height: 20, rx: 3 });
		var badgePushText = s('text', { 'class': 'd-muted', x: 88, y: 229, 'text-anchor': 'middle', 'font-size': '10.5' });
		badgePushText.textContent = 'push';
		gCondPush.appendChild(linePush);
		gCondPush.appendChild(hitPush);
		gCondPush.appendChild(badgePushRect);
		gCondPush.appendChild(badgePushText);
		makeInteractive(gCondPush, 'cond-push', ITEMS['cond-push'].label);
		svg.appendChild(gCondPush);
		lineEls['cond-push'] = [linePush];

		var gCondRemote = s('g', {});
		var lineRemote1 = s('line', { 'class': 'd-line', x1: 224, y1: 66, x2: 224, y2: 142, 'marker-end': 'url(#arrow-zone)' });
		var hitRemote1 = s('line', { x1: 224, y1: 66, x2: 224, y2: 142, stroke: 'transparent', 'stroke-width': '16' });
		var lineRemote2 = s('line', { 'class': 'd-line', x1: 224, y1: 188, x2: 224, y2: 266, 'marker-end': 'url(#arrow-zone)' });
		var hitRemote2 = s('line', { x1: 224, y1: 188, x2: 224, y2: 266, stroke: 'transparent', 'stroke-width': '16' });
		var badgeRemote1Rect = s('rect', { 'class': 'd-box', x: 195, y: 94, width: 58, height: 20, rx: 3 });
		var badgeRemote1Text = s('text', { 'class': 'd-muted', x: 224, y: 108, 'text-anchor': 'middle', 'font-size': '10' });
		badgeRemote1Text.textContent = 'MFA login';
		var badgeRemote2Rect = s('rect', { 'class': 'd-box', x: 180, y: 215, width: 88, height: 20, rx: 3 });
		var badgeRemote2Text = s('text', { 'class': 'd-muted', x: 224, y: 229, 'text-anchor': 'middle', 'font-size': '10' });
		badgeRemote2Text.textContent = 'remote access';
		gCondRemote.appendChild(lineRemote1);
		gCondRemote.appendChild(hitRemote1);
		gCondRemote.appendChild(lineRemote2);
		gCondRemote.appendChild(hitRemote2);
		gCondRemote.appendChild(badgeRemote1Rect);
		gCondRemote.appendChild(badgeRemote1Text);
		gCondRemote.appendChild(badgeRemote2Rect);
		gCondRemote.appendChild(badgeRemote2Text);
		makeInteractive(gCondRemote, 'cond-remote', ITEMS['cond-remote'].label);
		svg.appendChild(gCondRemote);
		lineEls['cond-remote'] = [lineRemote1, lineRemote2];

		// The names of the two zones that arrows cross: above the arrows; a click goes through to the zone
		zoneNames = { 'zone-dmz': tDmz, 'zone-cell': tCell };
		[tDmz, tCell].forEach(function (t) { t.style.pointerEvents = 'none'; svg.appendChild(t); });

		// --- Layer 3: Devices ---
		var gOffice = s('g', {});
		var rOffice = s('rect', { 'class': 'd-box', x: 18, y: 32, width: 140, height: 34, rx: 4 });
		var tOffice = s('text', { 'class': 'd-title', x: 88, y: 53, 'text-anchor': 'middle', style: 'font-size: 13px;' });
		tOffice.textContent = 'Office application';
		gOffice.appendChild(rOffice); gOffice.appendChild(tOffice);
		makeInteractive(gOffice, 'dev-office', ITEMS['dev-office'].label);
		svg.appendChild(gOffice);

		var gRemote = s('g', {});
		var rRemote = s('rect', { 'class': 'd-box', x: 168, y: 32, width: 112, height: 34, rx: 4 });
		var tRemote = s('text', { 'class': 'd-title', x: 224, y: 53, 'text-anchor': 'middle', style: 'font-size: 13px;' });
		tRemote.textContent = 'Remote user';
		gRemote.appendChild(rRemote); gRemote.appendChild(tRemote);
		makeInteractive(gRemote, 'dev-remote', ITEMS['dev-remote'].label);
		svg.appendChild(gRemote);

		var gDb = s('g', {});
		var rDb = s('rect', { 'class': 'd-box', x: 18, y: 148, width: 140, height: 40, rx: 4 });
		var tDb1 = s('text', { 'class': 'd-title', x: 88, y: 164, 'text-anchor': 'middle', style: 'font-size: 13px;' });
		tDb1.textContent = 'DB / reporting server';
		var tDb2 = s('text', { 'class': 'd-muted', x: 88, y: 179, 'text-anchor': 'middle', 'font-size': '10' });
		tDb2.textContent = 'production records';
		gDb.appendChild(rDb); gDb.appendChild(tDb1); gDb.appendChild(tDb2);
		makeInteractive(gDb, 'dev-db', ITEMS['dev-db'].label);
		svg.appendChild(gDb);

		var gJump = s('g', {});
		var rJump = s('rect', { 'class': 'd-box', x: 168, y: 148, width: 112, height: 40, rx: 4 });
		var tJump1 = s('text', { 'class': 'd-title', x: 224, y: 164, 'text-anchor': 'middle', style: 'font-size: 13px;' });
		tJump1.textContent = 'Jump box';
		var tJump2 = s('text', { 'class': 'd-muted', x: 224, y: 179, 'text-anchor': 'middle', 'font-size': '10' });
		tJump2.textContent = 'MFA authentication';
		gJump.appendChild(rJump); gJump.appendChild(tJump1); gJump.appendChild(tJump2);
		makeInteractive(gJump, 'dev-jump', ITEMS['dev-jump'].label);
		svg.appendChild(gJump);

		var gL2 = s('g', {});
		var rL2 = s('rect', { 'class': 'd-box', x: 18, y: 272, width: 344, height: 46, rx: 4 });
		var tL2a = s('text', { 'class': 'd-title', x: 30, y: 300, 'font-size': '12' });
		tL2a.textContent = 'Level 2: Area control';
		var tL2b = s('text', { 'class': 'd-muted', x: 30, y: 308, 'font-size': '10.5' });
		tL2b.textContent = '';
		gL2.appendChild(rL2); gL2.appendChild(tL2a); gL2.appendChild(tL2b);
		makeInteractive(gL2, 'dev-l2', ITEMS['dev-l2'].label);
		svg.appendChild(gL2);

		var gL1 = s('g', {});
		var rL1 = s('rect', { 'class': 'd-box', x: 18, y: 328, width: 344, height: 46, rx: 4 });
		var tL1a = s('text', { 'class': 'd-title', x: 30, y: 356, 'font-size': '12' });
		tL1a.textContent = 'Level 1: Controller LANs';
		var tL1b = s('text', { 'class': 'd-muted', x: 30, y: 364, 'font-size': '10.5' });
		tL1b.textContent = '';
		gL1.appendChild(rL1); gL1.appendChild(tL1a); gL1.appendChild(tL1b);
		makeInteractive(gL1, 'dev-l1', ITEMS['dev-l1'].label);
		svg.appendChild(gL1);

		var gL0 = s('g', {});
		var rL0 = s('rect', { 'class': 'd-box', x: 18, y: 384, width: 344, height: 46, rx: 4 });
		var tL0a = s('text', { 'class': 'd-title', x: 30, y: 403, 'font-size': '12' });
		tL0a.textContent = 'Level 0: Field basic I/O';
		var tL0b = s('text', { 'class': 'd-muted', x: 30, y: 420, 'font-size': '10.5' });
		tL0b.textContent = 'Sensors and actuators';
		gL0.appendChild(rL0); gL0.appendChild(tL0a); gL0.appendChild(tL0b);
		makeInteractive(gL0, 'dev-l0', ITEMS['dev-l0'].label);
		svg.appendChild(gL0);

		var clearBtn = button('Clear selection', function () {
			selected = null;
			update();
		});

		var wrap = h('figure', { 'class': 'lesson-diagram', style: 'margin: 8px 0; padding: 0; border: 0;' }, [svg]);

		root.replaceChildren(frame('network segmentation: zones, conduits, and the DMZ', [
			h('p', { 'class': 'widget-note', text: 'A robot cell, with its PLC, robot controller and I/O, is one Cell Security Zone. Click or focus (Enter or Space) any zone, conduit or device to read what the lesson says about it.' }),
			wrap,
			h('div', { 'class': 'widget-buttons' }, [clearBtn]),
			readout
		]));

		update();
	}

	/* ---------- QoS compatibility calculator from lesson 4.2 ---------- */

	function initQos(root) {
		var pubRel = 'Reliable';
		var pubDur = 'Volatile';
		var subRel = 'Reliable';
		var subDur = 'Volatile';

		var W = 380, H = 120;
		var svg = plotFrame(W, H, 'ROS 2 QoS compatibility diagram between publisher and subscription');

		var defs = s('defs', {});
		var mk = s('marker', { id: 'arrow-qos', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
		mk.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', 'class': 'd-fill' }));
		defs.appendChild(mk);
		svg.appendChild(defs);

		// Publisher box (left)
		var gPub = s('g', {});
		var rPub = s('rect', { 'class': 'd-box', x: 6, y: 15, width: 126, height: 90, rx: 6 });
		var tPubTitle = s('text', { 'class': 'd-title', x: 69, y: 36, 'text-anchor': 'middle' });
		tPubTitle.textContent = 'Publisher';
		var tPubSub = s('text', { 'class': 'd-muted', x: 69, y: 52, 'text-anchor': 'middle' });
		tPubSub.textContent = 'offers QoS';
		var tPubRel = s('text', { 'class': 'd-muted', x: 69, y: 72, 'text-anchor': 'middle' });
		var tPubDur = s('text', { 'class': 'd-muted', x: 69, y: 88, 'text-anchor': 'middle' });
		[rPub, tPubTitle, tPubSub, tPubRel, tPubDur].forEach(function (el) { gPub.appendChild(el); });
		svg.appendChild(gPub);

		// Subscription box (right)
		var gSub = s('g', {});
		var rSub = s('rect', { 'class': 'd-box', x: 248, y: 15, width: 126, height: 90, rx: 6 });
		var tSubTitle = s('text', { 'class': 'd-title', x: 311, y: 36, 'text-anchor': 'middle' });
		tSubTitle.textContent = 'Subscription';
		var tSubSub = s('text', { 'class': 'd-muted', x: 311, y: 52, 'text-anchor': 'middle' });
		tSubSub.textContent = 'requests QoS';
		var tSubRel = s('text', { 'class': 'd-muted', x: 311, y: 72, 'text-anchor': 'middle' });
		var tSubDur = s('text', { 'class': 'd-muted', x: 311, y: 88, 'text-anchor': 'middle' });
		[rSub, tSubTitle, tSubSub, tSubRel, tSubDur].forEach(function (el) { gSub.appendChild(el); });
		svg.appendChild(gSub);

		// Connection link (center)
		var connLine = s('line', { x1: 134, y1: 65, x2: 244, y2: 65 });
		var connCross1 = s('line', { x1: 184, y1: 58, x2: 196, y2: 72, stroke: '#d33', 'stroke-width': '2.5' });
		var connCross2 = s('line', { x1: 184, y1: 72, x2: 196, y2: 58, stroke: '#d33', 'stroke-width': '2.5' });
		var connLabel = s('text', { 'class': 'd-title', x: 190, y: 46, 'text-anchor': 'middle', style: 'font-size: 13px;' });
		var connSub = s('text', { 'class': 'd-muted', x: 190, y: 86, 'text-anchor': 'middle', 'font-size': '10' });
		[connLine, connCross1, connCross2, connLabel, connSub].forEach(function (el) { svg.appendChild(el); });

		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		// Toggle buttons
		var btnPubRelReliable = button('Reliable', function () { pubRel = 'Reliable'; update(); });
		var btnPubRelBestEffort = button('Best Effort', function () { pubRel = 'Best Effort'; update(); });

		var btnPubDurTL = button('Transient Local', function () { pubDur = 'Transient Local'; update(); });
		var btnPubDurVol = button('Volatile', function () { pubDur = 'Volatile'; update(); });

		var btnSubRelReliable = button('Reliable', function () { subRel = 'Reliable'; update(); });
		var btnSubRelBestEffort = button('Best Effort', function () { subRel = 'Best Effort'; update(); });

		var btnSubDurTL = button('Transient Local', function () { subDur = 'Transient Local'; update(); });
		var btnSubDurVol = button('Volatile', function () { subDur = 'Volatile'; update(); });

		function makeRow(label, btn1, btn2) {
			return h('div', { 'class': 'widget-buttons', role: 'group', 'aria-label': label }, [
				h('span', { style: 'display: inline-block; min-width: 170px; font-size: 13px; font-weight: 600; line-height: 28px;', text: label + ': ' }),
				btn1, btn2
			]);
		}

		var rowPubRel = makeRow('Offered Reliability', btnPubRelReliable, btnPubRelBestEffort);
		var rowPubDur = makeRow('Offered Durability', btnPubDurTL, btnPubDurVol);
		var rowSubRel = makeRow('Requested Reliability', btnSubRelReliable, btnSubRelBestEffort);
		var rowSubDur = makeRow('Requested Durability', btnSubDurTL, btnSubDurVol);

		var resetBtn = button('Reset to defaults', function () {
			pubRel = 'Reliable';
			pubDur = 'Volatile';
			subRel = 'Reliable';
			subDur = 'Volatile';
			update();
		});

		function update() {
			btnPubRelReliable.setAttribute('aria-pressed', String(pubRel === 'Reliable'));
			btnPubRelBestEffort.setAttribute('aria-pressed', String(pubRel === 'Best Effort'));
			btnPubDurTL.setAttribute('aria-pressed', String(pubDur === 'Transient Local'));
			btnPubDurVol.setAttribute('aria-pressed', String(pubDur === 'Volatile'));

			btnSubRelReliable.setAttribute('aria-pressed', String(subRel === 'Reliable'));
			btnSubRelBestEffort.setAttribute('aria-pressed', String(subRel === 'Best Effort'));
			btnSubDurTL.setAttribute('aria-pressed', String(subDur === 'Transient Local'));
			btnSubDurVol.setAttribute('aria-pressed', String(subDur === 'Volatile'));

			var relCompat = !(pubRel === 'Best Effort' && subRel === 'Reliable');
			var durCompat = !(pubDur === 'Volatile' && subDur === 'Transient Local');
			var isConnected = relCompat && durCompat;

			tPubRel.textContent = 'Rel: ' + pubRel;
			tPubDur.textContent = 'Dur: ' + pubDur;
			tSubRel.textContent = 'Rel: ' + subRel;
			tSubDur.textContent = 'Dur: ' + subDur;

			if (isConnected) {
				connLine.setAttribute('class', 'd-strong');
				connLine.setAttribute('marker-end', 'url(#arrow-qos)');
				connLine.removeAttribute('stroke-dasharray');
				connCross1.setAttribute('display', 'none');
				connCross2.setAttribute('display', 'none');
				connLabel.textContent = 'Connected';
				connLabel.setAttribute('class', 'd-title');
				connLabel.removeAttribute('fill');
				connSub.textContent = '';
			} else {
				connLine.setAttribute('class', 'd-line');
				connLine.removeAttribute('marker-end');
				connLine.setAttribute('stroke-dasharray', '4 3');
				connCross1.removeAttribute('display');
				connCross2.removeAttribute('display');
				connLabel.textContent = 'No connection';
				connLabel.setAttribute('fill', '#d33');
				connSub.textContent = '(incompatible)';
			}

			if (isConnected) {
				var explanation = '';
				if (pubRel === 'Reliable' && subRel === 'Reliable') {
					explanation = 'Both endpoints agree on delivery acknowledgments.';
				} else if (pubRel === 'Reliable' && subRel === 'Best Effort') {
					explanation = 'Publisher offers higher quality than requested; subscriber receives data.';
				} else if (pubRel === 'Best Effort' && subRel === 'Best Effort') {
					explanation = 'Both endpoints accept that some samples may be lost.';
				}
				readout.textContent = 'Connected. ' + explanation;
			} else if (!relCompat && !durCompat) {
				readout.textContent = 'No connection (incompatible QoS): Reliability and Durability incompatible. Reliability: Subscriber demands delivery guarantees that the publisher cannot provide. No connection is made. Durability: Subscriber asks for old (latched) samples, but the publisher keeps none. No communication.';
			} else if (!relCompat) {
				readout.textContent = 'No connection (incompatible QoS): Reliability incompatible. Subscriber demands delivery guarantees that the publisher cannot provide. No connection is made.';
			} else {
				readout.textContent = 'No connection (incompatible QoS): Durability incompatible. Subscriber asks for old (latched) samples, but the publisher keeps none. No communication.';
			}
		}

		var wrap = h('figure', { 'class': 'lesson-diagram', style: 'margin: 8px 0; padding: 0; border: 0;' }, [svg]);

		root.replaceChildren(frame('QoS compatibility rule (Offered vs Requested)', [
			h('p', { 'class': 'widget-note', text: 'Choose the publisher offered policies and subscriber requested policies to check compatibility. Offered quality must meet or exceed requested quality (Offered QoS \u2265 Requested QoS).' }),
			h('p', { 'class': 'widget-note', style: 'font-weight: 700; margin: 8px 0 2px;', text: 'Publisher (Offered QoS):' }),
			rowPubRel,
			rowPubDur,
			h('p', { 'class': 'widget-note', style: 'font-weight: 700; margin: 12px 0 2px;', text: 'Subscription (Requested QoS):' }),
			rowSubRel,
			rowSubDur,
			wrap,
			h('div', { 'class': 'widget-buttons' }, [resetBtn]),
			readout
		]));

		update();
	}

	/* ---------- Pretend Dashboard Server console from lesson 9.6 ---------- */

	function initDashboard(root) {
		var CMDS = [
			{ cmd: 'robotmode', reply: 'Robotmode: followed by the state, which can be NO_CONTROLLER, DISCONNECTED, CONFIRM_SAFETY, BOOTING, POWER_OFF, POWER_ON, IDLE, BACKDRIVE, or RUNNING.' },
			{ cmd: 'safetystatus', reply: 'Safetystatus: followed by the safety state, which can be NORMAL, REDUCED, PROTECTIVE_STOP, RECOVERY, SAFEGUARD_STOP, SYSTEM_EMERGENCY_STOP, ROBOT_EMERGENCY_STOP, VIOLATION, or FAULT.' },
			{ cmd: 'programState', reply: 'STOPPED if no program is running, PLAYING if a program is running, or PAUSED if paused.' },
			{ cmd: 'running', reply: 'Program running: true or Program running: false' },
			{ cmd: 'power on', reply: null },
			{ cmd: 'brake release', reply: 'Brake releasing' }
		];
		var powered = false;
		var cur = null;

		var codeEl = h('code', { text: 'Choose a command.' });
		var codePre = h('pre', { 'class': 'article-code' }, [codeEl]);
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite', text: 'Choose a command to see the reply listed in this lesson.' });

		function show(c) {
			cur = c;
			codeEl.textContent = c.cmd + '\\n';
			if (c.cmd === 'power on') {
				powered = true;
				readout.textContent = 'The lesson does not list a reply for power on. It says this command must be sent before brake release to avoid an error message.';
			} else if (c.cmd === 'brake release' && !powered) {
				readout.textContent = 'The lesson says power on must be sent before brake release to avoid an error message, but it does not give the error text. Send power on first.';
			} else {
				readout.textContent = 'Reply: ' + c.reply;
			}
		}

		var group = h('div', { 'class': 'widget-buttons', role: 'group', 'aria-label': 'Dashboard Server command' });
		CMDS.forEach(function (c) {
			var b = button(c.cmd, function () {
				Array.prototype.forEach.call(group.children, function (btn) {
					btn.setAttribute('aria-pressed', String(btn === b));
				});
				show(c);
			});
			b.setAttribute('aria-pressed', 'false');
			group.appendChild(b);
		});

		root.replaceChildren(frame('Dashboard Server console', [
			h('p', { 'class': 'widget-note', text: 'Pretend server showing the replies listed in this lesson. Each command is sent ending with a newline character, written \\n in Python.' }),
			group,
			codePre,
			readout
		]));
	}

	/* ---------- AGV vs AMR (lesson 1.3) ---------- */

	function initAgvVsAmr(root) {
		var hasObstacle = false;
		var agvPassedObstacle = false;
		var running = false;
		var progress = 0;
		var animId = null;

		var W = 380, H = 202;
		var svg = plotFrame(W, H, 'Comparison of AGV fixed-path navigation and AMR dynamic rerouting');

		var midLine = s('line', { 'class': 'd-line', x1: 20, y1: 95, x2: 360, y2: 95, 'stroke-dasharray': '2 2' });
		svg.appendChild(midLine);

		var tAgvTitle = s('text', { 'class': 'd-title', x: 24, y: 30 });
		tAgvTitle.textContent = 'AGV (Fixed guide path)';
		var agvTrack = s('line', { 'class': 'd-line', x1: 30, y1: 60, x2: 350, y2: 60, 'stroke-dasharray': '5 4' });
		var agvTrackLabel = s('text', { 'class': 'd-muted', x: 30, y: 85 });
		agvTrackLabel.textContent = 'floor marker / guide path';
		svg.appendChild(tAgvTitle);
		svg.appendChild(agvTrack);
		svg.appendChild(agvTrackLabel);

		var tAmrTitle = s('text', { 'class': 'd-title', x: 24, y: 120 });
		tAmrTitle.textContent = 'AMR (Maps surroundings & plans route)';
		var amrPath = s('path', { 'class': 'd-line', fill: 'none', 'stroke-dasharray': '3 3' });
		var amrFloorLabel = s('text', { 'class': 'd-muted', x: 30, y: 190 });
		amrFloorLabel.textContent = 'no physical markers required';
		svg.appendChild(tAmrTitle);
		svg.appendChild(amrPath);
		svg.appendChild(amrFloorLabel);

		var agvObs = s('rect', { 'class': 'd-box', x: 180, y: 51, width: 18, height: 18, rx: 2 });
		var amrObs = s('rect', { 'class': 'd-box', x: 180, y: 153, width: 18, height: 18, rx: 2 });
		var agvObsText = s('text', { 'class': 'd-muted', x: 189, y: 46, 'text-anchor': 'middle' });
		agvObsText.textContent = 'Obstacle';
		var amrObsText = s('text', { 'class': 'd-muted', x: 204, y: 184 }); // below, because the detour passes above
		amrObsText.textContent = 'Obstacle';
		[agvObs, amrObs, agvObsText, amrObsText].forEach(function (el) { svg.appendChild(el); });

		var gAgv = s('g', {});
		var rAgv = s('rect', { 'class': 'd-box-gold', x: -18, y: -10, width: 36, height: 20, rx: 3 });
		var tAgvV = s('text', { 'class': 'd-muted', x: 0, y: 4, 'text-anchor': 'middle', 'font-size': '10px' });
		tAgvV.textContent = 'AGV';
		gAgv.appendChild(rAgv);
		gAgv.appendChild(tAgvV);
		svg.appendChild(gAgv);

		var gAmr = s('g', {});
		var rAmr = s('rect', { 'class': 'd-box', x: -18, y: -10, width: 36, height: 20, rx: 3 });
		var tAmrV = s('text', { 'class': 'd-muted', x: 0, y: 4, 'text-anchor': 'middle', 'font-size': '10px' });
		tAmrV.textContent = 'AMR';
		gAmr.appendChild(rAmr);
		gAmr.appendChild(tAmrV);
		svg.appendChild(gAmr);

		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		function updatePositions() {
			agvObs.style.display = hasObstacle ? '' : 'none';
			amrObs.style.display = hasObstacle ? '' : 'none';
			agvObsText.style.display = hasObstacle ? '' : 'none';
			amrObsText.style.display = hasObstacle ? '' : 'none';

			var startX = 50, endX = 330;
			var x = startX + progress * (endX - startX);

			var agvX = x;
			var agvStopped = false;
			if (hasObstacle && !agvPassedObstacle && agvX >= 155) {
				agvX = 155;
				agvStopped = true;
			}
			gAgv.setAttribute('transform', 'translate(' + agvX + ', 60)');

			var amrX = x;
			var amrY = 162;
			if (hasObstacle) {
				if (amrX > 115 && amrX < 265) {
					var frac = (amrX - 115) / (265 - 115);
					amrY = 162 - 2 * frac * (1 - frac) * 44; // the curve below, at this x
				}
				amrPath.setAttribute('d', 'M50,162 L115,162 Q190,118 265,162 L330,162');
			} else {
				amrPath.setAttribute('d', 'M50,162 L330,162');
			}
			gAmr.setAttribute('transform', 'translate(' + amrX + ', ' + amrY + ')');

			if (hasObstacle) {
				if (agvStopped) {
					readout.textContent = 'When an obstacle blocks the path: the AGV stops and waits at the floor marker; the AMR detects the blockage, plans a route around it, and continues to its destination.';
				} else {
					readout.textContent = 'Encountering obstacle: AGV proceeds along floor marker toward obstacle; AMR computes alternate route around it.';
				}
			} else {
				readout.textContent = 'Path clear: AGV follows predefined floor guide path; AMR follows its planned trajectory.';
			}
		}

		function step() {
			if (!running) return;
			progress += 0.008;
			if (progress > 1) {
				progress = 1;
				running = false;
				btnRun.setAttribute('aria-pressed', 'false');
				btnRun.textContent = 'Reset';
			}
			updatePositions();
			if (running && !reduceMotion) {
				animId = requestAnimationFrame(step);
			}
		}

		var btnObstacle = button('Place obstacle', function () {
			hasObstacle = !hasObstacle;
			agvPassedObstacle = hasObstacle && (50 + progress * (330 - 50) > 155);
			btnObstacle.textContent = hasObstacle ? 'Clear obstacle' : 'Place obstacle';
			btnObstacle.setAttribute('aria-pressed', String(hasObstacle));
			updatePositions();
		});
		btnObstacle.setAttribute('aria-pressed', 'false');

		var btnRun = button('Run', function () {
			if (reduceMotion) {
				progress = (progress >= 1) ? 0 : 1;
				agvPassedObstacle = false;
				updatePositions();
				return;
			}
			if (progress >= 1) {
				progress = 0;
				agvPassedObstacle = false;
			}
			running = !running;
			btnRun.setAttribute('aria-pressed', String(running));
			btnRun.textContent = running ? 'Pause' : 'Run';
			if (running) step();
		});

		var btnReset = button('Reset', function () {
			running = false;
			if (animId) cancelAnimationFrame(animId);
			progress = 0;
			agvPassedObstacle = false;
			btnRun.setAttribute('aria-pressed', 'false');
			btnRun.textContent = 'Run';
			updatePositions();
		});

		var controls = h('div', { 'class': 'widget-buttons' }, [btnObstacle, btnRun, btnReset]);

		root.replaceChildren(frame('AGV vs AMR: responding to an obstacle', [
			h('p', { 'class': 'widget-note', text: 'When something blocks its way, an AGV stops and waits on its fixed marker, while an AMR plans a route around it.' }),
			controls,
			svg,
			readout
		]));

		updatePositions();
	}

	/* ---------- Cycle time with two-station positioner (lesson 1.7) ---------- */

	function initCycleTimePositioner(root) {
		var sWeld = slider('Welding process time', 'ct-weld', 10, 180, 5, 90, ' s');
		var sLoad = slider('Operator unload/load time', 'ct-load', 10, 180, 5, 60, ' s');
		var sIndex = slider('Positioner index time', 'ct-index', 0, 10, 0.5, 2, ' s');

		var W = 380, H = 150;
		var svg = plotFrame(W, H, 'Cycle time comparison between single station and two-station positioner');

		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btnWorked = button('Worked example (90s / 60s / 2s)', function () {
			sWeld.input.value = 90;
			sLoad.input.value = 60;
			sIndex.input.value = 2;
			draw();
		});
		var btnOpBottleneck = button('Operator bottleneck (45s weld / 90s load)', function () {
			sWeld.input.value = 45;
			sLoad.input.value = 90;
			sIndex.input.value = 2;
			draw();
		});
		var btnEqual = button('Equal times (60s weld / 60s load)', function () {
			sWeld.input.value = 60;
			sLoad.input.value = 60;
			sIndex.input.value = 2;
			draw();
		});

		var buttons = h('div', { 'class': 'widget-buttons' }, [btnWorked, btnOpBottleneck, btnEqual]);

		/* A label goes inside its bar (from x, w wide, top y). If it does not fit: to the right of the last bar of a row, or below. */
		function barLabel(str, x, w, y, isLast) {
			var t = s('text', { 'class': 'd-muted', y: y + 16 }), tw;
			t.textContent = str;
			svg.appendChild(t);
			tw = svgTextWidth(t);
			if (tw + 8 <= w) { t.setAttribute('x', x + w / 2); t.setAttribute('text-anchor', 'middle'); }
			else if (isLast && x + w + 5 + tw <= W - 2) t.setAttribute('x', x + w + 5);
			else {
				t.setAttribute('y', y + 38);
				t.setAttribute('x', isLast ? x + w : x);
				t.setAttribute('text-anchor', isLast ? 'end' : 'start');
			}
		}

		function draw() {
			var Tweld = Number(sWeld.input.value);
			var Tload = Number(sLoad.input.value);
			var Tindex = Number(sIndex.input.value);

			sWeld.out.textContent = Tweld + ' s';
			sLoad.out.textContent = Tload + ' s';
			sIndex.out.textContent = Tindex + ' s';

			var T1 = Tweld + Tload;
			var T2 = Math.max(Tweld, Tload) + Tindex;

			var busy1 = (Tweld / T1) * 100;
			var busy2 = (Tweld / T2) * 100;
			var outputGain = ((T1 / T2) - 1) * 100;

			var bottleneck = '';
			if (Tweld > Tload) bottleneck = 'process (welding)';
			else if (Tload > Tweld) bottleneck = "operator's loading";
			else bottleneck = 'tied (welding and loading)';

			var maxT = Math.max(T1, 150);
			var leftX = 24, plotW = 330;

			svg.replaceChildren();

			var tLabel1 = s('text', { 'class': 'd-title', x: leftX, y: 22 });
			tLabel1.textContent = 'One station: ' + T1.toFixed(0) + ' s cycle';
			svg.appendChild(tLabel1);

			var w1Weld = (Tweld / maxT) * plotW;
			var w1Load = (Tload / maxT) * plotW;

			var r1Weld = s('rect', { 'class': 'd-box-gold', x: leftX, y: 30, width: w1Weld, height: 24, rx: 2 });

			var r1Load = s('rect', { 'class': 'd-box', x: leftX + w1Weld, y: 30, width: w1Load, height: 24, rx: 2 });

			svg.appendChild(r1Weld);
			svg.appendChild(r1Load);
			barLabel('Weld ' + Tweld + 's', leftX, w1Weld, 30, false);
			barLabel('Wait/Load ' + Tload + 's', leftX + w1Weld, w1Load, 30, true);

			var tLabel2 = s('text', { 'class': 'd-title', x: leftX, y: 90 });
			tLabel2.textContent = 'Two stations: ' + T2.toFixed(1) + ' s cycle (overlapped)';
			svg.appendChild(tLabel2);

			var overlapMax = Math.max(Tweld, Tload);
			var w2Overlap = (overlapMax / maxT) * plotW;
			var w2Index = Math.max(3, (Tindex / maxT) * plotW);

			var r2Overlap = s('rect', { 'class': 'd-box-gold', x: leftX, y: 98, width: w2Overlap, height: 24, rx: 2 });

			var r2Index = s('rect', { 'class': 'd-box', x: leftX + w2Overlap, y: 98, width: w2Index, height: 24, rx: 2 });

			svg.appendChild(r2Overlap);
			svg.appendChild(r2Index);
			barLabel('Overlap max(' + Tweld + ', ' + Tload + ')', leftX, w2Overlap, 98, false);
			barLabel('Index ' + Tindex + 's', leftX + w2Overlap, w2Index, 98, true);

			readout.textContent = 'One station: ' + Tweld + ' + ' + Tload + ' = ' + T1.toFixed(0) + ' s (robot busy ' +
				busy1.toFixed(0) + '%). Two stations: max(' + Tweld + ', ' + Tload + ') + ' + Tindex + ' = ' +
				T2.toFixed(1) + ' s (robot busy ' + Tweld + '/' + T2.toFixed(1) + ' s = ' + busy2.toFixed(0) +
				'%). Output rises by ' + outputGain.toFixed(0) + '%. Bottleneck: ' + bottleneck + '.';
		}

		[sWeld, sLoad, sIndex].forEach(function (ctrl) {
			ctrl.input.addEventListener('input', draw);
		});

		root.replaceChildren(frame('cycle time and two-station positioner', [
			h('p', { 'class': 'widget-note', text: 'Designers shorten cycle time by overlapping work so the operator loads one station while the robot works on the other.' }),
			sWeld.row,
			sLoad.row,
			sIndex.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Vacuum cup sizing (lesson 2.5) ---------- */

	function initVacuumCupSizing(root) {
		var sMass = slider('Part mass (m)', 'vc-mass', 0.5, 10, 0.5, 2, ' kg');
		var sAccel = slider('Upward acceleration (a)', 'vc-accel', 0, 15, 0.5, 5, ' m/s²');
		var sSafety = slider('Safety factor (S)', 'vc-safety', 1, 4, 0.5, 1.5, '');
		var sPressure = slider('Pressure difference (ΔP)', 'vc-press', 20, 90, 5, 60, ' kPa');
		var sCups = slider('Number of cups (n)', 'vc-cups', 1, 6, 1, 2, '');

		var W = 380, H = 140;
		var svg = plotFrame(W, H, 'Diagram of vacuum gripper suction cups holding a workpiece');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btnWorked = button('Worked example (2 kg, a=5, S=1.5, 60 kPa, 2 cups)', function () {
			sMass.input.value = 2;
			sAccel.input.value = 5;
			sSafety.input.value = 1.5;
			sPressure.input.value = 60;
			sCups.input.value = 2;
			draw();
		});

		var btnSmooth = button('Smooth part (S=1.5)', function () {
			sSafety.input.value = 1.5;
			draw();
		});
		var btnPorous = button('Porous / oily part (S=2.0)', function () {
			sSafety.input.value = 2.0;
			draw();
		});
		var btnFast = button('Fast moves (S=2.5)', function () {
			sSafety.input.value = 2.5;
			draw();
		});

		var buttons = h('div', { 'class': 'widget-buttons' }, [btnWorked, btnSmooth, btnPorous, btnFast]);

		function draw() {
			var m = Number(sMass.input.value);
			var a = Number(sAccel.input.value);
			var S = Number(sSafety.input.value);
			var dP_kPa = Number(sPressure.input.value);
			var n = Number(sCups.input.value);

			sMass.out.textContent = m + ' kg';
			sAccel.out.textContent = a + ' m/s²';
			sSafety.out.textContent = S.toFixed(1);
			sPressure.out.textContent = dP_kPa + ' kPa';
			sCups.out.textContent = String(n);

			var g = 9.81;
			var Fh = m * (g + a) * S;
			var dP_Pa = dP_kPa * 1000;
			var Atot_m2 = Fh / dP_Pa;
			var Atot_mm2 = Atot_m2 * 1e6;
			var Acup_mm2 = Atot_mm2 / n;
			var D_mm = 2 * Math.sqrt(Acup_mm2 / Math.PI);

			svg.replaceChildren();

			var barY = 30;
			var bar = s('rect', { 'class': 'd-box', x: 50, y: barY, width: 280, height: 12, rx: 2 });
			svg.appendChild(bar);

			var cupSpacing = 240 / (n + 1);
			var drawRadius = Math.max(6, Math.min(22, D_mm * 0.7));
			for (var i = 1; i <= n; i++) {
				var cx = 70 + i * cupSpacing;
				var stem = s('line', { 'class': 'd-line', x1: cx, y1: barY + 12, x2: cx, y2: 60 });
				var cupPath = s('path', {
					'class': 'd-box-gold',
					d: 'M' + (cx - drawRadius) + ',70 Q' + cx + ',56 ' + (cx + drawRadius) + ',70 Z'
				});
				svg.appendChild(stem);
				svg.appendChild(cupPath);
			}

			var box = s('rect', { 'class': 'd-box', x: 70, y: 70, width: 240, height: 42, rx: 3 });
			var boxText = s('text', { 'class': 'd-title', x: 190, y: 96, 'text-anchor': 'middle' });
			boxText.textContent = 'Part: ' + m + ' kg';
			svg.appendChild(box);
			svg.appendChild(boxText);

			var fLabel = s('text', { 'class': 'd-muted', x: 30, y: 65, 'text-anchor': 'middle' });
			fLabel.textContent = 'F_H=' + Fh.toFixed(0) + 'N';
			var aLabel = s('text', { 'class': 'd-muted', x: 30, y: 85, 'text-anchor': 'middle' });
			aLabel.textContent = 'a=' + a + 'm/s²';
			svg.appendChild(fLabel);
			svg.appendChild(aLabel);

			readout.textContent = 'F_H = ' + m + ' × (' + g + ' + ' + a + ') × ' + S.toFixed(1) +
				' = ' + Fh.toFixed(1) + ' N · Total area = ' + Atot_mm2.toFixed(0) +
				' mm² · ' + n + ' cup' + (n > 1 ? 's' : '') + ': ' + Acup_mm2.toFixed(0) +
				' mm²/cup → D ≈ ' + D_mm.toFixed(1) + ' mm per cup.';
		}

		[sMass, sAccel, sSafety, sPressure, sCups].forEach(function (ctrl) {
			ctrl.input.addEventListener('input', draw);
		});

		root.replaceChildren(frame('vacuum gripper suction cup sizing', [
			h('p', { 'class': 'widget-note', text: 'Holding force F_H = m × (g + a) × S. Total required cup area is F_H divided by the vacuum pressure difference, and solving A = π(D/2)² gives cup diameter D.' }),
			sMass.row,
			sAccel.row,
			sSafety.row,
			sPressure.row,
			sCups.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Offs vs RelTool coordinate frame shifts (lesson 2.6) ---------- */

	function initOffsVsReltool(root) {
		var sTilt = slider('Tool tilt angle (θ)', 'ovr-tilt', -60, 60, 5, 30, '°');
		var sX = slider('Offset X (dx)', 'ovr-x', -100, 100, 5, 0, ' mm');
		var sZ = slider('Offset Z (dz)', 'ovr-z', -100, 100, 5, -100, ' mm');

		var W = 380, H = 240;
		var svg = plotFrame(W, H, 'Comparison of Offs (work object frame) versus RelTool (tool frame)');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btnRelApproach = button('RelTool approach (0, 0, -100)', function () {
			sX.input.value = 0;
			sZ.input.value = -100;
			draw();
		});
		var btnOffsApproach = button('Offs approach (0, 0, 100)', function () {
			sX.input.value = 0;
			sZ.input.value = 100;
			draw();
		});
		var btnSurprise = button('Beginner surprise: RelTool(p, 100, 0, 0)', function () {
			sTilt.input.value = 30;
			sX.input.value = 100;
			sZ.input.value = 0;
			draw();
		});

		var buttons = h('div', { 'class': 'widget-buttons' }, [btnRelApproach, btnOffsApproach, btnSurprise]);

		function draw() {
			var deg = Number(sTilt.input.value);
			var dx = Number(sX.input.value);
			var dz = Number(sZ.input.value);

			sTilt.out.textContent = deg + '°';
			sX.out.textContent = dx + ' mm';
			sZ.out.textContent = dz + ' mm';

			var rad = deg * Math.PI / 180;

			var offs_x = dx;
			var offs_z = dz;

			var rel_x = dx * Math.cos(rad) + dz * Math.sin(rad);
			var rel_z = dx * Math.sin(rad) - dz * Math.cos(rad);

			svg.replaceChildren();

			var cx = 190, cy = 128;
			var scale = 0.62; // RelTool reaches 141 mm (100 and 100 at a tilt), in every direction

			var axisX = s('line', { 'class': 'd-line', x1: 50, y1: cy, x2: 330, y2: cy });
			var axisZ = s('line', { 'class': 'd-line', x1: cx, y1: cy + 40, x2: cx, y2: 16 });
			var tWobjX = s('text', { 'class': 'd-muted', x: 332, y: cy + 4 });
			tWobjX.textContent = 'wobj X';
			var tWobjZ = s('text', { 'class': 'd-muted', x: cx + 6, y: 22 });
			tWobjZ.textContent = 'wobj Z (up)';

			svg.appendChild(axisX);
			svg.appendChild(axisZ);
			svg.appendChild(tWobjX);
			svg.appendChild(tWobjZ);

			var ptPick = s('circle', { 'class': 'd-fill', cx: cx, cy: cy, r: 4 });
			var tPick = s('text', { 'class': 'd-title d-halo' });
			tPick.textContent = 'pPick (0,0)';
			svg.appendChild(ptPick);

			var toolLen = 45;
			var tzx = cx + toolLen * Math.sin(rad);
			var tzy = cy + toolLen * Math.cos(rad);
			var lineToolZ = s('line', { 'class': 'd-strong', x1: cx, y1: cy, x2: tzx, y2: tzy });
			var labelToolZ = s('text', { 'class': 'd-muted d-halo' });
			labelToolZ.textContent = 'Tool Z';
			svg.appendChild(lineToolZ);

			var ox_svg = cx + offs_x * scale;
			var oz_svg = cy - offs_z * scale;
			var dotOffs = s('circle', { 'class': 'd-box-gold', cx: ox_svg, cy: oz_svg, r: 6 });
			var lineOffs = s('line', { 'class': 'd-line', 'stroke-dasharray': '3 3', x1: cx, y1: cy, x2: ox_svg, y2: oz_svg });
			var txtOffs = s('text', { 'class': 'd-title d-halo' });
			txtOffs.textContent = 'Offs';
			svg.appendChild(lineOffs);
			svg.appendChild(dotOffs);

			var rx_svg = cx + rel_x * scale;
			var rz_svg = cy - rel_z * scale;
			var dotRel = s('circle', { 'class': 'd-box', cx: rx_svg, cy: rz_svg, r: 6 });
			var lineRel = s('line', { 'class': 'd-strong', 'stroke-dasharray': '2 2', x1: cx, y1: cy, x2: rx_svg, y2: rz_svg });
			var txtRel = s('text', { 'class': 'd-title d-halo' });
			txtRel.textContent = 'RelTool';
			svg.appendChild(lineRel);
			svg.appendChild(dotRel);

			// The labels last, each where nothing else is
			[txtOffs, txtRel, labelToolZ, tPick].forEach(function (t) { svg.appendChild(t); });
			var taken = [[332, cy - 8, W, cy + 8], [cx, 10, cx + 76, 27], [50, cy, 330, cy, 'line'], [cx, 16, cx, cy + 40, 'line'],
				[cx, cy, tzx, tzy, 'line'], [cx, cy, ox_svg, oz_svg, 'line'], [cx, cy, rx_svg, rz_svg, 'line'],
				[ox_svg - 7, oz_svg - 7, ox_svg + 7, oz_svg + 7], [rx_svg - 7, rz_svg - 7, rx_svg + 7, rz_svg + 7], [cx - 5, cy - 5, cx + 5, cy + 5]];
			freePlace(txtOffs, around(ox_svg, oz_svg, 6), taken);
			freePlace(txtRel, around(rx_svg, rz_svg, 6), taken);
			freePlace(labelToolZ, [[tzx + 5, tzy + 4], [tzx - 5, tzy + 4, 'end'], [tzx, tzy + 14, 'middle']].concat(around(tzx, tzy, 2)), taken);
			freePlace(tPick, [[cx + 8, cy + 18], [cx - 8, cy + 18, 'end'], [cx - 8, cy - 9, 'end'], [cx + 8, cy - 9], [cx - 30, cy + 34, 'end'], [cx + 30, cy + 34], [cx - 60, cy - 9, 'end'], [cx + 60, cy - 9], [cx - 60, cy + 18, 'end'], [cx + 60, cy + 18]], taken);

			readout.textContent = 'Tool tilt ' + deg + '° · Offs(p, ' + dx + ', 0, ' + dz + '): world X=' +
				offs_x.toFixed(1) + ' mm, Z=' + offs_z.toFixed(1) + ' mm · RelTool(p, ' + dx + ', 0, ' + dz +
				'): world X=' + rel_x.toFixed(1) + ' mm, Z=' + rel_z.toFixed(1) + ' mm.' +
				(dz === 0 && dx !== 0 && deg !== 0 ? ' (RelTool with zero Z argument moved world Z by ' + rel_z.toFixed(1) + ' mm!)' : '');
		}

		[sTilt, sX, sZ].forEach(function (ctrl) {
			ctrl.input.addEventListener('input', draw);
		});

		root.replaceChildren(frame('Offs (work object) versus RelTool (tool frame)', [
			h('p', { 'class': 'widget-note', text: 'Offs shifts along the work object axes. RelTool shifts along the tool axes. With tool pointing down, tool Z points into the table, so the approach is RelTool(pPick, 0, 0, -100). The drawing keeps tool X along +X of the work object; with this lesson\u2019s orientation [0, 0, 1, 0] (180° about Y), tool X points along \u2212X, so a RelTool X offset moves the other way.' }),
			sTilt.row,
			sX.row,
			sZ.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Pallet indexing (lesson 2.7) ---------- */

	function initPalletIndexing(root) {
		var sIndex = slider('Pallet slot index (i)', 'pal-idx', 0, 8, 1, 4, '');

		var W = 380, H = 200;
		var svg = plotFrame(W, H, '3 by 3 pallet slot indexing grid with integer division and remainder');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btnPrev = button('◀ Previous slot', function () {
			var cur = Number(sIndex.input.value);
			if (cur > 0) { sIndex.input.value = cur - 1; draw(); }
		});
		var btnNext = button('Next slot ▶', function () {
			var cur = Number(sIndex.input.value);
			if (cur < 8) { sIndex.input.value = cur + 1; draw(); }
		});
		var btnFirst = button('Slot 0 (corner)', function () {
			sIndex.input.value = 0; draw();
		});
		var btnLast = button('Slot 8 (end)', function () {
			sIndex.input.value = 8; draw();
		});

		var buttons = h('div', { 'class': 'widget-buttons' }, [btnPrev, btnNext, btnFirst, btnLast]);

		function draw() {
			var i = Number(sIndex.input.value);
			sIndex.out.textContent = String(i);

			var row = Math.floor(i / 3);
			var col = i % 3;
			var pitchX = 60;
			var pitchY = 60;
			var offX = col * pitchX;
			var offY = row * pitchY;

			svg.replaceChildren();

			var originX = 70, originY = 30;
			var cellW = 75, cellH = 45;

			for (var c = 0; c < 3; c++) {
				var thCol = s('text', { 'class': 'd-muted', x: originX + c * cellW + cellW / 2, y: originY - 8, 'text-anchor': 'middle' });
				thCol.textContent = 'col ' + c;
				svg.appendChild(thCol);
			}

			for (var r = 0; r < 3; r++) {
				var thRow = s('text', { 'class': 'd-muted', x: originX - 10, y: originY + r * cellH + cellH / 2 + 4, 'text-anchor': 'end' });
				thRow.textContent = 'row ' + r;
				svg.appendChild(thRow);

				for (var c2 = 0; c2 < 3; c2++) {
					var slotNum = r * 3 + c2;
					var isSel = (slotNum === i);

					var g = s('g', { 'tabindex': '0', 'role': 'button', 'aria-label': 'Slot ' + slotNum + ', row ' + r + ', col ' + c2 });
					g.style.cursor = 'pointer';

					(function (num) {
						g.addEventListener('click', function () {
							sIndex.input.value = num;
							draw();
						});
						g.addEventListener('keydown', function (e) {
							if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
								e.preventDefault();
								sIndex.input.value = num;
								draw();
							}
						});
					})(slotNum);

					var rect = s('rect', {
						'class': isSel ? 'd-box-gold' : 'd-box',
						x: originX + c2 * cellW,
						y: originY + r * cellH,
						width: cellW - 6,
						height: cellH - 6,
						rx: 3
					});
					var txt = s('text', {
						'class': isSel ? 'd-title' : 'd-text',
						x: originX + c2 * cellW + (cellW - 6) / 2,
						y: originY + r * cellH + (cellH - 6) / 2 + 5,
						'text-anchor': 'middle'
					});
					txt.textContent = 'slot ' + slotNum;

					g.appendChild(rect);
					g.appendChild(txt);
					svg.appendChild(g);
				}
			}

			var tPitch = s('text', { 'class': 'd-muted', x: originX, y: originY + 3 * cellH + 20 });
			tPitch.textContent = 'pitch: PITCH_X = ' + pitchX + ' mm, PITCH_Y = ' + pitchY + ' mm';
			svg.appendChild(tPitch);

			readout.textContent = 'Slot i = ' + i + ' · row = ' + i + ' DIV 3 = ' + row +
				' · col = ' + i + ' MOD 3 = ' + col + ' · Offset from corner = (' +
				col + ' × ' + pitchX + ' mm, ' + row + ' × ' + pitchY + ' mm) = (' +
				offX + ' mm, ' + offY + ' mm).';
		}

		sIndex.input.addEventListener('input', draw);

		root.replaceChildren(frame('pallet grid indexing: DIV and MOD', [
			h('p', { 'class': 'widget-note', text: 'Number slots 0 to 8: integer division computes the row (i DIV 3) and remainder computes the column (i MOD 3).' }),
			sIndex.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Vision frame shift and lever arm (lesson 2.8) ---------- */

	function initVisionFrameShift(root) {
		var sDeg = slider('Part rotation angle (θ)', 'vfs-deg', -180, 180, 5, 30, '°');
		var sDx = slider('Part translation dx', 'vfs-dx', -40, 40, 1, 15, ' mm');
		var sDy = slider('Part translation dy', 'vfs-dy', -40, 40, 1, -10, ' mm');

		var W = 380, H = 250;
		var svg = plotFrame(W, H, 'Rigid transform frame shift versus naive offset error');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btnWorked = button('Worked example (dx=+15, dy=-10, θ=30°)', function () {
			sDeg.input.value = 30;
			sDx.input.value = 15;
			sDy.input.value = -10;
			draw();
		});
		var btnZero = button('No rotation (θ=0°)', function () {
			sDeg.input.value = 0;
			draw();
		});
		var btn90 = button('90° turn (dx=0, dy=0, θ=90°)', function () {
			sDeg.input.value = 90;
			sDx.input.value = 0;
			sDy.input.value = 0;
			draw();
		});

		var buttons = h('div', { 'class': 'widget-buttons' }, [btnWorked, btnZero, btn90]);

		function draw() {
			var deg = Number(sDeg.input.value);
			var dx = Number(sDx.input.value);
			var dy = Number(sDy.input.value);

			sDeg.out.textContent = deg + '°';
			sDx.out.textContent = (dx >= 0 ? '+' : '') + dx + ' mm';
			sDy.out.textContent = (dy >= 0 ? '+' : '') + dy + ' mm';

			var rad = deg * Math.PI / 180;

			var T_ref_x = 200, T_ref_y = 150;
			var armLen = 10;

			var T_found_x = T_ref_x + dx;
			var T_found_y = T_ref_y + dy;

			var rot_x = armLen * Math.cos(rad);
			var rot_y = armLen * Math.sin(rad);
			var P_true_x = T_found_x + rot_x;
			var P_true_y = T_found_y + rot_y;

			var P_naive_x = (T_ref_x + armLen) + dx;
			var P_naive_y = T_ref_y + dy;

			var errX = P_true_x - P_naive_x;
			var errY = P_true_y - P_naive_y;
			var errDist = Math.sqrt(errX * errX + errY * errY);

			svg.replaceChildren();

			// The view is centred between T_ref and the found part and zooms out when needed so both
			// poses and their pick points always fit. Coordinates go in a legend above the drawing, not next to the
			// points, because the points are only a few millimetres apart.
			var midX = (T_ref_x + T_found_x) / 2, midY = (T_ref_y + T_found_y) / 2; // zooms out from 4.5 units per mm
			var halfW = Math.abs(dx) / 2 + armLen + 6, halfH = Math.abs(dy) / 2 + armLen + 6;
			var scale = Math.min(4.5, 180 / halfW, 96 / halfH);
			function toSvg(x, y) {
				return [190 + (x - midX) * scale, 148 - (y - midY) * scale];
			}

			var pRefSvg = toSvg(T_ref_x, T_ref_y);
			var ghost = s('circle', { 'class': 'd-line', 'stroke-dasharray': '3 3', cx: pRefSvg[0], cy: pRefSvg[1], r: armLen * scale, fill: 'none' });
			svg.appendChild(ghost);
			svg.appendChild(s('circle', { 'class': 'd-line', cx: pRefSvg[0], cy: pRefSvg[1], r: 2, fill: 'none' }));

			var pFoundSvg = toSvg(T_found_x, T_found_y);
			var pTrueSvg = toSvg(P_true_x, P_true_y);
			var pNaiveSvg = toSvg(P_naive_x, P_naive_y);
			svg.appendChild(s('line', { 'class': 'd-strong', x1: pFoundSvg[0], y1: pFoundSvg[1], x2: pTrueSvg[0], y2: pTrueSvg[1] }));
			svg.appendChild(s('line', { 'class': 'd-line', 'stroke-dasharray': '2 2', x1: pTrueSvg[0], y1: pTrueSvg[1], x2: pNaiveSvg[0], y2: pNaiveSvg[1] }));
			svg.appendChild(s('circle', { 'class': 'd-fill', cx: pFoundSvg[0], cy: pFoundSvg[1], r: 5 }));
			svg.appendChild(s('circle', { 'class': 'd-box', cx: pNaiveSvg[0], cy: pNaiveSvg[1], r: 6, style: 'fill: none;' }));
			svg.appendChild(s('circle', { 'class': 'd-box-gold', cx: pTrueSvg[0], cy: pTrueSvg[1], r: 4.5 }));

			// Legend: one marker and one label per point, two columns
			function legend(x, y, marker, str) {
				svg.appendChild(marker(x + 6, y - 4));
				var tl = s('text', { 'class': 'd-text', x: x + 16, y: y, style: 'font-size: 13px;' });
				tl.textContent = str;
				svg.appendChild(tl);
			}
			legend(8, 18, function (mx, my) { return s('circle', { 'class': 'd-line', 'stroke-dasharray': '2 2', cx: mx, cy: my, r: 5, fill: 'none' }); },
				'T_ref (' + T_ref_x + ',' + T_ref_y + ')');
			legend(196, 18, function (mx, my) { return s('circle', { 'class': 'd-fill', cx: mx, cy: my, r: 4 }); },
				'Part (' + T_found_x + ',' + T_found_y + ')');
			legend(8, 38, function (mx, my) { return s('circle', { 'class': 'd-box-gold', cx: mx, cy: my, r: 4.5 }); },
				'True P_new (' + P_true_x.toFixed(1) + ',' + P_true_y.toFixed(1) + ')');
			legend(196, 38, function (mx, my) { return s('circle', { 'class': 'd-box', cx: mx, cy: my, r: 5, style: 'fill: none;' }); },
				'Naive (' + P_naive_x.toFixed(1) + ',' + P_naive_y.toFixed(1) + ')');
			svg.appendChild(s('line', { 'class': 'd-line', x1: 8, y1: 48, x2: 372, y2: 48, style: 'stroke-width: 0.75;' }));

			readout.textContent = 'T_found = (' + T_found_x + ', ' + T_found_y + ', ' + deg +
				'°) · True P_new = (' + P_true_x.toFixed(3) + ', ' + P_true_y.toFixed(3) + ', ' + deg +
				'°) · Naive point = (' + P_naive_x.toFixed(1) + ', ' + P_naive_y.toFixed(1) +
				') · Lever arm position error = ' + errDist.toFixed(2) + ' mm.';
		}

		[sDeg, sDx, sDy].forEach(function (ctrl) {
			ctrl.input.addEventListener('input', draw);
		});

		root.replaceChildren(frame('vision frame shift: lever arm vs naive offset', [
			h('p', { 'class': 'widget-note', text: 'When a part turns, the pick point swings around with it like the end of a lever. A naive "add the offset" ignores rotation and produces position error.' }),
			sDeg.row,
			sDx.row,
			sDy.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- ROS_DOMAIN_ID port calculation (lesson 4.1) ---------- */

	function initRosDomainId(root) {
		var sDomain = slider('ROS_DOMAIN_ID (0–232)', 'rdi-domain', 0, 232, 1, 0, '');
		var sPart = slider('Participant ID', 'rdi-part', 0, 10, 1, 0, '');

		var W = 380, H = 168; // boxes are 62 tall so the port and its formula do not touch
		var svg = plotFrame(W, H, 'DDS RTPS UDP port mapping based on ROS_DOMAIN_ID and participant ID');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btnD0 = button('Domain 0 (default)', function () {
			sDomain.input.value = 0; sPart.input.value = 0; draw();
		});
		var btnD7 = button('Domain 7 (worked example)', function () {
			sDomain.input.value = 7; sPart.input.value = 0; draw();
		});
		var btnD12 = button('Domain 12 (Try it question)', function () {
			sDomain.input.value = 12; sPart.input.value = 0; draw();
		});
		var btnD102 = button('Domain 102 (ephemeral warning)', function () {
			sDomain.input.value = 102; draw();
		});

		var buttons = h('div', { 'class': 'widget-buttons' }, [btnD0, btnD7, btnD12, btnD102]);

		function draw() {
			var D = Number(sDomain.input.value);
			var P = Number(sPart.input.value);

			sDomain.out.textContent = String(D);
			sPart.out.textContent = String(P);

			var pMultiDisc = 7400 + (250 * D);
			var pMultiUser = 7401 + (250 * D);
			var pUniDisc = 7410 + (250 * D) + (2 * P);
			var pUniUser = 7411 + (250 * D) + (2 * P);

			svg.replaceChildren();

			var cards = [
				{ name: 'Multicast Discovery', formula: '7400 + 250×' + D, port: pMultiDisc, x: 20, y: 16 },
				{ name: 'Multicast User Data', formula: '7401 + 250×' + D, port: pMultiUser, x: 195, y: 16 },
				{ name: 'Unicast Discovery', formula: '7410 + 250×' + D + ' + 2×' + P, port: pUniDisc, x: 20, y: 86 },
				{ name: 'Unicast User Data', formula: '7411 + 250×' + D + ' + 2×' + P, port: pUniUser, x: 195, y: 86 }
			];

			cards.forEach(function (c) {
				var box = s('rect', { 'class': 'd-box', x: c.x, y: c.y, width: 165, height: 62, rx: 4 });
				var tName = s('text', { 'class': 'd-muted', x: c.x + 8, y: c.y + 18, 'font-size': '11px' });
				tName.textContent = c.name;
				var tPort = s('text', { 'class': 'd-title', x: c.x + 8, y: c.y + 38, 'font-size': '16px' });
				tPort.textContent = 'Port ' + c.port;
				var tFormula = s('text', { 'class': 'd-muted', x: c.x + 8, y: c.y + 54, 'font-size': '10px' });
				tFormula.textContent = c.formula;

				svg.appendChild(box);
				svg.appendChild(tName);
				svg.appendChild(tPort);
				svg.appendChild(tFormula);
			});

			var rangeStatus = '';
			if (D <= 101) {
				rangeStatus = 'Recommended range (0-101).';
			} else if (D <= 232) {
				rangeStatus = 'Warning: IDs above 101 can collide with the Linux ephemeral port range.';
			} else {
				rangeStatus = 'Invalid: Highest assignable ID is 232.';
			}

			readout.textContent = 'export ROS_DOMAIN_ID=' + D + ' · Participant ' + P +
				' · Multicast discovery: ' + pMultiDisc + ' · Multicast user: ' + pMultiUser +
				' · Unicast discovery: ' + pUniDisc + ' · Unicast user: ' + pUniUser +
				' · ' + rangeStatus;
		}

		[sDomain, sPart].forEach(function (ctrl) {
			ctrl.input.addEventListener('input', draw);
		});

		root.replaceChildren(frame('ROS_DOMAIN_ID DDS RTPS port mapping', [
			h('p', { 'class': 'widget-note', text: 'DDS wire protocol uses a base port of 7400, a domain gain of 250 and participant gain of 2. IDs between 0 and 101 are recommended.' }),
			sDomain.row,
			sPart.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Square FSM open-loop drift (lesson 4.6) ---------- */

	function initSquareFsm(root) {
		var sSpeed = slider('Forward speed (m/s)', 'sf-spd', 0.5, 2.0, 0.1, 1.0, ' m/s');
		var sTurn = slider('Turn rate (rad/s)', 'sf-trn', 0.5, 2.0, 0.1, 1.0, ' rad/s');

		var W = 380, H = 240;
		var svg = plotFrame(W, H, 'Turtlesim open-loop square state machine and trajectory drift');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var dt = 0.1;
		var sideLength = 2.0;
		var state = 'FORWARD';
		var elapsed = 0.0;
		var sidesDone = 0;
		var posX = 0.0, posY = 0.0, heading = 0.0;
		var turnStartHeading = 0.0, lastCornerOvershoot = null;
		var pathHistory = [[0.0, 0.0]];
		var running = false;
		var animId = null;

		function reset() {
			running = false;
			if (animId) cancelAnimationFrame(animId);
			state = 'FORWARD';
			elapsed = 0.0;
			sidesDone = 0;
			posX = 0.0; posY = 0.0; heading = 0.0;
			turnStartHeading = 0.0; lastCornerOvershoot = null;
			pathHistory = [[0.0, 0.0]];
			btnRun.setAttribute('aria-pressed', 'false');
			btnRun.textContent = 'Run';
			draw();
		}

		function tick() {
			var spd = Number(sSpeed.input.value);
			var trn = Number(sTurn.input.value);

			if (state === 'DONE') {
				running = false;
				btnRun.setAttribute('aria-pressed', 'false');
				btnRun.textContent = 'Run';
				draw();
				return;
			}

			if (state === 'FORWARD' && elapsed >= (sideLength / spd)) {
				state = 'TURN';
				turnStartHeading = heading;
				elapsed = 0.0;
			} else if (state === 'TURN' && elapsed >= ((Math.PI / 2) / trn)) {
				lastCornerOvershoot = (heading - turnStartHeading) * 180 / Math.PI - 90;
				sidesDone++;
				state = 'FORWARD';
				elapsed = 0.0;
				if (sidesDone === 4) {
					state = 'DONE';
				}
			}

			if (state === 'FORWARD') {
				posX += spd * Math.cos(heading) * dt;
				posY += spd * Math.sin(heading) * dt;
			} else if (state === 'TURN') {
				heading += trn * dt;
			}

			elapsed += dt;
			pathHistory.push([posX, posY]);
			draw();
		}

		function stepAnim() {
			if (!running) return;
			tick();
			if (running && !reduceMotion) {
				animId = requestAnimationFrame(stepAnim);
			}
		}

		var btnStep = button('Step tick (+0.1 s)', function () {
			tick();
		});

		var btnRun = button('Run', function () {
			if (reduceMotion) {
				while (state !== 'DONE' && pathHistory.length < 500) {
					tick();
				}
				draw();
				return;
			}
			running = !running;
			btnRun.setAttribute('aria-pressed', String(running));
			btnRun.textContent = running ? 'Pause' : 'Run';
			if (running) stepAnim();
		});

		var btnReset = button('Reset', reset);

		var buttons = h('div', { 'class': 'widget-buttons' }, [btnRun, btnStep, btnReset]);

		function draw() {
			sSpeed.out.textContent = Number(sSpeed.input.value).toFixed(1) + ' m/s';
			sTurn.out.textContent = Number(sTurn.input.value).toFixed(1) + ' rad/s';

			svg.replaceChildren();

			var fsmStates = ['FORWARD', 'TURN', 'DONE'];
			fsmStates.forEach(function (st, idx) {
				var isCur = (state === st);
				var bx = 24 + idx * 115;
				var rBox = s('rect', {
					'class': isCur ? 'd-box-gold' : 'd-box',
					x: bx, y: 12, width: 100, height: 32, rx: 4
				});
				var tBox = s('text', {
					'class': isCur ? 'd-title' : 'd-muted',
					x: bx + 50, y: 32, 'text-anchor': 'middle'
				});
				tBox.textContent = st;
				svg.appendChild(rBox);
				svg.appendChild(tBox);
			});

			var originX = 110, originY = 190, scale = 55;

			var idealPts = [
				[originX, originY],
				[originX + sideLength * scale, originY],
				[originX + sideLength * scale, originY - sideLength * scale],
				[originX, originY - sideLength * scale],
				[originX, originY]
			];
			var idealPoly = s('polyline', {
				'class': 'd-line',
				'stroke-dasharray': '3 3',
				points: idealPts.map(function (p) { return p.join(','); }).join(' '),
				fill: 'none'
			});
			svg.appendChild(idealPoly);

			var actualPts = pathHistory.map(function (pt) {
				return (originX + pt[0] * scale).toFixed(1) + ',' + (originY - pt[1] * scale).toFixed(1);
			}).join(' ');
			var actualPoly = s('polyline', {
				'class': 'd-strong',
				points: actualPts,
				fill: 'none'
			});
			svg.appendChild(actualPoly);

			var curSvgX = originX + posX * scale;
			var curSvgY = originY - posY * scale;
			var dotTurtle = s('circle', { 'class': 'd-fill', cx: curSvgX, cy: curSvgY, r: 5 });
			var headLine = s('line', {
				'class': 'd-strong',
				x1: curSvgX, y1: curSvgY,
				x2: curSvgX + 14 * Math.cos(heading),
				y2: curSvgY - 14 * Math.sin(heading)
			});
			svg.appendChild(dotTurtle);
			svg.appendChild(headLine);

			var degHeading = (heading * 180 / Math.PI) % 360;
			readout.textContent = 'State: ' + state + ' · Side: ' + sidesDone + '/4 · Time in state: ' +
				elapsed.toFixed(1) + ' s · Heading: ' + degHeading.toFixed(1) + '°' +
				(lastCornerOvershoot === null ? '' : ' · Last turn overshoot: ' + lastCornerOvershoot.toFixed(1) + '°');
		}

		[sSpeed, sTurn].forEach(function (ctrl) {
			ctrl.input.addEventListener('input', draw);
		});

		root.replaceChildren(frame('open-loop square state machine (FORWARD / TURN / DONE)', [
			h('p', { 'class': 'widget-note', text: 'A timer checks the clock every 0.1 s. A 90° turn (1.57 s at 1.0 rad/s) lasts until the next tick (1.6 s), causing small open-loop drift corner to corner.' }),
			sSpeed.row,
			sTurn.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Stereo disparity triangulation (lesson 7.4) ---------- */

	function initStereoDisparity(root) {
		var sBase = slider('Baseline (B)', 'sd-base', 50, 250, 10, 120, ' mm');
		var sFocal = slider('Focal length (f)', 'sd-focal', 400, 1200, 50, 800, ' px');
		var sDepth = slider('Object depth (Z)', 'sd-depth', 400, 4000, 50, 1000, ' mm');

		var W = 380, H = 220;
		var svg = plotFrame(W, H, 'Stereo triangulation geometry relating baseline, focal length, depth and disparity');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btnDefault = button('Default (B=120 mm, f=800 px, Z=1000 mm)', function () {
			sBase.input.value = 120; sFocal.input.value = 800; sDepth.input.value = 1000; draw();
		});
		var btnClose = button('Close object (Z=500 mm)', function () {
			sDepth.input.value = 500; draw();
		});
		var btnFar = button('Far object (Z=2500 mm)', function () {
			sDepth.input.value = 2500; draw();
		});

		var buttons = h('div', { 'class': 'widget-buttons' }, [btnDefault, btnClose, btnFar]);

		function draw() {
			var B = Number(sBase.input.value);
			var f = Number(sFocal.input.value);
			var Z = Number(sDepth.input.value);

			sBase.out.textContent = B + ' mm';
			sFocal.out.textContent = f + ' px';
			sDepth.out.textContent = Z + ' mm';

			var disparity = (B * f) / Z;

			svg.replaceChildren();

			var cx = 190;
			var camY = 35;
			var bScale = 0.6;
			var leftCamX = cx - (B * bScale) / 2;
			var rightCamX = cx + (B * bScale) / 2;

			var lineB = s('line', { 'class': 'd-strong', x1: leftCamX, y1: camY, x2: rightCamX, y2: camY });
			var tB = s('text', { 'class': 'd-muted', x: cx, y: camY - 8, 'text-anchor': 'middle' });
			tB.textContent = 'Baseline B = ' + B + ' mm';
			svg.appendChild(lineB);
			svg.appendChild(tB);

			[leftCamX, rightCamX].forEach(function (camX, idx) {
				var box = s('rect', { 'class': 'd-box-gold', x: camX - 14, y: camY, width: 28, height: 16, rx: 2 });
				var txt = s('text', { 'class': 'd-muted', x: camX, y: camY + 12, 'text-anchor': 'middle', 'font-size': '10px' });
				txt.textContent = idx === 0 ? 'L' : 'R';
				svg.appendChild(box);
				svg.appendChild(txt);
			});

			var depthY = camY + 20 + (Z / 4000) * 140; // the slider ends at 4000 mm
			var dotObj = s('circle', { 'class': 'd-fill', cx: cx, cy: depthY, r: 6 });
			var tObj = s('text', { 'class': 'd-title' });
			tObj.textContent = 'Object (Z=' + (Z / 1000).toFixed(2) + ' m)';
			svg.appendChild(dotObj);
			svg.appendChild(tObj);

			var rayL = s('line', { 'class': 'd-line', x1: leftCamX, y1: camY + 16, x2: cx, y2: depthY });
			var rayR = s('line', { 'class': 'd-line', x1: rightCamX, y1: camY + 16, x2: cx, y2: depthY });
			svg.appendChild(rayL);
			svg.appendChild(rayR);

			var axisZ = s('line', { 'class': 'd-line', 'stroke-dasharray': '2 3', x1: cx - 40, y1: camY + 16, x2: cx - 40, y2: depthY });
			svg.appendChild(axisZ);
			freePlace(tObj, [[cx + 12, depthY + 5], [cx + 6, depthY + 19]], [[leftCamX, camY + 16, cx, depthY, 'line'], [rightCamX, camY + 16, cx, depthY, 'line']]);

			readout.textContent = 'disparity = (baseline × f) / depth = (' + B + ' mm × ' + f +
				' px) / ' + Z + ' mm = ' + disparity.toFixed(1) + ' px · depth = ' + (Z / 1000).toFixed(2) +
				' m. (Closer depth increases disparity; far depth approaches zero).';
		}

		[sBase, sFocal, sDepth].forEach(function (ctrl) {
			ctrl.input.addEventListener('input', draw);
		});

		root.replaceChildren(frame('stereo vision: disparity and depth triangulation', [
			h('p', { 'class': 'widget-note', text: 'In stereo vision triangulation, depth Z is inversely proportional to disparity: disparity = (baseline × f) / depth.' }),
			sBase.row,
			sFocal.row,
			sDepth.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Pinhole camera projection matrix K (lesson 7.6) ----------
	   Upgraded to 3D interactive frustum widget: see initPinholeProjection in the 3D engine section below. */

	/* ---------- Device Level Ring (DLR) supervisor & recovery (lesson 8.1) ---------- */

	function initDlrRingRecovery(root) {
		var brokenSeg = -1;

		var W = 380, H = 230;
		var svg = plotFrame(W, H, 'Device Level Ring supervisor behavior unblocking its alternate port upon link break');
		svg.setAttribute('role', 'group'); // it holds focusable cable segments
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btnNone = button('Normal (no break)', function () {
			brokenSeg = -1; draw();
		});
		var btnSeg1 = button('Break Seg 1 (Node 1 - Node 2)', function () {
			brokenSeg = 1; draw();
		});
		var btnSeg2 = button('Break Seg 2 (Node 2 - Node 3)', function () {
			brokenSeg = 2; draw();
		});

		var buttons = h('div', { 'class': 'widget-buttons' }, [btnNone, btnSeg1, btnSeg2]);

		function draw() {
			btnNone.setAttribute('aria-pressed', String(brokenSeg === -1));
			btnSeg1.setAttribute('aria-pressed', String(brokenSeg === 1));
			btnSeg2.setAttribute('aria-pressed', String(brokenSeg === 2));

			var hasFault = (brokenSeg !== -1);
			var port2Blocked = !hasFault;

			svg.replaceChildren();

			var NODES = [
				{ id: 'sup', name: 'Ring Supervisor', x: 190, y: 40, isSup: true },
				{ id: 'n1', name: 'Ring Node 1', x: 300, y: 130, isSup: false },
				{ id: 'n2', name: 'Ring Node 2', x: 190, y: 185, isSup: false },
				{ id: 'n3', name: 'Ring Node 3', x: 80, y: 130, isSup: false }
			];

			var SEGS = [
				{ id: 0, x1: 245, y1: 52, x2: 295, y2: 115, label: 'Seg 0' },
				{ id: 1, x1: 295, y1: 145, x2: 235, y2: 180, label: 'Seg 1' },
				{ id: 2, x1: 145, y1: 180, x2: 85, y2: 145, label: 'Seg 2' },
				{ id: 3, x1: 85, y1: 115, x2: 135, y2: 52, label: 'Seg 3' }
			];

			SEGS.forEach(function (seg) {
				var isBroken = (brokenSeg === seg.id);
				var line = s('line', {
					'class': isBroken ? 'd-line' : 'd-strong',
					x1: seg.x1, y1: seg.y1, x2: seg.x2, y2: seg.y2
				});
				if (isBroken) line.setAttribute('stroke-dasharray', '4 4');
				line.style.cursor = 'pointer';
				// Keyboard too: only Seg 1 and Seg 2 have buttons, so every segment is a focusable toggle
				line.setAttribute('tabindex', '0');
				line.setAttribute('role', 'button');
				line.setAttribute('aria-pressed', String(isBroken));
				line.setAttribute('aria-label', 'Cable ' + seg.label + (isBroken ? ': broken, press to repair' : ': press to break'));
				line.setAttribute('data-seg', seg.id);

				(function (sId) {
					function toggle() {
						brokenSeg = (brokenSeg === sId) ? -1 : sId;
						draw();
					}
					line.addEventListener('click', toggle);
					line.addEventListener('keydown', function (e) {
						if (e.key !== 'Enter' && e.key !== ' ') return;
						e.preventDefault();
						toggle();
						var again = svg.querySelector('[data-seg="' + sId + '"]'); // draw() replaced the line
						if (again) again.focus();
					});
				})(seg.id);

				svg.appendChild(line);

				if (isBroken) {
					var mx = (seg.x1 + seg.x2) / 2;
					var my = (seg.y1 + seg.y2) / 2;
					// Segments 0 and 1 are on the right, 2 and 3 on the left; the lower two have room below
					var side = seg.id < 2 ? 1 : -1, low = seg.id === 1 || seg.id === 2;
					var tCross = s('text', { 'class': 'd-title d-halo', x: mx, y: my + 5, 'text-anchor': 'middle' });
					tCross.textContent = '✕';
					var tBreak = s('text', { 'class': 'd-title', x: mx + side * 14, y: my + (low ? 16 : 3), 'text-anchor': side > 0 ? 'start' : 'end' });
					tBreak.textContent = 'BREAK';
					svg.appendChild(tCross);
					svg.appendChild(tBreak);
				}
			});

			NODES.forEach(function (n) {
				var boxW = n.isSup ? 140 : 90;
				var boxH = n.isSup ? 42 : 34;
				var box = s('rect', {
					'class': n.isSup ? 'd-box-gold' : 'd-box',
					x: n.x - boxW / 2, y: n.y - boxH / 2,
					width: boxW, height: boxH, rx: 4
				});
				var txt = s('text', {
					'class': n.isSup ? 'd-title' : 'd-text',
					x: n.x, y: n.y + 4,
					'text-anchor': 'middle',
					'font-size': n.isSup ? '13px' : '12px'
				});
				txt.textContent = n.name;
				svg.appendChild(box);
				svg.appendChild(txt);
			});

			// Port labels on two lines beside the supervisor box (x 120-260), so they never run into it
			function portLabel(x, anchor, l1, l2) {
				var tp = s('text', { 'class': 'd-muted', x: x, y: 34, 'text-anchor': anchor });
				[l1, l2].forEach(function (ln, k) {
					var sp = s('tspan', { x: x, dy: k ? 14 : 0 });
					sp.textContent = ln + (k ? '' : ' ');
					tp.appendChild(sp);
				});
				svg.appendChild(tp);
			}
			portLabel(266, 'start', 'Port 1', '(unblocked)');
			portLabel(114, 'end', 'Port 2', port2Blocked ? '[BLOCKED]' : '(UNBLOCKED)');

			if (hasFault) {
				readout.textContent = 'Cable break on Seg ' + brokenSeg + ' detected: beacon frames stop arriving at the opposite supervisor port. The supervisor unblocks its blocked port, restoring the network path to all nodes within a worst-case 2890 µs (copper ring, default beacon settings).';
			} else {
				readout.textContent = 'Normal operation: the ring supervisor sends beacon frames out of both ports. One of its ring ports is blocked to prevent loops, so the ring behaves like a line. Network health confirmed.';
			}
		}

		root.replaceChildren(frame('Device Level Ring (DLR) supervisor and fault recovery', [
			h('p', { 'class': 'widget-note', text: "During normal operation, the supervisor blocks one ring port to prevent loops. When a cable breaks, beacon loss triggers unblocking of the port within 2890 µs (copper ring, default beacon settings)." }),
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- ISO 8373 edge-case classifier (lesson 1.1) ---------- */

	function initEdgeCaseClassifier(root) {
		var CANDIDATES = [
			{
				name: 'Dishwasher',
				prog: true,
				act: true,
				mech: true,
				auto: true,
				motion: false,
				multipurpose: false,
				isRobot: false,
				verdict: 'Not a robot (ISO 3.1)',
				notes: 'Passes the sense, think, act test. Struggles with ISO clause 3.1 because it does not move itself, handle objects or position anything.'
			},
			{
				name: 'CNC machine tool',
				prog: true,
				act: true,
				mech: true,
				auto: true,
				motion: true,
				multipurpose: false,
				isRobot: false,
				verdict: 'Close to robot; single-job tool',
				notes: 'Programmed, actuated and positions a cutting tool along several axes, but does one kind of job rather than being a multipurpose manipulator (clause 3.6).'
			},
			{
				name: 'Autonomous drone',
				prog: true,
				act: true,
				mech: true,
				auto: true,
				motion: true,
				multipurpose: true,
				isRobot: true,
				verdict: 'Mobile robot',
				notes: 'A drone that holds its position or flies a route by itself has the autonomy to be a mobile robot under ISO 8373.'
			},
			{
				name: 'Piloted drone',
				prog: true,
				act: true,
				mech: true,
				auto: false,
				motion: true,
				multipurpose: true,
				isRobot: false,
				verdict: 'Robotic device',
				notes: 'Flown entirely by a pilot; looks more like a robotic device (such as a teleoperated remote manipulator) than a robot.'
			},
			{
				name: 'Chatbot',
				prog: true,
				act: false,
				mech: false,
				auto: true,
				motion: false,
				multipurpose: false,
				isRobot: false,
				verdict: 'Not a robot',
				notes: 'Has no actuated mechanism. A robot is a physical system situated in the real world, and is not only software residing on a computer.'
			},
			{
				name: 'Self-driving car',
				prog: true,
				act: true,
				mech: true,
				auto: true,
				motion: true,
				multipurpose: false,
				isRobot: true,
				verdict: 'Mobile robot',
				notes: 'Meets clause 3.1 and the mobile robot definition: programmed, actuated, and moves itself with some autonomy across SAE levels.'
			}
		];

		var currentIdx = 0;
		var W = 380, H = 180;
		var svg = plotFrame(W, H, 'ISO 8373 classification criteria and edge-case verdict');
		svg.setAttribute('viewBox', '0 0 ' + W + ' 180');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var candButtons = CANDIDATES.map(function (c, idx) {
			return button(c.name, function () {
				currentIdx = idx;
				draw();
			});
		});

		var btnContainer = h('div', { 'class': 'widget-buttons' }, candButtons);

		function draw() {
			candButtons.forEach(function (btn, idx) {
				btn.setAttribute('aria-pressed', String(idx === currentIdx));
			});

			var c = CANDIDATES[currentIdx];
			svg.replaceChildren();

			var tName = s('text', { 'class': 'd-title', x: 189, y: 24, 'text-anchor': 'middle', 'font-size': '13px' });
			tName.textContent = c.name + ' · ISO 8373:2021 criteria check';
			svg.appendChild(tName);

			var CRITERIA = [
				{ label: ['Programmed'], pass: c.prog, note: 'Behavior from code' },
				{ label: ['Actuated', 'mechanism'], pass: c.act && c.mech, note: 'Physical actuator' },
				{ label: ['Autonomy'], pass: c.auto, note: 'Operates on its own' },
				{ label: ['Locomotion /', 'positioning'], pass: c.motion, note: 'Moves or positions' }
			];

			CRITERIA.forEach(function (crit, i) {
				var bx = 12 + i * 90;
				var box = s('rect', {
					'class': crit.pass ? 'd-box-gold' : 'd-box',
					x: bx, y: 40, width: 84, height: 70, rx: 4
				});
				// Labels are one or two lines; one-line labels sit between the two line positions
				var tLbl = s('text', { 'class': 'd-muted', x: bx + 42, y: crit.label.length > 1 ? 55 : 62, 'text-anchor': 'middle' });
				crit.label.forEach(function (ln, k) {
					var sp = s('tspan', { x: bx + 42, dy: k ? 14 : 0 });
					sp.textContent = ln + (k < crit.label.length - 1 ? ' ' : '');
					tLbl.appendChild(sp);
				});
				var tBadge = s('text', {
					'class': crit.pass ? 'd-title' : 'd-text',
					x: bx + 42, y: 88, 'text-anchor': 'middle', 'font-size': '13px'
				});
				tBadge.textContent = crit.pass ? 'PASS ✓' : 'FAIL ✗';
				var tSub = s('text', { 'class': 'd-muted', x: bx + 42, y: 102, 'text-anchor': 'middle', 'font-size': '11px' });
				tSub.textContent = crit.pass ? 'Meets test' : 'Not met';
				svg.appendChild(box);
				svg.appendChild(tLbl);
				svg.appendChild(tBadge);
				svg.appendChild(tSub);
			});

			var isRobot = !!c.isRobot;
			var vBox = s('rect', {
				'class': isRobot ? 'd-box-gold' : 'd-box',
				x: 12, y: 122, width: 354, height: 48, rx: 4
			});
			var tVerdict = s('text', { 'class': 'd-title', x: 189, y: 142, 'text-anchor': 'middle', 'font-size': '13px' });
			tVerdict.textContent = 'Verdict: ' + c.verdict;
			var tRule = s('text', { 'class': 'd-muted', x: 189, y: 159, 'text-anchor': 'middle', 'font-size': '11px' });
			tRule.textContent = c.name === 'CNC machine tool' ? 'Clause 3.6 requires multipurpose manipulator; CNC is single-job' :
				(c.name === 'Chatbot' ? 'Physical situatedness required; not software only' :
				(c.name === 'Dishwasher' ? 'Fails clause 3.1 locomotion, manipulation or positioning' :
				(c.name === 'Piloted drone' ? 'Lacks autonomy: a robotic device, not a robot' : 'Meets ISO 8373 clause 3.1 criteria')));
			svg.appendChild(vBox);
			svg.appendChild(tVerdict);
			svg.appendChild(tRule);
			var ruleLines = wrapSvgText(tRule, 334, 15); // a long rule wraps and the verdict box grows
			vBox.setAttribute('height', 48 + (ruleLines - 1) * 15);
			svg.setAttribute('viewBox', '0 0 ' + W + ' ' + (180 + (ruleLines - 1) * 15));

			readout.textContent = c.name + ': ' + c.notes;
		}

		root.replaceChildren(frame('ISO 8373 edge-case machine classification', [
			h('p', { 'class': 'widget-note', text: 'Select candidate edge cases to test against ISO 8373 clause 3.1 criteria (programmed, actuated mechanism, degree of autonomy, locomotion/manipulation/positioning).' }),
			btnContainer,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- HC-SR04 ultrasonic distance calculation (lesson 6.1) ---------- */

	function initUltrasonicDistance(root) {
		// Step 1 µs so the preset buttons (117, 583, 1749, 5831, 23324 µs) land exactly; a 50 µs step snapped 117 µs to 100 µs.
		var sEcho = slider('Echo pulse duration (t_echo)', 'us-echo', 100, 24000, 1, 1750, ' µs');
		var W = 380, H = 181;
		var svg = plotFrame(W, H, 'HC-SR04 ultrasonic echo time and distance calculation');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btn10 = button('10 cm target (583 µs)', function () { sEcho.input.value = 583; draw(); });
		var btn30 = button('30 cm target (1749 µs)', function () { sEcho.input.value = 1749; draw(); });
		var btn100 = button('100 cm target (5831 µs)', function () { sEcho.input.value = 5831; draw(); });
		var btnMin = button('2 cm min rating (117 µs)', function () { sEcho.input.value = 117; draw(); });
		var btnMax = button('400 cm max rating (23324 µs)', function () { sEcho.input.value = 23324; draw(); });

		var buttons = h('div', { 'class': 'widget-buttons' }, [btn10, btn30, btn100, btnMin, btnMax]);

		function draw() {
			var tEcho = Number(sEcho.input.value);
			sEcho.out.textContent = tEcho + ' µs';

			// Formula from lesson 6.1:
			// speed of sound in dry air at 20 °C = 343 m/s = 0.0343 cm/µs
			// distance_cm = (echo_time_microseconds * 0.0343) / 2.0
			var distCm = (tEcho * 0.0343) / 2.0;
			var rule58Cm = tEcho / 58.0;
			// Range check on the distance as shown (one decimal), so 117 µs (2.007 cm) and 23324 µs (400.007 cm) count as in range
			var shownCm = Math.round(distCm * 10) / 10, outOfRange = shownCm < 2.0 || shownCm > 400.0;

			svg.replaceChildren();

			// HC-SR04 sensor body on left
			var body = s('rect', { 'class': 'd-box', x: 18, y: 46, width: 44, height: 64, rx: 4 });
			var tTrig = s('circle', { 'class': 'd-box-gold', cx: 40, cy: 62, r: 12 });
			var tEchoC = s('circle', { 'class': 'd-box', cx: 40, cy: 94, r: 12 });
			var lblSensor = s('text', { 'class': 'd-text', x: 40, y: 124, 'text-anchor': 'middle', 'font-size': '11px' });
			lblSensor.textContent = 'HC-SR04';
			var lblTxRx = s('text', { 'class': 'd-muted', x: 40, y: 38, 'text-anchor': 'middle', 'font-size': '11px' });
			lblTxRx.textContent = 'TX / RX';
			svg.appendChild(body);
			svg.appendChild(tTrig);
			svg.appendChild(tEchoC);
			svg.appendChild(lblSensor);
			svg.appendChild(lblTxRx);

			// Obstacle target position mapping (2 cm -> x=100, 400 cm -> x=340)
			var clampedDist = Math.max(2, Math.min(400, distCm));
			var targetX = 100 + ((clampedDist - 2) / 398) * 240;

			// Acoustic wave lines
			var waveFwd = s('line', {
				'class': 'd-strong',
				x1: 64, y1: 62, x2: targetX, y2: 62
			});
			svg.appendChild(waveFwd);

			var waveRet = s('line', {
				'class': 'd-line',
				'stroke-dasharray': '4 4',
				x1: targetX, y1: 94, x2: 64, y2: 94
			});
			svg.appendChild(waveRet);

			// Target block
			var targetBox = s('rect', {
				'class': 'd-box-gold',
				x: targetX, y: 40, width: 14, height: 76, rx: 2
			});
			var lblTarget = s('text', {
				'class': 'd-title',
				x: targetX + 7, y: 32, 'text-anchor': 'middle', 'font-size': '11px'
			});
			lblTarget.textContent = 'Target';
			svg.appendChild(targetBox);
			svg.appendChild(lblTarget);

			// Dimension line
			var dimLine = s('line', { 'class': 'd-line', x1: 64, y1: 153, x2: targetX, y2: 153 });
			var dMark1 = s('line', { 'class': 'd-line', x1: 64, y1: 148, x2: 64, y2: 158 });
			var dMark2 = s('line', { 'class': 'd-line', x1: targetX, y1: 148, x2: targetX, y2: 158 });
			var tDist = s('text', {
				'class': 'd-title',
				x: (64 + targetX) / 2, y: 143, 'text-anchor': 'middle', 'font-size': '12px'
			});
			tDist.textContent = 'd = ' + distCm.toFixed(1) + ' cm';
			svg.appendChild(dimLine);
			svg.appendChild(dMark1);
			svg.appendChild(dMark2);
			svg.appendChild(tDist);

			// Formula header
			var tForm = s('text', { 'class': 'd-muted', x: 190, y: 14, 'text-anchor': 'middle', 'font-size': '11px' });
			tForm.textContent = 'distance_cm = (echo_time_microseconds × 0.0343) / 2.0';
			svg.appendChild(tForm);

			// Warning text if out of range (wraps, and the drawing grows to fit it)
			var warnLines = 0;
			if (outOfRange) {
				var tWarn = s('text', { 'class': 'd-title', x: 190, y: 176, 'text-anchor': 'middle', 'font-size': '11px' });
				tWarn.textContent = 'Outside rated 2 cm to 400 cm range: readings should not be trusted';
				svg.appendChild(tWarn);
				warnLines = wrapSvgText(tWarn, 360, 18);
			}
			svg.setAttribute('viewBox', '0 0 ' + W + ' ' + (warnLines ? 182 + (warnLines - 1) * 18 : H));

			readout.textContent = 'Echo time t = ' + tEcho + ' µs · Calculated distance = (' + tEcho + ' × 0.0343 cm/µs) / 2.0 = ' +
				distCm.toFixed(1) + ' cm (' + (distCm / 100).toFixed(3) + ' m) · Datasheet formula (t / 58): ' +
				rule58Cm.toFixed(1) + ' cm' +
				(outOfRange ? ' · [Outside HC-SR04 2 cm to 400 cm operating range]' : '');
		}

		sEcho.input.addEventListener('input', draw);

		root.replaceChildren(frame('HC-SR04 ultrasonic echo time and distance', [
			h('p', { 'class': 'widget-note', text: 'In dry air at 20 °C sound travels at 343 m/s (0.0343 cm/µs). Because the acoustic pulse travels out and back, distance is half of speed times echo time.' }),
			sEcho.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Gyroscope zero-rate bias drift (lesson 6.5) ---------- */

	function initGyroDrift(root) {
		var sBias = slider('Gyro zero-rate bias (b_gyro)', 'gd-bias', -2.0, 2.0, 0.1, 0.3, ' °/s');
		var sTime = slider('Elapsed time (t)', 'gd-time', 0, 300, 5, 100, ' s');

		var W = 380, H = 185;
		var svg = plotFrame(W, H, 'Accumulated heading drift from integrated gyroscope zero-rate bias');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btnEx = button('Lesson example (0.3 °/s, 100 s)', function () {
			sBias.input.value = 0.3; sTime.input.value = 100; draw();
		});
		var btnZero = button('Zero bias (calibrated: 0 °/s)', function () {
			sBias.input.value = 0.0; draw();
		});
		var btnHigh = button('High bias (1.0 °/s, 60 s)', function () {
			sBias.input.value = 1.0; sTime.input.value = 60; draw();
		});
		var btnNeg = button('Negative bias (-0.3 °/s, 100 s)', function () {
			sBias.input.value = -0.3; sTime.input.value = 100; draw();
		});

		var buttons = h('div', { 'class': 'widget-buttons' }, [btnEx, btnZero, btnHigh, btnNeg]);

		function draw() {
			var bias = Number(sBias.input.value);
			var t = Number(sTime.input.value);
			sBias.out.textContent = bias.toFixed(1) + ' °/s';
			sTime.out.textContent = t + ' s';

			// Formula from lesson 6.5:
			// Error_ψ(t) = b_gyro × t
			var errorDeg = bias * t;
			var finalHeading = (errorDeg % 360 + 360) % 360;

			svg.replaceChildren();

			// Compass dial on left
			var cx = 90, cy = 95, cr = 52;
			var dial = s('circle', { 'class': 'd-box', cx: cx, cy: cy, r: cr });
			var crossX = s('line', { 'class': 'd-line', 'stroke-dasharray': '2 3', x1: cx - cr, y1: cy, x2: cx + cr, y2: cy });
			var crossY = s('line', { 'class': 'd-line', 'stroke-dasharray': '2 3', x1: cx, y1: cy - cr, x2: cx, y2: cy + cr });
			svg.appendChild(dial);
			svg.appendChild(crossX);
			svg.appendChild(crossY);

			var tN = s('text', { 'class': 'd-muted', x: cx, y: cy - cr - 6, 'text-anchor': 'middle', 'font-size': '11px' }); tN.textContent = '0° (N)';
			var tE = s('text', { 'class': 'd-muted', x: cx + cr + 6, y: cy + 4, 'text-anchor': 'start', 'font-size': '11px' }); tE.textContent = '90°';
			var tS = s('text', { 'class': 'd-muted', x: cx, y: cy + cr + 15, 'text-anchor': 'middle', 'font-size': '11px' }); tS.textContent = '180°';
			var tW = s('text', { 'class': 'd-muted', x: cx - cr - 6, y: cy + 4, 'text-anchor': 'end', 'font-size': '11px' }); tW.textContent = '270°';
			svg.appendChild(tN); svg.appendChild(tE); svg.appendChild(tS); svg.appendChild(tW);

			// True heading line (straight up, 0°)
			var trueLine = s('line', {
				'class': 'd-line',
				'stroke-dasharray': '3 3',
				x1: cx, y1: cy, x2: cx, y2: cy - 47
			});
			svg.appendChild(trueLine);

			// Drifted heading pointer (clockwise angle from North = errorDeg)
			var rad = (errorDeg - 90) * Math.PI / 180;
			var hx = cx + 45 * Math.cos(rad);
			var hy = cy + 45 * Math.sin(rad);

			var driftLine = s('line', {
				'class': 'd-strong',
				x1: cx, y1: cy, x2: hx, y2: hy
			});
			var driftDot = s('circle', { 'class': 'd-box-gold', cx: hx, cy: hy, r: 4 });
			svg.appendChild(driftLine);
			svg.appendChild(driftDot);

			// Right summary card
			var rBox = s('rect', { 'class': 'd-box', x: 180, y: 22, width: 188, height: 145, rx: 4 });
			svg.appendChild(rBox);

			var tTitle = s('text', { 'class': 'd-title', x: 274, y: 44, 'text-anchor': 'middle', 'font-size': '12px' });
			tTitle.textContent = 'Heading Drift Math';
			var tF1 = s('text', { 'class': 'd-text', x: 274, y: 66, 'text-anchor': 'middle', 'font-size': '11px' });
			tF1.textContent = 'Error_ψ(t) = b_gyro × t';
			var tB = s('text', { 'class': 'd-muted', x: 274, y: 88, 'text-anchor': 'middle', 'font-size': '11px' });
			tB.textContent = 'Bias offset: ' + bias.toFixed(1) + ' °/s';
			var tT = s('text', { 'class': 'd-muted', x: 274, y: 106, 'text-anchor': 'middle', 'font-size': '11px' });
			tT.textContent = 'Elapsed time: ' + t + ' s';
			var tErr = s('text', { 'class': 'd-title', x: 274, y: 130, 'text-anchor': 'middle', 'font-size': '13px' });
			tErr.textContent = 'Error: ' + errorDeg.toFixed(1) + '°';
			var tComp = s('text', { 'class': 'd-muted', x: 274, y: 150, 'text-anchor': 'middle', 'font-size': '11px' });
			tComp.textContent = 'Computed yaw: ' + finalHeading.toFixed(1) + '°';

			svg.appendChild(tTitle);
			svg.appendChild(tF1);
			svg.appendChild(tB);
			svg.appendChild(tT);
			svg.appendChild(tErr);
			svg.appendChild(tComp);

			readout.textContent = 'b_gyro = ' + bias.toFixed(1) + '°/s · t = ' + t + ' s · Accumulated heading error = ' +
				bias.toFixed(1) + '°/s × ' + t + ' s = ' + errorDeg.toFixed(1) + '°' +
				(Math.abs(errorDeg) >= 360 ? ' (' + (errorDeg / 360).toFixed(1) + ' full turns)' : '') +
				'. In the lesson\'s example, after 100 seconds a bias of 0.3°/s produces a 30-degree heading error. Yaw has no gravity reference, so error accumulates indefinitely without external fusion.';
		}

		[sBias, sTime].forEach(function (ctrl) { ctrl.input.addEventListener('input', draw); });

		root.replaceChildren(frame('gyroscope zero-rate bias drift', [
			h('p', { 'class': 'widget-note', text: 'Small zero-rate bias offset in a MEMS gyroscope is integrated along with rotation rate. Integrating a constant offset gives an error that grows linearly with time: Error_ψ(t) = b_gyro × t.' }),
			sBias.row,
			sTime.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Jacobian singularity and joint speeds (lesson 6.10) ---------- */

	function initJacobianSingularity(root) {
		var sTheta2 = slider('Elbow joint angle (θ2)', 'js-theta2', 0, 180, 1, 45, '°');

		var W = 380, H = 195;
		var svg = plotFrame(W, H, '2R planar arm Jacobian determinant and joint speeds near singularity');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btn45 = button('45° (Lesson 1.6 pose)', function () { sTheta2.input.value = 45; draw(); });
		var btn10 = button('10° (82°/s, -192°/s)', function () { sTheta2.input.value = 10; draw(); });
		var btn5 = button('5° (164°/s, -383°/s)', function () { sTheta2.input.value = 5; draw(); });
		var btn1 = button('1° (821°/s, -1915°/s)', function () { sTheta2.input.value = 1; draw(); });
		var btn0 = button('0° (stretched singularity)', function () { sTheta2.input.value = 0; draw(); });
		var btn180 = button('180° (folded singularity)', function () { sTheta2.input.value = 180; draw(); });

		var buttons = h('div', { 'class': 'widget-buttons' }, [btn45, btn10, btn5, btn1, btn0, btn180]);

		var L1 = 0.4, L2 = 0.3; // Links from lesson 1.6 & 6.10

		function draw() {
			var th2Deg = Number(sTheta2.input.value);
			sTheta2.out.textContent = th2Deg + '°';

			var th2Rad = th2Deg * Math.PI / 180;
			var s2 = Math.sin(th2Rad);
			var c2 = Math.cos(th2Rad);

			// Formula from lesson 6.10:
			// det J = L1 · L2 · sin θ2 = 0.12 · sin θ2
			var detJ = L1 * L2 * s2;

			// FK at θ1 = 0
			var tipX = L1 + L2 * c2;
			var tipY = L2 * s2;
			var reachR = Math.sqrt(tipX * tipX + tipY * tipY);

			// Radial velocity components for v_r = 0.1 m/s along tool vector
			var vx = reachR > 0 ? 0.1 * (tipX / reachR) : 0.1;
			var vy = reachR > 0 ? 0.1 * (tipY / reachR) : 0;

			var th1DotDeg = null, th2DotDeg = null;
			if (Math.abs(detJ) > 0.0001) {
				var th1Dot = (L2 * c2 * vx + L2 * s2 * vy) / detJ;
				var th2Dot = (-(L1 + L2 * c2) * vx - L2 * s2 * vy) / detJ;
				th1DotDeg = th1Dot * 180 / Math.PI;
				th2DotDeg = th2Dot * 180 / Math.PI;
			}

			svg.replaceChildren();

			// Arm diagram: shoulder at (60, 135)
			var shX = 60, shY = 118;
			var scale = 250; // px per meter
			var elX = shX + L1 * scale; // Link 1 along x-axis (θ1 = 0)
			var elY = shY;
			var wrX = elX + L2 * scale * c2;
			var wrY = shY - L2 * scale * s2;

			// Draw link 1
			var link1 = s('line', { 'class': 'd-strong', x1: shX, y1: shY, x2: elX, y2: elY });
			// Draw link 2
			var link2 = s('line', { 'class': 'd-strong', x1: elX, y1: elY, x2: wrX, y2: wrY });
			svg.appendChild(link1);
			svg.appendChild(link2);

			// Joint circles
			var jShoulder = s('circle', { 'class': 'd-box', cx: shX, cy: shY, r: 6 });
			var jElbow = s('circle', { 'class': 'd-box', cx: elX, cy: elY, r: 5 });
			var jTool = s('circle', { 'class': 'd-box-gold', cx: wrX, cy: wrY, r: 6 });
			svg.appendChild(jShoulder);
			svg.appendChild(jElbow);
			svg.appendChild(jTool);

			// Labels on links
			var lblSh = s('text', { 'class': 'd-muted', x: shX, y: shY + 18, 'text-anchor': 'middle', 'font-size': '11px' });
			lblSh.textContent = 'Base (0,0)';
			var lblL1 = s('text', { 'class': 'd-muted', x: elX - 2, y: shY + 18, 'text-anchor': 'end', 'font-size': '11px' });
			lblL1.textContent = 'L1 = 0.4 m';
			// Past 120° the forearm folds back over L1, so its label moves to the left of the tool
			var lblL2 = th2Deg > 120 ? s('text', { 'class': 'd-muted', x: wrX - 8, y: wrY - 8, 'text-anchor': 'end' })
				: s('text', { 'class': 'd-muted', x: wrX + 6, y: wrY - 8, 'font-size': '11px' });
			lblL2.textContent = 'L2 = 0.3 m';
			svg.appendChild(lblSh);
			svg.appendChild(lblL1);
			svg.appendChild(lblL2);

			// Top math header
			var tDet = s('text', { 'class': 'd-title', x: 190, y: 22, 'text-anchor': 'middle', 'font-size': '12px' });
			tDet.textContent = 'det J = L1·L2·sin θ2 = 0.12 · sin(' + th2Deg + '°) = ' + detJ.toFixed(4) + ' m²';
			svg.appendChild(tDet);

			// Status banner
			var stat, sub;
			if (th2Deg === 0) {
				stat = 'SINGULARITY (fully stretched, r = 0.7 m): det\u00a0J\u00a0=\u00a00';
				sub = 'Arm loses radial motion; cannot move outward or inward';
			} else if (th2Deg === 180) {
				stat = 'SINGULARITY (fully folded, r = 0.1 m): det\u00a0J\u00a0=\u00a00';
				sub = 'Arm loses a direction of motion on the inner workspace boundary (det J = 0)';
			} else {
				stat = 'Radial v = 0.1 m/s: θ̇1 ≈ ' + Math.round(th1DotDeg) + '°/s, θ̇2 ≈ ' + Math.round(th2DotDeg) + '°/s';
				sub = 'Joint speeds grow like 1/θ2 as arm approaches singularity';
			}
			// Status box under the arm; its lines wrap and it grows to fit
			var bottom = flowCard(svg, 18, 146, 344, [['d-title', stat], ['d-muted', sub]],
				{ center: true, boxClass: (th2Deg === 0 || th2Deg === 180) ? 'd-box-gold' : 'd-box' });
			svg.setAttribute('viewBox', '0 0 ' + W + ' ' + (bottom + 6));

			readout.textContent = 'θ2 = ' + th2Deg + '° · Reach r = ' + reachR.toFixed(3) + ' m · det J = ' + detJ.toFixed(4) + ' m².' +
				(th2Deg === 0 ? ' Fully stretched singularity: det J = 0, tool loses the radial direction of motion.' :
				(th2Deg === 180 ? ' Fully folded singularity: det J = 0, inner circle boundary of reach ring.' :
				' For radial speed 0.1 m/s: θ̇1 = ' + Math.round(th1DotDeg) + '°/s, θ̇2 = ' + Math.round(th2DotDeg) + '°/s (grows like 1/θ2 near singularity).'));
		}

		sTheta2.input.addEventListener('input', draw);

		root.replaceChildren(frame('Jacobian singularity and joint speed limits', [
			h('p', { 'class': 'widget-note', text: 'det J = L1·L2·sin θ2 tells whether joints can move the tool in every direction. At θ2 = 0° (fully stretched) or 180° (fully folded), det J = 0: the arm drops from two directions of motion to one.' }),
			sTheta2.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Lens f-number and aperture throughput (lesson 7.1) ---------- */

	function initFNumberAperture(root) {
		var STOPS = [
			{ name: 'f/1.4', val: 1.4, relThroughput: 1.0, relArea: '100% (1/1)', dof: 'Shallow (wide cone)' },
			{ name: 'f/2', val: 2.0, relThroughput: 0.5, relArea: '50% (1/2)', dof: 'Shallow' },
			{ name: 'f/2.8', val: 2.8, relThroughput: 0.25, relArea: '25% (1/4)', dof: 'Moderate' },
			{ name: 'f/4', val: 4.0, relThroughput: 0.125, relArea: '12.5% (1/8)', dof: 'Moderate' },
			{ name: 'f/5.6', val: 5.6, relThroughput: 0.0625, relArea: '6.25% (1/16)', dof: 'Moderate' },
			{ name: 'f/8', val: 8.0, relThroughput: 0.03125, relArea: '3.13% (1/32)', dof: 'Deep (narrow cone)' },
			{ name: 'f/11', val: 11.0, relThroughput: 0.015625, relArea: '1.56% (1/64)', dof: 'Deep' },
			{ name: 'f/16', val: 16.0, relThroughput: 0.0078125, relArea: '0.78% (1/128)', dof: 'Very deep' }
		];

		var curIdx = 5; // Default f/8
		var fLen = 50; // 50 mm focal length lens

		var W = 380, H = 185;
		var svg = plotFrame(W, H, 'Lens aperture diameter, area, and optical light throughput across f-number stops');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var stopButtons = STOPS.map(function (stop, idx) {
			return button(stop.name, function () {
				curIdx = idx;
				draw();
			});
		});

		var buttons = h('div', { 'class': 'widget-buttons' }, stopButtons);

		function draw() {
			stopButtons.forEach(function (btn, idx) {
				btn.setAttribute('aria-pressed', String(idx === curIdx));
			});

			var stop = STOPS[curIdx];
			var diam = fLen / stop.val; // D = f / N

			svg.replaceChildren();

			// Lens barrel on left (center at 95, 95)
			var cx = 95, cy = 95, outerR = 60;
			var barrel = s('circle', { 'class': 'd-box', cx: cx, cy: cy, r: outerR });
			svg.appendChild(barrel);

			// Aperture iris opening
			var apR = outerR * (1.4 / stop.val);
			var irisOpening = s('circle', { 'class': 'd-box-gold', cx: cx, cy: cy, r: apR });
			svg.appendChild(irisOpening);

			// Iris blade lines
			for (var a = 0; a < 6; a++) {
				var ang = a * (Math.PI / 3);
				var bLine = s('line', {
					'class': 'd-line',
					x1: cx + apR * Math.cos(ang),
					y1: cy + apR * Math.sin(ang),
					x2: cx + outerR * Math.cos(ang + 0.4),
					y2: cy + outerR * Math.sin(ang + 0.4)
				});
				svg.appendChild(bLine);
			}

			var lblIris = s('text', { 'class': 'd-title', x: cx, y: cy - outerR - 6, 'text-anchor': 'middle', 'font-size': '13px' });
			lblIris.textContent = stop.name + ' Aperture';
			var lblD = s('text', { 'class': 'd-muted', x: cx, y: cy + outerR + 16, 'text-anchor': 'middle', 'font-size': '11px' });
			lblD.textContent = 'D = f / N = ' + diam.toFixed(1) + ' mm';
			svg.appendChild(lblIris);
			svg.appendChild(lblD);

			// Right comparison card (lines wrap inside it, so it grows when the font is wider)
			var bottom = flowCard(svg, 172, 14, 200, [
				['d-title', 'Optical Throughput'],
				['d-muted', 'f-number N = f / D (f = 50 mm)'],
				['d-text', 'Aperture diameter: ' + diam.toFixed(1) + ' mm'],
				['d-text', 'Light throughput:'],
				['d-title', stop.relArea],
				['d-muted', 'Depth of field: ' + stop.dof],
				['d-muted', 'Each stop: ×√2 f-number, ÷2 light']
			], { center: true, pad: 8 });
			svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Math.max(H, bottom + 8));

			readout.textContent = stop.name + ': Effective aperture diameter D = 50 mm / ' + stop.val + ' = ' + diam.toFixed(1) +
				' mm. Relative aperture area and light throughput = ' + stop.relArea + '. Depth of field is ' + stop.dof.toLowerCase() +
				'. Increasing the f-number by a factor of √2 halves the aperture area and reduces lens light throughput by a factor of two.';
		}

		root.replaceChildren(frame('f-number, aperture diameter, and light throughput', [
			h('p', { 'class': 'widget-note', text: 'The f-number of a lens is the ratio of its focal length to the effective aperture diameter. Increasing the f-number by √2 halves aperture area and cuts light throughput by a factor of 2.' }),
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Connected components presence and area check (lesson 7.5) ---------- */

	function initPresenceAreaCheck(root) {
		var sArea = slider('Observed CC_STAT_AREA', 'pa-area', 0, 7000, 100, 4500, ' px');

		var W = 380, H = 185;
		var svg = plotFrame(W, H, 'Connected component area CC_STAT_AREA classification against tolerance limits');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btnNom = button('Nominal gasket (4,500 px)', function () { sArea.input.value = 4500; draw(); });
		var btnTorn = button('Torn gasket (2,500 px)', function () { sArea.input.value = 2500; draw(); });
		var btnMiss = button('Missing part (0 px)', function () { sArea.input.value = 0; draw(); });
		var btnOver = button('Oversize / flash (5,800 px)', function () { sArea.input.value = 5800; draw(); });
		var btnLow = button('Min limit (4,000 px)', function () { sArea.input.value = 4000; draw(); });
		var btnHigh = button('Max limit (5,000 px)', function () { sArea.input.value = 5000; draw(); });

		var buttons = h('div', { 'class': 'widget-buttons' }, [btnNom, btnTorn, btnMiss, btnOver, btnLow, btnHigh]);

		// Lesson 7.5 limits:
		// min_expected_area = 4000 px, max_expected_area = 5000 px (nominal gasket: 4,500 px).
		// Observed component under 3,000 px indicates torn or missing gasket.
		var minArea = 4000, maxArea = 5000;

		function draw() {
			var area = Number(sArea.input.value);
			sArea.out.textContent = area + ' px';

			var isPass = (area >= minArea && area <= maxArea);
			var isTornOrMissing = (area < 3000);

			var verdict = isPass ? 'PASS' : 'REJECT';
			var reason = isPass ? 'Gasket present and within tolerance' :
				(area === 0 ? 'Missing part (0 px detected)' :
				(isTornOrMissing ? 'Torn or missing gasket (< 3,000 px)' :
				(area < minArea ? 'Under minimum area threshold' : 'Oversize component / excess flash')));

			svg.replaceChildren();
			svg.setAttribute('viewBox', '0 12 ' + W + ' 178');

			// Left: Part visual representation
			var partBox = s('rect', { 'class': 'd-box', x: 12, y: 25, width: 146, height: 150, rx: 4 });
			svg.appendChild(partBox);

			var tPartH = s('text', { 'class': 'd-muted', x: 85, y: 44, 'text-anchor': 'middle' });
			tPartH.textContent = 'Inspected Component';
			svg.appendChild(tPartH);

			// Label under the part drawing; wraps inside the box
			function partLabel(y, str) {
				var tl = s('text', { 'class': 'd-title', x: 85, y: y, 'text-anchor': 'middle' });
				tl.textContent = str;
				svg.appendChild(tl);
				wrapSvgText(tl, 134, 17);
			}

			var cx = 85, cy = 92;
			if (area === 0) {
				var cross1 = s('line', { 'class': 'd-line', x1: cx - 24, y1: cy - 24, x2: cx + 24, y2: cy + 24 });
				var cross2 = s('line', { 'class': 'd-line', x1: cx - 24, y1: cy + 24, x2: cx + 24, y2: cy - 24 });
				svg.appendChild(cross1); svg.appendChild(cross2);
				partLabel(cy + 44, 'No component found');
			} else if (isPass) {
				var ringOuter = s('circle', { 'class': 'd-box-gold', cx: cx, cy: cy, r: 32 });
				var ringInner = s('circle', { 'class': 'd-box', cx: cx, cy: cy, r: 18 });
				svg.appendChild(ringOuter); svg.appendChild(ringInner);
				partLabel(cy + 50, 'Intact gasket (' + area.toLocaleString('en-US') + ' px)');
			} else if (area < minArea) {
				var brokenArc = s('path', {
					'class': 'd-strong',
					d: 'M ' + (cx - 28) + ' ' + (cy + 12) + ' A 32 32 0 1 1 ' + (cx + 28) + ' ' + (cy + 12)
				});
				svg.appendChild(brokenArc);
				partLabel(cy + 50, isTornOrMissing ? 'Torn gasket (< 3,000 px)' : 'Under min area');
			} else {
				var ringOver = s('circle', { 'class': 'd-box-gold', cx: cx, cy: cy, r: 38 });
				var ringHole = s('circle', { 'class': 'd-box', cx: cx, cy: cy, r: 16 });
				svg.appendChild(ringOver); svg.appendChild(ringHole);
				partLabel(cy + 54, 'Oversize / excess flash');
			}

			// Right: Area bar and threshold limits
			var rBox = s('rect', { 'class': 'd-box', x: 166, y: 25, width: 202, height: 150, rx: 4 });
			svg.appendChild(rBox);

			var tRH = s('text', { 'class': 'd-title', x: 267, y: 44, 'text-anchor': 'middle' });
			tRH.textContent = 'CC_STAT_AREA check';
			svg.appendChild(tRH);

			// Bar scale: 0 to 7000 px maps to the bar width
			var barX = 182, barW = 170, maxVal = 7000;
			var barY = 66;

			var barBg = s('rect', { 'class': 'd-box', x: barX, y: barY, width: barW, height: 12, rx: 2 });
			// Accept band [4000, 5000]
			var passX = barX + (minArea / maxVal) * barW;
			var passW = ((maxArea - minArea) / maxVal) * barW;
			var barPass = s('rect', { 'class': 'd-box-gold', x: passX, y: barY, width: passW, height: 12, rx: 2 });

			// Indicator marker for observed area
			var curX = barX + (Math.min(maxVal, area) / maxVal) * barW;
			var curMarker = s('line', { 'class': 'd-strong', x1: curX, y1: barY - 4, x2: curX, y2: barY + 16 });
			var curDot = s('circle', { 'class': isPass ? 'd-box-gold' : 'd-box', cx: curX, cy: barY - 6, r: 3 });

			svg.appendChild(barBg);
			svg.appendChild(barPass);
			svg.appendChild(curMarker);
			svg.appendChild(curDot);

			// Limit labels sit outside the band so they never overlap
			var lblL = s('text', { 'class': 'd-muted', x: passX - 2, y: barY + 28, 'text-anchor': 'end' });
			lblL.textContent = '4,000';
			var lblH = s('text', { 'class': 'd-muted', x: passX + passW + 2, y: barY + 28, 'text-anchor': 'start' });
			lblH.textContent = '5,000';
			svg.appendChild(lblL);
			svg.appendChild(lblH);

			// Verdict badge box
			var vBadge = s('rect', {
				'class': isPass ? 'd-box-gold' : 'd-box',
				x: 178, y: 108, width: 178, height: 56, rx: 4
			});
			var tVerdict = s('text', { 'class': 'd-title', x: 267, y: 130, 'text-anchor': 'middle' });
			tVerdict.textContent = isPass ? 'PASS: ACCEPT' : 'FAIL: REJECT';
			var tSub = s('text', { 'class': 'd-muted', x: 267, y: 150, 'text-anchor': 'middle' });
			tSub.textContent = isPass ? 'Route part downstream' : 'Trigger robot reject routine';

			svg.appendChild(vBadge);
			svg.appendChild(tVerdict);
			svg.appendChild(tSub);
			wrapSvgText(tSub, 166, 14);

			readout.textContent = 'Observed CC_STAT_AREA = ' + area + ' px (expected: 4,500 px, tolerance: 4,000–5,000 px) · Verdict: ' +
				verdict + ' (' + reason + '). ' +
				(isPass ? 'Component passes presence check; robot continues regular cycle.' :
				'Observed area violates threshold limits, triggering an immediate robot reject routine.');
		}

		sArea.input.addEventListener('input', draw);

		root.replaceChildren(frame('connected components presence and area check', [
			h('p', { 'class': 'widget-note', text: 'OpenCV connectedComponentsWithStats outputs CC_STAT_AREA (component pixel area). If an expected 4,500 px gasket has an area under 3,000 px, it indicates a torn or missing gasket, triggering a reject routine.' }),
			sArea.row,
			buttons,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- EtherNet/IP implicit vs explicit messaging (lesson 8.2) ---------- */

	function initEthernetIpMessaging(root) {
		var mode = 'implicit'; // 'implicit' | 'explicit'
		var implicitSub = 'rpi'; // 'rpi' | 'cos'
		var explicitTask = 'fault'; // 'fault' | 'param' | 'firmware'

		var W = 380, H = 205;
		var svg = plotFrame(W, H, 'EtherNet/IP Implicit cyclic UDP versus Explicit acyclic TCP client-server messaging');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		var btnImplicit = button('Implicit (Cyclic UDP I/O)', function () { mode = 'implicit'; draw(); });
		var btnExplicit = button('Explicit (Acyclic TCP Client-Server)', function () { mode = 'explicit'; draw(); });

		var btnSub1 = button('Requested Packet Interval (RPI)', function () { implicitSub = 'rpi'; draw(); });
		var btnSub2 = button('Change-of-State (COS)', function () { implicitSub = 'cos'; draw(); });
		var btnExpFault = button('Read Fault Log', function () { explicitTask = 'fault'; draw(); });
		var btnExpParam = button('Reconfigure Drive Param', function () { explicitTask = 'param'; draw(); });
		var btnExpFw = button('Query Firmware Version', function () { explicitTask = 'firmware'; draw(); });

		var subControls = h('div', { 'class': 'widget-buttons' });

		// One field of the packet: a box with one or two centred labels.
		function field(x, w, cls, label, sub) {
			var yP = 38, hP = 44;
			svg.appendChild(s('rect', { 'class': cls, x: x, y: yP, width: w, height: hP, rx: 2 }));
			var t = s('text', { 'class': cls === 'd-box-gold' ? 'd-title' : 'd-muted', x: x + w / 2, y: yP + (sub ? 19 : 27), 'text-anchor': 'middle' });
			t.textContent = label;
			svg.appendChild(t);
			if (sub) {
				var ts = s('text', { 'class': 'd-muted', x: x + w / 2, y: yP + 36, 'text-anchor': 'middle' });
				ts.textContent = sub;
				svg.appendChild(ts);
			}
		}

		// The description card: lines flow down and wrap inside the card, which grows to fit them.
		function card(lines) {
			svg.setAttribute('viewBox', '0 0 ' + W + ' ' + (flowCard(svg, 18, 92, 344, lines) + 8));
		}

		function draw() {
			btnImplicit.setAttribute('aria-pressed', String(mode === 'implicit'));
			btnExplicit.setAttribute('aria-pressed', String(mode === 'explicit'));

			subControls.replaceChildren();
			if (mode === 'implicit') {
				btnSub1.setAttribute('aria-pressed', String(implicitSub === 'rpi'));
				btnSub2.setAttribute('aria-pressed', String(implicitSub === 'cos'));
				subControls.appendChild(btnSub1);
				subControls.appendChild(btnSub2);
			} else {
				btnExpFault.setAttribute('aria-pressed', String(explicitTask === 'fault'));
				btnExpParam.setAttribute('aria-pressed', String(explicitTask === 'param'));
				btnExpFw.setAttribute('aria-pressed', String(explicitTask === 'firmware'));
				subControls.appendChild(btnExpFault);
				subControls.appendChild(btnExpParam);
				subControls.appendChild(btnExpFw);
			}

			svg.replaceChildren();

			// Header title
			var tH = s('text', { 'class': 'd-title', x: 190, y: 22, 'text-anchor': 'middle' });
			tH.textContent = mode === 'implicit' ? 'Implicit Messaging (UDP / Lightweight I/O)' : 'Explicit Messaging (TCP / Message Router)';
			svg.appendChild(tH);

			if (mode === 'implicit') {
				// Packet stack diagram: Eth, IP and UDP headers, then the I/O payload (no field sizes: the lesson gives none)
				field(18, 48, 'd-box', 'Eth');
				field(68, 48, 'd-box', 'IP');
				field(118, 50, 'd-box-gold', 'UDP');
				field(170, 192, 'd-box-gold', 'Pure I/O Payload', '(no protocol headers)');

				card([
					['d-title', 'Transport: UDP (User Datagram Protocol)'],
					['d-text', 'Connection established at startup: scanner and adapter'],
					['d-muted', 'Offsets pre-understood: no protocol decoding headers required'],
					['d-title', implicitSub === 'cos' ?
						'Mode: Change-of-State (COS) - transmits immediately upon transition' :
						'Mode: Requested Packet Interval (RPI) - regular cyclic production'],
					['d-muted', 'Purpose: Deterministic real-time I/O control for robotics & PLCs']
				]);

				readout.textContent = 'Implicit Messaging in EtherNet/IP: Time-critical connected communication that transports I/O data using UDP without embedded protocol headers. Both scanner (PLC) and adapter (robot) understand byte offsets beforehand. Data produced at the Requested Packet Interval (RPI) or on Change of State (COS) for fast cyclic control.';
			} else {
				// Explicit packet stack diagram: Eth, IP and TCP headers, the Message Router request, then data
				field(16, 32, 'd-box', 'Eth');
				field(50, 32, 'd-box', 'IP');
				field(84, 42, 'd-box-gold', 'TCP');
				field(128, 176, 'd-box-gold', 'Message Router', 'Service|Class|Inst|Attr');
				field(306, 58, 'd-box', 'Data');

				card([
					['d-title', 'Transport: TCP (Transmission Control Protocol)'],
					['d-text', 'Addressed to: Message Router object (request-reply client-server)'],
					['d-muted', 'Headers: explicit Service, Class ID, Instance ID, Attribute ID'],
					['d-title', explicitTask === 'fault' ? 'Selected task: Reading fault logs (acyclic diagnostic query)' :
						(explicitTask === 'param' ? 'Selected task: Reconfiguring drive parameters (acyclic setting)' :
						'Selected task: Querying firmware version (acyclic identification)')],
					['d-muted', 'Features: Reliable delivery through point-to-point connections with error retries']
				]);

				readout.textContent = 'Explicit Messaging in EtherNet/IP: Request-reply client-server transactions over TCP addressed to the Message Router object. Includes explicit descriptions of requested Service, Object Class, Instance number, and Attribute identifier with TCP error checking and retries for acyclic parameter/diagnostic tasks.';
			}
		}

		var mainButtons = h('div', { 'class': 'widget-buttons' }, [btnImplicit, btnExplicit]);

		root.replaceChildren(frame('EtherNet/IP implicit vs explicit messaging', [
			h('p', { 'class': 'widget-note', text: 'EtherNet/IP separates communications into Implicit messaging (lightweight cyclic UDP for I/O data without embedded headers) and Explicit messaging (acyclic TCP client-server transactions addressed to the Message Router).' }),
			mainButtons,
			subControls,
			svg,
			readout
		]));

		draw();
	}

	/* ---------- Field-of-view calculator from lesson 7.1 ---------- */

	function initFov(root) {
		var sw = slider('Sensor width H', 'fov-h', 3, 36, 0.1, 8.8, ' mm');
		var fl = slider('Focal length f', 'fov-f', 4, 100, 1, 35, ' mm');
		var wd = slider('Working distance WD', 'fov-wd', 50, 2000, 10, 500, ' mm');
		var svg = plotFrame(380, 190, 'Field of view sketch');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		function draw() {
			var H = Number(sw.input.value), f = Number(fl.input.value), D = Number(wd.input.value);
			sw.out.textContent = H + ' mm';
			fl.out.textContent = f + ' mm';
			wd.out.textContent = D + ' mm';
			var afov = 2 * Math.atan(H / (2 * f)) * 180 / Math.PI;
			var fov = 2 * D * Math.tan(afov * Math.PI / 360);
			var a = afov.toFixed(1), fv = Math.round(fov);
			svg.setAttribute('aria-label', 'Field of view sketch, not to scale: sensor width ' + H + ' mm, focal length ' + f +
				' mm, working distance ' + D + ' mm give an angular field of view of ' + a + ' degrees and a field of view of ' + fv + ' mm.');
			svg.replaceChildren();
			var cy = 90, lx = 120, ox = 330;
			// object plane and FOV extent (schematic)
			svg.appendChild(s('line', { 'class': 'd-line', x1: ox, y1: cy - 62, x2: ox, y2: cy + 62 }));
			svg.appendChild(s('line', { 'class': 'd-strong', x1: ox + 14, y1: cy - 60, x2: ox + 14, y2: cy + 60 }));
			// rays through the lens centre to the object plane edges
			svg.appendChild(s('line', { 'class': 'd-line', x1: lx, y1: cy, x2: ox, y2: cy - 60 }));
			svg.appendChild(s('line', { 'class': 'd-line', x1: lx, y1: cy, x2: ox, y2: cy + 60 }));
			svg.appendChild(s('line', { 'class': 'd-line', x1: 50, y1: cy - 18, x2: lx, y2: cy, 'stroke-dasharray': '3 3' }));
			svg.appendChild(s('line', { 'class': 'd-line', x1: 50, y1: cy + 18, x2: lx, y2: cy, 'stroke-dasharray': '3 3' }));
			// sensor
			svg.appendChild(s('rect', { 'class': 'd-box-gold', x: 42, y: cy - 18, width: 8, height: 36 }));
			// lens
			svg.appendChild(s('ellipse', { 'class': 'd-box', cx: lx, cy: cy, rx: 7, ry: 28 }));
			// AFOV arc
			svg.appendChild(s('path', { 'class': 'd-strong', d: 'M ' + (lx + 38) + ' ' + (cy - 12) + ' A 40 40 0 0 1 ' + (lx + 38) + ' ' + (cy + 12) }));
			var t;
			t = s('text', { 'class': 'd-title', x: lx + 46, y: cy + 4, 'font-size': '13' }); t.textContent = 'AFOV ' + a + '°'; svg.appendChild(t);
			t = s('text', { 'class': 'd-title', x: ox + 8, y: cy - 66, 'text-anchor': 'end', 'font-size': '13' }); t.textContent = 'FOV ' + fv + ' mm'; svg.appendChild(t);
			t = s('text', { 'class': 'd-muted', x: 46, y: cy + 36, 'text-anchor': 'middle' }); t.textContent = 'Sensor H'; svg.appendChild(t);
			t = s('text', { 'class': 'd-muted', x: lx, y: cy - 36, 'text-anchor': 'middle' }); t.textContent = 'Lens f'; svg.appendChild(t);
			svg.appendChild(s('line', { 'class': 'd-line', x1: lx, y1: cy + 74, x2: ox, y2: cy + 74 }));
			t = s('text', { 'class': 'd-muted', x: (lx + ox) / 2, y: cy + 90, 'text-anchor': 'middle' }); t.textContent = 'WD ' + D + ' mm (not to scale)'; svg.appendChild(t);
			readout.textContent = 'AFOV = 2·atan(H / 2f) = 2·atan(' + H + ' / ' + (2 * f) + ') = ' + a + '°. FOV = 2·WD·tan(AFOV / 2) = ' +
				fv + ' mm (the same as H·WD / f).';
		}
		[sw, fl, wd].forEach(function (c) { c.input.addEventListener('input', draw); });
		root.replaceChildren(frame('field of view', [
			sw.row, fl.row, wd.row, svg, readout,
			h('p', { 'class': 'widget-note', text: 'Approximation: focal length is measured from the lens’s rear principal plane, which is rarely at its mechanical back.' })
		]));
		draw();
	}

	/* ---------- VLANs: access ports and a trunk port from lesson 8.6 ---------- */

	function initVlan(root) {
		var trunk = false;
		var svg = plotFrame(380, 262, 'VLAN diagram');
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var bAcc = button('Access ports', function () { trunk = false; draw(); });
		var bTrk = button('Trunk port', function () { trunk = true; draw(); });

		function txt(cls, x, y, str, anchor, size) {
			var t = s('text', { 'class': cls, x: x, y: y });
			if (anchor) t.setAttribute('text-anchor', anchor);
			if (size) t.setAttribute('font-size', size);
			t.textContent = str;
			svg.appendChild(t);
		}
		function draw() {
			bAcc.setAttribute('aria-pressed', String(!trunk));
			bTrk.setAttribute('aria-pressed', String(trunk));
			svg.replaceChildren();
			// devices
			svg.appendChild(s('rect', { 'class': 'd-box', x: 10, y: 8, width: 130, height: 40, rx: 4 }));
			txt('d-title', 75, 24, 'Robot controller', 'middle', '12');
			txt('d-muted', 75, 40, 'motion traffic', 'middle');
			svg.appendChild(s('rect', { 'class': 'd-box-gold', x: 240, y: 8, width: 130, height: 40, rx: 4 }));
			txt('d-title', 305, 24, 'HMI', 'middle', '12');
			txt('d-muted', 305, 40, 'display traffic', 'middle');
			// managed switch with two VLANs inside
			svg.appendChild(s('rect', { 'class': 'd-box', x: 40, y: 90, width: 300, height: 80, rx: 4 }));
			txt('d-muted', 190, 105, 'Managed switch', 'middle');
			svg.appendChild(s('rect', { 'class': 'd-box', x: 55, y: 115, width: 130, height: 45, rx: 4 }));
			txt('d-title', 120, 142, 'VLAN 20', 'middle', '13');
			svg.appendChild(s('rect', { 'class': 'd-box-gold', x: 195, y: 115, width: 130, height: 45, rx: 4 }));
			txt('d-title', 260, 142, 'VLAN 30', 'middle', '13');
			// access ports
			svg.appendChild(s('line', { 'class': 'd-strong', x1: 75, y1: 48, x2: 75, y2: 115 }));
			svg.appendChild(s('line', { stroke: 'var(--wp-gold-text)', 'stroke-width': 2.5, fill: 'none', x1: 305, y1: 48, x2: 305, y2: 115 }));
			txt('d-muted', 82, 72, 'access: VLAN 20');
			txt('d-muted', 298, 72, 'access: VLAN 30', 'end');
			if (trunk) {
				svg.appendChild(s('rect', { 'class': 'd-box', x: 110, y: 214, width: 160, height: 38, rx: 4 }));
				txt('d-title', 190, 237, 'Other switch', 'middle', '12');
				svg.appendChild(s('line', { 'class': 'd-strong', x1: 180, y1: 170, x2: 180, y2: 214 }));
				svg.appendChild(s('line', { stroke: 'var(--wp-gold-text)', 'stroke-width': 2.5, fill: 'none', x1: 200, y1: 170, x2: 200, y2: 214 }));
				txt('d-title', 212, 188, 'Trunk port (uplink)', 'start', '12');
				txt('d-muted', 212, 204, 'VLAN 20 + VLAN 30, tagged');
			}
			var label = trunk
				? 'Trunk view. The robot controller is on an access port in VLAN 20 and the HMI on an access port in VLAN 30. A trunk port to another switch carries both VLAN 20 and VLAN 30.'
				: 'Access ports view. The robot controller is on an access port that carries only VLAN 20 and the HMI on an access port that carries only VLAN 30. The two VLANs are separate broadcast domains on the same switch.';
			svg.setAttribute('aria-label', label);
			readout.textContent = trunk
				? 'A trunk carries several VLANs. If a device can talk a port into becoming a trunk, it can reach VLANs it should not see, so device ports stay static access ports.'
				: 'Each device’s access port carries only its own VLAN. VLAN 20 and VLAN 30 are separate broadcast domains on the same switch.';
		}
		root.replaceChildren(frame('VLANs on one switch', [
			h('div', { 'class': 'widget-buttons' }, [bAcc, bTrk]), svg, readout
		]));
		draw();
	}

// ---- costmap-inflation (step 68) ----
// Placeholder text: The costmap inflation widget needs JavaScript. With it on, you can adjust inflation_radius and robot_radius, move the robot across the grid, and switch between global and local costmaps.

// Facts used (from robotics-10-2.html):
// - Line 220: "In Nav2 the environmental representation is a costmap: a regular 2D grid of cells, each holding a cost from unknown, free, occupied or inflated."
// - Line 220: "The costmap is searched to compute a global plan, or sampled to compute local control efforts."
// - Line 223-224: "Four dark cells in the middle are occupied by an obstacle, the ring of cells around them is inflated, a few cells at the edge are marked unknown and the rest are free. A circle shows the robot footprint" (legend labels: free, occupied, inflated, unknown, ?, robot).
// - Line 226: "The inflation layer adds cost around obstacles."
// - Line 234: "The inflation layer is one of those rule-based layers. It places a decaying cost around obstacles, which makes it more costly to travel near a collision. Its inflation_radius parameter sets the radius to inflate around lethal obstacles."
// - Line 239: "Nav2 keeps a global and a local view. The planner has access to a global environmental representation, and the controller to a local one. The behavior server subscribes to the local costmap instead of building its own, because costmaps are computationally expensive to duplicate."
// - Line 242: "The costmap also needs the robot's shape. The footprint is set either as a circle of radius robot_radius or, for a non-circular robot, as a list of points called footprint that describes a polygon."

function initCostmapInflation(root) {
	var COLS = 20, ROWS = 12, CELL = 20;
	var GX = 12, GY = 36;
	var W = 560, H = 320;
	// Phones: the legend moves under the grid and the text grows, so the canvas is 424 x 396 instead.
	var narrow = isNarrowWidget(root);
	var clipId = 'cm-grid-clip-' + Math.random().toString(36).slice(2, 8);

	var viewMode = 'global'; // 'global' | 'local'
	var robotC = 3, robotR = 6;

	var sInfl = slider('inflation_radius (cells)', 'cm-inflation', 0, 5, 0.5, 2.5, '');
	var sRobot = slider('robot_radius (cells)', 'cm-robot', 0.5, 2.5, 0.5, 1.0, '');

	var svg = plotFrame(W, H, 'Top-down 2D costmap grid showing free, inflated, occupied, and unknown cells with a circular robot footprint');
	var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

	// Static cell map: 'free' | 'occupied' | 'unknown'
	var baseGrid = [];
	var occupiedCells = [];
	for (var r = 0; r < ROWS; r++) {
		baseGrid[r] = [];
		for (var c = 0; c < COLS; c++) {
			var isWall = (c === 13 && r >= 2 && r <= 8);
			var isObstacle = (c >= 7 && c <= 8 && r >= 5 && r <= 6);
			var isUnknown = ((c >= 18 && r <= 3) || (c === 19 && r >= 4 && r <= 5));
			if (isWall || isObstacle) {
				baseGrid[r][c] = 'occupied';
				occupiedCells.push({ c: c, r: r });
			} else if (isUnknown) {
				baseGrid[r][c] = 'unknown';
			} else {
				baseGrid[r][c] = 'free';
			}
		}
	}

	function nearestOccupiedDist(c, r) {
		var minD = Infinity;
		for (var i = 0; i < occupiedCells.length; i++) {
			var o = occupiedCells[i];
			var d = Math.hypot(c - o.c, r - o.r);
			if (d < minD) minD = d;
		}
		return minD;
	}

	function footprintOverlapsOccupied(rx, ry, radius) {
		for (var i = 0; i < occupiedCells.length; i++) {
			var o = occupiedCells[i];
			var dx = Math.max(o.c - rx, 0, rx - (o.c + 1));
			var dy = Math.max(o.r - ry, 0, ry - (o.r + 1));
			if (Math.hypot(dx, dy) < radius - 1e-6) return true;
		}
		return false;
	}

	function inLocalView(c, r) {
		return Math.abs(c - robotC) <= 4 && Math.abs(r - robotR) <= 3;
	}

	function moveRobot(dc, dr) {
		var nc = Math.max(0, Math.min(COLS - 1, robotC + dc));
		var nr = Math.max(0, Math.min(ROWS - 1, robotR + dr));
		if (nc === robotC && nr === robotR) return;
		robotC = nc;
		robotR = nr;
		draw();
	}

	var btnGlobal = button('Global costmap', function () { viewMode = 'global'; draw(); }, 'Show global costmap view for the planner');
	var btnLocal = button('Local costmap', function () { viewMode = 'local'; draw(); }, 'Show local costmap view for the controller and behavior server');

	var btnLeft = button('← Left', function () { moveRobot(-1, 0); }, 'Move robot one cell left');
	var btnUp = button('↑ Up', function () { moveRobot(0, -1); }, 'Move robot one cell up');
	var btnDown = button('↓ Down', function () { moveRobot(0, 1); }, 'Move robot one cell down');
	var btnRight = button('→ Right', function () { moveRobot(1, 0); }, 'Move robot one cell right');

	var viewButtons = h('div', { 'class': 'widget-buttons' }, [btnGlobal, btnLocal]);
	var moveButtons = h('div', { 'class': 'widget-buttons' }, [btnLeft, btnUp, btnDown, btnRight]);

	function drawLegend() {
		var lx = 424, ly = 36, lw = 124;

		svg.appendChild(s('rect', { 'class': 'd-box', x: lx, y: ly, width: lw, height: 166, rx: 4 }));
		var lTitle = s('text', { 'class': 'd-title', x: lx + 10, y: ly + 20, 'font-size': '13' });
		lTitle.textContent = 'Cell cost';
		svg.appendChild(lTitle);

		// free
		svg.appendChild(s('rect', {
			'class': 'd-box',
			x: lx + 10, y: ly + 32, width: 16, height: 16,
			style: 'stroke: var(--wp-border); stroke-width: 1;'
		}));
		var tFree = s('text', { x: lx + 34, y: ly + 44, 'font-size': '12', style: 'fill: var(--wp-text); font-family: var(--wp-sans);' });
		tFree.textContent = 'free';
		svg.appendChild(tFree);

		// inflated (decaying cost)
		svg.appendChild(s('rect', {
			'class': 'd-box-gold',
			x: lx + 10, y: ly + 58, width: 16, height: 16
		}));
		svg.appendChild(s('rect', {
			x: lx + 10, y: ly + 58, width: 8, height: 16,
			style: 'fill: var(--wp-gold-text); fill-opacity: 0.52;'
		}));
		svg.appendChild(s('rect', {
			x: lx + 18, y: ly + 58, width: 8, height: 16,
			style: 'fill: var(--wp-gold-text); fill-opacity: 0.22;'
		}));
		var tInf = s('text', { x: lx + 34, y: ly + 69, 'font-size': '12', style: 'fill: var(--wp-text); font-family: var(--wp-sans);' });
		tInf.textContent = 'inflated';
		var tInfSub = s('text', { 'class': 'd-muted', x: lx + 34, y: ly + 82, 'font-size': '11' });
		tInfSub.textContent = '(decaying cost)';
		svg.appendChild(tInf);
		svg.appendChild(tInfSub);

		// occupied (lethal)
		svg.appendChild(s('rect', {
			'class': 'd-box',
			x: lx + 10, y: ly + 96, width: 16, height: 16,
			style: 'fill: var(--wp-link); stroke: var(--wp-link); stroke-width: 1;'
		}));
		var tOcc = s('text', { x: lx + 34, y: ly + 107, 'font-size': '12', style: 'fill: var(--wp-text); font-family: var(--wp-sans);' });
		tOcc.textContent = 'occupied';
		var tOccSub = s('text', { 'class': 'd-muted', x: lx + 34, y: ly + 120, 'font-size': '11' });
		tOccSub.textContent = '(lethal)';
		svg.appendChild(tOcc);
		svg.appendChild(tOccSub);

		// unknown
		svg.appendChild(s('rect', {
			'class': 'd-box',
			x: lx + 10, y: ly + 134, width: 16, height: 16,
			style: 'stroke: var(--wp-border); stroke-width: 1;'
		}));
		var tQ = s('text', { 'class': 'd-muted', x: lx + 18, y: ly + 146, 'text-anchor': 'middle', 'font-size': '12' });
		tQ.textContent = '?';
		var tUnk = s('text', { x: lx + 34, y: ly + 146, 'font-size': '12', style: 'fill: var(--wp-text); font-family: var(--wp-sans);' });
		tUnk.textContent = 'unknown';
		svg.appendChild(tQ);
		svg.appendChild(tUnk);

		// Robot footprint legend
		svg.appendChild(s('rect', { 'class': 'd-box', x: lx, y: 212, width: lw, height: 64, rx: 4 }));
		svg.appendChild(s('circle', {
			'class': 'd-strong',
			cx: lx + 20, cy: 234, r: 9,
			style: 'fill: var(--wp-bg); fill-opacity: 0.6;'
		}));
		svg.appendChild(s('circle', {
			cx: lx + 20, cy: 234, r: 2.5,
			style: 'fill: var(--wp-link);'
		}));
		var tRob = s('text', { x: lx + 36, y: 238, 'font-size': '12', style: 'fill: var(--wp-text); font-family: var(--wp-sans);' });
		tRob.textContent = 'robot';
		var tRad = s('text', { 'class': 'd-muted', x: lx + 10, y: 260, 'font-size': '11' });
		tRad.textContent = 'robot_radius';
		svg.appendChild(tRob);
		svg.appendChild(tRad);
	}

	function drawLegendNarrow() {
		var TXT = 'fill: var(--wp-text); font-family: var(--wp-sans); font-size: 16px;';
		function label(x, y, main, sub) {
			var t = s('text', { x: x, y: y, style: TXT });
			t.textContent = main;
			if (sub) {
				var ts = s('tspan', { style: 'fill: var(--wp-text-muted);' });
				ts.textContent = ' ' + sub;
				t.appendChild(ts);
			}
			svg.appendChild(t);
		}
		var c1 = GX, c2 = GX + 190, y1 = 290, y2 = 316, y3 = 342;
		svg.appendChild(s('rect', { 'class': 'd-box', x: c1, y: y1, width: 16, height: 16, style: 'stroke: var(--wp-border); stroke-width: 1;' }));
		label(c1 + 24, y1 + 13, 'free');
		svg.appendChild(s('rect', { 'class': 'd-box-gold', x: c2, y: y1, width: 16, height: 16 }));
		svg.appendChild(s('rect', { x: c2, y: y1, width: 8, height: 16, style: 'fill: var(--wp-gold-text); fill-opacity: 0.52;' }));
		svg.appendChild(s('rect', { x: c2 + 8, y: y1, width: 8, height: 16, style: 'fill: var(--wp-gold-text); fill-opacity: 0.22;' }));
		label(c2 + 24, y1 + 13, 'inflated', '(decaying cost)');
		svg.appendChild(s('rect', { 'class': 'd-box', x: c1, y: y2, width: 16, height: 16, style: 'fill: var(--wp-link); stroke: var(--wp-link); stroke-width: 1;' }));
		label(c1 + 24, y2 + 13, 'occupied', '(lethal)');
		svg.appendChild(s('rect', { 'class': 'd-box', x: c2, y: y2, width: 16, height: 16, style: 'stroke: var(--wp-border); stroke-width: 1;' }));
		var q = s('text', { 'class': 'd-muted', x: c2 + 8, y: y2 + 12, 'text-anchor': 'middle' });
		q.textContent = '?';
		svg.appendChild(q);
		label(c2 + 24, y2 + 13, 'unknown');
		svg.appendChild(s('circle', { 'class': 'd-strong', cx: c1 + 8, cy: y3 + 8, r: 8, style: 'fill: var(--wp-bg); fill-opacity: 0.6;' }));
		svg.appendChild(s('circle', { cx: c1 + 8, cy: y3 + 8, r: 2.5, style: 'fill: var(--wp-link);' }));
		label(c1 + 24, y3 + 13, 'robot', '(circle: robot_radius)');
	}

	function draw() {
		svg.setAttribute('viewBox', narrow ? '0 0 424 396' : '0 0 ' + W + ' ' + H);
		var inflR = Number(sInfl.input.value);
		var robR = Number(sRobot.input.value);
		sInfl.out.textContent = inflR.toFixed(1);
		sRobot.out.textContent = robR.toFixed(1);

		btnGlobal.setAttribute('aria-pressed', String(viewMode === 'global'));
		btnLocal.setAttribute('aria-pressed', String(viewMode === 'local'));

		svg.replaceChildren();

		// Clip path so the robot circle stays cleanly inside the grid area
		var defs = s('defs', {});
		var clip = s('clipPath', { id: clipId });
		clip.appendChild(s('rect', { x: GX, y: GY, width: COLS * CELL, height: ROWS * CELL }));
		defs.appendChild(clip);
		svg.appendChild(defs);

		// Top heading
		var heading = s('text', { 'class': 'd-title', x: GX, y: narrow ? 24 : 22, 'font-size': '14' });
		if (narrow) heading.setAttribute('style', 'font-size: 17px;');
		heading.textContent = viewMode === 'global'
			? 'Global costmap (planner: global plan)'
			: 'Local costmap (controller & behavior)';
		svg.appendChild(heading);

		// Grid cells
		var centreState = 'free';
		for (var r = 0; r < ROWS; r++) {
			for (var c = 0; c < COLS; c++) {
				var base = baseGrid[r][c];
				var state = base;
				var decay = 0;
				if (base === 'free' && inflR > 0) {
					var dist = nearestOccupiedDist(c, r);
					if (dist <= inflR) {
						state = 'inflated';
						decay = Math.max(0.10, Math.min(0.62, 0.62 * Math.exp(-0.85 * Math.max(0, dist - 1))));
					}
				}
				if (c === robotC && r === robotR) {
					centreState = state;
				}

				var x = GX + c * CELL;
				var y = GY + r * CELL;
				var dimmed = (viewMode === 'local' && !inLocalView(c, r));
				var cellOpacity = dimmed ? '0.24' : '1';

				var rectAttrs = {
					x: x, y: y, width: CELL, height: CELL,
					style: 'cursor: pointer; opacity: ' + cellOpacity + '; stroke: var(--wp-border); stroke-width: 0.8;'
				};
				if (state === 'occupied') {
					rectAttrs['class'] = 'd-box';
					rectAttrs.style = 'cursor: pointer; opacity: ' + cellOpacity + '; fill: var(--wp-link); stroke: var(--wp-link); stroke-width: 0.8;';
				} else if (state === 'inflated') {
					rectAttrs['class'] = 'd-box';
					rectAttrs.style = 'cursor: pointer; opacity: ' + cellOpacity + '; fill: var(--wp-bg); stroke: var(--wp-border); stroke-width: 0.8;';
				} else {
					rectAttrs['class'] = 'd-box';
				}

				var rect = s('rect', rectAttrs);
				(function (cc, rr) {
					rect.addEventListener('click', function () {
						robotC = cc;
						robotR = rr;
						draw();
					});
				})(c, r);
				svg.appendChild(rect);

				if (state === 'inflated') {
					var overlay = s('rect', {
						x: x, y: y, width: CELL, height: CELL,
						style: 'pointer-events: none; fill: var(--wp-gold-text); fill-opacity: ' + decay.toFixed(2) + '; opacity: ' + cellOpacity + ';'
					});
					svg.appendChild(overlay);
				} else if (state === 'unknown') {
					var qMark = s('text', {
						'class': 'd-muted',
						x: x + CELL / 2, y: y + CELL / 2 + 4,
						'text-anchor': 'middle',
						'font-size': '12',
						style: 'pointer-events: none; opacity: ' + cellOpacity + ';'
					});
					qMark.textContent = '?';
					svg.appendChild(qMark);
				}
			}
		}

		// View frame (global full grid vs local window around robot)
		if (viewMode === 'global') {
			svg.appendChild(s('rect', {
				'class': 'd-strong',
				x: GX, y: GY, width: COLS * CELL, height: ROWS * CELL,
				style: 'pointer-events: none; fill: none;'
			}));
		} else {
			var lc0 = Math.max(0, robotC - 4);
			var lc1 = Math.min(COLS - 1, robotC + 4);
			var lr0 = Math.max(0, robotR - 3);
			var lr1 = Math.min(ROWS - 1, robotR + 3);
			svg.appendChild(s('rect', {
				'class': 'd-strong',
				x: GX + lc0 * CELL, y: GY + lr0 * CELL,
				width: (lc1 - lc0 + 1) * CELL, height: (lr1 - lr0 + 1) * CELL,
				'stroke-dasharray': '5 3',
				style: 'pointer-events: none; fill: none;'
			}));
		}

		// Robot footprint circle
		var rx = robotC + 0.5;
		var ry = robotR + 0.5;
		var footprintHit = footprintOverlapsOccupied(rx, ry, robR);
		var inCollision = (centreState === 'occupied' || footprintHit);

		var robotGroup = s('g', { 'clip-path': 'url(#' + clipId + ')', style: 'pointer-events: none;' });
		var cx = GX + rx * CELL;
		var cy = GY + ry * CELL;
		var rPx = robR * CELL;

		if (inCollision) {
			robotGroup.appendChild(s('circle', {
				cx: cx, cy: cy, r: rPx,
				style: 'fill: var(--wp-gold-soft); fill-opacity: 0.45; stroke: var(--wp-bg); stroke-width: 4.5;'
			}));
			robotGroup.appendChild(s('circle', {
				cx: cx, cy: cy, r: rPx,
				'stroke-dasharray': '5 3',
				style: 'fill: none; stroke: var(--wp-gold-text); stroke-width: 2.5;'
			}));
		} else {
			robotGroup.appendChild(s('circle', {
				'class': 'd-strong',
				cx: cx, cy: cy, r: rPx,
				style: 'fill: var(--wp-bg); fill-opacity: 0.35;'
			}));
		}

		robotGroup.appendChild(s('circle', {
			cx: cx, cy: cy, r: 3,
			style: 'fill: ' + (inCollision ? 'var(--wp-gold-text)' : 'var(--wp-link)') + '; stroke: var(--wp-bg); stroke-width: 1;'
		}));
		svg.appendChild(robotGroup);

		// Bottom instruction inside SVG
		var hint = s('text', { 'class': 'd-muted', x: GX, y: narrow ? 384 : 298, 'font-size': '12' });
		if (narrow) hint.setAttribute('style', 'font-size: 16px;');
		hint.textContent = 'Click any cell or use buttons to move robot';
		svg.appendChild(hint);

		if (narrow) drawLegendNarrow(); else drawLegend();

		// Readout text (only lesson terms)
		var centreDesc;
		if (centreState === 'occupied') {
			centreDesc = 'occupied (in collision)';
		} else if (footprintHit) {
			centreDesc = (centreState === 'inflated' ? 'in inflated cost (decaying cost)' : centreState) +
				', and robot_radius overlaps an occupied cell (in collision)';
		} else if (centreState === 'inflated') {
			centreDesc = 'in inflated cost (decaying cost)';
		} else if (centreState === 'unknown') {
			centreDesc = 'unknown';
		} else {
			centreDesc = 'free';
		}

		var viewDesc = viewMode === 'global'
			? 'Global costmap: used by the planner to compute a global plan.'
			: 'Local costmap: local view used by the controller and subscribed to by the behavior server.';

		readout.textContent = 'Robot center cell is ' + centreDesc + '. ' +
			'inflation_radius = ' + inflR.toFixed(1) + ' cells, robot_radius = ' + robR.toFixed(1) + ' cells. ' +
			viewDesc;
	}

	sInfl.input.addEventListener('input', draw);
	sRobot.input.addEventListener('input', draw);

	root.replaceChildren(frame('Costmap inflation and robot footprint', [
		h('p', { 'class': 'widget-note', text: 'The inflation layer places an exponentially decaying cost around lethal obstacles up to inflation_radius (cell shading is schematic). Nav2 keeps a global view for the planner and a local view for the controller and behavior server.' }),
		viewButtons,
		sInfl.row,
		sRobot.row,
		moveButtons,
		svg,
		readout
	]));

	draw();
	if (window.ResizeObserver) new ResizeObserver(function () {
		var n = isNarrowWidget(root);
		if (n !== narrow) { narrow = n; draw(); }
	}).observe(root);
}

// ---- launch-tree (step 68) ----
// Placeholder text: The launch tree needs JavaScript. With it on, you can inspect the mimic launch tree, test launch arguments, and see which parameter values survive a node restart.

// Facts used (from robotics-4-7.html):
// - L256-287, L289, L301-333, L337-339: turtlesim_mimic_launch.py defines generate_launch_description() returning a LaunchDescription with three Node actions (no launch arguments declared):
//   1) L264-270: package='turtlesim', namespace='turtlesim1', executable='turtlesim_node', name='sim', arguments=['--ros-args', '--log-level', 'info']
//   2) L271-277: package='turtlesim', namespace='turtlesim2', executable='turtlesim_node', name='sim', ros_arguments=['--log-level', 'warn']
//   3) L278-286: package='turtlesim', executable='mimic', name='mimic', remappings=[('/input/pose', '/turtlesim1/turtle1/pose'), ('/output/cmd_vel', '/turtlesim2/turtle1/cmd_vel')]
// - L292, L313, L317, L321, L330, L546: Full node names are /turtlesim1/sim and /turtlesim2/sim (plus mimic), and topics are prefixed by each namespace (e.g. /turtlesim1/turtle1/pose). "Unique namespaces allow the system to start two nodes without node name or topic name conflicts." (L292); "two nodes with the same name and no distinct namespaces clash; unique namespaces avoid node and topic name conflicts." (L546)
// - L295, L315, L323: arguments passes ROS and non-ROS options (needs --ros-args); ros_arguments is for ROS-only options cleanly without --ros-args.
// - L298, L301, L318, L326-329, L345: mimic subscribes to /turtlesim1/turtle1/pose (remapped from /input/pose) and publishes on /turtlesim2/turtle1/cmd_vel (remapped from /output/cmd_vel) so turtlesim2 mimics turtlesim1's movements.
// - L405, L407-415, L420-423: DeclareLaunchArgument('turtlesim_ns', default_value='turtlesim1') with LaunchConfiguration('turtlesim_ns') sets namespace=turtlesim_ns on Node(package='turtlesim', namespace=turtlesim_ns, executable='turtlesim_node', name='sim'). LaunchConfiguration is evaluated during execution of the launch description.
// - L418, L425: Command-line override syntax name:=value, e.g. background_r:=255 (L418); XML <arg name="background_r" default="0" /> (L425).
// - L433, L435-455: IncludeLaunchDescription includes launch_tutorial/launch/example_substitutions_launch.py and passes launch_arguments={'turtlesim_ns': 'turtlesim2', 'use_provided_red': 'True', 'new_background_r': colors['background_r']} where colors = {'background_r': '200'} (L441).
// - L482: "The lifetime of a parameter is tied to the lifetime of the node."
// - L497, L501: ros2 param set /turtlesim background_r 150 changes the background color at once; "A value set this way is lost when the node restarts."
// - L501, L511-515, L522-530: A YAML parameter file (turtlesim.yaml with /turtlesim2/sim: ros__parameters: background_r: 150, background_g: 86, background_b: 255) passed via parameters=[...] is applied at node startup.
// - L535: "Tune a running node with ros2 param set, then save the result with ros2 param dump."

function initLaunchTree(root) {
	var whatIfClash = false;       // Panel 1 what-if toggle
	var subMode = 'defaults';      // Panel 2: 'defaults' | 'bg255' | 'include'
	var paramSource = 'param_set'; // Panel 3: 'param_set' | 'yaml'
	var restarted = false;         // Panel 3 restart state
	var activePanel = 'mimic';     // 'mimic' | 'substitutions' | 'param'
	var narrow = isNarrowWidget(root); // phones: stacked boxes (see drawMimicTreeNarrow and the two panels)

	var svgMimic = plotFrame(560, 315, 'Launch tree diagram for turtlesim_mimic_launch.py');
	var svgSub = plotFrame(560, 192, 'Launch arguments diagram for example_substitutions_launch.py');
	var svgParam = plotFrame(560, 122, 'Parameter lifetime panel comparing ros2 param set and YAML parameter file on node restart');
	var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

	var btnWhatIfClash = button('Same namespace for both simulators', function () {
		whatIfClash = !whatIfClash;
		activePanel = 'mimic';
		draw();
	});

	var btnSubDefault = button('defaults', function () {
		subMode = 'defaults';
		activePanel = 'substitutions';
		draw();
	});
	var btnSubBg255 = button('background_r:=255', function () {
		subMode = 'bg255';
		activePanel = 'substitutions';
		draw();
	});
	var btnSubInclude = button('included from a top-level launch file', function () {
		subMode = 'include';
		activePanel = 'substitutions';
		draw();
	});

	var btnParamSet = button('Set with ros2 param set', function () {
		paramSource = 'param_set';
		restarted = false;
		activePanel = 'param';
		draw();
	});
	var btnYaml = button('Loaded from YAML at launch', function () {
		paramSource = 'yaml';
		restarted = false;
		activePanel = 'param';
		draw();
	});
	var btnRestart = button('Restart node', function () {
		restarted = true;
		activePanel = 'param';
		draw();
	});

	function addSvgText(svg, cls, x, y, text, opts) {
		var attrs = { 'class': cls, x: x, y: y };
		if (opts) {
			if (opts.anchor) attrs['text-anchor'] = opts.anchor;
			if (opts.size) attrs['font-size'] = opts.size;
			if (opts.fill) attrs.style = 'fill: ' + opts.fill + ';';
			if (opts.style) attrs.style = (attrs.style || '') + opts.style;
		}
		var el = s('text', attrs);
		el.textContent = text;
		svg.appendChild(el);
		return el;
	}

	function addMarker(defs, id, color) {
		var mk = s('marker', {
			id: id,
			viewBox: '0 0 10 10',
			refX: '9',
			refY: '5',
			markerWidth: '6',
			markerHeight: '6',
			orient: 'auto-start-reverse'
		});
		mk.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', fill: color }));
		defs.appendChild(mk);
	}

	function drawMimicTree() {
		svgMimic.replaceChildren();
		var ns2 = whatIfClash ? 'turtlesim1' : 'turtlesim2';
		var node2Full = '/' + ns2 + '/sim';

		var defs = s('defs', {});
		addMarker(defs, 'lt-arrow', 'var(--wp-link)');
		addMarker(defs, 'lt-arrow-muted', 'var(--wp-text-muted)');
		svgMimic.appendChild(defs);
		if (narrow) { drawMimicTreeNarrow(ns2, node2Full); mimicLabel(); return; }
		svgMimic.setAttribute('viewBox', '0 0 560 315');

		// Root launch file box
		svgMimic.appendChild(s('rect', { 'class': 'd-box-gold', x: 90, y: 8, width: 380, height: 50, rx: 4 }));
		addSvgText(svgMimic, 'd-title', 280, 28, 'turtlesim_mimic_launch.py', { anchor: 'middle', size: '14px' });
		addSvgText(svgMimic, 'd-muted', 280, 46, 'LaunchDescription (3 Node actions)', { anchor: 'middle', size: '12px' });

		// Tree edges to the 3 Node actions
		svgMimic.appendChild(s('line', { 'class': 'd-line', x1: 200, y1: 58, x2: 94, y2: 90, 'marker-end': 'url(#lt-arrow-muted)' }));
		svgMimic.appendChild(s('line', { 'class': 'd-line', x1: 280, y1: 58, x2: 280, y2: 90, 'marker-end': 'url(#lt-arrow-muted)' }));
		svgMimic.appendChild(s('line', { 'class': 'd-line', x1: 360, y1: 58, x2: 466, y2: 90, 'marker-end': 'url(#lt-arrow-muted)' }));
		addSvgText(svgMimic, 'd-muted', 132, 74, 'Node', { anchor: 'end', size: '11px' });
		addSvgText(svgMimic, 'd-muted', 287, 78, 'Node', { size: '11px' });
		addSvgText(svgMimic, 'd-muted', 428, 74, 'Node', { size: '11px' });

		// Node 1 (left): /turtlesim1/sim
		svgMimic.appendChild(s('rect', { 'class': whatIfClash ? 'd-box-gold' : 'd-box', x: 8, y: 92, width: 172, height: 104, rx: 4 }));
		addSvgText(svgMimic, 'd-title', 94, 112, '/turtlesim1/sim', { anchor: 'middle', size: '14px', fill: whatIfClash ? 'var(--wp-gold-text)' : null });
		addSvgText(svgMimic, 'd-muted', 94, 131, 'ns: turtlesim1, name: sim', { anchor: 'middle', size: '11px' });
		addSvgText(svgMimic, 'd-muted', 94, 148, 'exec: turtlesim_node', { anchor: 'middle', size: '11px' });
		addSvgText(svgMimic, 'd-muted', 94, 165, 'arguments (log: info)', { anchor: 'middle', size: '11px' });
		addSvgText(svgMimic, 'd-muted', 94, 182, 'pkg: turtlesim', { anchor: 'middle', size: '11px' });

		// Node 2 (center): mimic
		svgMimic.appendChild(s('rect', { 'class': 'd-box', x: 194, y: 92, width: 172, height: 104, rx: 4 }));
		addSvgText(svgMimic, 'd-title', 280, 112, 'mimic', { anchor: 'middle', size: '14px' });
		addSvgText(svgMimic, 'd-muted', 280, 131, 'ns: (none), name: mimic', { anchor: 'middle', size: '11px' });
		addSvgText(svgMimic, 'd-muted', 280, 148, 'exec: mimic', { anchor: 'middle', size: '11px' });
		addSvgText(svgMimic, 'd-muted', 280, 165, 'remaps /input/pose', { anchor: 'middle', size: '11px' });
		addSvgText(svgMimic, 'd-muted', 280, 182, 'remaps /output/cmd_vel', { anchor: 'middle', size: '11px' });

		// Node 3 (right): /turtlesim2/sim (or colliding /turtlesim1/sim in what-if)
		svgMimic.appendChild(s('rect', { 'class': whatIfClash ? 'd-box-gold' : 'd-box', x: 380, y: 92, width: 172, height: 104, rx: 4 }));
		addSvgText(svgMimic, 'd-title', 466, 112, node2Full, { anchor: 'middle', size: '14px', fill: whatIfClash ? 'var(--wp-gold-text)' : null });
		addSvgText(svgMimic, 'd-muted', 466, 131, 'ns: ' + ns2 + ', name: sim', { anchor: 'middle', size: '11px' });
		addSvgText(svgMimic, 'd-muted', 466, 148, 'exec: turtlesim_node', { anchor: 'middle', size: '11px' });
		addSvgText(svgMimic, 'd-muted', 466, 165, 'ros_arguments (log: warn)', { anchor: 'middle', size: '11px' });
		addSvgText(svgMimic, 'd-muted', 466, 182, 'pkg: turtlesim', { anchor: 'middle', size: '11px' });

		// Pose topic link (Node 1 -> mimic)
		svgMimic.appendChild(s('path', {
			'class': 'd-strong',
			d: 'M 94,196 V 240 H 250 V 201',
			'marker-end': 'url(#lt-arrow)'
		}));
		addSvgText(svgMimic, 'd-title', 166, 258, '/turtlesim1/turtle1/pose', { anchor: 'middle', size: '12px' });
		addSvgText(svgMimic, 'd-muted', 166, 275, 'remapped from /input/pose', { anchor: 'middle', size: '11px' });

		// cmd_vel topic link (mimic -> Node 3)
		if (whatIfClash) {
			svgMimic.appendChild(s('line', {
				'class': 'd-line',
				'stroke-dasharray': '4 4',
				x1: 310, y1: 196, x2: 310, y2: 240
			}));
			addSvgText(svgMimic, 'd-title', 396, 258, '/turtlesim2/turtle1/cmd_vel', { anchor: 'middle', size: '12px', fill: 'var(--wp-gold-text)' });
			addSvgText(svgMimic, 'd-muted', 396, 275, 'no /turtlesim2/sim node', { anchor: 'middle', size: '11px' });
			addSvgText(svgMimic, 'd-title', 280, 296, 'What-if clash: both nodes use /turtlesim1/sim', { anchor: 'middle', size: '11px', fill: 'var(--wp-gold-text)' });
			addSvgText(svgMimic, 'd-muted', 280, 310, 'Unique namespaces avoid name conflicts.', { anchor: 'middle', size: '11px' });
		} else {
			svgMimic.appendChild(s('path', {
				'class': 'd-strong',
				d: 'M 310,196 V 240 H 466 V 201',
				'marker-end': 'url(#lt-arrow)'
			}));
			addSvgText(svgMimic, 'd-title', 396, 258, '/turtlesim2/turtle1/cmd_vel', { anchor: 'middle', size: '12px' });
			addSvgText(svgMimic, 'd-muted', 396, 275, 'remapped from /output/cmd_vel', { anchor: 'middle', size: '11px' });
			addSvgText(svgMimic, 'd-muted', 280, 302, 'Unique namespaces avoid name conflicts.', { anchor: 'middle', size: '12px' });
		}

		mimicLabel();
	}

	function mimicLabel() {
		svgMimic.setAttribute('aria-label',
			whatIfClash
				? 'What-if collision in turtlesim_mimic_launch.py: both simulator nodes use namespace turtlesim1, clashing on /turtlesim1/sim and its topics. Unique namespaces avoid name conflicts.'
				: 'Launch tree for turtlesim_mimic_launch.py: starts /turtlesim1/sim, mimic, and /turtlesim2/sim. mimic remaps /input/pose to /turtlesim1/turtle1/pose and /output/cmd_vel to /turtlesim2/turtle1/cmd_vel.'
		);
	}

	/* Phones: the launch file on top, its three Node actions stacked under it on a branch line, and the
	   remapped topics as downward arrows between the boxes. Same text as the wide tree. */
	function drawMimicTreeNarrow(ns2, node2Full) {
		var BX = 34, BW = 258, BH = 92, TOPS = [70, 220, 370];
		svgMimic.appendChild(s('rect', { 'class': 'd-box-gold', x: 8, y: 8, width: 284, height: 50, rx: 4 }));
		addSvgText(svgMimic, 'd-title', 150, 28, 'turtlesim_mimic_launch.py', { anchor: 'middle' });
		addSvgText(svgMimic, 'd-muted', 150, 46, 'LaunchDescription (3 Node actions)', { anchor: 'middle' });
		svgMimic.appendChild(s('line', { 'class': 'd-line', x1: 20, y1: 58, x2: 20, y2: TOPS[2] + 20 }));
		var nodes = [
			{ title: '/turtlesim1/sim', gold: whatIfClash, lines: ['ns: turtlesim1, name: sim', 'exec: turtlesim_node', 'arguments (log: info)', 'pkg: turtlesim'] },
			{ title: 'mimic', gold: false, lines: ['ns: (none), name: mimic', 'exec: mimic', 'remaps /input/pose', 'remaps /output/cmd_vel'] },
			{ title: node2Full, gold: whatIfClash, lines: ['ns: ' + ns2 + ', name: sim', 'exec: turtlesim_node', 'ros_arguments (log: warn)', 'pkg: turtlesim'] }
		];
		nodes.forEach(function (n, i) {
			var y = TOPS[i];
			svgMimic.appendChild(s('line', { 'class': 'd-line', x1: 20, y1: y + 20, x2: BX - 2, y2: y + 20, 'marker-end': 'url(#lt-arrow-muted)' }));
			svgMimic.appendChild(s('rect', { 'class': n.gold ? 'd-box-gold' : 'd-box', x: BX, y: y, width: BW, height: BH, rx: 4 }));
			addSvgText(svgMimic, 'd-title', BX + BW / 2, y + 22, n.title, { anchor: 'middle', fill: n.gold ? 'var(--wp-gold-text)' : null });
			addSvgText(svgMimic, 'd-muted', BX + BW - 8, y + 16, 'Node', { anchor: 'end' });
			n.lines.forEach(function (ln, k) { addSvgText(svgMimic, 'd-muted', BX + BW / 2, y + 41 + k * 15, ln, { anchor: 'middle' }); });
		});
		// Pose topic: /turtlesim1/sim -> mimic
		svgMimic.appendChild(s('line', { 'class': 'd-strong', x1: 60, y1: TOPS[0] + BH, x2: 60, y2: TOPS[1] - 3, 'marker-end': 'url(#lt-arrow)' }));
		addSvgText(svgMimic, 'd-title', 72, TOPS[0] + BH + 24, '/turtlesim1/turtle1/pose', { style: 'font-size: 13px;' });
		addSvgText(svgMimic, 'd-muted', 72, TOPS[0] + BH + 40, 'remapped from /input/pose');
		// cmd_vel topic: mimic -> /turtlesim2/sim (no such node in the what-if clash)
		var cy = TOPS[1] + BH;
		if (whatIfClash) {
			svgMimic.appendChild(s('line', { 'class': 'd-line', 'stroke-dasharray': '4 4', x1: 60, y1: cy, x2: 60, y2: cy + 40 }));
			addSvgText(svgMimic, 'd-title', 72, cy + 24, '/turtlesim2/turtle1/cmd_vel', { fill: 'var(--wp-gold-text)' });
			addSvgText(svgMimic, 'd-muted', 72, cy + 40, 'no /turtlesim2/sim node');
		} else {
			svgMimic.appendChild(s('line', { 'class': 'd-strong', x1: 60, y1: cy, x2: 60, y2: TOPS[2] - 3, 'marker-end': 'url(#lt-arrow)' }));
			addSvgText(svgMimic, 'd-title', 72, cy + 24, '/turtlesim2/turtle1/cmd_vel');
			addSvgText(svgMimic, 'd-muted', 72, cy + 40, 'remapped from /output/cmd_vel');
		}
		var y = TOPS[2] + BH + 24;
		if (whatIfClash) {
			var tc = addSvgText(svgMimic, 'd-title', 150, y, 'What-if clash: both nodes use /turtlesim1/sim', { anchor: 'middle', fill: 'var(--wp-gold-text)' });
			y += wrapSvgText(tc, 280, 18) * 18;
		}
		addSvgText(svgMimic, 'd-muted', 150, y, 'Unique namespaces avoid name conflicts.', { anchor: 'middle' });
		svgMimic.setAttribute('viewBox', '0 0 300 ' + (y + 10));
	}

	function drawSubTree() {
		svgSub.replaceChildren();
		var defs = s('defs', {});
		addMarker(defs, 'lt-sub-arrow', 'var(--wp-link)');
		svgSub.appendChild(defs);
		var gL = s('g', {}), gA = s('g', {}), gR = s('g', {});
		svgSub.appendChild(gL); svgSub.appendChild(gA); svgSub.appendChild(gR);

		var ns = (subMode === 'include') ? 'turtlesim2' : 'turtlesim1';
		var fullNode = '/' + ns + '/sim';

		// Left box: arguments and substitutions
		gL.appendChild(s('rect', { 'class': subMode === 'defaults' ? 'd-box' : 'd-box-gold', x: 8, y: 12, width: 244, height: 146, rx: 4 }));
		if (subMode === 'defaults') {
			addSvgText(gL, 'd-title', 130, 34, 'example_substitutions_launch.py', { anchor: 'middle', style: 'font-size: 13px;' }); // 15 px fills the 244-unit box
			addSvgText(gL, 'd-muted', 130, 58, 'DeclareLaunchArgument:', { anchor: 'middle', size: '11px' });
			addSvgText(gL, 'd-muted', 130, 77, "turtlesim_ns = 'turtlesim1'", { anchor: 'middle', size: '11px' });
			addSvgText(gL, 'd-muted', 130, 96, 'background_r default: 0 (XML)', { anchor: 'middle', size: '11px' });
			addSvgText(gL, 'd-muted', 130, 118, "LaunchConfiguration('turtlesim_ns')", { anchor: 'middle', size: '11px' });
			addSvgText(gL, 'd-muted', 130, 142, 'Evaluated at launch execution', { anchor: 'middle', size: '11px' });
		} else if (subMode === 'bg255') {
			addSvgText(gL, 'd-title', 130, 34, 'example_substitutions_launch.py', { anchor: 'middle', style: 'font-size: 13px;' }); // 15 px fills the 244-unit box
			addSvgText(gL, 'd-muted', 130, 58, "turtlesim_ns: 'turtlesim1' (default)", { anchor: 'middle', size: '11px' });
			addSvgText(gL, 'd-title', 130, 80, 'CLI: background_r:=255', { anchor: 'middle', size: '12px', fill: 'var(--wp-link)' });
			addSvgText(gL, 'd-muted', 130, 106, "LaunchConfiguration('turtlesim_ns')", { anchor: 'middle', size: '11px' });
			addSvgText(gL, 'd-muted', 130, 142, 'name:=value overrides default', { anchor: 'middle', size: '11px' });
		} else {
			addSvgText(gL, 'd-title', 130, 34, 'IncludeLaunchDescription', { anchor: 'middle', size: '12px' });
			addSvgText(gL, 'd-muted', 130, 54, '-> example_substitutions_launch.py', { anchor: 'middle', size: '11px' });
			addSvgText(gL, 'd-title', 130, 78, "turtlesim_ns: 'turtlesim2'", { anchor: 'middle', size: '11px', fill: 'var(--wp-link)' });
			addSvgText(gL, 'd-muted', 130, 98, "use_provided_red: 'True'", { anchor: 'middle', size: '11px', fill: 'var(--wp-link)' });
			addSvgText(gL, 'd-muted', 130, 118, "new_background_r: '200'", { anchor: 'middle', size: '11px', fill: 'var(--wp-link)' });
			addSvgText(gL, 'd-muted', 130, 142, "colors = {'background_r': '200'}", { anchor: 'middle', size: '11px' });
		}

		// Arrow
		if (narrow) {
			// Phones: the result box sits under the arguments box, joined by a downward arrow
			gA.appendChild(s('line', { 'class': 'd-strong', x1: 130, y1: 160, x2: 130, y2: 188, 'marker-end': 'url(#lt-sub-arrow)' }));
			addSvgText(gA, 'd-muted', 140, 179, 'Node', { size: '11px' });
			gR.setAttribute('transform', 'translate(-298, 180)');
		} else {
			gA.appendChild(s('line', {
				'class': 'd-strong',
				x1: 254, y1: 85, x2: 300, y2: 85,
				'marker-end': 'url(#lt-sub-arrow)'
			}));
			addSvgText(gA, 'd-muted', 277, 74, 'Node', { anchor: 'middle', size: '11px' });
		}

		// Right box: resulting turtlesim node
		gR.appendChild(s('rect', { 'class': subMode === 'defaults' ? 'd-box' : 'd-box-gold', x: 306, y: 12, width: 246, height: 146, rx: 4 }));
		addSvgText(gR, 'd-title', 429, 36, fullNode, { anchor: 'middle', size: '14px', fill: subMode === 'include' ? 'var(--wp-gold-text)' : null });
		addSvgText(gR, 'd-muted', 429, 59, 'pkg: turtlesim, name: sim', { anchor: 'middle', size: '11px' });
		addSvgText(gR, 'd-muted', 429, 78, 'exec: turtlesim_node', { anchor: 'middle', size: '11px' });
		addSvgText(gR, 'd-muted', 429, 97, 'ns: ' + ns + ' (turtlesim_ns)', { anchor: 'middle', size: '11px', fill: subMode === 'include' ? 'var(--wp-link)' : null });
		if (subMode === 'defaults') {
			addSvgText(gR, 'd-muted', 429, 119, 'background_r: 0 (default)', { anchor: 'middle', size: '11px' });
			addSvgText(gR, 'd-muted', 429, 142, 'Topic prefix: /turtlesim1/...', { anchor: 'middle', size: '11px' });
		} else if (subMode === 'bg255') {
			addSvgText(gR, 'd-title', 429, 119, 'background_r: 255 (CLI arg)', { anchor: 'middle', size: '11px', fill: 'var(--wp-link)' });
			addSvgText(gR, 'd-muted', 429, 142, 'Topic prefix: /turtlesim1/...', { anchor: 'middle', size: '11px' });
		} else {
			addSvgText(gR, 'd-muted', 429, 119, 'new_background_r: 200 (passed)', { anchor: 'middle', size: '11px', fill: 'var(--wp-link)' });
			addSvgText(gR, 'd-muted', 429, 142, 'use_provided_red: True (passed)', { anchor: 'middle', size: '11px' });
		}

		// Bottom caption
		if (subMode === 'defaults') {
			wrapSvgText(addSvgText(svgSub, 'd-muted', narrow ? 131 : 280, narrow ? 362 : 180, 'LaunchConfiguration evaluates at launch.', { anchor: 'middle', size: '12px' }), 250, 15);
		} else if (subMode === 'bg255') {
			wrapSvgText(addSvgText(svgSub, 'd-muted', narrow ? 131 : 280, narrow ? 362 : 180, 'CLI name:=value overrides the argument.', { anchor: 'middle', size: '12px' }), 250, 15);
		} else {
			wrapSvgText(addSvgText(svgSub, 'd-muted', narrow ? 131 : 280, narrow ? 362 : 180, 'IncludeLaunchDescription passes arguments.', { anchor: 'middle', size: '12px' }), 250, 15);
		}

		svgSub.setAttribute('viewBox', narrow ? '0 0 262 388' : '0 0 560 192');
		svgSub.setAttribute('aria-label',
			subMode === 'defaults'
				? 'example_substitutions_launch.py with default arguments: turtlesim_ns is turtlesim1, starting node /turtlesim1/sim.'
				: (subMode === 'bg255'
					? 'example_substitutions_launch.py with background_r:=255: turtlesim_ns remains turtlesim1, starting node /turtlesim1/sim.'
					: 'example_substitutions_launch.py included from a top-level launch file: passes turtlesim_ns=turtlesim2, use_provided_red=True, and new_background_r=200, starting node /turtlesim2/sim.')
		);
	}

	function drawParamPanel() {
		svgParam.replaceChildren();
		var defs = s('defs', {});
		addMarker(defs, 'lt-param-arrow', restarted ? 'var(--wp-link)' : 'var(--wp-text-muted)');
		svgParam.appendChild(defs);
		var gL = s('g', {}), gA = s('g', {}), gR = s('g', {});
		svgParam.appendChild(gL); svgParam.appendChild(gA); svgParam.appendChild(gR);

		// Left box: source of parameter change
		gL.appendChild(s('rect', { 'class': 'd-box', x: 8, y: 10, width: 248, height: 102, rx: 4 }));
		if (paramSource === 'param_set') {
			addSvgText(gL, 'd-title', 132, 32, 'Set with ros2 param set', { anchor: 'middle', size: '14px' });
			addSvgText(gL, 'd-muted', 132, 53, 'ros2 param set /turtlesim', { anchor: 'middle', size: '12px' });
			addSvgText(gL, 'd-muted', 132, 71, 'background_r 150', { anchor: 'middle', size: '12px' });
			addSvgText(gL, 'd-muted', 132, 95, 'Changes background color at once', { anchor: 'middle', size: '12px' });
		} else {
			addSvgText(gL, 'd-title', 132, 32, 'Loaded from YAML at launch', { anchor: 'middle', size: '14px' });
			addSvgText(gL, 'd-muted', 132, 53, 'parameters=[turtlesim.yaml]', { anchor: 'middle', size: '12px' });
			addSvgText(gL, 'd-muted', 132, 71, '/turtlesim2/sim: background_r: 150', { anchor: 'middle', size: '12px' });
			addSvgText(gL, 'd-muted', 132, 95, 'Applied at node startup', { anchor: 'middle', size: '12px' });
		}

		// Arrow
		if (narrow) {
			// Phones: the node box sits under the source box, joined by a downward arrow
			gA.appendChild(s('line', { 'class': restarted ? 'd-strong' : 'd-line', x1: 132, y1: 114, x2: 132, y2: 140, 'marker-end': 'url(#lt-param-arrow)' }));
			addSvgText(gA, 'd-muted', 142, 132, restarted ? 'Restart' : 'State', { size: '11px' });
			gR.setAttribute('transform', 'translate(-296, 134)');
		} else {
			gA.appendChild(s('line', {
				'class': restarted ? 'd-strong' : 'd-line',
				x1: 258, y1: 61, x2: 298, y2: 61,
				'marker-end': 'url(#lt-param-arrow)'
			}));
			addSvgText(gA, 'd-muted', 278, 49, restarted ? 'Restart' : 'State', { anchor: 'middle', size: '11px' });
		}

		// Right box: running or post-restart survival
		gR.appendChild(s('rect', { 'class': restarted ? 'd-box-gold' : 'd-box', x: 304, y: 10, width: 248, height: 102, rx: 4 }));
		if (!restarted) {
			addSvgText(gR, 'd-title', 428, 32, 'Node state: Running', { anchor: 'middle', size: '14px' });
			addSvgText(gR, 'd-muted', 428, 54, 'background_r = 150 is active', { anchor: 'middle', size: '12px' });
			addSvgText(gR, 'd-muted', 428, 76, 'Parameter lifetime matches', { anchor: 'middle', size: '12px' });
			addSvgText(gR, 'd-muted', 428, 95, 'the lifetime of the node.', { anchor: 'middle', size: '12px' });
		} else if (paramSource === 'param_set') {
			addSvgText(gR, 'd-title', 428, 32, 'After restart: Value LOST', { anchor: 'middle', size: '14px', fill: 'var(--wp-gold-text)' });
			addSvgText(gR, 'd-muted', 428, 54, 'Value set with ros2 param set', { anchor: 'middle', size: '12px' });
			addSvgText(gR, 'd-muted', 428, 73, 'is lost when the node restarts.', { anchor: 'middle', size: '12px' });
			addSvgText(gR, 'd-muted', 428, 95, 'Save with ros2 param dump.', { anchor: 'middle', size: '12px' });
		} else {
			addSvgText(gR, 'd-title', 428, 32, 'After restart: Value SURVIVES', { anchor: 'middle', size: '14px', fill: 'var(--wp-gold-text)' });
			addSvgText(gR, 'd-muted', 428, 54, 'YAML file is given at startup,', { anchor: 'middle', size: '12px' });
			addSvgText(gR, 'd-muted', 428, 73, 'so launch reapplies', { anchor: 'middle', size: '12px' });
			addSvgText(gR, 'd-muted', 428, 95, 'background_r: 150 on restart.', { anchor: 'middle', size: '12px' });
		}

		svgParam.setAttribute('viewBox', narrow ? '0 0 264 254' : '0 0 560 122');
		svgParam.setAttribute('aria-label',
			paramSource === 'param_set'
				? (restarted ? 'After restarting the node, the value set with ros2 param set is lost.' : 'ros2 param set /turtlesim background_r 150 active while the node is running.')
				: (restarted ? 'After restarting the node, the YAML parameter file loaded at launch reapplies background_r: 150.' : 'YAML parameter file turtlesim.yaml applied to /turtlesim2/sim at startup.')
		);
	}

	function draw() {
		btnWhatIfClash.setAttribute('aria-pressed', String(whatIfClash));
		btnSubDefault.setAttribute('aria-pressed', String(subMode === 'defaults'));
		btnSubBg255.setAttribute('aria-pressed', String(subMode === 'bg255'));
		btnSubInclude.setAttribute('aria-pressed', String(subMode === 'include'));
		btnParamSet.setAttribute('aria-pressed', String(paramSource === 'param_set'));
		btnYaml.setAttribute('aria-pressed', String(paramSource === 'yaml'));

		drawMimicTree();
		drawSubTree();
		drawParamPanel();

		if (activePanel === 'mimic') {
			readout.textContent = whatIfClash
				? 'turtlesim_mimic_launch.py (what-if same namespace): resulting nodes /turtlesim1/sim, /turtlesim1/sim, and mimic clash. Unique namespaces allow the system to start two nodes without node name or topic name conflicts.'
				: 'turtlesim_mimic_launch.py: resulting nodes are /turtlesim1/sim, mimic, and /turtlesim2/sim. Unique namespaces allow the system to start two nodes without node name or topic name conflicts.';
		} else if (activePanel === 'substitutions') {
			if (subMode === 'defaults') {
				readout.textContent = 'example_substitutions_launch.py (defaults): resulting node is /turtlesim1/sim (turtlesim_ns=turtlesim1, background_r=0).';
			} else if (subMode === 'bg255') {
				readout.textContent = 'example_substitutions_launch.py (background_r:=255): resulting node is /turtlesim1/sim (turtlesim_ns=turtlesim1, background_r=255).';
			} else {
				readout.textContent = 'example_substitutions_launch.py (included from a top-level launch file): resulting node is /turtlesim2/sim (turtlesim_ns=turtlesim2, use_provided_red=True, new_background_r=200).';
			}
		} else {
			if (paramSource === 'param_set') {
				readout.textContent = restarted
					? 'Parameter lifetime (/turtlesim): after node restart, the value set with ros2 param set is lost when the node restarts (save with ros2 param dump).'
					: 'Parameter lifetime (/turtlesim): ros2 param set /turtlesim background_r 150 changes the background color at once (active until the node restarts).';
			} else {
				readout.textContent = restarted
					? 'Parameter lifetime (/turtlesim2/sim): after node restart, the YAML parameter file passed via parameters=[...] is applied at node startup, so background_r: 150 survives.'
					: 'Parameter lifetime (/turtlesim2/sim): turtlesim.yaml loaded via parameters=[...] applies background_r: 150 at node startup.';
			}
		}
	}

	draw();

	root.replaceChildren(frame('Turtlesim launch trees, arguments, and parameter lifetime', [
		h('p', { 'class': 'widget-note', text: '1. turtlesim_mimic_launch.py (fixed namespaces, no launch arguments):' }),
		h('div', { 'class': 'widget-buttons' }, [btnWhatIfClash]),
		svgMimic,
		h('p', { 'class': 'widget-note', text: '2. example_substitutions_launch.py (launch arguments and substitutions):' }),
		h('div', { 'class': 'widget-buttons' }, [btnSubDefault, btnSubBg255, btnSubInclude]),
		svgSub,
		h('p', { 'class': 'widget-note', text: '3. Parameter persistence across a node restart:' }),
		h('div', { 'class': 'widget-buttons' }, [btnParamSet, btnYaml, btnRestart]),
		svgParam,
		readout
	]));
}
// ---- moveit-pipeline (step 68) ----
// Placeholder text: The MoveIt 2 pipeline explorer needs JavaScript. With it on, you can inspect each stage from URDF/xacro to hardware, switch between OMPL and Pilz planners, and compare mock hardware with a real arm.

// Facts used (from robotics-4-8.html):
// - Line 230: URDF (Unified Robot Description Format) is an XML file describing the robot as a tree of links (rigid bodies) connected by joints.
// - Line 240: Universal Robots uses xacro macros so models reuse the same kinematics and configure meshes, DH parameters, and joint limits from YAML files.
// - Line 249: URDF says what the robot is (geometry, kinematics, hard limits); SRDF (Semantic Robot Description Format) represents semantic information about the robot structure.
// - Lines 252, 258: UR's SRDF defines one planning group (ur_manipulator from base_link to tool0) and three named poses (home, up, test_configuration).
// - Line 261: SRDF lists 11 <disable_collisions> pairs stored in MoveIt's Allowed Collision Matrix (ACM) to skip those checks.
// - Line 269: ros2_control's controller manager connects hardware interfaces to controllers.
// - Lines 272, 275: mock_components/GenericSystem mirrors commands to states; use_mock_hardware selects GenericSystem vs the real UR hardware plugin.
// - Line 275: Mock hardware is useful for testing launch files, descriptions, and MoveIt integration without a robot.
// - Line 278: Mock hardware is not a physics simulator (arm can jump instead of accelerating) and does not test TCP pose broadcaster, passthrough trajectory controller, force mode, or GPIO (nor timing, contact, or I/O).
// - Lines 284, 287: joint_trajectory_controller (JTC) accepts FollowJointTrajectory goals and commands hardware; joint_state_broadcaster reports state interfaces on /joint_states for MoveIt and robot_state_publisher.
// - Lines 292, 298-300: move_group is MoveIt's central integrator node reading URDF, SRDF, and *_moveit_config files, listening on /joint_states and TF, and talking to controllers via FollowJointTrajectoryAction.
// - Lines 309, 312, 315: planning scene represents the world and robot state on /planning_scene; FCL checks meshes, primitives, and Octomaps (skipping ACM pairs); KDL plugin solves inverse kinematics.
// - Lines 320, 323: OMPL is the default planner and implements randomized motion planners; handles clutter well, promises nothing about tool path shape, and two plans to the same goal can differ.
// - Lines 326, 333-335, 339, 342: Pilz industrial motion planner generates teach-pendant motions (PTP/MoveJ, LIN/MoveL, CIRC/MoveC) and chains moves with blend_radius; LIN keeps a straight Cartesian path.
// - Lines 347, 370, 372: Planner finds a path (joint configurations); planning adapters (e.g. AddTimeOptimalParameterization) turn it into a timed trajectory sent as a FollowJointTrajectory goal.
// - Lines 350, 394: A real UR can run slower than planned due to speed scaling; swapping mock for a real UR changes only the hardware plugin.

function initMoveitPipeline(root) {
	// Wide screens: two rows of four stages. Phones: four rows of two, so the labels keep their size.
	var narrow = isNarrowWidget(root);
	var W = narrow ? 268 : 560, H = narrow ? 372 : 228;
	var svg = plotFrame(W, H, 'MoveIt 2 motion planning pipeline from URDF/xacro, SRDF, move_group, and planning scene to planner, trajectory, ros2_control, and hardware');

	var defs = s('defs', {});
	var mk = s('marker', { id: 'arrow-moveit-pipe', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse' });
	mk.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', 'class': 'd-fill' }));
	defs.appendChild(mk);
	svg.appendChild(defs);

	var plannerMode = 'ompl';
	var hwMode = 'mock';
	var selected = 'urdf';

	var BOX_W = 118, BOX_H = 68;
	var COLS = narrow ? [8, 142] : [11, 151, 291, 431];
	var ROWS = narrow ? [12, 104, 196, 288] : [16, 144];

	var STAGES = [
		{
			id: 'urdf',
			title: 'URDF / xacro',
			sub1: 'links, joints,',
			sub2: 'hard limits',
			x: COLS[0], y: ROWS[0],
			info: function () {
				return 'URDF / xacro: The URDF XML file describes the robot as a tree of links (rigid bodies) connected by joints, stating its geometry, kinematics, and hard limits. Universal Robots uses xacro macros so models reuse the same kinematics and load meshes, DH parameters, and limits from YAML files.';
			}
		},
		{
			id: 'srdf',
			title: 'SRDF',
			sub1: 'groups, poses,',
			sub2: 'ACM',
			x: COLS[1], y: ROWS[0],
			info: function () {
				return 'SRDF: Adds semantic information on top of the URDF: planning groups (such as ur_manipulator from base_link to tool0), named poses (home, up, test_configuration), and disabled collision pairs. MoveIt stores those pairs in its Allowed Collision Matrix (ACM) and skips checking them.';
			}
		},
		{
			id: 'move_group',
			title: 'move_group',
			sub1: 'central',
			sub2: 'integrator',
			x: COLS[2], y: ROWS[0],
			info: function () {
				return 'move_group: MoveIt\'s central integrator node, pulling the URDF, SRDF, and *_moveit_config files together to provide ROS actions and services. It listens on /joint_states and TF, and talks to the robot\'s controllers through the FollowJointTrajectoryAction interface.';
			}
		},
		{
			id: 'planning_scene',
			title: 'planning scene',
			sub1: 'FCL collisions',
			sub2: '+ KDL IK',
			x: COLS[3], y: ROWS[0],
			info: function () {
				return 'planning scene: Represents the world around the robot and the state of the robot itself, updated on /planning_scene. FCL checks collisions against meshes, primitive shapes, and Octomaps (skipping ACM pairs), while the KDL plugin solves inverse kinematics.';
			}
		},
		{
			id: 'planner',
			title: 'planner: OMPL',
			sub1: 'randomized',
			sub2: 'default',
			x: COLS[0], y: ROWS[1],
			info: function () {
				if (plannerMode === 'ompl') {
					return 'planner (OMPL): OMPL is the default and implements randomized motion planners that search for an obstacle-free path using MoveIt\'s robot model and collision checks. It handles clutter well, but promises nothing about tool path shape and two plans to the same goal can differ (unlike Pilz\'s teach-pendant PTP, LIN, and CIRC moves).';
				}
				return 'planner (Pilz): Pilz works like a teach pendant, generating PTP (MoveJ), LIN (MoveL), and CIRC (MoveC) trajectories and can chain moves with a blend_radius. Unlike OMPL\'s randomized paths, Pilz plans a straight Cartesian trajectory with LIN when path shape matters.';
			}
		},
		{
			id: 'trajectory',
			title: 'trajectory',
			sub1: 'adapters:',
			sub2: 'path \u2192 timed',
			x: COLS[1], y: ROWS[1],
			info: function () {
				return 'trajectory: A planner first finds a path (a list of joint configurations), and planning adapters (such as AddTimeOptimalParameterization) add timing, velocity, and acceleration at every point to respect limits. MoveIt sends that timed trajectory as a FollowJointTrajectory action goal.';
			}
		},
		{
			id: 'ros2_control',
			title: 'ros2_control',
			sub1: 'JTC + state',
			sub2: 'broadcaster',
			x: COLS[2], y: ROWS[1],
			info: function () {
				return 'ros2_control: Its controller manager connects controllers to hardware interfaces. The joint_trajectory_controller (JTC) accepts MoveIt\'s FollowJointTrajectory goal and commands the hardware, while joint_state_broadcaster reports state interfaces on /joint_states for MoveIt and robot_state_publisher.';
			}
		},
		{
			id: 'hardware',
			title: 'mock hardware',
			sub1: 'GenericSystem',
			sub2: 'mirrors state',
			x: COLS[3], y: ROWS[1],
			info: function () {
				if (hwMode === 'mock') {
					return 'mock hardware: Mirrors commands straight into states (mock_components/GenericSystem), testing launch files, descriptions, ROS piping, and MoveIt integration without a robot. It is not a physics simulator and does not test acceleration, timing, contact, the TCP pose broadcaster, passthrough trajectory controller, force mode, or GPIO.';
				}
				return 'real arm: Setting use_mock_hardware:=false swaps only the hardware plugin to the real UR hardware plugin. Unlike mock hardware (which only mirrors commands to test piping, launch files, and MoveIt integration), a real arm exercises real acceleration, timing (including speed scaling), contact, force mode, and I/O.';
			}
		}
	];

	// Place the stages in reading order on the grid, then join each stage to the next: a straight arrow
	// within a row, and an elbow down to the start of the next row.
	STAGES.forEach(function (st, i) {
		st.x = COLS[i % COLS.length];
		st.y = ROWS[Math.floor(i / COLS.length)];
	});
	var ARROWS = [];
	for (var ai = 0; ai < STAGES.length - 1; ai++) {
		var a = STAGES[ai], b = STAGES[ai + 1];
		if (a.y === b.y) {
			ARROWS.push({ type: 'line', x1: a.x + BOX_W, y1: a.y + BOX_H / 2, x2: b.x - 2, y2: b.y + BOX_H / 2 });
		} else {
			var midY = (a.y + BOX_H + b.y) / 2;
			ARROWS.push({ type: 'path', d: 'M ' + (a.x + BOX_W / 2) + ',' + (a.y + BOX_H) + ' L ' + (a.x + BOX_W / 2) + ',' + midY + ' L ' + (b.x + BOX_W / 2) + ',' + midY + ' L ' + (b.x + BOX_W / 2) + ',' + (b.y - 2) });
		}
	}

	ARROWS.forEach(function (a) {
		var el;
		if (a.type === 'line') {
			el = s('line', { 'class': 'd-line', x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, 'marker-end': 'url(#arrow-moveit-pipe)' });
		} else {
			el = s('path', { 'class': 'd-line', d: a.d, fill: 'none', 'marker-end': 'url(#arrow-moveit-pipe)' });
		}
		svg.appendChild(el);
	});

	var stageEls = {};
	var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

	STAGES.forEach(function (st) {
		var g = s('g', {
			tabindex: '0',
			role: 'button',
			'aria-label': st.title + ', ' + st.sub1 + ' ' + st.sub2,
			style: 'cursor: pointer;'
		});
		var rect = s('rect', { 'class': 'd-box', x: st.x, y: st.y, width: BOX_W, height: BOX_H, rx: 4 });
		var tTitle = s('text', { 'class': 'd-title', x: st.x + BOX_W / 2, y: st.y + 23, 'text-anchor': 'middle', style: 'font-size: 12px;' });
		tTitle.textContent = st.title;
		var tSub1 = s('text', { 'class': 'd-muted', x: st.x + BOX_W / 2, y: st.y + 41, 'text-anchor': 'middle', style: 'font-size: 11px;' });
		tSub1.textContent = st.sub1;
		var tSub2 = s('text', { 'class': 'd-muted', x: st.x + BOX_W / 2, y: st.y + 56, 'text-anchor': 'middle', style: 'font-size: 11px;' });
		tSub2.textContent = st.sub2;

		g.appendChild(rect);
		g.appendChild(tTitle);
		g.appendChild(tSub1);
		g.appendChild(tSub2);

		function activate() {
			selected = st.id;
			update();
		}

		g.addEventListener('click', activate);
		g.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
				e.preventDefault();
				activate();
			}
		});

		svg.appendChild(g);
		stageEls[st.id] = { g: g, title: tTitle, sub1: tSub1, sub2: tSub2, stage: st };
	});

	var btnOmpl = button('Planner: OMPL', function () {
		plannerMode = 'ompl';
		selected = 'planner';
		update();
	}, 'Switch planner to OMPL');

	var btnPilz = button('Planner: Pilz', function () {
		plannerMode = 'pilz';
		selected = 'planner';
		update();
	}, 'Switch planner to Pilz');

	var btnMock = button('Mock hardware', function () {
		hwMode = 'mock';
		selected = 'hardware';
		update();
	}, 'Switch hardware to mock hardware');

	var btnReal = button('Real arm', function () {
		hwMode = 'real';
		selected = 'hardware';
		update();
	}, 'Switch hardware to real arm');

	function update() {
		var p = stageEls.planner;
		if (plannerMode === 'ompl') {
			p.title.textContent = 'planner: OMPL';
			p.sub1.textContent = 'randomized';
			p.sub2.textContent = 'default';
		} else {
			p.title.textContent = 'planner: Pilz';
			p.sub1.textContent = 'PTP, LIN, CIRC';
			p.sub2.textContent = 'teach-pendant';
		}
		p.g.setAttribute('aria-label', p.title.textContent + ', ' + p.sub1.textContent + ' ' + p.sub2.textContent);

		var hw = stageEls.hardware;
		if (hwMode === 'mock') {
			hw.title.textContent = 'mock hardware';
			hw.sub1.textContent = 'GenericSystem';
			hw.sub2.textContent = 'mirrors state';
		} else {
			hw.title.textContent = 'real arm';
			hw.sub1.textContent = 'UR hardware';
			hw.sub2.textContent = 'plugin';
		}
		hw.g.setAttribute('aria-label', hw.title.textContent + ', ' + hw.sub1.textContent + ' ' + hw.sub2.textContent);

		btnOmpl.setAttribute('aria-pressed', plannerMode === 'ompl' ? 'true' : 'false');
		btnPilz.setAttribute('aria-pressed', plannerMode === 'pilz' ? 'true' : 'false');
		btnMock.setAttribute('aria-pressed', hwMode === 'mock' ? 'true' : 'false');
		btnReal.setAttribute('aria-pressed', hwMode === 'real' ? 'true' : 'false');

		var activeStage = null;
		STAGES.forEach(function (st) {
			var isSel = selected === st.id;
			stageEls[st.id].g.classList.toggle('d-active', isSel);
			stageEls[st.id].g.setAttribute('aria-pressed', isSel ? 'true' : 'false');
			if (isSel) activeStage = st;
		});

		readout.textContent = activeStage
			? activeStage.info()
			: 'Click or select a stage box to inspect what it does in MoveIt 2.';
	}

	var wrap = h('figure', { 'class': 'lesson-diagram', style: 'margin: 8px 0; padding: 0; border: 0;' }, [svg]);
	var btnRow = h('div', { 'class': 'widget-buttons' }, [btnOmpl, btnPilz, btnMock, btnReal]);

	root.replaceChildren(frame('MoveIt 2 motion planning pipeline', [
		h('p', { 'class': 'widget-note', text: 'Click or focus any stage (Enter or Space) to read what it does. Switch planner or hardware below.' }),
		wrap,
		btnRow,
		readout
	]));
	update();
}

// ---- lighting-angles (step 68) ----
// Placeholder text: The lighting angles simulator needs JavaScript. With it on, you can switch between backlight, ring light, glancing, darkfield, diffuse dome, and coaxial illumination to see light paths and what the camera sees.

// Facts used:
// - Backlight positioning & use (lines 235, 244): light source positioned behind the object shining toward the camera lens; used for checking external boundaries, measuring dimensions or hole diameters, and 2D robotic picking/sorting.
// - Backlight camera view (lines 238, 241): background appears near saturation (pure white); opaque object blocks transmission and appears as a deep black profile (opaque silhouette); front face receives no direct light so surface scratches are cast into uniform shadow.
// - Ring light (lines 252, 255): mounts directly to the camera lens for uniform, shadow-reducing illumination over short working distances; on reflective parts (polished metals, glossy plastics) LEDs produce a bright circular ring of specular reflections (glare) that saturates pixels and obscures underlying features.
// - Directional glancing illumination (line 258): point-source light at a low, grazing angle (sharp angle of incidence) reveals surface topography and texture; raised ridges and surface cracks cast distinct, elongated shadows, turning small height differences into high-contrast edges.
// - Darkfield illumination (lines 261, 264): shallow-angle light strikes a flat, shiny surface so mirror-like reflection bounces away from the lens and a smooth, defect-free surface appears completely black; scratches scatter shallow incident rays upward into the camera aperture as a bright line or spot on a black background.
// - Diffuse dome lights (lines 275, 278): project omnidirectional scattered light (like an overcast sky) from every angle to evenly illuminate curved specular objects, eliminating harsh shadows and specular highlights for reading printed labels, inspecting solder fillets, and detecting dimensional flaws.
// - Coaxial illumination (lines 283, 286, 289, 307): uses a beamsplitter (semi-transparent mirror in front of the lens) to project diffuse light along the camera optical axis onto flat specular surfaces (silicon wafers, polished glass, mirrored metal dies); flat surfaces reflect directly back appearing bright and uniform, while scratches, edge bevels, and engraved markings scatter light away and appear dark (with beamsplitter stray light adding slight haze).
// - Side-view diagram conventions (line 293): camera above the part, gold light sources, and directional rays for backlight, glancing, darkfield, diffuse dome, and coaxial with a beamsplitter.

function initLightingAngles(root) {
	var W = 560, H = 320;
	var svg = plotFrame(W, H, 'Side-view lighting geometry and simulated camera view');
	var narrow = isNarrowWidget(root); // phones: the camera view goes under the side view (346 x 628)

	var MODES = [
		{
			id: 'backlight',
			label: 'Backlight',
			aria: 'Backlight side view and camera silhouette view',
			camLines: [
				'Background: pure white',
				'Part: deep black silhouette',
				'Edge & scratch: in shadow'
			],
			readout: 'Backlight: Light behind the part shines toward the camera lens, showing an opaque silhouette against a near-saturated white background. Maximizes edge contrast for checking external boundaries, measuring dimensions or hole diameters, and 2D robotic picking or sorting, while front-face surface scratches are cast into uniform shadow.'
		},
		{
			id: 'ring',
			label: 'Ring light',
			aria: 'Ring light mounted on lens with circular glare on shiny part',
			camLines: [
				'Lens-mounted front lighting',
				'Uniform over short distances',
				'Shiny part: bright glare ring'
			],
			readout: 'Ring light: Mounts directly to the camera lens to provide uniform, shadow-reducing illumination over short working distances. On reflective parts such as polished metals or glossy plastics, LEDs cause a bright circular glare ring that saturates sensor pixels and obscures underlying features.'
		},
		{
			id: 'glancing',
			label: 'Glancing',
			aria: 'Directional glancing light at a low grazing angle casting a shadow from the raised edge',
			camLines: [
				'Grazing angle across surface',
				'Raised edge casts long shadow',
				'Height steps -> sharp edges'
			],
			readout: 'Glancing illumination: Point-source light at a low, grazing angle reveals surface topography and texture. Small raised ridges, stamped characters, laser etchings, and surface cracks cast distinct, elongated shadows that turn small height differences into high-contrast edges.'
		},
		{
			id: 'darkfield',
			label: 'Darkfield',
			aria: 'Darkfield shallow-angle light where flat reflections miss the lens and the scratch scatters light up',
			camLines: [
				'Smooth flat surface: black',
				'Reflection misses the lens',
				'Scratch: bright line on black'
			],
			readout: 'Darkfield illumination: Shallow-angle light bounces away from the lens on a flat, shiny surface, so a smooth defect-free surface appears completely black. A surface scratch scatters shallow incident rays upward into the camera aperture as a bright line on a black background for flaw detection.'
		},
		{
			id: 'dome',
			label: 'Diffuse dome',
			aria: 'Diffuse dome projecting omnidirectional light from every angle onto the part',
			camLines: [
				'Rays from every angle',
				'No harsh shadows or glare',
				'Even brightness across part'
			],
			readout: 'Diffuse dome: Projects omnidirectional scattered light like an overcast sky, eliminating harsh shadows and specular highlights. Good for reading printed labels, inspecting solder fillets, and detecting subtle dimensional flaws across curved, reflective parts.'
		},
		{
			id: 'coaxial',
			label: 'Coaxial',
			aria: 'Coaxial illumination using a beamsplitter to send light along the camera optical axis',
			camLines: [
				'Flat shiny surface: bright',
				'Scratch & bevel: dark feature',
				'Beamsplitter adds faint haze'
			],
			readout: 'Coaxial illumination: A beamsplitter projects diffuse light along the camera optical axis onto flat specular surfaces (such as silicon wafers, polished glass, or mirrored metal dies). Flat surfaces appear bright and uniform, while surface scratches, edge bevels, and engravings scatter light away and appear dark.'
		}
	];

	var current = MODES[0];
	var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
	var buttons = h('div', { 'class': 'widget-buttons', role: 'group', 'aria-label': 'Lighting technique' });

	function addEl(parent, tag, attrs, text) {
		var el = s(tag, attrs);
		if (text !== undefined) el.textContent = text;
		parent.appendChild(el);
		return el;
	}

	function drawArrow(parent, x1, y1, x2, y2, kind) {
		if (kind === 'gold') {
			addEl(parent, 'line', {
				x1: x1, y1: y1, x2: x2, y2: y2,
				stroke: 'var(--wp-gold-text)', 'stroke-width': '2',
				'marker-end': 'url(#la-arrow-gold)'
			});
		} else if (kind === 'cam') {
			addEl(parent, 'line', {
				'class': 'd-strong',
				x1: x1, y1: y1, x2: x2, y2: y2,
				'marker-end': 'url(#la-arrow-link)'
			});
		} else {
			addEl(parent, 'line', {
				'class': 'd-line',
				'stroke-dasharray': '4 3',
				x1: x1, y1: y1, x2: x2, y2: y2,
				'marker-end': 'url(#la-arrow-muted)'
			});
		}
	}

	function draw() {
		svg.replaceChildren();
		svg.setAttribute('aria-label', current.aria);
		svg.setAttribute('viewBox', narrow ? '0 0 346 628' : '0 0 ' + W + ' ' + H);

		var defs = addEl(svg, 'defs', {});
		[
			['la-arrow-gold', 'var(--wp-gold-text)'],
			['la-arrow-link', 'var(--wp-link)'],
			['la-arrow-muted', 'var(--wp-text-muted)']
		].forEach(function (spec) {
			var mk = addEl(defs, 'marker', {
				id: spec[0], viewBox: '0 0 10 10', refX: '8', refY: '5',
				markerWidth: '5', markerHeight: '5', orient: 'auto-start-reverse'
			});
			addEl(mk, 'path', { d: 'M0,0 L10,5 L0,10 z', fill: spec[1] });
		});

		// Left panel: side-view geometry
		addEl(svg, 'rect', {
			x: 8, y: 10, width: 330, height: 300, rx: 6,
			fill: 'var(--wp-bg)', stroke: 'var(--wp-border)', 'stroke-width': '1'
		});
		addEl(svg, 'text', { 'class': 'd-title', x: 20, y: 30 }, 'Side view');
		addEl(svg, 'text', { 'class': 'd-muted', x: 326, y: 30, 'text-anchor': 'end' }, current.label);

		// Camera and lens above the part
		addEl(svg, 'rect', { 'class': 'd-box', x: 135, y: 36, width: 80, height: 22, rx: 4 });
		addEl(svg, 'text', { 'class': 'd-muted', x: 175, y: 51, 'text-anchor': 'middle' }, 'Camera');
		addEl(svg, 'rect', { 'class': 'd-box', x: 158, y: 58, width: 34, height: 12, rx: 2 });

		// Part with raised edge (left) and surface scratch (right)
		addEl(svg, 'path', {
			'class': 'd-box',
			d: 'M 100,222 L 122,222 L 122,206 L 140,206 L 140,222 L 192,222 L 198,229 L 204,222 L 250,222 L 250,244 L 100,244 Z'
		});
		addEl(svg, 'text', { 'class': 'd-muted', x: 168, y: 239, 'text-anchor': 'middle' }, 'Part');
		addEl(svg, 'text', { 'class': 'd-muted', x: 131, y: 258, 'text-anchor': 'middle' }, 'Raised edge');
		addEl(svg, 'text', { 'class': 'd-muted', x: 204, y: 258, 'text-anchor': 'middle' }, 'Scratch');

		// Light source and ray geometry per mode
		var m = current.id;
		if (m === 'backlight') {
			addEl(svg, 'rect', { 'class': 'd-box-gold', x: 56, y: 274, width: 238, height: 18, rx: 3 });
			addEl(svg, 'text', {
				x: 175, y: 287, 'text-anchor': 'middle',
				'font-size': '12px', 'font-weight': '700', fill: 'var(--wp-gold-text)'
			}, 'Backlight');
			drawArrow(svg, 70, 272, 162, 73, 'gold');
			drawArrow(svg, 280, 272, 188, 73, 'gold');
			drawArrow(svg, 173, 272, 173, 248, 'blocked');
			drawArrow(svg, 238, 272, 238, 248, 'blocked');
		} else if (m === 'ring') {
			addEl(svg, 'rect', { 'class': 'd-box-gold', x: 132, y: 58, width: 24, height: 12, rx: 2 });
			addEl(svg, 'rect', { 'class': 'd-box-gold', x: 194, y: 58, width: 24, height: 12, rx: 2 });
			addEl(svg, 'text', { 'class': 'd-muted', x: 224, y: 68 }, 'Ring light');
			drawArrow(svg, 144, 72, 163, 220, 'gold');
			drawArrow(svg, 206, 72, 187, 220, 'gold');
			drawArrow(svg, 165, 220, 169, 73, 'cam');
			drawArrow(svg, 185, 220, 181, 73, 'cam');
		} else if (m === 'glancing') {
			addEl(svg, 'rect', { 'class': 'd-box-gold', x: 18, y: 196, width: 28, height: 14, rx: 3 });
			addEl(svg, 'text', { 'class': 'd-muted', x: 18, y: 188 }, 'Glancing light');
			addEl(svg, 'path', {
				d: 'M 140,206 L 190,222 L 140,222 Z',
				fill: 'var(--wp-text-muted)', opacity: '0.28'
			});
			addEl(svg, 'text', { 'class': 'd-muted', x: 165, y: 199, 'text-anchor': 'middle' }, 'Shadow');
			drawArrow(svg, 46, 203, 120, 212, 'gold');
			drawArrow(svg, 46, 198, 234, 213, 'gold');
			drawArrow(svg, 122, 208, 171, 73, 'cam');
		} else if (m === 'darkfield') {
			addEl(svg, 'rect', { 'class': 'd-box-gold', x: 18, y: 204, width: 26, height: 12, rx: 3 });
			addEl(svg, 'rect', { 'class': 'd-box-gold', x: 304, y: 204, width: 26, height: 12, rx: 3 });
			addEl(svg, 'text', { 'class': 'd-muted', x: 18, y: 196 }, 'Darkfield lights');
			addEl(svg, 'text', { 'class': 'd-muted', x: 248, y: 192, 'text-anchor': 'middle' }, 'Misses lens');
			drawArrow(svg, 44, 210, 156, 221, 'gold');
			drawArrow(svg, 156, 221, 282, 204, 'blocked');
			drawArrow(svg, 304, 210, 200, 221, 'gold');
			drawArrow(svg, 198, 220, 178, 73, 'cam');
		} else if (m === 'dome') {
			addEl(svg, 'path', {
				'class': 'd-line', 'stroke-width': '3',
				d: 'M 54,238 A 121,132 0 0 1 156,86 M 194,86 A 121,132 0 0 1 296,238'
			});
			addEl(svg, 'path', {
				fill: 'none', stroke: 'var(--wp-gold-text)', 'stroke-width': '2', 'stroke-dasharray': '4 3',
				d: 'M 60,236 A 115,126 0 0 1 156,92 M 194,92 A 115,126 0 0 1 290,236'
			});
			addEl(svg, 'text', { 'class': 'd-muted', x: 20, y: 112 }, 'Diffuse dome');
			drawArrow(svg, 74, 178, 122, 207, 'gold');
			drawArrow(svg, 108, 122, 154, 220, 'gold');
			drawArrow(svg, 242, 122, 194, 220, 'gold');
			drawArrow(svg, 276, 178, 228, 220, 'gold');
			drawArrow(svg, 166, 220, 170, 73, 'cam');
			drawArrow(svg, 184, 220, 180, 73, 'cam');
		} else if (m === 'coaxial') {
			addEl(svg, 'rect', { 'class': 'd-box-gold', x: 18, y: 118, width: 36, height: 28, rx: 3 });
			addEl(svg, 'text', {
				x: 36, y: 136, 'text-anchor': 'middle',
				'font-size': '12px', 'font-weight': '700', fill: 'var(--wp-gold-text)'
			}, 'Light');
			addEl(svg, 'line', {
				x1: 144, y1: 112, x2: 206, y2: 150,
				stroke: 'var(--wp-link)', 'stroke-width': '3'
			});
			addEl(svg, 'text', { 'class': 'd-muted', x: 212, y: 134 }, 'Beamsplitter');
			drawArrow(svg, 54, 124, 162, 124, 'gold');
			drawArrow(svg, 54, 145, 196, 145, 'gold');
			drawArrow(svg, 164, 125, 164, 220, 'gold');
			drawArrow(svg, 198, 146, 198, 220, 'gold');
			drawArrow(svg, 169, 220, 169, 73, 'cam');
			drawArrow(svg, 198, 220, 244, 174, 'blocked');
		}

		// Right panel: simulated top-down camera view inset (on phones it sits under the side view)
		var cam = narrow ? addEl(svg, 'g', { transform: 'translate(-277, 310)' }) : svg;
		addEl(cam, 'rect', { 'class': 'd-box', x: 348, y: 10, width: 204, height: 300, rx: 6 });
		addEl(cam, 'text', { 'class': 'd-title', x: 450, y: 32, 'text-anchor': 'middle' }, 'Camera view');
		addEl(cam, 'text', { 'class': 'd-muted', x: 450, y: 49, 'text-anchor': 'middle' }, 'Top-down sensor image');

		var bgCol = '#262626', partCol = '#b8b8b8', edgeCol = '#c8c8c8', edgeStroke = '#666666';
		if (m === 'backlight') {
			bgCol = '#ffffff'; partCol = '#000000'; edgeCol = '#000000'; edgeStroke = 'none';
		} else if (m === 'ring') {
			bgCol = '#222222'; partCol = '#a6a6a6'; edgeCol = '#b8b8b8'; edgeStroke = '#707070';
		} else if (m === 'glancing') {
			bgCol = '#222222'; partCol = '#b6b6b6'; edgeCol = '#ffffff'; edgeStroke = '#555555';
		} else if (m === 'darkfield') {
			bgCol = '#000000'; partCol = '#050505'; edgeCol = '#050505'; edgeStroke = '#262626';
		} else if (m === 'dome') {
			bgCol = '#2c2c2c'; partCol = '#d4d4d4'; edgeCol = '#e2e2e2'; edgeStroke = '#9a9a9a';
		} else if (m === 'coaxial') {
			bgCol = '#3b3b3b'; partCol = '#f2f2f2'; edgeCol = '#2b2b2b'; edgeStroke = '#555555';
		}

		addEl(cam, 'rect', {
			x: 366, y: 60, width: 168, height: 146, rx: 3,
			fill: bgCol, stroke: 'var(--wp-border)', 'stroke-width': '1.5'
		});
		addEl(cam, 'rect', {
			x: 388, y: 94, width: 124, height: 78, rx: 2,
			fill: partCol,
			stroke: m === 'backlight' ? '#000000' : (m === 'darkfield' ? '#242424' : '#555555'),
			'stroke-width': '1'
		});

		if (m === 'glancing') {
			// Elongated shadow cast to the right of the raised edge
			addEl(cam, 'rect', { x: 418, y: 94, width: 26, height: 78, fill: '#181818' });
		}
		if (m !== 'backlight' && m !== 'darkfield') {
			addEl(cam, 'rect', {
				x: 406, y: 94, width: 12, height: 78,
				fill: edgeCol, stroke: edgeStroke, 'stroke-width': '1'
			});
		}

		// Surface scratch in camera view
		if (m === 'glancing') {
			addEl(cam, 'path', { d: 'M 476,110 L 488,134 L 480,156', fill: 'none', stroke: '#ffffff', 'stroke-width': '2' });
			addEl(cam, 'path', { d: 'M 473,110 L 485,134 L 477,156', fill: 'none', stroke: '#181818', 'stroke-width': '2.5' });
		} else if (m === 'darkfield') {
			addEl(cam, 'path', { d: 'M 474,110 L 486,134 L 478,156', fill: 'none', stroke: '#ffffff', 'stroke-width': '2.5' });
		} else if (m === 'coaxial') {
			addEl(cam, 'path', { d: 'M 474,110 L 486,134 L 478,156', fill: 'none', stroke: '#262626', 'stroke-width': '2.5' });
		} else if (m === 'dome') {
			addEl(cam, 'path', { d: 'M 474,110 L 486,134 L 478,156', fill: 'none', stroke: '#8c8c8c', 'stroke-width': '2' });
		} else if (m === 'ring') {
			addEl(cam, 'path', { d: 'M 474,110 L 486,134 L 478,156', fill: 'none', stroke: '#7a7a7a', 'stroke-width': '2' });
			addEl(cam, 'circle', {
				cx: 450, cy: 133, r: 34,
				fill: 'none', stroke: '#ffffff', 'stroke-width': '12', opacity: '0.92'
			});
		}

		addEl(cam, 'text', {
			x: 366, y: 226,
			'font-size': '13px', 'font-weight': '700', fill: 'var(--wp-text)'
		}, 'What the camera sees:');
		current.camLines.forEach(function (line, idx) {
			addEl(cam, 'text', { 'class': 'd-muted', x: 366, y: 246 + idx * 19 }, line);
		});

		readout.textContent = current.readout;
	}

	MODES.forEach(function (mode) {
		var b = button(mode.label, function () {
			current = mode;
			Array.prototype.forEach.call(buttons.children, function (btn) {
				btn.setAttribute('aria-pressed', String(btn === b));
			});
			draw();
		});
		b.setAttribute('aria-pressed', String(mode === current));
		buttons.appendChild(b);
	});

	root.replaceChildren(frame('Machine vision lighting angles', [
		h('p', {
			'class': 'widget-note',
			text: 'Pick a lighting setup to see where the light sits, how rays travel to the camera, and which features stand out. Gold: light source and incident rays; solid arrows: light entering the lens.'
		}),
		buttons,
		svg,
		readout
	]));
	draw();
}

// ---- troubleshoot-steps (step 68) ----
// Placeholder text: The troubleshooting steps walkthrough needs JavaScript. With it on, you can step through a fault scenario from hazardous energy control to documenting the repair.

// Facts used (from robotics-9-2.html):
// Step 70 (2026-11-27): 9.2 sections 01-03 were reworded in plain words. The on-screen strings below
// now match the new lesson wording; the quoted lines here are the pre-step-70 originals they came from.
// - Line 215: "When a cell stops, the first temptation is to walk in and clear the problem. That is exactly when people get hurt."
// - Line 218 (safety, verbatim): "Maintenance and repair need more: the machine has to be cut off from every energy source so it cannot move or release energy while someone works on it."
// - Line 221 (safety, verbatim): "OSHA standard 29 CFR 1910.147 establishes procedures to disable machinery and prevent the release of hazardous electrical, mechanical, hydraulic, pneumatic, chemical, and thermal energy during servicing."
// - Line 229 (safety, verbatim): "Pressing an emergency stop or switching the robot to manual mode does not isolate it. Push buttons, selector switches, and control circuit devices are not considered energy isolating devices under OSHA standards."
// - Line 232 (safety, verbatim): "An energy isolating device, such as a main disconnect switch or a shutoff valve, physically blocks the energy instead."
// - Line 255 (safety, verbatim): "The required sequence for applying energy control begins with preparation and shutdown, followed by machine isolation, lockout application, stored energy relief, and verification of isolation."
// - Line 258 (safety, verbatim): "1. Preparation and shutdown: Know which energy sources the machine has and shut it down normally."
// - Line 259 (safety, verbatim): "2. Machine isolation: Operate every energy isolating device so the machine is cut off."
// - Line 260 (safety, verbatim): "3. Lockout application: Put a lock (or tag) on each isolating device."
// - Line 261 (safety, verbatim): "4. Stored energy relief: After applying lockout devices, all potentially hazardous residual or stored energy must be relieved, disconnected, restrained, and rendered safe."
// - Line 262 (safety, verbatim): "5. Verification of isolation: Before starting work, confirm that the machine really is isolated and de-energized."
// - Line 265 (safety, verbatim): "Energy control procedures must enforce that only the authorized worker who applied a lockout device is permitted to remove it."
// - Line 276: "Once the cell is properly secured and ready for diagnostic inspection, troubleshooting begins by gathering facts."
// - Line 279 (safety, verbatim): "Resetting robot faults without identifying the root cause masks fault detection and increases the risk of personnel injury."
// - Line 282 (safety, verbatim): "UR warns that automatic acknowledgment and reset of robot stops masks faults that will lead to a failure condition."
// - Line 285: "Instead of resetting the fault, a methodical technician begins by collecting observable symptoms. What was the robot doing when it stopped? What step in the program was executing? Did the gripper drop the part? Are pneumatic pressure regulators showing normal line pressure?"
// - Line 288: "Safety Control Board diagnostic LEDs show normal communication with a slow green flash and a hardware or safety error with permanent red."
// - Line 296: "The UR Support File is automatically generated inside the robot controller and bundles log files, robot programs, and flight reports. UR's Log Viewer is a program for reading it on a computer."
// - Line 299: "A controller log entry records the message description, error category, error code, error source, and timestamp."
// - Line 309: "Universal Robots error code numbers ranging from 1 to 255 apply exclusively to CB3 and earlier robot controllers. In contrast, Universal Robots error code numbers higher than 256 designate faults on e-Series and newer controllers."
// - Line 312: "So always look a code up in the list for your controller."
// - Line 320: "Flight record diagnostics plot joint position, velocity, acceleration, motor current, and torque at the exact moment a fault occurs."
// - Line 323: "UR describes this flight record view as intended for expert-level users, to be used when advised. For a beginner, the point is that the data exists and can be sent to the robot maker's support team."
// - Line 328: "1. Define the problem clearly: State the exact symptoms, error codes, affected joints, and operating conditions under which the fault appeared."
// - Line 329: "2. Formulate a single hypothesis: Propose one clear, testable explanation that accounts for all observed evidence. For example, suppose joint 3 shows an unexpected torque spike during high-acceleration moves while carrying a new workpiece. You might hypothesize that the configured tool center point (TCP) payload mass is lower than the actual physical payload."
// - Line 330: "3. Change only one variable at a time: Test the hypothesis by modifying a single parameter or swapping a single component. If testing payload settings, update the payload mass in the installation settings and re-run the program at reduced speed. Never change multiple variables at once, such as re-teaching points, modifying acceleration rates, swapping cables, and adjusting mechanical stops. Changing multiple variables prevents knowing which adjustment solved the problem and risks introducing new secondary faults."
// - Line 331: "4. Verify the outcome: Observe system behavior during test runs. Check the log again. If the fault recurs, discard the hypothesis, formulate a new one based on the new observations, and repeat the cycle."
// - Line 336: "The final phase of the troubleshooting method, after the robot is moving again, is documenting the intervention in the plant maintenance management system."
// - Line 339: "As 9.1 explained, maintenance records of faults, root causes and repairs speed up later troubleshooting and improve failure prediction."
// - Line 342: "Record the symptom, the cause you found and the fix."

function initTroubleshootSteps(root) {
	var W = 560, H = 320;
	var svg = plotFrame(W, H, 'Robot cell troubleshooting workflow from hazardous energy control to documenting the repair');
	// Phones: the steps form a two-column grid and the cards stack, with their text re-wrapped (same words)
	var narrow = isNarrowWidget(root), cardY = 0;
	var NARROW_POS = [[8, 10], [156, 10], [8, 68], [156, 68], [8, 126], [156, 126], [82, 184]];
	function stepBox(idx) {
		var st = STEPS[idx];
		return narrow ? { x: NARROW_POS[idx][0], y: NARROW_POS[idx][1], w: 136, h: 44 } : { x: st.x, y: st.y, w: st.w, h: st.h };
	}

	var STEPS = [
		{
			id: 'loto',
			short1: '1. Lockout &',
			short2: 'tagout',
			title: 'Control hazardous energy (Sections 01–02)',
			x: 12, y: 10, w: 118, h: 44
		},
		{
			id: 'symptoms',
			short1: '2. Gather',
			short2: 'symptoms',
			title: 'Gather symptoms (Section 03)',
			x: 152, y: 10, w: 118, h: 44
		},
		{
			id: 'logs',
			short1: '3. Controller',
			short2: 'logs & codes',
			title: 'Read controller logs and error codes (Section 04)',
			x: 292, y: 10, w: 118, h: 44
		},
		{
			id: 'flight',
			short1: '4. Flight',
			short2: 'report & fault',
			title: 'Analyze flight report and define problem (Section 05)',
			x: 432, y: 10, w: 116, h: 44
		},
		{
			id: 'hypothesis',
			short1: '5. Formulate a',
			short2: 'single hypothesis',
			title: 'Formulate a single hypothesis (Section 05)',
			x: 12, y: 78, w: 160, h: 44
		},
		{
			id: 'test',
			short1: '6. Change one',
			short2: 'variable & verify',
			title: 'Change one variable and verify outcome (Section 05)',
			x: 200, y: 78, w: 160, h: 44
		},
		{
			id: 'document',
			short1: '7. Document',
			short2: 'cause & fix',
			title: 'Document root causes and repairs (Section 06)',
			x: 388, y: 78, w: 160, h: 44
		}
	];

	var curStep = 0;
	var symptomChoice = null; // null | 'collect' | 'reset'

	var progressLine = h('p', { 'class': 'widget-note' });
	var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

	var prevBtn = button('◀ Back', function () {
		if (curStep > 0) {
			curStep--;
			render();
		}
	});
	var nextBtn = button('Next ▶', function () {
		if (curStep < STEPS.length - 1) {
			curStep++;
			render();
		}
	});
	var resetBtn = button('Reset', function () {
		curStep = 0;
		symptomChoice = null;
		render();
	});

	var collectBtn = button('Collect observable symptoms', function () {
		symptomChoice = 'collect';
		render();
	});
	var alarmResetBtn = button('Reset the alarm and restart', function () {
		symptomChoice = 'reset';
		render();
	});
	var choiceRow = h('div', {
		'class': 'widget-buttons',
		role: 'group',
		'aria-label': 'Action at gather symptoms step'
	}, [collectBtn, alarmResetBtn]);

	function addSvgText(parent, cls, x, y, text, extraAttrs) {
		var el = s('text', Object.assign({ 'class': cls, x: x, y: y }, extraAttrs || {}));
		el.textContent = text;
		parent.appendChild(el);
		return el;
	}

	function drawCard(x, y, w, hgt, isGold, titleText, lines, lineSize) {
		if (narrow) { drawCardNarrow(isGold, titleText, lines, lineSize); return; }
		svg.appendChild(s('rect', {
			'class': isGold ? 'd-box-gold' : 'd-box',
			x: x, y: y, width: w, height: hgt, rx: 4
		}));
		addSvgText(svg, 'd-title', x + 12, y + 22, titleText, {
			style: 'font-size: ' + (w > 300 ? 14 : 13) + 'px;'
		});
		lines.forEach(function (line, idx) {
			addSvgText(svg, 'd-muted', x + 12, y + 44 + idx * 20, line, {
				style: 'font-size: ' + lineSize + 'px; fill: var(--wp-text);'
			});
		});
	}

	/* The wide cards break their text by hand. On phones the lines of each item are joined again (an indented
	   line continues the item above; a bullet or "N." starts a new one) and wrapped to the card's width. */
	function drawCardNarrow(isGold, titleText, lines, lineSize) {
		var items = [];
		lines.forEach(function (line) {
			var listStart = /^(• |\d+\. )/.test(line), cont = /^  /.test(line);
			var last = items[items.length - 1];
			if (last && (cont || (!listStart && !last.list))) last.text += ' ' + line.trim();
			else items.push({ text: line.trim(), list: listStart });
		});
		var x = 8, w = 284, y = cardY;
		var rect = s('rect', { 'class': isGold ? 'd-box-gold' : 'd-box', x: x, y: y, width: w, height: 10, rx: 4 });
		svg.appendChild(rect);
		var tt = addSvgText(svg, 'd-title', x + 12, y + 22, titleText, { style: 'font-size: 14px;' });
		var ty = y + 22 + (wrapSvgText(tt, w - 24, 18) - 1) * 18 + 4;
		items.forEach(function (it) {
			ty += lineSize + 8;
			var tl = addSvgText(svg, 'd-muted', x + 12, ty, it.text, { style: 'font-size: ' + lineSize + 'px; fill: var(--wp-text);' });
			ty += (wrapSvgText(tl, w - 24, lineSize + 5) - 1) * (lineSize + 5);
		});
		rect.setAttribute('height', ty + 14 - y);
		cardY = ty + 26;
	}

	function render() {
		var st = STEPS[curStep];
		cardY = 240;
		progressLine.textContent = 'Step ' + (curStep + 1) + ' of ' + STEPS.length + ' — ' + st.title;

		prevBtn.disabled = curStep === 0;
		nextBtn.disabled = curStep === STEPS.length - 1;

		choiceRow.style.display = (curStep === 1) ? '' : 'none';
		collectBtn.setAttribute('aria-pressed', String(symptomChoice === 'collect'));
		alarmResetBtn.setAttribute('aria-pressed', String(symptomChoice === 'reset'));

		svg.replaceChildren();

		var defs = s('defs', {});
		var mk = s('marker', {
			id: 'arrow-ts',
			viewBox: '0 0 10 10',
			refX: '9',
			refY: '5',
			markerWidth: '5',
			markerHeight: '5',
			orient: 'auto-start-reverse'
		});
		mk.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'var(--wp-text-muted)' }));
		var mkGold = s('marker', {
			id: 'arrow-ts-gold', // on a thick line: 10 units, as short as the gap between two boxes on a phone
			viewBox: '0 0 10 10',
			refX: '8',
			refY: '5',
			markerWidth: '4',
			markerHeight: '4',
			orient: 'auto-start-reverse'
		});
		mkGold.appendChild(s('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'var(--wp-gold-text)' }));
		defs.appendChild(mk);
		defs.appendChild(mkGold);
		svg.appendChild(defs);

		var connectors = narrow ? STEPS.slice(0, -1).map(function (stp, i) {
			var a = stepBox(i), b = stepBox(i + 1);
			if (a.y === b.y) return { type: 'line', x1: a.x + a.w, y1: a.y + a.h / 2, x2: b.x - 2, y2: b.y + b.h / 2 };
			var mid = a.y + a.h + 7;
			return { type: 'path', d: 'M ' + (a.x + a.w / 2) + ' ' + (a.y + a.h) + ' L ' + (a.x + a.w / 2) + ' ' + mid + ' L ' + (b.x + b.w / 2) + ' ' + mid + ' L ' + (b.x + b.w / 2) + ' ' + (b.y - 2) };
		}) : [
			{ type: 'line', x1: 130, y1: 32, x2: 150, y2: 32 },
			{ type: 'line', x1: 270, y1: 32, x2: 290, y2: 32 },
			{ type: 'line', x1: 410, y1: 32, x2: 430, y2: 32 },
			{ type: 'path', d: 'M 490 54 L 490 66 L 92 66 L 92 76' },
			{ type: 'line', x1: 172, y1: 100, x2: 198, y2: 100 },
			{ type: 'line', x1: 360, y1: 100, x2: 386, y2: 100 }
		];
		connectors.forEach(function (c, idx) {
			var active = idx === curStep - 1;
			var attrs = {
				'class': active ? 'd-strong' : 'd-line',
				'marker-end': active ? 'url(#arrow-ts-gold)' : 'url(#arrow-ts)'
			};
			if (active) attrs.style = 'stroke: var(--wp-gold-text);';
			if (c.type === 'line') {
				attrs.x1 = c.x1; attrs.y1 = c.y1; attrs.x2 = c.x2; attrs.y2 = c.y2;
				svg.appendChild(s('line', attrs));
			} else {
				attrs.d = c.d;
				svg.appendChild(s('path', attrs));
			}
		});

		STEPS.forEach(function (step, idx) {
			var isCur = idx === curStep, bx = stepBox(idx);
			var g = s('g', {
				tabindex: '0',
				role: 'button',
				'aria-label': 'Step ' + (idx + 1) + ': ' + step.title,
				'aria-pressed': String(isCur),
				style: 'cursor: pointer;'
			});
			g.appendChild(s('rect', {
				'class': isCur ? 'd-box-gold' : 'd-box',
				x: bx.x, y: bx.y, width: bx.w, height: bx.h, rx: 4,
				style: isCur ? 'stroke-width: 2.5;' : ''
			}));
			addSvgText(g, 'd-title', bx.x + bx.w / 2, bx.y + 18, step.short1, {
				'text-anchor': 'middle',
				style: 'font-size: 12px;'
			});
			addSvgText(g, 'd-muted', bx.x + bx.w / 2, bx.y + 34, step.short2, {
				'text-anchor': 'middle',
				style: 'font-size: 11px;'
			});
			g.addEventListener('click', function () {
				curStep = idx;
				render();
			});
			g.addEventListener('keydown', function (e) {
				if (e.key === 'Enter' || e.key === ' ' || e.keyCode === 13 || e.keyCode === 32) {
					e.preventDefault();
					curStep = idx;
					render();
				}
			});
			svg.appendChild(g);
		});

		if (curStep === 0) {
			drawCard(12, 136, 262, 174, false, 'OSHA 29 CFR 1910.147 sequence', [
				'1. Preparation and shutdown',
				'2. Machine isolation',
				'3. Lockout application',
				'4. Stored energy relief',
				'5. Verification of isolation'
			], 12);
			drawCard(286, 136, 262, 174, true, 'Energy isolating devices', [
				'Pressing an emergency stop does',
				'not isolate the robot. Switching',
				'to manual mode does not either.',
				'An energy isolating device, such',
				'as a main disconnect switch or',
				'shutoff valve, physically blocks',
				'the energy instead.'
			], 12);
			readout.textContent = 'Step 1 of 7 — Control hazardous energy (Sections 01–02): Maintenance and repair need more: the machine has to be cut off from every energy source so it cannot move or release energy while someone works on it. OSHA standard 29 CFR 1910.147 sets out procedures to switch machinery off safely and stop it releasing hazardous energy while it is serviced. Pressing an emergency stop does not isolate the robot. Switching it to manual mode does not isolate it either. The steps must happen in a fixed order: first preparation and shutdown, then machine isolation, lockout application, stored energy relief, and finally verification of isolation. After the locks are on, all energy that is left over or stored and could still be hazardous must be relieved, disconnected, restrained, and made safe. Only the authorized worker who put a lockout device on is allowed to take it off.';
		} else if (curStep === 1) {
			if (symptomChoice === 'collect') {
				drawCard(12, 136, 262, 174, true, 'Collect observable symptoms', [
					'• What was the robot doing?',
					'• What program step executed?',
					'• Did gripper drop the part?',
					'• Normal pneumatic line',
					'  pressure on regulators?'
				], 12);
				drawCard(286, 136, 262, 174, false, 'Safety Control Board LEDs', [
					'Slow green flash:',
					'  normal communication',
					'Permanent red:',
					'  hardware or safety error',
					'Scenario condition:',
					'  high-accel with new workpiece'
				], 12);
				readout.textContent = 'Step 2 of 7 — Gather symptoms (Section 03): Correct choice. Instead of resetting the fault, a methodical technician begins by collecting observable symptoms. What was the robot doing when it stopped? What step in the program was executing? Did the gripper drop the part? Are pneumatic pressure regulators showing normal line pressure? Safety Control Board diagnostic LEDs show normal communication with a slow green flash and a hardware or safety error with permanent red.';
			} else if (symptomChoice === 'reset') {
				drawCard(12, 136, 536, 174, true, 'Warning: unverified reset', [
					'If you reset a fault without finding its',
					'root cause, the fault is hidden instead of',
					'fixed, and the risk of injury goes up.',
					'UR warns that automatic acknowledgment and',
					'reset of robot stops masks faults that',
					'will lead to a failure condition.'
				], 13);
				readout.textContent = 'Step 2 of 7 — Warning on unverified reset (Section 03): If you reset a robot fault without finding its root cause, the fault is hidden instead of fixed, and the risk that someone gets hurt goes up. UR warns that automatic acknowledgment and reset of robot stops masks faults that will lead to a failure condition.';
			} else {
				drawCard(12, 136, 536, 174, false, 'Cell stopped — choose an action', [
					'Once the cell is properly secured and',
					'safe to inspect, troubleshooting',
					'starts with gathering facts.',
					'Pick one of the two actions above:',
					'• Collect observable symptoms',
					'• Reset the alarm and restart'
				], 13);
				readout.textContent = 'Step 2 of 7 — Gather symptoms (Section 03): Once the cell is properly secured and safe to inspect, troubleshooting starts with gathering facts. Select an action: Collect observable symptoms, or Reset the alarm and restart.';
			}
		} else if (curStep === 2) {
			drawCard(12, 136, 262, 174, false, 'UR Support File & Log Viewer', [
				'Automatically generated inside',
				'the robot controller; bundles:',
				'• log files',
				'• robot programs',
				'• flight reports',
				"Read with UR's Log Viewer."
			], 12);
			drawCard(286, 136, 262, 174, false, 'Log entry & error code list', [
				'• message description',
				'• error category & error code',
				'• error source & timestamp',
				'1–255: CB3 and earlier',
				'>256: e-Series and newer',
				'Look up in your controller list.'
			], 12);
			readout.textContent = "Step 3 of 7 — Read controller logs and error codes (Section 04): The UR Support File is automatically generated inside the robot controller and bundles log files, robot programs, and flight reports. UR's Log Viewer is a program for reading it on a computer. A controller log entry records the message description, error category, error code, error source, and timestamp. Universal Robots error code numbers ranging from 1 to 255 apply exclusively to CB3 and earlier robot controllers, while numbers higher than 256 designate faults on e-Series and newer controllers. Always look a code up in the list for your controller.";
		} else if (curStep === 3) {
			drawCard(12, 136, 262, 174, false, 'Flight record diagnostics', [
				'Plots at exact fault moment:',
				'• joint position',
				'• velocity and acceleration',
				'• motor current and torque',
				'Data can be sent to the robot',
				"maker's support team."
			], 12);
			drawCard(286, 136, 262, 174, true, '1. Define the problem clearly', [
				'State symptoms, error codes,',
				'joints, and conditions:',
				'joint 3 shows an unexpected',
				'torque spike during',
				'high-acceleration moves while',
				'carrying a new workpiece.'
			], 12);
			readout.textContent = "Step 4 of 7 — Flight reports and defining the problem (Section 05): Flight record diagnostics plot joint position, velocity, acceleration, motor current, and torque at the exact moment a fault occurs. UR describes this flight record view as intended for expert-level users, to be used when advised, and the data can be sent to the robot maker's support team. Define the problem clearly: joint 3 shows an unexpected torque spike during high-acceleration moves while carrying a new workpiece.";
		} else if (curStep === 4) {
			drawCard(12, 136, 536, 174, false, '2. Formulate a single hypothesis', [
				'Propose one clear, testable explanation',
				'that accounts for all observed evidence.',
				'Scenario hypothesis:',
				'The configured tool center point (TCP)',
				'payload mass is lower than the actual',
				'physical payload.'
			], 13);
			readout.textContent = 'Step 5 of 7 — Formulate a single hypothesis (Section 05): Propose one clear, testable explanation that accounts for all observed evidence. For this fault scenario, hypothesize that the configured tool center point (TCP) payload mass is lower than the actual physical payload.';
		} else if (curStep === 5) {
			drawCard(12, 136, 262, 174, false, '3. Change only one variable', [
				'Update the payload mass in the',
				'installation settings and re-run',
				'the program at reduced speed.',
				'Never change multiple',
				'variables at once.'
			], 12);
			drawCard(286, 136, 262, 174, false, '4. Verify the outcome', [
				'Observe system behavior',
				'during test runs.',
				'Check the log again.',
				'If the fault recurs, discard',
				'hypothesis and repeat.'
			], 12);
			readout.textContent = 'Step 6 of 7 — Change one variable and verify (Section 05): Test the hypothesis by modifying a single parameter or swapping a single component. Update the payload mass in the installation settings and re-run the program at reduced speed. Never change multiple variables at once, because doing so prevents knowing which adjustment solved the problem and risks introducing new secondary faults. Observe system behavior during test runs and check the log again; if the fault recurs, discard the hypothesis and repeat the cycle.';
		} else {
			drawCard(12, 136, 536, 174, false, 'Document root causes and repairs', [
				'After the robot is moving again, document',
				'the intervention in the plant maintenance',
				'management system:',
				'• Record the symptom, the cause you found,',
				'  and the fix.',
				'Speeds up later troubleshooting.'
			], 13);
			readout.textContent = 'Step 7 of 7 — Document root causes and repairs (Section 06): The final phase of the troubleshooting method, after the robot is moving again, is documenting the intervention in the plant maintenance management system. Record the symptom, the cause you found, and the fix. Maintenance records of faults, root causes and repairs speed up later troubleshooting and improve failure prediction.';
		}
		svg.setAttribute('viewBox', narrow ? '0 0 300 ' + (cardY - 8) : '0 0 ' + W + ' ' + H);
	}

	var navRow = h('div', { 'class': 'widget-buttons' }, [prevBtn, nextBtn, resetBtn]);

	render();

	root.replaceChildren(frame('robot cell troubleshooting method', [
		progressLine,
		navRow,
		choiceRow,
		svg,
		readout
	]));
}
// ---- plr-risk-graph (step 71) ----
// Placeholder text: The risk graph widget needs JavaScript. With it on, you can choose S, F and P and see which required Performance Level (PLr) the risk graph gives.
// Facts used (from robotics-5-4.html section 07, all cited there):
// - S1 slight (reversible) injury, S2 serious (irreversible) injury or death; F1/F2 and P1/P2 wording copied from the lesson's list.
// - The eight paths follow SICK's chart of the ISO 13849-1 risk graph (ref 28): S1F1P1 a, S1F1P2 b, S1F2P1 b, S1F2P2 c,
//   S2F1P1 c, S2F1P2 d, S2F2P1 d, S2F2P2 e. The text of ref 28 confirms S1F2P2 = c, APEM confirms S2F2P1 = d,
//   and the lesson cites S2F2P2 = e. Checked by Claude against the chart image on 2026-11-28.
// - Not modelled: the 2015 option to lower PLr by one level for a proven low probability of occurrence, and the 2023 Annex A rework.
	var PLR_PATHS = { 'S1F1P1': 'a', 'S1F1P2': 'b', 'S1F2P1': 'b', 'S1F2P2': 'c', 'S2F1P1': 'c', 'S2F1P2': 'd', 'S2F2P1': 'd', 'S2F2P2': 'e' };
	var PLR_TEXT = {
		S1: 'S1: slight (reversible) injury.',
		S2: 'S2: serious (irreversible) injury or death.',
		F1: 'F1: not more than once every 15 minutes, with accumulated exposure of no more than 1/20 of the operating time.',
		F2: 'F2: exposure more often than once every 15 minutes.',
		P1: 'P1: avoidance is possible under specific conditions.',
		P2: 'P2: avoidance is scarcely possible.'
	};

	function initPlrRiskGraph(root) {
		var pick = { S: 'S2', F: 'F2', P: 'P2' };
		var svg = plotFrame(560, 300, 'ISO 13849-1 risk graph: three branch points S, F and P lead to eight paths, each ending at a required Performance Level from a to e');
		var BOX = { a: 10, b: 66, c: 122, d: 178, e: 234 };
		var lines = {};
		function seg(key, x1, y1, x2, y2) {
			var l = s('line', { x1: x1, y1: y1, x2: x2, y2: y2, 'class': 'd-line' });
			(lines[key] = lines[key] || []).push(l);
			svg.appendChild(l);
		}
		function label(x, y, t, cls) {
			var n = s('text', { x: x, y: y, 'class': cls || 'd-text', 'text-anchor': 'middle' });
			n.textContent = t; svg.appendChild(n);
		}
		// PL boxes
		var boxes = {};
		var narrow = isNarrowWidget(root);
		if (narrow) {
			// Phones: the same graph drawn top-down (root at the top, PL a to e in a row at the bottom), so the
			// labels keep their size. Same paths (PLR_PATHS) and labels as the wide graph.
			svg.setAttribute('viewBox', '0 0 280 380');
			var NBX = { a: 8, b: 62, c: 116, d: 170, e: 224 }; // 48 wide, top at y 320
			Object.keys(NBX).forEach(function (pl) {
				var g = s('g', {});
				g.appendChild(s('rect', { x: NBX[pl], y: 320, width: 48, height: 50, rx: 3, 'class': 'd-box' }));
				var t = s('text', { x: NBX[pl] + 24, y: 351, 'class': 'd-title', 'text-anchor': 'middle' });
				t.textContent = 'PL ' + pl; g.appendChild(t);
				boxes[pl] = g; svg.appendChild(g);
			});
			var top0 = [140, 14];
			['S1', 'S2'].forEach(function (sv, i) {
				var sx = i ? 210 : 70;
				seg(sv, top0[0], top0[1], sx, 90);
				var ts = s('text', { x: sx + (i ? 8 : -8), y: 84, 'class': 'd-muted', 'text-anchor': i ? 'start' : 'end' });
				ts.textContent = sv; svg.appendChild(ts);
				['F1', 'F2'].forEach(function (fv, j) {
					var fx = sx + (j ? 35 : -35);
					seg(sv + fv, sx, 90, fx, 170);
					var tf = s('text', { x: fx + (j ? 6 : -6), y: 164, 'class': 'd-muted', 'text-anchor': j ? 'start' : 'end' });
					tf.textContent = fv; svg.appendChild(tf);
					['P1', 'P2'].forEach(function (pv, k) {
						var px = fx + (k ? 17 : -17);
						var key = sv + fv + pv, pl = PLR_PATHS[key];
						var tx = Math.max(NBX[pl] + 10, Math.min(NBX[pl] + 38, px));
						seg(key, fx, 170, px, 250);
						seg(key, px, 250, tx, 320);
						var tp = s('text', { x: (fx + px) / 2 + (k ? 5 : -5), y: 214, 'class': 'd-muted', 'text-anchor': k ? 'start' : 'end' });
						tp.textContent = pv; svg.appendChild(tp);
					});
				});
			});
			svg.appendChild(s('circle', { cx: top0[0], cy: top0[1], r: 5, 'class': 'd-fill' }));
		} else Object.keys(BOX).forEach(function (pl) {
			var g = s('g', {});
			g.appendChild(s('rect', { x: 452, y: BOX[pl], width: 60, height: 56, rx: 3, 'class': 'd-box' }));
			var t = s('text', { x: 482, y: BOX[pl] + 34, 'class': 'd-title', 'text-anchor': 'middle' });
			t.textContent = 'PL ' + pl; g.appendChild(t);
			boxes[pl] = g; svg.appendChild(g);
		});
		var root0 = [20, 150];
		if (!narrow) ['S1', 'S2'].forEach(function (sv, i) {
			var sy = i ? 220 : 80;
			seg(sv, root0[0], root0[1], 110, sy);
			label(92, sy + (i ? 18 : -8), sv, 'd-muted');
			['F1', 'F2'].forEach(function (fv, j) {
				var fy = sy + (j ? 35 : -35);
				seg(sv + fv, 110, sy, 220, fy);
				label(200, fy + (j ? 16 : -6), fv, 'd-muted');
				['P1', 'P2'].forEach(function (pv, k) {
					var py = fy + (k ? 17 : -17);
					var key = sv + fv + pv, pl = PLR_PATHS[key];
					var ty = Math.max(BOX[pl] + 10, Math.min(BOX[pl] + 46, py));
					seg(key, 220, fy, 330, py);
					seg(key, 330, py, 452, ty);
					label(318, py + (k ? 13 : -4), pv, 'd-muted');
				});
			});
		});
		if (!narrow) svg.appendChild(s('circle', { cx: root0[0], cy: root0[1], r: 5, 'class': 'd-fill' }));
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var defs = h('ul', { 'class': 'widget-note' });
		var groups = {};
		function render() {
			var path = pick.S + pick.F + pick.P, pl = PLR_PATHS[path];
			Object.keys(lines).forEach(function (k) {
				var on = k === pick.S || k === pick.S + pick.F || k === path;
				lines[k].forEach(function (l) { l.setAttribute('class', on ? 'd-strong' : 'd-line'); });
			});
			Object.keys(boxes).forEach(function (k) { boxes[k].classList.toggle('d-active', k === pl); });
			Object.keys(groups).forEach(function (q) {
				groups[q].forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === pick[q])); });
			});
			readout.textContent = pick.S + ' + ' + pick.F + ' + ' + pick.P + ' gives PLr ' + pl + (pl === 'e' ? ', the highest level.' : pl === 'a' ? ', the lowest level.' : '.');
			defs.replaceChildren(h('li', { text: PLR_TEXT[pick.S] }), h('li', { text: PLR_TEXT[pick.F] }), h('li', { text: PLR_TEXT[pick.P] }));
		}
		function group(q, name) {
			groups[q] = [1, 2].map(function (n) {
				var v = q + n;
				var b = button(v, function () { pick[q] = v; render(); }, name + ' ' + v);
				b.setAttribute('data-v', v);
				return b;
			});
			return h('div', { 'class': 'widget-buttons', role: 'group', 'aria-label': name }, [h('span', { text: name + ': ' })].concat(groups[q]));
		}
		root.replaceChildren(frame('find the required Performance Level (PLr)', [
			h('p', { 'class': 'widget-note', text: 'Pick an answer to each of the three questions and follow the highlighted path. This is a teaching aid, not a design tool: the standard itself and your recorded reasoning decide the PLr, and the 2015 option to lower PLr by one level is not shown.' }),
			group('S', 'Severity'), group('F', 'Frequency or duration of exposure'), group('P', 'Possibility of avoidance'),
			svg, readout, defs
		]));
		render();
	}

// ---- Ch5 widgets (step 94): collab-modes (5.1), dual-channel (5.2), task-framework (5.3), ai-code-review (5.5) ----

	var COLLAB_METHODS = [
		{
			key: 'stop',
			label: 'Safety-rated monitored stop',
			def: 'Safety-rated monitored stop (renamed “monitored standstill” in ISO 10218:2025): while a person is in the shared space, the robot stops and is held still, and its safety system checks that it stays still. When the person leaves, it continues.'
		},
		{
			key: 'hand',
			label: 'Hand guiding',
			def: 'Hand guiding: the operator moves the robot directly by hand, using a hand-guiding control on the robot.'
		},
		{
			key: 'ssm',
			label: 'Speed and separation monitoring',
			def: 'Speed and separation monitoring (SSM): the robot and the person move in the shared space at the same time. Sensors such as area scanners track the distance between them, and the robot slows down or stops to keep a protective separation distance, a safe gap.'
		},
		{
			key: 'pfl',
			label: 'Power and force limiting',
			def: 'Power and force limiting (PFL): contact between robot and person is allowed, but the robot’s speed, force and power are limited so that a contact stays below set biomechanical limits on how hard the robot may press on each part of the body.'
		}
	];

	var COLLAB_SCENARIOS = [
		{
			text: 'A worker steps into a shared loading zone to place a tray. While the worker is inside, the robot stops and is held still while its safety system checks that it stays still; when the worker leaves, the robot continues.',
			answer: 'stop'
		},
		{
			text: 'An operator moves a heavy part into position by gripping a hand-guiding control on the robot and guiding the arm directly by hand.',
			answer: 'hand'
		},
		{
			text: 'A robot and a worker move in the same shared space at once. An area scanner tracks the distance between them, so the robot slows down as the worker walks closer and stops before the safe gap closes.',
			answer: 'ssm'
		},
		{
			text: 'Contact between a robot and a worker is allowed at an assembly station, because the robot’s speed, force and power are limited to stay below set biomechanical limits.',
			answer: 'pfl'
		},
		{
			text: 'A worker walks near a robot operating in automatic mode while both move in the shared space. Sensors track the distance between them so the robot slows or stops to keep a protective separation distance.',
			answer: 'ssm'
		}
	];

	function collabMethodByKey(key) {
		return COLLAB_METHODS.filter(function (m) { return m.key === key; })[0];
	}

	function initCollabModes(root) {
		var picks = COLLAB_SCENARIOS.map(function () { return null; });
		var scoreLine = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var cardRefs = [];

		function updateScore() {
			var answered = 0, right = 0;
			COLLAB_SCENARIOS.forEach(function (sc, i) {
				if (picks[i] !== null) {
					answered++;
					if (picks[i] === sc.answer) right++;
				}
			});
			if (answered === 0) {
				scoreLine.textContent = 'Pick one of the four collaborative methods on each scenario card above.';
			} else if (answered < COLLAB_SCENARIOS.length) {
				scoreLine.textContent = 'Answered ' + answered + ' of ' + COLLAB_SCENARIOS.length + ' · ' + right + ' right so far.';
			} else {
				scoreLine.textContent = 'Score: ' + right + ' of ' + COLLAB_SCENARIOS.length + ' right.';
			}
		}

		var cardsWrap = h('div', { 'class': 'ch5-cards' }, COLLAB_SCENARIOS.map(function (sc, idx) {
			var titleId = 'ch5-cm-card-' + idx;
			var fb = h('p', { 'class': 'ch5-card-fb', 'aria-live': 'polite' });
			fb.hidden = true;
			var card = h('div', { 'class': 'ch5-card', role: 'group', 'aria-labelledby': titleId });
			var btns = COLLAB_METHODS.map(function (m) {
				var b = h('button', {
					type: 'button',
					'class': 'btn-copy-bibtex ch5-choice-btn',
					'aria-pressed': 'false',
					'aria-label': m.label + ' (Scenario ' + (idx + 1) + ')',
					text: m.label
				});
				b.addEventListener('click', function () {
					picks[idx] = m.key;
					btns.forEach(function (other, bi) {
						other.setAttribute('aria-pressed', String(COLLAB_METHODS[bi].key === m.key));
					});
					var rightMethod = collabMethodByKey(sc.answer);
					var ok = m.key === sc.answer;
					card.classList.toggle('is-right', ok);
					card.classList.toggle('is-wrong', !ok);
					fb.textContent = (ok ? 'Right. ' : 'Not quite — that is ' + rightMethod.label + '. ') + rightMethod.def;
					fb.hidden = false;
					updateScore();
				});
				return b;
			});
			card.appendChild(h('p', { id: titleId, 'class': 'ch5-card-kicker', text: 'Scenario ' + (idx + 1) + ' of ' + COLLAB_SCENARIOS.length }));
			card.appendChild(h('p', { 'class': 'ch5-card-text', text: sc.text }));
			card.appendChild(h('div', { 'class': 'widget-buttons' }, btns));
			card.appendChild(fb);
			cardRefs.push({ card: card, btns: btns, fb: fb });
			return card;
		}));

		var resetBtn = button('Reset', function () {
			picks = COLLAB_SCENARIOS.map(function () { return null; });
			cardRefs.forEach(function (ref) {
				ref.card.classList.remove('is-right', 'is-wrong');
				ref.btns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
				ref.fb.hidden = true;
				ref.fb.textContent = '';
			});
			updateScore();
		});

		root.replaceChildren(frame('match scenarios to collaborative methods', [
			h('p', { 'class': 'widget-note', text: 'For each scenario card, pick which of the four collaborative methods from Section 06 keeps the person safe.' }),
			cardsWrap,
			h('div', { 'class': 'widget-buttons' }, [resetBtn]),
			scoreLine
		]));
		updateScore();
	}

	function initDualChannel(root) {
		var st = { estop: false, brokenA: false, lastAction: 'init' };
		var svg = plotFrame(360, 165, 'Emergency stop with two channels A and B wired into a safety controller');
		svg.classList.add('ch5-dc-svg');

		var estopBtn = button('Press the emergency stop', function () {
			st.estop = true;
			st.lastAction = 'estop';
			render();
		});
		var breakBtn = button('Break the wire on channel A', function () {
			st.brokenA = true;
			st.lastAction = 'break';
			render();
		});
		var resetBtn = button('Reset', function () {
			st.lastAction = (st.estop || st.brokenA) ? (st.brokenA ? 'reset-wire' : 'reset-estop') : 'reset-clean';
			st.estop = false;
			st.brokenA = false;
			render();
		});
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });

		function svgTxt(x, y, str, cls, anchor) {
			var t = s('text', { x: x, y: y, 'class': cls || 'd-muted', 'text-anchor': anchor || 'middle' });
			t.textContent = str;
			svg.appendChild(t);
			return t;
		}

		function drawWire(y, open, broken) {
			if (broken) {
				svg.appendChild(s('line', { x1: 102, y1: y, x2: 164, y2: y, 'class': 'ch5-wire-open', 'stroke-dasharray': '4 3' }));
				svg.appendChild(s('line', { x1: 186, y1: y, x2: 248, y2: y, 'class': 'ch5-wire-open', 'stroke-dasharray': '4 3' }));
				svg.appendChild(s('line', { x1: 164, y1: y - 6, x2: 164, y2: y + 6, 'class': 'ch5-wire-open' }));
				svg.appendChild(s('line', { x1: 186, y1: y - 6, x2: 186, y2: y + 6, 'class': 'ch5-wire-open' }));
			} else if (open) {
				svg.appendChild(s('line', { x1: 102, y1: y, x2: 116, y2: y, 'class': 'ch5-wire-open' }));
				svg.appendChild(s('line', { x1: 116, y1: y, x2: 136, y2: y - 12, 'class': 'ch5-wire-open' }));
				svg.appendChild(s('line', { x1: 140, y1: y, x2: 248, y2: y, 'class': 'ch5-wire-open', 'stroke-dasharray': '4 3' }));
			} else {
				svg.appendChild(s('line', { x1: 102, y1: y, x2: 248, y2: y, 'class': 'ch5-wire-ok' }));
			}
		}

		function render() {
			var chAOpen = st.estop || st.brokenA;
			var chBOpen = st.estop;
			var bothOpen = chAOpen && chBOpen;
			var disagree = chAOpen !== chBOpen;

			estopBtn.setAttribute('aria-pressed', String(st.estop));
			breakBtn.setAttribute('aria-pressed', String(st.brokenA));

			svg.replaceChildren();
			svg.appendChild(s('rect', { x: 8, y: 20, width: 94, height: 96, rx: 4, 'class': st.estop ? 'd-box-gold' : 'd-box' }));
			svgTxt(55, 50, 'E-stop', 'd-title');
			svgTxt(55, 72, 'direct-opening', 'd-muted');
			svgTxt(55, 90, st.estop ? 'latched open' : 'released', 'd-muted');

			svgTxt(186, 36, 'Channel A: ' + (chAOpen ? 'open' : 'closed'), 'd-muted');
			drawWire(48, chAOpen, st.brokenA);

			svgTxt(186, 84, 'Channel B: ' + (chBOpen ? 'open' : 'closed'), 'd-muted');
			drawWire(96, chBOpen, false);

			svg.appendChild(s('rect', { x: 248, y: 20, width: 104, height: 96, rx: 4, 'class': (bothOpen || disagree) ? 'd-box-gold' : 'd-box' }));
			svgTxt(300, 48, 'Safety', 'd-title');
			svgTxt(300, 66, 'controller', 'd-title');
			svgTxt(300, 92, bothOpen ? 'STOP' : (disagree ? 'FAULT: safe state' : 'Run'), 'd-muted');

			var cap = 'Both channels closed and agree.';
			if (bothOpen) cap = st.brokenA ? 'Both channels open (wire A broken, E-stop open): stop.' : 'Both channels open: stop.';
			else if (disagree) cap = 'Channels disagree (A open, B closed): fault.';
			svgTxt(180, 146, cap, 'd-muted');

			if (st.lastAction === 'reset-wire') {
				readout.textContent = 'Wire repaired and deliberate reset performed. While the two channels disagreed, the safety controller treated it as a fault and held the machine in a safe state; now both channels A and B are closed and agree again.';
			} else if (st.lastAction === 'reset-estop') {
				readout.textContent = 'Deliberate reset performed: the latched E-stop button is released and both channels A and B are closed again, so the machine may restart.';
			} else if (st.lastAction === 'reset-clean') {
				readout.textContent = 'Channel A: closed. Channel B: closed. Both channels already agree; nothing to reset.';
			} else if (bothOpen && st.brokenA) {
				readout.textContent = 'Channel A: open (broken wire and E-stop pressed). Channel B: open (E-stop pressed). Both channels are open, so the controller stops the machine—even with channel A broken, channel B still stops it. Repairing the wire and a deliberate reset are required before restart.';
			} else if (bothOpen) {
				readout.textContent = 'Channel A: open. Channel B: open. Both channels are open, so the safety controller stops the machine. Because the E-stop has mechanical latching, the button stays pressed in and the machine must not restart until someone deliberately resets it.';
			} else if (disagree) {
				readout.textContent = 'Channel A: open (broken wire). Channel B: closed. Because the two channels disagree, the safety controller treats it as a fault and holds the machine in a safe state. Two independent channels monitor each other so a single fault cannot lead to loss of the safety function—channel B can still stop the machine if the E-stop is pressed.';
			} else {
				readout.textContent = 'Channel A: closed. Channel B: closed. Both redundant safety channels agree, so the controller allows normal operation.';
			}
		}

		root.replaceChildren(frame('dual-channel emergency stop', [
			h('p', { 'class': 'widget-note', text: 'Test how two redundant safety channels behave when you press the emergency stop, break channel A, or reset the circuit.' }),
			h('div', { 'class': 'widget-buttons' }, [estopBtn, breakBtn, resetBtn]),
			svg,
			readout
		]));
		render();
	}

	var TASK_EFFECTS = [
		{
			key: 'displacement',
			label: 'Displacement effect',
			def: 'Displacement effect: machines take over tasks that people used to do, removing the task from workers, shrinking workers’ share of value added, and potentially lowering demand for workers even while raising output.'
		},
		{
			key: 'productivity',
			label: 'Productivity effect',
			def: 'Productivity effect: automation cuts costs and raises productivity, which can increase demand for workers in the remaining tasks that are not automated.'
		},
		{
			key: 'reinstatement',
			label: 'Reinstatement effect',
			def: 'Reinstatement effect: new technology creates new, complex tasks and jobs in which humans have a comparative advantage, raising workers’ share of output and increasing labor demand.'
		}
	];

	var TASK_CARDS = [
		{ text: 'Spot-welding car frames on the assembly line', answer: 'displacement' },
		{ text: 'Machining routine parts by hand', answer: 'displacement' },
		{ text: 'Scheduling deliveries as factory output grows', answer: 'productivity' },
		{ text: 'Fixing unexpected production errors', answer: 'productivity' },
		{ text: 'Programming robots offline in simulation', answer: 'reinstatement' },
		{ text: 'Integrating robot cells and checking safety standards', answer: 'reinstatement' }
	];

	function taskEffectByKey(key) {
		return TASK_EFFECTS.filter(function (e) { return e.key === key; })[0];
	}

	function initTaskFramework(root) {
		var picks = TASK_CARDS.map(function () { return null; });
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var cardRefs = [];

		var cardsWrap = h('div', { 'class': 'ch5-cards' }, TASK_CARDS.map(function (tc, idx) {
			var titleId = 'ch5-tf-card-' + idx;
			var fb = h('p', { 'class': 'ch5-card-fb' });
			fb.hidden = true;
			var card = h('div', { 'class': 'ch5-card', role: 'group', 'aria-labelledby': titleId });
			var btns = TASK_EFFECTS.map(function (ef) {
				var b = h('button', {
					type: 'button',
					'class': 'btn-copy-bibtex ch5-choice-btn',
					'aria-pressed': 'false',
					'aria-label': ef.label + ' (Task ' + (idx + 1) + ')',
					text: ef.label
				});
				b.addEventListener('click', function () {
					picks[idx] = ef.key;
					btns.forEach(function (other, bi) {
						other.setAttribute('aria-pressed', String(TASK_EFFECTS[bi].key === ef.key));
					});
				});
				return b;
			});
			card.appendChild(h('p', { id: titleId, 'class': 'ch5-card-kicker', text: 'Task ' + (idx + 1) + ' of ' + TASK_CARDS.length }));
			card.appendChild(h('p', { 'class': 'ch5-card-text', text: tc.text }));
			card.appendChild(h('div', { 'class': 'widget-buttons' }, btns));
			card.appendChild(fb);
			cardRefs.push({ card: card, btns: btns, fb: fb });
			return card;
		}));

		var checkBtn = button('Check', function () {
			var right = 0, missing = 0;
			TASK_CARDS.forEach(function (tc, i) {
				var ref = cardRefs[i];
				var rightEf = taskEffectByKey(tc.answer);
				if (picks[i] === null) {
					missing++;
					ref.card.classList.remove('is-right');
					ref.card.classList.add('is-wrong');
					ref.fb.textContent = 'Not sorted yet — pick one of the three effects, then press Check again.';
					ref.fb.hidden = false;
					return;
				}
				var ok = picks[i] === tc.answer;
				if (ok) right++;
				ref.card.classList.toggle('is-right', ok);
				ref.card.classList.toggle('is-wrong', !ok);
				ref.fb.textContent = (ok ? 'Right. ' : 'Not quite — that is the ' + rightEf.label.toLowerCase() + '. ') + rightEf.def;
				ref.fb.hidden = false;
			});
			readout.textContent = 'Score: ' + right + ' of ' + TASK_CARDS.length + ' tasks sorted into the right effect' +
				(missing ? ' (' + missing + ' not sorted yet).' : '.');
		});

		var resetBtn = button('Reset', function () {
			picks = TASK_CARDS.map(function () { return null; });
			cardRefs.forEach(function (ref) {
				ref.card.classList.remove('is-right', 'is-wrong');
				ref.btns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
				ref.fb.hidden = true;
				ref.fb.textContent = '';
			});
			readout.textContent = 'Sort each task into one of the three effects, then press Check.';
		});

		root.replaceChildren(frame('sort factory-upgrade tasks', [
			h('p', { 'class': 'widget-note', text: 'Sort each factory-upgrade task into the displacement effect, productivity effect, or reinstatement effect, then press Check.' }),
			cardsWrap,
			h('div', { 'class': 'widget-buttons' }, [checkBtn, resetBtn]),
			readout
		]));
		readout.textContent = 'Sort each task into one of the three effects, then press Check.';
	}

	var AI_CODE_LINES = [
		{ code: 'def pick_part():', err: false, note: 'Valid URScript function header; no error on this line.' },
		{ code: '  # AI draft: pick a part from the fixture and lift it', err: false, note: 'Comment describing the draft. Good practice is also to record provenance (which parts were AI-written and who reviewed them).' },
		{ code: '  home = [0, -90, 90, -90, -90, 0]          # joint angles', err: true,
		  msg: 'Units error: joint positions passed to movej are in radians, so the controller would read -90 as -90 radians (more than 14 full turns). Fix: use d2r() on each degree value, for example d2r(-90).' },
		{ code: '  pick = p[200, 300, 150, 0, 3.14, 0]       # pick pose', err: true,
		  msg: 'Units error: X, Y, and Z pose values in URScript are in meters, not millimeters, so the draft asks for a point 200 m away. Fix: use p[0.200, 0.300, 0.150, 0, 3.14, 0].' },
		{ code: '  movej(home, a=1.4, v=1.05)', err: false, note: 'Valid URScript command: movej exists in URScript; the degree-vs-radians error is in home on line 3.' },
		{ code: '', blank: true },
		{ code: '  # approach 50 mm above the part, along the tool axis', err: false, note: 'Comment stating the intent; the frame error is in pose_add on the next line.' },
		{ code: '  approach = pose_add(pick, p[0, 0, -0.05, 0, 0, 0])', err: true,
		  msg: 'Frames error: pose_add adds an offset in the base frame. With the tool pointing down, the base-frame offset puts the “approach” 50 mm below the pick pose, inside the part. Fix: use pose_trans(pick, p[0, 0, -0.05, 0, 0, 0]) so the offset follows the tool frame.' },
		{ code: '  movel(approach, a=1.2, v=2.0)', err: true,
		  msg: 'Units / speed error: speed in movel is in m/s, so v=2.0 is 2 m/s, far too fast for an approach. Fix: use a low speed such as v=0.25 (0.25 m/s) or less.' },
		{ code: '  move_linear(pick, speed=0.1)', err: true,
		  msg: 'Invented function: move_linear does not exist in URScript. Fix: use movel(pick, a=1.2, v=0.1) and check every function name against the official script manual for your software version.' },
		{ code: '  set_gripper(1)', err: true,
		  msg: 'Invented function and missing I/O check: set_gripper does not exist in URScript. Fix: use the digital output or URCap function your gripper actually uses, such as set_standard_digital_out(0, True), then wait for the grip to confirm before lifting.' },
		{ code: '  movel(approach, a=1.2, v=0.25)', err: false, note: 'Valid URScript call (with v=0.25 m/s), once approach is fixed with pose_trans and the program waits for the gripper to confirm before lifting.' },
		{ code: '  # disable protective stop here to avoid interruptions', err: true,
		  msg: 'Safety bypass: an LLM must never write, alter, or bypass the safety configuration (no disabling protective stops). Fix: delete this comment, and never try to do this from a program.' },
		{ code: 'end', err: false, note: 'Valid URScript block terminator; no error on this line.' }
	];

	function initAiCodeReview(root) {
		var selected = AI_CODE_LINES.map(function () { return false; });
		var checked = false;
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var rowRefs = [];
		var totalErrors = AI_CODE_LINES.filter(function (ln) { return ln.err; }).length;

		var list = h('div', { 'class': 'ch5-code-list', role: 'group', 'aria-label': 'AI-written URScript draft, line by line' }, AI_CODE_LINES.map(function (ln, idx) {
			var numSpan = h('span', { 'class': 'ch5-line-no' }, [
				h('span', { 'class': 'sr-only', text: 'Line ' }),
				document.createTextNode(String(idx + 1))
			]);
			if (ln.blank) {
				var blankRow = h('div', { 'class': 'ch5-code-blank', 'aria-hidden': 'true' }, [
					h('span', { 'class': 'ch5-line-no', text: String(idx + 1) }),
					h('span', { 'class': 'ch5-line-text', text: '\u00a0' })
				]);
				rowRefs.push(null);
				return blankRow;
			}
			var btn = h('button', { type: 'button', 'class': 'ch5-code-btn', 'aria-pressed': 'false' }, [
				numSpan,
				h('code', { 'class': 'ch5-line-text', text: ln.code })
			]);
			var fb = h('p', { 'class': 'ch5-line-fb' });
			fb.hidden = true;
			var row = h('div', { 'class': 'ch5-code-row' }, [btn, fb]);
			btn.addEventListener('click', function () {
				if (checked) return;
				selected[idx] = !selected[idx];
				btn.setAttribute('aria-pressed', String(selected[idx]));
				var count = selected.filter(Boolean).length;
				readout.textContent = count + ' line' + (count === 1 ? '' : 's') + ' flagged. Press Check when ready.';
			});
			rowRefs.push({ row: row, btn: btn, fb: fb });
			return row;
		}));

		var checkBtn = button('Check', function () {
			checked = true;
			var caught = 0, missed = 0, wrongFlags = 0;
			AI_CODE_LINES.forEach(function (ln, idx) {
				var ref = rowRefs[idx];
				if (!ref) return;
				ref.row.classList.remove('is-right', 'is-missed', 'is-wrong');
				if (ln.err && selected[idx]) {
					caught++;
					ref.row.classList.add('is-right');
					ref.fb.textContent = 'Caught — ' + ln.msg;
					ref.fb.hidden = false;
				} else if (ln.err && !selected[idx]) {
					missed++;
					ref.row.classList.add('is-missed');
					ref.fb.textContent = 'Missed — ' + ln.msg;
					ref.fb.hidden = false;
				} else if (!ln.err && selected[idx]) {
					wrongFlags++;
					ref.row.classList.add('is-wrong');
					ref.fb.textContent = 'Wrongly flagged — ' + ln.note;
					ref.fb.hidden = false;
				} else {
					ref.fb.hidden = true;
				}
			});
			readout.textContent = 'Caught ' + caught + ' of ' + totalErrors + ' wrong lines' +
				(missed ? ' (' + missed + ' missed)' : '') +
				(wrongFlags ? ', with ' + wrongFlags + ' valid line' + (wrongFlags === 1 ? '' : 's') + ' wrongly flagged' : '') + '.';
		});

		var resetBtn = button('Reset', function () {
			checked = false;
			selected = AI_CODE_LINES.map(function () { return false; });
			rowRefs.forEach(function (ref) {
				if (!ref) return;
				ref.row.classList.remove('is-right', 'is-missed', 'is-wrong');
				ref.btn.setAttribute('aria-pressed', 'false');
				ref.fb.hidden = true;
				ref.fb.textContent = '';
			});
			readout.textContent = 'Click or press Enter or Space on every line you think is wrong, then press Check.';
		});

		root.replaceChildren(frame('review the AI-written URScript draft', [
			h('p', { 'class': 'widget-note', text: 'Click or press Enter or Space on every line in this AI-written URScript draft that has a mistake, then press Check.' }),
			list,
			h('div', { 'class': 'widget-buttons' }, [checkBtn, resetBtn]),
			readout
		]));
		readout.textContent = 'Click or press Enter or Space on every line you think is wrong, then press Check.';
	}

// ---- step 73 widgets: bc-checks, maint-strategy, rev-counter, nav2-bt, nav2-pick ----
// Shared helpers for these five: a labelled box (g > rect + lines of text) and a toggle-button group.
	function w73Box(svg, x, y, w, hgt, lines, cls) {
		var g = s('g', {});
		g.appendChild(s('rect', { x: x, y: y, width: w, height: hgt, rx: 3, 'class': cls || 'd-box' }));
		var step = 15, y0 = y + hgt / 2 - (lines.length - 1) * step / 2 + 4;
		lines.forEach(function (ln, i) {
			var t = s('text', { x: x + w / 2, y: y0 + i * step, 'class': 'd-muted', 'text-anchor': 'middle' });
			t.textContent = ln; g.appendChild(t);
		});
		svg.appendChild(g);
		return g;
	}
	function w73Text(svg, x, y, t, cls, anchor) {
		var n = s('text', { x: x, y: y, 'class': cls || 'd-muted', 'text-anchor': anchor || 'middle' });
		n.textContent = t; svg.appendChild(n); return n;
	}
	function w73Group(name, items, current, onPick) {
		var btns = items.map(function (it) {
			var b = button(it.label, function () { onPick(it.key); }, name + ': ' + it.label);
			b.setAttribute('data-v', it.key);
			return b;
		});
		function mark(cur) { btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-v') === cur)); }); }
		mark(current);
		var row = h('div', { 'class': 'widget-buttons', role: 'group', 'aria-label': name }, [h('span', { text: name + ': ' })].concat(btns));
		return { row: row, mark: mark };
	}

// ---- bc-checks (lesson 8-4) ----
// Placeholder text: The black-channel widget needs JavaScript. With it on, you can pick a network error and see which check in the safety devices catches it.
// Facts used (robotics-8-4.html):
// - 02: "The checks happen in the sending and receiving safety devices, so the switches and cables in between are not part of the safety function."
// - 02: Phoenix Contact list "repetition, loss, addition, incorrect sequence, corruption, delay and incorrect addressing of telegrams".
// - 02: Counter = correct sequence; Checksum (CRC) = data corruption; Watchdog = delays.
// - 02: substitute value "0", emergency stop input assumed as if actuated; output module switches all safe outputs off.
// - 03: F-address checks the authenticity of the connection (SEW-EURODRIVE); 04: production identifier makes sure the message arrives at the correct receiver.
	var BC_ERRORS = [
		{ key: 'sequence', label: 'Incorrect sequence', short: 'sequence', measure: 'Counter',
		  how: 'A consecutive telegram counter ensures the correct sequence.' },
		{ key: 'corruption', label: 'Corruption', short: 'corruption', measure: 'Checksum (CRC)',
		  how: 'Checksums are used to catch data corruption.' },
		{ key: 'delay', label: 'Delay', short: 'delay', measure: 'Watchdog',
		  how: 'The watchdog is a timer that is triggered with each new telegram, to detect delays.' },
		{ key: 'address', label: 'Incorrect addressing', short: 'wrong address', measure: 'F-address / production identifier',
		  how: 'The F-address is the unique address of a safe communication node, used to check the authenticity of the connection (PROFIsafe). Each CIP Safety transmission carries a production identifier, which makes sure the message arrives at the correct receiver.' }
	];

	function initBcChecks(root) {
		var cur = 'sequence', narrow = null, svg, errLabel, measLabel, safeLabel;
		var LABEL = 'Black channel: a sender and a receiver safety device with a standard network between them; the chosen error happens in the network and the receiver goes to its safe state';
		// Wide screens: sender, network and receiver side by side. Narrow screens (phones): stacked top to
		// bottom, so the text keeps its full size instead of shrinking with a 560-unit-wide drawing.
		function draw(isNarrow) {
			var g;
			if (isNarrow) {
				g = plotFrame(260, 290, LABEL);
				w73Box(g, 70, 34, 120, 48, ['Sender', '(safety device)'], 'd-box-gold');
				w73Box(g, 30, 104, 200, 56, ['Black channel:', 'standard cables, switches'], 'd-box');
				w73Box(g, 70, 182, 120, 48, ['Receiver', '(safety device)'], 'd-box-gold');
				g.appendChild(s('line', { x1: 130, y1: 82, x2: 130, y2: 104, 'class': 'd-line' }));
				g.appendChild(s('line', { x1: 130, y1: 160, x2: 130, y2: 182, 'class': 'd-line' }));
				errLabel = w73Text(g, 130, 20, '', 'd-title');
				measLabel = w73Text(g, 130, 254, '', 'd-muted');
				safeLabel = w73Text(g, 130, 274, '', 'd-muted');
			} else {
				g = plotFrame(560, 150, LABEL);
				w73Box(g, 10, 40, 120, 60, ['Sender', '(safety device)'], 'd-box-gold');
				w73Box(g, 180, 40, 200, 60, ['Black channel:', 'standard cables, switches'], 'd-box');
				w73Box(g, 430, 40, 120, 60, ['Receiver', '(safety device)'], 'd-box-gold');
				g.appendChild(s('line', { x1: 130, y1: 70, x2: 180, y2: 70, 'class': 'd-line' }));
				g.appendChild(s('line', { x1: 380, y1: 70, x2: 430, y2: 70, 'class': 'd-line' }));
				errLabel = w73Text(g, 280, 24, '', 'd-title');
				measLabel = w73Text(g, 280, 122, '', 'd-muted');
				safeLabel = w73Text(g, 490, 122, '', 'd-muted');
			}
			return g;
		}
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var also = h('p', { 'class': 'widget-note', text: 'Also on Phoenix Contact’s list of communication errors, with no check paired to them in this lesson: repetition, loss and addition.' });
		var group = w73Group('Network error', BC_ERRORS.map(function (e) { return { key: e.key, label: e.label }; }), cur, function (k) { cur = k; render(); });
		function render() {
			var e = BC_ERRORS.filter(function (x) { return x.key === cur; })[0];
			group.mark(cur);
			errLabel.textContent = 'Error: ' + e.short;
			measLabel.textContent = 'caught by: ' + e.measure;
			safeLabel.textContent = 'safe state: value 0';
			readout.textContent = e.label + ' is caught by the ' + (e.key === 'address' ? 'F-address or production identifier' : e.measure.toLowerCase() + ' check') + '. ' + e.how +
				' The checks happen in the sending and receiving safety devices, not in the network between them. When the error is found, the receiver only uses substitute values: on the safe controller the substitute value “0” is used, so an emergency stop input is treated as if the emergency stop had been actuated. An output module that detects an error switches off all its safe outputs.';
		}
		function fit() {
			var isNarrow = isNarrowWidget(root);
			if (isNarrow === narrow) return;
			narrow = isNarrow;
			var next = draw(isNarrow);
			if (svg) svg.replaceWith(next);
			svg = next;
			render();
		}
		narrow = isNarrowWidget(root);
		svg = draw(narrow);
		root.replaceChildren(frame('see which check catches each network error', [
			h('p', { 'class': 'widget-note', text: 'Pick an error. The network in the middle is not part of the safety function; the checks sit in the two gold safety devices.' }),
			group.row, svg, readout, also
		]));
		render();
		if (window.ResizeObserver) new ResizeObserver(fit).observe(root);
	}

// ---- maint-strategy (lesson 9-1) ----
// Placeholder text: The maintenance strategy widget needs JavaScript. With it on, you can compare reactive, preventive and predictive maintenance.
// Facts used (robotics-9-1.html section 01): definitions and the DOE car/oil example, copied from the lesson sentences; statistics from ref 1 as the lesson states them.
	var MAINT = {
		reactive: {
			label: 'Reactive', sub: 'run-to-failure',
			trigger: 'Maintenance done after equipment has failed or stopped. Nothing is done until something breaks.',
			example: 'The US Department of Energy guide calls it basically the “run it till it breaks” maintenance mode.',
			stat: 'On average, 45.7 percent of manufacturing machinery maintenance is reactive maintenance. Establishments relying most heavily on it experience 3.3 times more downtime than those relying on it least.'
		},
		preventive: {
			label: 'Preventive', sub: 'planned schedule',
			trigger: 'Maintenance that is scheduled, timed, or based on an operating cycle. The work is done on schedule whether or not the machine shows a problem.',
			example: 'Time-based activities such as changing lubricant are based on calendar time or equipment run time. Changing oil by distance driven is the preventive case.',
			stat: ''
		},
		predictive: {
			label: 'Predictive', sub: 'observed data',
			trigger: 'Initiated based on predictions of failure made using observed data such as temperature, noise, and vibration. Instead of a calendar, the trigger is a measurement that suggests a part is wearing out.',
			example: 'Having the oil analyzed to determine its actual condition and lubrication properties is the predictive case. For machines, it means periodically monitoring for excessive vibration, temperature and/or lubrication degradation.',
			stat: 'Among plants relying primarily on planned maintenance, leading adopters of predictive maintenance achieved fifteen percent less downtime and an eighty-seven percent lower defect rate.'
		}
	};

	function initMaintStrategy(root) {
		var cur = 'reactive', order = ['reactive', 'preventive', 'predictive'];
		var svg = plotFrame(360, 90, 'Three maintenance strategies side by side: reactive, preventive and predictive; the chosen one is highlighted');
		var boxes = {};
		order.forEach(function (k, i) {
			var m = MAINT[k];
			boxes[k] = w73Box(svg, 5 + i * 120, 10, 110, 70, [m.label, m.sub], 'd-box');
		});
		var group = w73Group('Strategy', order.map(function (k) { return { key: k, label: MAINT[k].label }; }), cur, function (k) { cur = k; render(); });
		var list = h('ul', { 'class': 'widget-note' });
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		function render() {
			var m = MAINT[cur];
			group.mark(cur);
			order.forEach(function (k) { boxes[k].classList.toggle('d-active', k === cur); });
			var items = [h('li', { text: 'Example: ' + m.example })];
			if (m.stat) items.push(h('li', { text: 'In the data: ' + m.stat }));
			list.replaceChildren.apply(list, items);
			readout.textContent = 'Trigger \u2014 ' + m.label + ' maintenance (' + m.sub + '): ' + m.trigger;
		}
		root.replaceChildren(frame('compare the three maintenance strategies', [
			h('p', { 'class': 'widget-note', text: 'Pick a strategy to see what triggers the work and the lesson’s example of it.' }),
			group.row, svg, readout, list
		]));
		render();
	}

// ---- rev-counter (lesson 9-5) ----
// Placeholder text: The revolution counter widget needs JavaScript. With it on, you can switch the controller power and battery state and see what the lesson says about the revolution counters.
// Facts used (robotics-9-5.html section 01, ABB examples, refs 1 and 2):
// - "The controller also depends on a backup battery while the robot is switched off."
// - "...battery low alert (38213 Battery charge low) is displayed when remaining backup capacity (robot powered off) is less than 2 months."
// - "...keep the power to the controller turned on until the battery is to be replaced." (to avoid an unsynchronized robot)
// - "Typical lifetime of a new battery is 36 months if the robot is powered off 2 days/week or 18 months if powered off 16 h/day."
// - "The last step of that manual's battery replacement procedure is 'Update the revolution counters.'"
// - Update steps and when an update is necessary: the three sentences before the battery paragraph.
	function initRevCounter(root) {
		var st = { power: 'on', battery: 'ok' };
		var svg = plotFrame(400, 110, 'ABB controller, backup battery and revolution counters; the power and battery toggles change what each box says');
		var ctl = w73Box(svg, 5, 15, 120, 80, ['Controller', ''], 'd-box');
		var bat = w73Box(svg, 140, 15, 120, 80, ['Backup battery', ''], 'd-box');
		var cnt = w73Box(svg, 275, 15, 120, 80, ['Revolution', 'counters', ''], 'd-box');
		svg.appendChild(s('line', { x1: 125, y1: 55, x2: 140, y2: 55, 'class': 'd-line' }));
		svg.appendChild(s('line', { x1: 260, y1: 55, x2: 275, y2: 55, 'class': 'd-line' }));
		function setLine(g, i, t) { g.querySelectorAll('text')[i].textContent = t; }
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var steps = h('ol', { 'class': 'widget-note' });
		var gPower = w73Group('Controller power', [{ key: 'on', label: 'On' }, { key: 'off', label: 'Off' }], st.power, function (k) { st.power = k; render(); });
		var gBat = w73Group('Battery', [{ key: 'ok', label: 'Charged' }, { key: 'low', label: 'Low' }, { key: 'swap', label: 'Being replaced' }], st.battery, function (k) { st.battery = k; render(); });
		var UPDATE = ['Move the robot and positioner axes to their respective zero positions at the synchronization marking.',
			'On the FlexPendant, in the service window, tap Calibration, select the mechanical unit, tap Revolution Counters, and tap Update Rev. Counters.'];
		function render() {
			gPower.mark(st.power); gBat.mark(st.battery);
			var off = st.power === 'off', msg = [];
			setLine(ctl, 1, off ? 'switched off' : 'switched on');
			setLine(bat, 1, st.battery === 'ok' ? 'charged' : st.battery === 'low' ? 'alert 38213' : 'being replaced');
			setLine(cnt, 2, st.battery === 'swap' ? 'update needed' : off ? 'rely on battery' : 'no update needed');
			if (st.battery === 'swap') {
				msg.push('The last step of the battery replacement procedure is “Update the revolution counters.”');
			} else if (off) {
				msg.push('The controller depends on the backup battery while the robot is switched off.');
				if (st.battery === 'low') msg.push('The battery low alert (38213 Battery charge low) is displayed when the remaining backup capacity (robot powered off) is less than 2 months.');
				else msg.push('A new battery typically lasts 36 months if the robot is powered off 2 days/week, or 18 months if it is powered off 16 h/day.');
			} else {
				msg.push('The recommendation to avoid an unsynchronized robot is to keep the power to the controller turned on until the battery is to be replaced.');
				if (st.battery === 'low') msg.push('The 38213 alert counts the remaining backup capacity with the robot powered off: less than 2 months.');
			}
			msg.push('Updating the revolution counters is also necessary when calibration values have been entered manually or an axis revolution counter must be updated against the synchronization position.');
			readout.textContent = msg.join(' ');
			if (st.battery === 'swap') steps.replaceChildren.apply(steps, UPDATE.map(function (t) { return h('li', { text: t }); }));
			else steps.replaceChildren();
			steps.hidden = st.battery !== 'swap';
		}
		root.replaceChildren(frame('what keeps the revolution counters valid (ABB example)', [
			h('p', { 'class': 'widget-note', text: 'This follows the ABB IRB 120 manual as the lesson uses it. Always follow the manual for your own robot.' }),
			gPower.row, gBat.row, svg, readout, steps
		]));
		render();
	}

// ---- nav2-bt (lesson 10-4) ----
// Placeholder text: The Nav2 behavior tree widget needs JavaScript. With it on, you can step through the default navigation tree and see which node is active.
// Facts used (robotics-10-4.html section 03, "Concrete Nav2 Behavior Tree walkthrough", and the node-type sentences in section 02):
// - Walkthrough paragraphs: Top-level Recovery Loop (NavigateRecovery, number_of_retries 6), Continuous Pipelined Replanning (RateController 1 Hz, ComputePathToPose, FollowPath),
//   Contextual Server Recoveries (local RecoveryNode, ClearEntireCostmap), Escalating Recovery Subtree (RoundRobin: clear both costmaps, spin 1.57 rad, wait 5.0 s, back up 0.30 m).
// - Section 02: action nodes "return RUNNING while the server works, and resolve to SUCCESS or FAILURE when the sub-task completes".
// - Only statuses the text states are shown; steps with no stated status show "not stated".
	var BT_STEPS = [
		{ node: 'root', status: 'not stated', title: 'Top-level recovery loop',
		  text: 'The root element is a RecoveryNode named NavigateRecovery with number_of_retries="6". Its first child is the entire operational navigation pipeline (NavigateWithReplanning). Its second child is the system recovery subtree executed if the navigation pipeline fails.' },
		{ node: 'rate', status: 'not stated', title: 'Pipelined replanning: RateController',
		  text: 'Inside NavigateWithReplanning, a PipelineSequence controls two concurrent actions. First, RateController hz="1.0" throttles the planner: once every second, it checks if an existing path remains valid, and if not, calls ComputePathToPose to update the {path} on the blackboard.' },
		{ node: 'plan', status: 'RUNNING', title: 'ComputePathToPose',
		  text: 'ComputePathToPose is an action node (it queries the planner server). Action nodes return RUNNING while the server works, and resolve to SUCCESS or FAILURE when the sub-task completes.' },
		{ node: 'follow', status: 'RUNNING', title: 'FollowPath runs concurrently',
		  text: 'Second, FollowPath runs concurrently, reading {path} and dispatching velocity commands to the base. It is an action node (it queries the controller server), so it returns RUNNING while the server works.' },
		{ node: 'local', status: 'FAILURE', title: 'Contextual server recovery',
		  text: 'If ComputePathToPose or FollowPath fails, their local RecoveryNode intercepts the failure and attempts a quick contextual recovery (e.g. ClearEntireCostmap) before escalating up the tree.' },
		{ node: 'pipe', status: 'FAILURE', title: 'Escalate to the recovery subtree',
		  text: 'If contextual fixes fail and NavigateWithReplanning returns FAILURE, the second branch of NavigateRecovery executes.' },
		{ node: 'clear', status: 'not stated', title: 'Recovery 1: clear both costmaps',
		  text: 'RoundRobin attempts progressively more assertive actions: first clearing both local and global costmaps,' },
		{ node: 'spin', status: 'not stated', title: 'Recovery 2: spin',
		  text: 'then spinning 90 degrees (1.57 rad),' },
		{ node: 'wait', status: 'not stated', title: 'Recovery 3: wait',
		  text: 'waiting 5.0 seconds,' },
		{ node: 'back', status: 'not stated', title: 'Recovery 4: back up',
		  text: 'and backing up 0.30 meters out of tight corners.' }
	];

	function initNav2Bt(root) {
		var i = 0;
		var LABEL = 'Nav2 default behavior tree: NavigateRecovery with the NavigateWithReplanning pipeline on the left and the RoundRobin recovery subtree on the right; the node for the current step is highlighted';
		var N = {}, svg, status;
		if (isNarrowWidget(root)) {
			// Phones: the same tree as an indented outline, one node per row, so the labels keep their size.
			var OUTLINE = [
				['root', 0, null, ['NavigateRecovery', 'RecoveryNode, 6 retries']],
				['pipe', 1, 'root', ['NavigateWithReplanning', 'PipelineSequence']],
				['rate', 2, 'pipe', ['RateController, 1 Hz']],
				['plan', 3, 'rate', ['ComputePathToPose']],
				['follow', 2, 'pipe', ['FollowPath']],
				['local', 3, 'follow', ['Local RecoveryNodes']],
				['rr', 1, 'root', ['RoundRobin', 'recovery subtree']],
				['clear', 2, 'rr', ['Clear both costmaps']],
				['spin', 2, 'rr', ['Spin 1.57 rad']],
				['wait', 2, 'rr', ['Wait 5.0 s']],
				['back', 2, 'rr', ['BackUp 0.30 m']]
			];
			var y = 6, pos = {}, rows = [];
			OUTLINE.forEach(function (n) {
				var x = 8 + n[1] * 20, hgt = n[3].length > 1 ? 40 : 28;
				pos[n[0]] = { x: x, y: y, h: hgt };
				rows.push([n, x, y, hgt]);
				y += hgt + 8;
			});
			svg = plotFrame(260, y + 30, LABEL);
			rows.forEach(function (r) {
				var n = r[0];
				if (n[2]) {
					var par = pos[n[2]], lx = par.x + 8, my = r[2] + r[3] / 2;
					svg.appendChild(s('path', { d: 'M ' + lx + ',' + (par.y + par.h) + ' L ' + lx + ',' + my + ' L ' + r[1] + ',' + my, fill: 'none', 'class': 'd-line' }));
				}
			});
			rows.forEach(function (r) { N[r[0][0]] = w73Box(svg, r[1], r[2], 252 - r[1], r[3], r[0][3], 'd-box'); });
			status = w73Text(svg, 130, y + 18, '', 'd-title');
		} else {
			svg = plotFrame(560, 262, LABEL);
			var link = function (x1, y1, x2, y2) { svg.appendChild(s('line', { x1: x1, y1: y1, x2: x2, y2: y2, 'class': 'd-line' })); };
			link(280, 46, 135, 80); link(280, 46, 415, 80);
			link(135, 120, 70, 152); link(135, 120, 195, 152); link(70, 192, 70, 214); link(195, 192, 200, 206);
			link(415, 120, 305, 152); link(415, 120, 380, 152); link(415, 120, 450, 152); link(415, 120, 525, 152);
			N.root = w73Box(svg, 180, 6, 200, 40, ['NavigateRecovery', 'RecoveryNode, 6 retries'], 'd-box');
			N.pipe = w73Box(svg, 20, 80, 230, 40, ['NavigateWithReplanning', 'PipelineSequence'], 'd-box');
			N.rate = w73Box(svg, 5, 152, 130, 40, ['RateController', '1 Hz'], 'd-box');
			N.follow = w73Box(svg, 145, 152, 100, 40, ['FollowPath'], 'd-box');
			N.plan = w73Box(svg, 5, 214, 130, 36, ['ComputePathToPose'], 'd-box');
			N.local = w73Box(svg, 145, 206, 110, 44, ['Local', 'RecoveryNodes'], 'd-box');
			N.rr = w73Box(svg, 290, 80, 250, 40, ['RoundRobin', 'recovery subtree'], 'd-box');
			N.clear = w73Box(svg, 265, 152, 80, 52, ['Clear', 'both', 'costmaps'], 'd-box');
			N.spin = w73Box(svg, 352, 152, 62, 52, ['Spin', '1.57 rad'], 'd-box');
			N.wait = w73Box(svg, 421, 152, 62, 52, ['Wait', '5.0 s'], 'd-box');
			N.back = w73Box(svg, 490, 152, 62, 52, ['BackUp', '0.30 m'], 'd-box');
			status = w73Text(svg, 400, 240, '', 'd-title');
		}
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		var prev = button('Previous step', function () { if (i > 0) { i--; render(); } });
		var next = button('Next step', function () { if (i < BT_STEPS.length - 1) { i++; render(); } });
		var reset = button('Reset', function () { i = 0; render(); });
		function render() {
			var st = BT_STEPS[i];
			Object.keys(N).forEach(function (k) {
				var on = k === st.node;
				N[k].classList.toggle('d-active', on);
			});
			status.textContent = 'Status: ' + st.status;
			prev.disabled = i === 0; next.disabled = i === BT_STEPS.length - 1;
			readout.textContent = 'Step ' + (i + 1) + ' of ' + BT_STEPS.length + ' — ' + st.title + ' (status: ' + (st.status === 'not stated' ? 'the walkthrough does not state one' : st.status) + '). ' + st.text;
		}
		root.replaceChildren(frame('step through the Nav2 default behavior tree', [
			h('p', { 'class': 'widget-note', text: 'Each step follows one sentence of the walkthrough. The status is shown only where the lesson states it.' }),
			h('div', { 'class': 'widget-buttons' }, [prev, next, reset]), svg, readout
		]));
		render();
	}

// ---- nav2-pick (lesson 10-3) ----
// Placeholder text: The Nav2 chooser needs JavaScript. With it on, you can pick a drivetrain and see the planner and controller the lesson ties to it.
// Facts used (robotics-10-3.html):
// - 02: NavFn "assumes the robot is a holonomic point mass"; Smac 2D "Ideal for circular differential-drive and omnidirectional robots";
//   Smac Hybrid-A* "for non-holonomic, car-like (Ackermann) and industrial mobile robots constrained by a physical minimum_turning_radius"; table row "Typical Drivetrain".
// - 04: Regulated Pure Pursuit "designed specifically for industrial service robots and AMRs"; MPPI "motion models (DiffDrive, Omni, Ackermann)".
// - Not in the lesson, so not shown: any choice by round or non-circular footprint; any drivetrain for DWB.
	var PICK_DRIVES = [
		{ key: 'diff', label: 'Differential drive', planners: ['navfn', 'smac2d'], controllers: ['mppi'] },
		{ key: 'omni', label: 'Omnidirectional', planners: ['navfn', 'smac2d'], controllers: ['mppi'] },
		{ key: 'ack', label: 'Ackermann (car-like)', planners: ['hybrid'], controllers: ['mppi'] },
		{ key: 'amr', label: 'Industrial AMR', planners: ['hybrid'], controllers: ['rpp'] }
	];
	var PICK_WHY = {
		navfn: 'NavFn: the table lists differential and omnidirectional as its typical drivetrains. It assumes the robot is a holonomic point mass, and it is fast but tends to cut corners closely around obstacles.',
		smac2d: 'Smac Planner 2D: ideal for circular differential-drive and omnidirectional robots. Its cost_travel_multiplier penalizes traveling through inflated costmap cells, naturally guiding the robot down corridor centerlines.',
		hybrid: 'Smac Planner Hybrid-A*: a kinematically feasible SE(2) planner for non-holonomic, car-like (Ackermann) and industrial mobile robots constrained by a physical minimum_turning_radius.',
		mppi: 'MPPI: its rollouts are forward-simulated through kinematically verified motion models (DiffDrive, Omni, Ackermann).',
		rpp: 'Regulated Pure Pursuit: a geometric tracking algorithm designed specifically for industrial service robots and AMRs.'
	};
	var PICK_NAMES = { navfn: 'NavFn', smac2d: 'Smac 2D', hybrid: 'Smac Hybrid-A*', mppi: 'MPPI', rpp: 'Regulated Pure Pursuit', dwb: 'DWB' };

	function initNav2Pick(root) {
		var cur = 'diff';
		var svg = plotFrame(400, 190, 'Nav2 planners and controllers; the ones the lesson ties to the chosen drivetrain are highlighted');
		w73Text(svg, 5, 16, 'Global planner', 'd-muted', 'start');
		w73Text(svg, 5, 106, 'Local controller', 'd-muted', 'start');
		var P = {}, C = {};
		[['navfn', ['NavFn']], ['smac2d', ['Smac 2D']], ['hybrid', ['Smac', 'Hybrid-A*']]].forEach(function (p, n) { P[p[0]] = w73Box(svg, 5 + n * 132, 24, 126, 56, p[1], 'd-box'); });
		[['dwb', ['DWB']], ['rpp', ['Regulated', 'Pure Pursuit']], ['mppi', ['MPPI']]].forEach(function (p, n) { C[p[0]] = w73Box(svg, 5 + n * 132, 114, 126, 56, p[1], 'd-box'); });
		var group = w73Group('Drivetrain', PICK_DRIVES.map(function (d) { return { key: d.key, label: d.label }; }), cur, function (k) { cur = k; render(); });
		var list = h('ul', { 'class': 'widget-note' });
		var readout = h('p', { 'class': 'widget-readout', 'aria-live': 'polite' });
		function render() {
			var d = PICK_DRIVES.filter(function (x) { return x.key === cur; })[0];
			group.mark(cur);
			Object.keys(P).forEach(function (k) { P[k].classList.toggle('d-active', d.planners.indexOf(k) >= 0); });
			Object.keys(C).forEach(function (k) { C[k].classList.toggle('d-active', d.controllers.indexOf(k) >= 0); });
			var items = d.planners.concat(d.controllers).map(function (k) { return h('li', { text: PICK_WHY[k] }); });
			items.push(h('li', { text: 'The lesson does not tie DWB to a particular drivetrain.' }));
			list.replaceChildren.apply(list, items);
			readout.textContent = d.label + ': the planner table lists ' + d.planners.map(function (k) { return PICK_NAMES[k]; }).join(' or ') + '. On the controller side, the lesson mentions ' +
				d.controllers.map(function (k) { return PICK_NAMES[k]; }).join(' or ') + ' in connection with this drivetrain (see the reasons below); it makes no controller recommendation.';
		}
		root.replaceChildren(frame('match a Nav2 planner and controller to a drivetrain', [
			h('p', { 'class': 'widget-note', text: 'Pick a drivetrain. Highlighted boxes are the ones the lesson ties to it; the lines below quote its reasons. Other plugins can still work, so treat this as a starting point.' }),
			group.row, svg, readout, list
		]));
		render();
	}

	var INIT = {
		'bc-checks': initBcChecks,
		'maint-strategy': initMaintStrategy,
		'rev-counter': initRevCounter,
		'nav2-bt': initNav2Bt,
		'nav2-pick': initNav2Pick,
		'plr-risk-graph': initPlrRiskGraph,
		'collab-modes': initCollabModes,
		'dual-channel': initDualChannel,
		'task-framework': initTaskFramework,
		'ai-code-review': initAiCodeReview,
		'costmap-inflation': initCostmapInflation,
		'launch-tree': initLaunchTree,
		'moveit-pipeline': initMoveitPipeline,
		'lighting-angles': initLightingAngles,
		'troubleshoot-steps': initTroubleshootSteps,
		pwm: initPwm,
		encoder: initEncoder,
		pid: initPid,
		arm: initArm,
		blocks: initBlocks,
		odometry: initOdometry,
		fsm: initFsm,
		kalman: initKalman,
		rosgraph: initRosgraph,
		movejl: initMovejl,
		threshold: initThreshold,
		prflow: initPrflow,
		modbus: initModbus,
		trapezoid: initTrapezoid,
		zones: initZones,
		qos: initQos,
		dashboard: initDashboard,
		'agv-vs-amr': initAgvVsAmr,
		'cycle-time-positioner': initCycleTimePositioner,
		'vacuum-cup-sizing': initVacuumCupSizing,
		'offs-vs-reltool': initOffsVsReltool,
		'pallet-indexing': initPalletIndexing,
		'vision-frame-shift': initVisionFrameShift,
		'ros-domain-id': initRosDomainId,
		'square-fsm': initSquareFsm,
		'stereo-disparity': initStereoDisparity,
		'dlr-ring-recovery': initDlrRingRecovery,
		'edge-case-classifier': initEdgeCaseClassifier,
		'ultrasonic-distance': initUltrasonicDistance,
		'gyro-drift': initGyroDrift,
		'jacobian-singularity': initJacobianSingularity,
		'f-number-aperture': initFNumberAperture,
		'presence-area-check': initPresenceAreaCheck,
		'ethernet-ip-messaging': initEthernetIpMessaging,
		fov: initFov,
		vlan: initVlan
	};

	/* "Load these values" buttons in lessons: <button data-widget-load="fov" data-values='{"fov-h": 8.8}'>.
	   Each key is the id of one of the widget's inputs (the first argument after the label in slider()).
	   Sets the inputs, fires 'input' so the widget redraws, scrolls the widget into view and focuses it. */
	function loadWidgetValues(btn) {
		var root = document.querySelector('[data-widget="' + btn.getAttribute('data-widget-load') + '"]');
		var values;
		try { values = JSON.parse(btn.getAttribute('data-values') || '{}'); } catch (e) { return; }
		if (!root) return;
		Object.keys(values).forEach(function (id) {
			var input = root.querySelector('[id="' + id + '"]');
			if (!input) return;
			input.value = values[id];
			input.dispatchEvent(new Event('input', { bubbles: true }));
			input.dispatchEvent(new Event('change', { bubbles: true }));
		});
		var target = root.querySelector('figure') || root;
		if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
		var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
		target.focus({ preventScroll: true });
	}

	function bootLoadButtons() {
		Array.prototype.forEach.call(document.querySelectorAll('[data-widget-load]'), function (btn) {
			var root = document.querySelector('[data-widget="' + btn.getAttribute('data-widget-load') + '"]');
			if (!root || !root.querySelector('input')) return; // keep it hidden when the widget did not start
			btn.hidden = false;
			btn.addEventListener('click', function () { loadWidgetValues(btn); });
		});
	}

	function boot() {
		start(INIT);
		bootLoadButtons();
	}

	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
	else boot();
})();
