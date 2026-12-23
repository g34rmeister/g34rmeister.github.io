/*
	robOSStics: the 3D "Try it" widgets
	"robot-arm-3d" and "robot-configs-3d" (1.3), "frames-3d" (1.6), "pallet-3d" (2.9), "safety-cell-3d" (5.4),
	"arduino-uno-3d" (6.1), "pinhole-projection" (7.6) and "amr-frames-3d" (10.1). Loaded only by those lessons, after
	widgets-core.js, which shares its helpers as window.RoboWidgets. No libraries.

	How it fits together:
	  Scene   each frame a widget describes its solids, lines, labels and callouts in world units (Z up).
	  GLView  draws the solids with WebGL 2: smooth shading, a depth buffer and one soft shadow map.
	  paint2D draws the same triangles on a 2D canvas when WebGL 2 is missing.
	  Stage   the viewport: orbit, zoom, picking, the toolbar, part names with leader lines, and the part card.
	Text is SVG and HTML on top of the canvas at real CSS pixel sizes, so it stays readable on phones.
*/
(function () {
'use strict';

var K = window.RoboWidgets;
if (!K) return;
var h = K.h, s = K.s, slider = K.slider, frame = K.frame, button = K.button;

/* ---------- Vectors ---------- */

var RAD = Math.PI / 180;
var CALM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function mul(v, k) { return [v[0] * k, v[1] * k, v[2] * k]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function len(v) { return Math.hypot(v[0], v[1], v[2]); }
function norm(v) { var l = len(v); return l > 1e-9 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 0, 1]; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function wrapDeg(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
function wrapRad(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
function signed(v, digits) { return (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(digits); }
function ease(k) { return 0.5 - 0.5 * Math.cos(k * Math.PI); }
var WORLD = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
function yawAxes(yaw) { var c = Math.cos(yaw), n = Math.sin(yaw); return { x: [c, n, 0], y: [-n, c, 0], z: [0, 0, 1] }; }
function ringPts(cx, cy, z, r, from, to, n) {
	var out = [];
	for (var i = 0; i <= n; i++) { var a = (from + (to - from) * i / n) * RAD; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a), z]); }
	return out;
}

/* ---------- Colours ---------- */

var rgbCache = {};
function rgb(hex) { // '#rrggbb' or 'rgb(a)(...)' to [r, g, b, a] in 0..1
	if (rgbCache[hex]) return rgbCache[hex];
	var m = /^#([0-9a-f]{6})$/i.exec(hex), out;
	if (m) { var n = parseInt(m[1], 16); out = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1]; }
	else { m = (hex.match(/[\d.]+/g) || [128, 128, 128]).map(Number); out = [m[0] / 255, m[1] / 255, m[2] / 255, m.length > 3 ? m[3] : 1]; }
	return (rgbCache[hex] = out);
}

/* One palette for all eight scenes: robots purple, structure grey, parts teal, attention orange. */
var LIGHT = { dark: false, link: '#6233a8', joint: '#8a63c9', base: '#43207a', steel: '#8b96a3', frame: '#59636f', black: '#2a2f36',
	part: '#0e93b0', orange: '#e07b0c', red: '#d42a2a', green: '#23934a', gold: '#8a6a00', purple: '#461d7c', card: '#c98b4e', wood: '#8f5a2c',
	text: '#202122', muted: '#54595d', line: '#72777d', x: '#d92b2b', y: '#23803a', z: '#1864ab', beam: '#0891b2', paper: '#ffffff', skin: '#d8a27c',
	floor: '#e6e9ed', grid: '#a2a9b1', hi: '#fdb913' };
var DARK = { dark: true, link: '#8f68d6', joint: '#b79aec', base: '#6a46ad', steel: '#9aa5b1', frame: '#76818d', black: '#3a4149',
	part: '#22b3d1', orange: '#f59a2e', red: '#ff5c5c', green: '#3fc26d', gold: '#fdd023', purple: '#c9b1f0', card: '#c98b4e', wood: '#9a6a3c',
	text: '#eaecf0', muted: '#a2a9b1', line: '#8b929a', x: '#ff6b6b', y: '#69db7c', z: '#74c0fc', beam: '#22d3ee', paper: '#e8ebef', skin: '#d8a27c',
	floor: '#20262d', grid: '#59616b', hi: '#fdd023' };

function isDark(node) {
	var m = /^#([0-9a-f]{6})$/i.exec(getComputedStyle(node).getPropertyValue('--wp-bg').trim());
	return !!m && parseInt(m[1].slice(0, 2), 16) < 110;
}

/* ---------- Camera: orbits a target; azimuth turns about Z, elevation lifts it ---------- */

var FOV = 32 * RAD;

function basis(cam) {
	var a = cam.az * RAD, e = cam.el * RAD, ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e);
	var f = [-sa * ce, ca * ce, -se];
	return { right: [ca, sa, 0], up: [-sa * se, ca * se, ce], fwd: f, eye: sub(cam.target, mul(f, cam.dist)) };
}

/* ---------- Scene: one frame's geometry ----------
   Vertex = position 3, normal 3, colour 4, [unlit, gloss, highlight] = 13 floats. */

var STRIDE = 13;
function Buf() { this.a = new Float32Array(STRIDE * 6000); this.n = 0; }
Buf.prototype.v = function (p, n, c, u, g, hl) {
	var a = this.a, i = this.n;
	if (i + STRIDE > a.length) { a = new Float32Array(this.a.length * 2); a.set(this.a); this.a = a; }
	a[i] = p[0]; a[i + 1] = p[1]; a[i + 2] = p[2]; a[i + 3] = n[0]; a[i + 4] = n[1]; a[i + 5] = n[2];
	a[i + 6] = c[0]; a[i + 7] = c[1]; a[i + 8] = c[2]; a[i + 9] = c[3]; a[i + 10] = u; a[i + 11] = g; a[i + 12] = hl;
	this.n = i + STRIDE;
};

function Scene(stage) {
	this.stage = stage;
	this.solid = new Buf(); this.wire = new Buf(); this.glass = new Buf(); this.xray = new Buf();
}
Scene.prototype.begin = function (cam, W, H, pal) {
	this.cam = cam; this.W = W; this.H = H; this.C = pal;
	this.b = basis(cam);
	this.solid.n = this.wire.n = this.glass.n = this.xray.n = 0;
	this.spans = []; this.sheets = []; this.labels = []; this.callouts = []; this.decals = [];
	this.floor = null; this.part = null;
};
Scene.prototype.project = function (p) {
	var d = sub(p, this.cam.target), z = Math.max(0.02 * this.cam.dist, dot(d, this.b.fwd) + this.cam.dist), f = this.cam.focal;
	return { u: this.W / 2 + f * dot(d, this.b.right) / z, v: this.H / 2 - f * dot(d, this.b.up) / z, depth: z };
};
Scene.prototype.px = function (p, n) { return n * this.project(p).depth / this.cam.focal; }; // n CSS pixels in world units at p

/* Everything drawn until the next in() belongs to this part: it can be clicked and lights up. */
Scene.prototype.in = function (id) { this.part = id || null; return this; };

Scene.prototype.open = function (color, o) {
	var c = rgb(color), alpha = o.alpha === undefined ? c[3] : o.alpha, st = this.stage;
	this.c = alpha === c[3] ? c : [c[0], c[1], c[2], alpha];
	this.u = o.unlit ? 1 : 0;
	this.g = o.gloss === undefined ? 0.35 : o.gloss;
	this.hl = this.part && (st.selected === this.part || st.hovered === this.part) ? 1 : 0;
	this.buf = alpha < 0.999 ? this.glass : this.solid;
	this.from = this.buf.n;
};
Scene.prototype.close = function (centre) {
	if (this.buf === this.glass) this.sheets.push({ a: this.from, b: this.buf.n, d: this.project(centre).depth });
	else this.spans.push({ a: this.from, b: this.buf.n, part: this.part });
};
Scene.prototype.tri = function (p, q, r, np, nq, nr) {
	this.buf.v(p, np, this.c, this.u, this.g, this.hl); this.buf.v(q, nq || np, this.c, this.u, this.g, this.hl); this.buf.v(r, nr || np, this.c, this.u, this.g, this.hl);
};
Scene.prototype.quad = function (a, b, c, d, na, nb, nc, nd) {
	this.tri(a, b, c, na, nb || na, nc || na); this.tri(a, c, d, na, nc || na, nd || na);
};

/* A box with softened edges. half = half sizes along the axes ax {x, y, z}. */
Scene.prototype.obox = function (centre, half, ax, color, o) {
	o = o || {};
	this.open(color, o);
	var me = this, b = Math.min(o.bevel === undefined ? 0.12 * Math.min(half[0], half[1], half[2]) : o.bevel, 0.49 * Math.min(half[0], half[1], half[2]));
	function at(x, y, z) { return add(centre, add(mul(ax.x, x), add(mul(ax.y, y), mul(ax.z, z)))); }
	function dir(i, sg) { return mul(i === 0 ? ax.x : i === 1 ? ax.y : ax.z, sg); }
	function corner(face, sg) { // the point of corner sg that lies on the given face
		var p = [0, 1, 2].map(function (i) { return sg[i] * (i === face ? half[i] : half[i] - b); });
		return at(p[0], p[1], p[2]);
	}
	[0, 1, 2].forEach(function (f) {
		var i = (f + 1) % 3, j = (f + 2) % 3;
		[-1, 1].forEach(function (sg) {
			function c(si, sj) { var q = []; q[f] = sg; q[i] = si; q[j] = sj; return corner(f, q); }
			me.quad(c(-1, -1), c(1, -1), c(1, 1), c(-1, 1), dir(f, sg));
			[-1, 1].forEach(function (si) { // the edge between faces f and i
				function e(face, sj) { var q = []; q[f] = sg; q[i] = si; q[j] = sj; return corner(face, q); }
				var nf = dir(f, sg), ni = dir(i, si);
				me.quad(e(f, -1), e(f, 1), e(i, 1), e(i, -1), nf, nf, ni, ni);
			});
		});
	});
	[-1, 1].forEach(function (a) { [-1, 1].forEach(function (c) { [-1, 1].forEach(function (d) {
		var q = [a, c, d];
		me.tri(corner(0, q), corner(1, q), corner(2, q), dir(0, a), dir(1, c), dir(2, d));
	}); }); });
	this.close(centre);
};
Scene.prototype.box = function (centre, size, yaw, color, o) { this.obox(centre, mul(size, 0.5), yawAxes(yaw || 0), color, o); };

/* A round solid from p to q: cylinder, cone or tube end, with a softened rim. */
Scene.prototype.cyl = function (p, q, r0, r1, color, o) {
	o = o || {};
	this.open(color, o);
	var z = norm(sub(q, p)), x = norm(cross(Math.abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], z)), y = cross(z, x);
	var L = len(sub(q, p)), n = o.seg || 32, b = Math.min(0.1 * Math.max(r0, r1), 0.25 * L), slope = (r0 - r1) / L;
	var rings = [[0, r0 - b, [0, -1]], [b, r0, [1, slope]], [L - b, r1, [1, slope]], [L, Math.max(0, r1 - b), [0, 1]]];
	function pt(t, r, i) { var a = i / n * 2 * Math.PI, d = add(mul(x, Math.cos(a)), mul(y, Math.sin(a))); return { p: add(add(p, mul(z, t)), mul(d, r)), d: d }; }
	for (var i = 0; i < n; i++) {
		for (var k = 0; k < 3; k++) {
			var A = rings[k], B = rings[k + 1], a0 = pt(A[0], A[1], i), a1 = pt(A[0], A[1], i + 1), b0 = pt(B[0], B[1], i), b1 = pt(B[0], B[1], i + 1);
			var nn = function (e, d) { return norm(add(mul(d, e[2][0]), mul(z, e[2][1]))); };
			this.quad(a0.p, a1.p, b1.p, b0.p, nn(A, a0.d), nn(A, a1.d), nn(B, b1.d), nn(B, b0.d));
		}
		this.tri(p, pt(0, r0 - b, i + 1).p, pt(0, r0 - b, i).p, mul(z, -1));
		if (r1 > b) this.tri(q, pt(L, r1 - b, i).p, pt(L, r1 - b, i + 1).p, z);
	}
	this.close(lerp(p, q, 0.5));
};
Scene.prototype.ball = function (c, r, color, o) {
	o = o || {};
	this.open(color, o);
	var n = 20, m = 12, me = this;
	function d(i, j) { var a = i / n * 2 * Math.PI, e = (j / m - 0.5) * Math.PI; return [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)]; }
	for (var i = 0; i < n; i++) for (var j = 0; j < m; j++) {
		var A = d(i, j), B = d(i + 1, j), C = d(i + 1, j + 1), D = d(i, j + 1), at = function (v) { return add(c, mul(v, r)); };
		me.quad(at(A), at(B), at(C), at(D), A, B, C, D);
	}
	this.close(c);
};
Scene.prototype.capsule = function (p, q, r, color, o) { this.cyl(p, q, r, r, color, o); this.ball(p, r, color, o); this.ball(q, r, color, o); };

/* A flat outline [[x, y], ...] (counter-clockwise, seen whole from its first corner) raised from z0 to z1. */
Scene.prototype.extrude = function (poly, z0, z1, color, o) {
	this.open(color, o || {});
	var n = poly.length, c = [0, 0];
	for (var i = 0; i < n; i++) {
		var a = poly[i], b = poly[(i + 1) % n], nn = norm([b[1] - a[1], a[0] - b[0], 0]);
		this.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], nn);
		c[0] += a[0] / n; c[1] += a[1] / n;
		if (i > 0 && i < n - 1) {
			this.tri([poly[0][0], poly[0][1], z1], [a[0], a[1], z1], [b[0], b[1], z1], [0, 0, 1]);
			this.tri([poly[0][0], poly[0][1], z0], [b[0], b[1], z0], [a[0], a[1], z0], [0, 0, -1]);
		}
	}
	this.close([c[0], c[1], (z0 + z1) / 2]);
};

/* A flat see-through sheet (zones on the floor, glass, an image plane). */
Scene.prototype.sheet = function (pts, color, alpha) {
	this.open(color, { alpha: alpha, unlit: true });
	var c = [0, 0, 0];
	for (var i = 0; i < pts.length; i++) {
		c = add(c, mul(pts[i], 1 / pts.length));
		if (i > 1) this.tri(pts[0], pts[i - 1], pts[i], [0, 0, 1]);
	}
	this.close(c);
};

/* Lines keep a width in CSS pixels. o: w, dash [on, off], alpha, top (drawn over everything), ghost (shows faintly through solids). */
Scene.prototype.path = function (pts, color, o) {
	o = o || {};
	var c = rgb(color), w = o.w || 1.5, eye = this.b.eye, me = this, phase = 0, dash = o.dash, alpha = o.alpha === undefined ? 1 : o.alpha;
	var col = [c[0], c[1], c[2], alpha], buf = alpha < 0.999 ? this.glass : this.wire, start = buf.n, near = this.cam.dist * 0.03;
	function seg(p, q) {
		var dp = me.project(p).depth, dq = me.project(q).depth;
		if (dp <= near || dq <= near) return;
		var side = norm(cross(sub(q, p), sub(eye, lerp(p, q, 0.5))));
		var a = mul(side, w * dp / me.cam.focal / 2), b = mul(side, w * dq / me.cam.focal / 2);
		[buf].concat(o.ghost ? [me.xray] : []).forEach(function (bf) {
			[add(p, a), sub(p, a), sub(q, b), add(p, a), sub(q, b), add(q, b)].forEach(function (v) { bf.v(v, [0, 0, 1], col, 1, 0, 0); });
		});
	}
	for (var i = 1; i < pts.length; i++) {
		var p = pts[i - 1], q = pts[i];
		if (!p || !q) { phase = 0; continue; }
		if (!dash) { seg(p, q); continue; }
		var A = this.project(p), B = this.project(q), L = Math.hypot(A.u - B.u, A.v - B.v), per = dash[0] + dash[1], t = -phase;
		if (L < 0.5 || L > 4000) continue;
		for (; t < L; t += per) {
			var t0 = Math.max(0, t), t1 = Math.min(L, t + dash[0]);
			if (t1 > t0) seg(lerp(p, q, t0 / L), lerp(p, q, t1 / L));
		}
		phase = (phase + L) % per;
	}
	if (buf === this.glass && buf.n > start) this.sheets.push({ a: start, b: buf.n, d: this.project(pts[pts.length >> 1] || pts[0]).depth });
};
Scene.prototype.line = function (p, q, color, o) { this.path([p, q], color, o); };

/* A round marker that faces the camera; r in CSS pixels. */
Scene.prototype.dot = function (p, r, color, ring) {
	var me = this, b = this.b, k = this.px(p, 1), toEye = norm(sub(b.eye, p));
	function disc(rad, col, lift) {
		var c = rgb(col), o = add(p, mul(toEye, lift * k));
		for (var i = 0; i < 18; i++) {
			var a = i / 18 * 2 * Math.PI, e = (i + 1) / 18 * 2 * Math.PI;
			[o, add(o, add(mul(b.right, Math.cos(a) * rad * k), mul(b.up, Math.sin(a) * rad * k))), add(o, add(mul(b.right, Math.cos(e) * rad * k), mul(b.up, Math.sin(e) * rad * k)))]
				.forEach(function (v) { me.wire.v(v, toEye, c, 1, 0, 0); });
		}
	}
	if (ring) disc(r + 1.4, ring, 1);
	disc(r, color, 2);
};

/* A coordinate frame: X red, Y green, Z blue, as arrows with letters. It shows faintly through solids. */
Scene.prototype.axes = function (o, R, L, name, opt) {
	opt = opt || {};
	R = R || WORLD;
	var me = this, keep = this.part, C = this.C;
	this.part = null;
	['x', 'y', 'z'].forEach(function (k) {
		var r = me.px(o, opt.thin ? 1.1 : 1.6), tip = add(o, mul(R[k], L)), neck = add(o, mul(R[k], L - Math.min(L * 0.35, r * 7)));
		var at = me.solid.n;
		me.cyl(o, neck, r, r, C[k], { seg: 10, gloss: 0 });
		me.cyl(neck, tip, r * 2.8, r * 0.2, C[k], { seg: 14, gloss: 0 });
		for (var i = at; i < me.solid.n; i += STRIDE) { // the same triangles again, for the faint pass
			var a = me.solid.a;
			me.xray.v([a[i], a[i + 1], a[i + 2]], [a[i + 3], a[i + 4], a[i + 5]], rgb(C[k]), 1, 0, 0);
		}
		if (!opt.thin) me.label(add(o, mul(R[k], L + me.px(o, 9))), k.toUpperCase(), { color: C[k], size: 11, centre: true, loose: true });
	});
	this.part = keep;
	if (!name) return;
	// Put the name on the side the arrows leave free.
	var p = this.project(o), du = 0, dv = 0, wide = name.length * 12 * 0.61;
	['x', 'y', 'z'].forEach(function (k) { var t = me.project(add(o, mul(R[k], L))); du += t.u - p.u; dv += t.v - p.v; });
	this.label(o, name, { mono: true, dx: du > 0 ? -wide - 8 : 9, dy: dv > 0 ? -8 : 17 });
};

/* Text at a point, moved out of the way of other text. */
Scene.prototype.label = function (p, text, o) {
	var q = this.project(p);
	this.labels.push(Object.assign({ u: q.u, v: q.v, text: text, dx: 6, dy: -6, size: 12, color: this.C.text }, o));
};
/* The part's name, in the margin with a leader line to p. */
Scene.prototype.callout = function (id, p) { this.callouts.push({ id: id, p: this.project(p) }); };
/* Text painted on a surface: centre, direction it reads in, its up direction, height in world units. */
Scene.prototype.decal = function (text, centre, right, up, height, color) { this.decals.push({ text: text, c: centre, r: right, u: up, h: height, color: rgb(color) }); };

/* The first solid under a point of the picture: { part, t } or null. */
Scene.prototype.pick = function (u, v) {
	var b = this.b, f = this.cam.focal, dir = norm(add(b.fwd, add(mul(b.right, (u - this.W / 2) / f), mul(b.up, -(v - this.H / 2) / f)))), o = b.eye, a = this.solid.a, best = null;
	this.spans.forEach(function (sp) {
		for (var i = sp.a; i < sp.b; i += STRIDE * 3) {
			var j = i + STRIDE, k = j + STRIDE;
			var e1x = a[j] - a[i], e1y = a[j + 1] - a[i + 1], e1z = a[j + 2] - a[i + 2], e2x = a[k] - a[i], e2y = a[k + 1] - a[i + 1], e2z = a[k + 2] - a[i + 2];
			var px = dir[1] * e2z - dir[2] * e2y, py = dir[2] * e2x - dir[0] * e2z, pz = dir[0] * e2y - dir[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
			if (Math.abs(det) < 1e-12) continue;
			var tx = o[0] - a[i], ty = o[1] - a[i + 1], tz = o[2] - a[i + 2], U = (tx * px + ty * py + tz * pz) / det;
			if (U < 0 || U > 1) continue;
			var qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, V = (dir[0] * qx + dir[1] * qy + dir[2] * qz) / det;
			if (V < 0 || U + V > 1) continue;
			var t = (e2x * qx + e2y * qy + e2z * qz) / det;
			if (t > 0 && (!best || t < best.t)) best = { part: sp.part, t: t };
		}
	});
	return best;
};
/* The point of the plane z = z0 under a point of the picture, or null. */
Scene.prototype.ground = function (u, v, z0) {
	var b = this.b, f = this.cam.focal, dir = add(b.fwd, add(mul(b.right, (u - this.W / 2) / f), mul(b.up, -(v - this.H / 2) / f)));
	var t = Math.abs(dir[2]) < 1e-6 ? -1 : ((z0 || 0) - b.eye[2]) / dir[2];
	return t > 0 ? add(b.eye, mul(dir, t)) : null;
};
/* Glass and thin see-through lines, far to near. */
Scene.prototype.sortedGlass = function () {
	var out = new Float32Array(this.glass.n), at = 0, a = this.glass.a;
	this.sheets.sort(function (p, q) { return q.d - p.d; }).forEach(function (r) { out.set(a.subarray(r.a, r.b), at); at += r.b - r.a; });
	return out;
};

/* ---------- WebGL 2 ---------- */

var VS = '#version 300 es\nlayout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 c; layout(location=3) in vec3 m;\n' +
	'uniform mat4 VP, LP; uniform float nb; out vec3 wp, vn, vm; out vec4 vc, lp;\n' +
	'void main() { gl_Position = VP * vec4(p, 1.); wp = p; vn = n; vc = c; vm = m; lp = LP * vec4(p + n * nb, 1.); }';
var SHADOW = 'uniform sampler2DShadow sm; uniform float tx;\n' +
	'float lit(vec4 l) { vec3 q = l.xyz * .5 + .5; if (q.z > 1. || q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return 1.; float r = 0.;\n' +
	' for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) r += texture(sm, vec3(q.xy + (vec2(i, j) - 1.5) * tx * 1.6, q.z - .0012)); return r / 16.; }\n';
var HEAD = '#version 300 es\nprecision highp float; precision highp sampler2DShadow;\n';
var FS = HEAD + SHADOW + 'in vec3 wp, vn, vm; in vec4 vc, lp; out vec4 o; uniform vec3 eye, L, sky, soil, hi; uniform float key, mulA;\n' +
	'void main() { vec3 b = pow(vc.rgb, vec3(2.2)), col = b; vec3 V = normalize(eye - wp);\n' +
	' if (vm.x < .5) { vec3 N = normalize(vn); float d = max(dot(N, L), 0.), sh = d > 0. ? lit(lp) : 0.;\n' +
	'  float up = N.z * .5 + .5, face = max(dot(N, V), 0.); vec3 H = normalize(L + V);\n' +
	'  col = b * (mix(soil, sky, up) + key * d * sh + .18 * face) + pow(max(dot(N, H), 0.), mix(12., 70., vm.y)) * vm.y * .5 * d * sh + sky * pow(1. - face, 4.) * (.05 + .2 * vm.y);\n' +
	'  col = mix(col, hi, vm.z * (.22 + .6 * pow(1. - face, 1.6))); }\n' +
	' float a = vc.a * mulA; o = vec4(pow(min(col, 1.), vec3(1. / 2.2)) * a, a); }';
/* The floor: a grid that fades out with distance, and the shadows that fall on it. */
var FVS = '#version 300 es\nlayout(location=0) in vec2 q; uniform mat4 VP, LP; uniform vec4 fl; uniform vec2 mid; out vec2 w; out vec4 lp;\n' +
	'void main() { w = q * fl.z; vec3 p = vec3(mid + w, fl.x); gl_Position = VP * vec4(p, 1.); lp = LP * vec4(p, 1.); }';
var FFS = HEAD + SHADOW + 'in vec2 w; in vec4 lp; out vec4 o; uniform vec4 fl; uniform vec2 mid; uniform vec3 tone, grid; uniform float shade;\n' +
	'void main() { float r = length(w) / fl.z, fade = 1. - smoothstep(.45, 1., r); vec2 g = (mid + w) / fl.y, f = fwidth(g), d = abs(fract(g - .5) - .5) / f;\n' +
	' float ln = (1. - min(min(d.x, d.y), 1.)) * .55, s = (1. - lit(lp)) * shade; vec3 c = mix(tone, grid, ln); c = mix(c, vec3(0.), s); float a = fade * max(.55 + ln * .4, s);\n' +
	' o = vec4(c * a, a); }';
var SVS = '#version 300 es\nlayout(location=0) in vec3 p; uniform mat4 LP; void main() { gl_Position = LP * vec4(p, 1.); }';
var SFS = '#version 300 es\nprecision mediump float; void main() {}';
var DVS = '#version 300 es\nlayout(location=0) in vec3 p; layout(location=1) in vec2 t; layout(location=2) in vec3 c; uniform mat4 VP; out vec2 uv; out vec3 vc; void main() { gl_Position = VP * vec4(p, 1.); uv = t; vc = c; }';
var DFS = '#version 300 es\nprecision highp float; in vec2 uv; in vec3 vc; out vec4 o; uniform sampler2D tex; void main() { float a = texture(tex, uv).a; o = vec4(vc * a, a); }';

function viewMatrix(sc, near, far) {
	var b = sc.b, c = sc.cam, sx = 2 * c.focal / sc.W, sy = 2 * c.focal / sc.H, A = (far + near) / (far - near), B = -2 * far * near / (far - near);
	var tx = -dot(c.target, b.right), ty = -dot(c.target, b.up), tz = c.dist - dot(c.target, b.fwd), r = b.right, u = b.up, f = b.fwd;
	return new Float32Array([sx * r[0], sy * u[0], A * f[0], f[0], sx * r[1], sy * u[1], A * f[1], f[1], sx * r[2], sy * u[2], A * f[2], f[2], sx * tx, sy * ty, A * tz + B, tz]);
}
function lightMatrix(L, mid, R) {
	var f = mul(L, -1), r = norm(cross(f, [0, 0, 1])), u = cross(r, f), k = 1 / R, d = 1 / (3 * R);
	return new Float32Array([r[0] * k, u[0] * k, f[0] * d, 0, r[1] * k, u[1] * k, f[1] * d, 0, r[2] * k, u[2] * k, f[2] * d, 0, -dot(mid, r) * k, -dot(mid, u) * k, -dot(mid, f) * d, 1]);
}

function GLView(canvas) {
	var gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
	if (!gl) return null;
	var SM = 1536, L = norm([0.42, -0.5, 0.95]), me = { gl: gl };
	function program(vs, fs) {
		var p = gl.createProgram();
		[[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (t) {
			var sh = gl.createShader(t[0]);
			gl.shaderSource(sh, t[1]); gl.compileShader(sh); gl.attachShader(p, sh);
		});
		gl.linkProgram(p);
		if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader');
		var loc = {};
		return { p: p, u: function (n) { return n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(p, n)); } };
	}
	var main, floorP, shadowP, decalP, vbo, fvbo, vao, fvao, dvbo, dvao, tex, fbo, atlas, atlasTex, font = {};
	function setup() {
		main = program(VS, FS); floorP = program(FVS, FFS); shadowP = program(SVS, SFS); decalP = program(DVS, DFS);
		vbo = gl.createBuffer(); vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
		[[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 3, 40]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, STRIDE * 4, a[2]); });
		fvbo = gl.createBuffer(); fvao = gl.createVertexArray(); gl.bindVertexArray(fvao); gl.bindBuffer(gl.ARRAY_BUFFER, fvbo);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
		dvbo = gl.createBuffer(); dvao = gl.createVertexArray(); gl.bindVertexArray(dvao); gl.bindBuffer(gl.ARRAY_BUFFER, dvbo);
		[[0, 3, 0], [1, 2, 12], [2, 3, 20]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 32, a[2]); });
		tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SM, SM, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
		[[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
			[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(function (t) { gl.texParameteri(gl.TEXTURE_2D, t[0], t[1]); });
		fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
		gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		atlasTex = gl.createTexture(); font = {}; atlas = null;
	}
	function glyphs(text) { // each decal text is drawn once into a shared texture
		if (!atlas) { atlas = document.createElement('canvas'); atlas.width = atlas.height = 1024; atlas.y = atlas.x = 0; }
		if (!font[text]) {
			var c = atlas.getContext('2d');
			c.font = '700 44px Arial, Helvetica, sans-serif'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
			var w = Math.ceil(c.measureText(text).width) + 12;
			if (atlas.x + w > 1024) { atlas.x = 0; atlas.y += 60; }
			if (atlas.y > 964) { c.clearRect(0, 0, 1024, 1024); font = {}; atlas.x = atlas.y = 0; }
			c.fillText(text, atlas.x + 6, atlas.y + 30);
			font[text] = [atlas.x / 1024, atlas.y / 1024, (atlas.x + w) / 1024, (atlas.y + 60) / 1024, w / 60];
			atlas.x += w; atlas.dirty = true;
		}
		return font[text];
	}
	function flush() {
		gl.bindTexture(gl.TEXTURE_2D, atlasTex);
		if (!atlas.dirty) return;
		atlas.dirty = false;
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
		gl.generateMipmap(gl.TEXTURE_2D);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
	}
	setup();
	canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); me.lost = true; });
	canvas.addEventListener('webglcontextrestored', function () { me.lost = false; setup(); if (me.onrestore) me.onrestore(); });

	me.render = function (sc, dpr) {
		if (me.lost || gl.isContextLost()) return;
		var C = sc.C, w = Math.round(sc.W * dpr), ht = Math.round(sc.H * dpr), dist = sc.cam.dist;
		if (canvas.width !== w || canvas.height !== ht) { canvas.width = w; canvas.height = ht; }
		var fl = sc.floor, R = sc.reach, mid = sc.mid;
		var VP = viewMatrix(sc, dist * 0.05, dist * 8), LP = lightMatrix(L, mid, R);
		var glass = sc.sortedGlass(), n1 = sc.solid.n, n2 = sc.wire.n, n3 = glass.length, n4 = sc.xray.n;
		var all = new Float32Array(n1 + n2 + n3 + n4);
		all.set(sc.solid.a.subarray(0, n1), 0); all.set(sc.wire.a.subarray(0, n2), n1); all.set(glass, n1 + n2); all.set(sc.xray.a.subarray(0, n4), n1 + n2 + n3);
		gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, all, gl.DYNAMIC_DRAW);
		function draw(from, n) { if (n) gl.drawArrays(gl.TRIANGLES, from / STRIDE, n / STRIDE); }

		gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
		// 1. The shadow map
		gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT);
		gl.useProgram(shadowP.p); gl.uniformMatrix4fv(shadowP.u('LP'), false, LP);
		gl.bindVertexArray(vao); draw(0, n1);
		// 2. Solids and opaque lines
		gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, ht); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
		gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.useProgram(main.p);
		gl.uniformMatrix4fv(main.u('VP'), false, VP); gl.uniformMatrix4fv(main.u('LP'), false, LP);
		gl.uniform1f(main.u('nb'), R * 0.004); gl.uniform1f(main.u('tx'), 1 / SM); gl.uniform1i(main.u('sm'), 0);
		gl.uniform3fv(main.u('eye'), sc.b.eye); gl.uniform3fv(main.u('L'), L);
		gl.uniform3fv(main.u('sky'), C.dark ? [0.42, 0.46, 0.55] : [0.5, 0.54, 0.61]); gl.uniform3fv(main.u('soil'), C.dark ? [0.16, 0.16, 0.19] : [0.3, 0.29, 0.3]);
		gl.uniform1f(main.u('key'), C.dark ? 0.72 : 0.74); gl.uniform1f(main.u('mulA'), 1);
		gl.uniform3fv(main.u('hi'), rgb(C.hi).slice(0, 3));
		gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
		draw(0, n1);
		gl.disable(gl.POLYGON_OFFSET_FILL);
		draw(n1, n2);
		gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
		// 3. Floor
		if (fl && sc.b.eye[2] > fl.z) {
			gl.useProgram(floorP.p); gl.bindVertexArray(fvao);
			gl.uniformMatrix4fv(floorP.u('VP'), false, VP); gl.uniformMatrix4fv(floorP.u('LP'), false, LP);
			gl.uniform4f(floorP.u('fl'), fl.z, fl.cell, fl.size, 0); gl.uniform2f(floorP.u('mid'), mid[0], mid[1]);
			gl.uniform3fv(floorP.u('tone'), rgb(C.floor).slice(0, 3)); gl.uniform3fv(floorP.u('grid'), rgb(C.grid).slice(0, 3));
			gl.uniform1f(floorP.u('shade'), C.dark ? 0.5 : 0.3); gl.uniform1f(floorP.u('tx'), 1 / SM); gl.uniform1i(floorP.u('sm'), 0);
			gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		}
		// 4. Painted text
		if (sc.decals.length) {
			var dv = [];
			sc.decals.forEach(function (d) { glyphs(d.text); });
			sc.decals.forEach(function (d) {
				var g = glyphs(d.text), x = mul(d.r, d.h * g[4] / 2 * 1.36), y = mul(d.u, d.h / 2 * 1.36), c = d.color;
				[[-1, -1, 0, 3], [1, -1, 2, 3], [1, 1, 2, 1], [-1, -1, 0, 3], [1, 1, 2, 1], [-1, 1, 0, 1]].forEach(function (k) {
					var p = add(d.c, add(mul(x, k[0]), mul(y, k[1])));
					dv.push(p[0], p[1], p[2], g[k[2]], g[k[3]], c[0], c[1], c[2]);
				});
			});
			gl.useProgram(decalP.p); gl.bindVertexArray(dvao); gl.bindBuffer(gl.ARRAY_BUFFER, dvbo);
			gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dv), gl.DYNAMIC_DRAW);
			flush();
			gl.uniformMatrix4fv(decalP.u('VP'), false, VP); gl.uniform1i(decalP.u('tex'), 0);
			gl.drawArrays(gl.TRIANGLES, 0, dv.length / 8);
			gl.bindTexture(gl.TEXTURE_2D, tex);
		}
		// 5. Glass, then the hidden parts of frames, faintly
		gl.useProgram(main.p); gl.bindVertexArray(vao);
		draw(n1 + n2, n3);
		gl.depthFunc(gl.GREATER); gl.uniform1f(main.u('mulA'), 0.3);
		draw(n1 + n2 + n3, n4);
	};
	return me;
}

/* ---------- Without WebGL 2: the same triangles, sorted far to near ---------- */

function paint2D(canvas, sc, dpr) {
	var ctx = canvas.getContext('2d'), L = norm([0.42, -0.5, 0.95]), list = [];
	if (!ctx) return;
	canvas.width = Math.round(sc.W * dpr); canvas.height = Math.round(sc.H * dpr);
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	if (sc.floor && sc.b.eye[2] > sc.floor.z) {
		ctx.strokeStyle = sc.C.grid; ctx.globalAlpha = 0.45; ctx.lineWidth = 1; ctx.beginPath();
		var fl = sc.floor, n = Math.floor(fl.size * 0.6 / fl.cell);
		for (var g = -n; g <= n; g++) [[[g, -n], [g, n]], [[-n, g], [n, g]]].forEach(function (e) {
			var a = sc.project([sc.mid[0] + e[0][0] * fl.cell, sc.mid[1] + e[0][1] * fl.cell, fl.z]), b = sc.project([sc.mid[0] + e[1][0] * fl.cell, sc.mid[1] + e[1][1] * fl.cell, fl.z]);
			ctx.moveTo(a.u, a.v); ctx.lineTo(b.u, b.v);
		});
		ctx.stroke(); ctx.globalAlpha = 1;
	}
	[sc.solid, sc.wire, sc.glass].forEach(function (bf, k) {
		for (var i = 0; i < bf.n; i += STRIDE * 3) {
			var a = bf.a, P = [i, i + STRIDE, i + 2 * STRIDE].map(function (j) { return sc.project([a[j], a[j + 1], a[j + 2]]); });
			var N = norm([a[i + 3] + a[i + 3 + STRIDE] + a[i + 3 + 2 * STRIDE], a[i + 4] + a[i + 4 + STRIDE] + a[i + 4 + 2 * STRIDE], a[i + 5] + a[i + 5 + STRIDE] + a[i + 5 + 2 * STRIDE]]);
			if (k === 0 && dot(N, sub(sc.b.eye, [a[i], a[i + 1], a[i + 2]])) < 0) continue;
			var lit = a[i + 10] ? 1 : 0.62 + 0.42 * Math.max(0, dot(N, L)) + (a[i + 12] ? 0.25 : 0);
			list.push({ d: (P[0].depth + P[1].depth + P[2].depth) / 3 - (k ? 0.004 * sc.cam.dist : 0), P: P, al: a[i + 9],
				c: 'rgb(' + [6, 7, 8].map(function (j) { return Math.min(255, Math.round(a[i + j] * 255 * lit)); }).join(',') + ')', join: k === 0 });
		}
	});
	list.sort(function (p, q) { return q.d - p.d; }).forEach(function (t) {
		ctx.globalAlpha = t.al; ctx.fillStyle = ctx.strokeStyle = t.c; ctx.lineWidth = 0.7;
		ctx.beginPath(); ctx.moveTo(t.P[0].u, t.P[0].v); ctx.lineTo(t.P[1].u, t.P[1].v); ctx.lineTo(t.P[2].u, t.P[2].v); ctx.closePath();
		ctx.fill(); if (t.join) ctx.stroke();
	});
	ctx.globalAlpha = 1;
	sc.decals.forEach(function (d) {
		var o = sc.project(d.c), x = sc.project(add(d.c, mul(d.r, d.h))), y = sc.project(add(d.c, mul(d.u, -d.h)));
		ctx.setTransform(dpr * (x.u - o.u) / 20, dpr * (x.v - o.v) / 20, dpr * (y.u - o.u) / 20, dpr * (y.v - o.v) / 20, dpr * o.u, dpr * o.v);
		ctx.font = '700 20px Arial, Helvetica, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
		ctx.fillStyle = 'rgb(' + d.color.slice(0, 3).map(function (v) { return Math.round(v * 255); }).join(',') + ')';
		ctx.fillText(d.text, 0, 0);
	});
}

/* ---------- Stage: the picture and everything around it ---------- */

function icon(paths) {
	var w = h('span', { 'class': 'w3d-ico', 'aria-hidden': 'true' });
	w.innerHTML = '<svg viewBox="0 0 24 24" focusable="false">' + paths + '</svg>';
	return w;
}
var ICONS = {
	turn: '<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"/>', name: '<path d="M4 4h8l8 8-8 8-8-8zM8 8h.01"/>',
	plus: '<path d="M12 6v12M6 12h12"/>', minus: '<path d="M6 12h12"/>', home: '<path d="M4 11.5 12 5l8 6.5M6.5 10v9h11v-9"/>'
};

/* o: label (for screen readers), view { target, radius, az, el, minEl, maxEl, floor, cell }, presets [[name, az, el, zoom, aria]],
   parts [{ id, name, title, text, facts }], draw(scene, stage), hint, tap(pt, part), grab(pt) -> { move, up } or null,
   key(e, down) -> handled, blur(), overlay(svg, stage). */
function Stage(o) {
	var v = o.view, st = this;
	st.selected = null; st.hovered = null; st.names = true; st.parts = o.parts || []; st.W = 0; st.H = 0;
	var cam = st.cam = { target: v.target.slice(), az: v.az, el: v.el, zoom: 1, dist: 1, focal: 1 };
	var minEl = v.minEl === undefined ? 4 : v.minEl, maxEl = v.maxEl || 89;
	var sc = st.scene = new Scene(st), gl = null, tried = false, visible = !window.IntersectionObserver, queued = false, tween = 0, spin = 0, glide = 0;

	var canvas = h('canvas', { 'class': 'w3d-gl', 'aria-hidden': 'true' });
	var svg = st.svg = s('svg', { 'class': 'w3d-canvas', role: 'group', tabindex: '0', 'aria-label': o.label + ' Drag, or use the arrow keys, to turn the view; plus and minus zoom.' });
	var tags = h('div', { 'class': 'w3d-tags' });
	var view = h('div', { 'class': 'w3d-view' }, [canvas, svg, tags]);

	/* Size: the drawing area is measured in CSS pixels, so text and line widths are real. */
	function size(paper) { // paper: a fixed width that fits A4 and Letter, because names and lines are placed in pixels
		view.style.width = paper ? paper + 'px' : ''; // first, so a widget in a closed section measures itself afresh when it opens
		var w = paper || Math.round(view.clientWidth);
		if (!w) return false;
		st.W = w; st.H = Math.round(clamp(w * 0.62, 280, 440)); st.small = w < 480;
		view.style.height = st.H + 'px';
		svg.setAttribute('viewBox', '0 0 ' + st.W + ' ' + st.H);
		cam.focal = st.H / 2 / Math.tan(FOV / 2);
		if (st.root && st.root.parentNode) st.root.parentNode.style.setProperty('--w3d-h', st.root.firstChild.offsetHeight + 'px'); // on phones the status line sticks right below it
		return true;
	}
	function fit() { cam.dist = v.radius / Math.sin(FOV / 2) * Math.max(1, st.H / st.W * 1.16) * cam.zoom * (st.small ? v.phone || 1 : 1); }

	st.redraw = function () {
		if (queued) return;
		queued = true;
		requestAnimationFrame(function () { queued = false; st.paint(); });
	};
	st.paint = function (paper) {
		if (!visible) return; // drawn when it comes near the screen
		if (!st.W && !size()) return;
		fit();
		sc.begin(cam, st.W, st.H, !paper && isDark(view) ? DARK : LIGHT);
		sc.mid = v.mid || v.target; sc.reach = v.reach || v.radius * 1.35;
		if (v.cell) sc.floor = { z: v.floor || 0, cell: v.cell, size: v.size || v.radius * 2.6 };
		o.draw(sc, st);
		if (!tried) {
			tried = true;
			try { gl = GLView(canvas); } catch (e) { gl = null; }
			if (gl) gl.onrestore = st.redraw;
			else if (canvas.getContext('webgl2')) { var c2 = h('canvas', { 'class': 'w3d-gl', 'aria-hidden': 'true' }); view.replaceChild(c2, canvas); canvas = c2; }
		}
		var dpr = Math.min(2, window.devicePixelRatio || 1);
		if (gl) gl.render(sc, dpr); else paint2D(canvas, sc, dpr);
		overlay();
	};

	/* ---- Text on top: part names with leader lines, then labels that step out of each other's way ---- */

	var tagBtns = {}, sides = {};
	function nameOf(p) { return st.small ? p.short || p.name.replace(/ \(.*\)$/, '') : p.name; } // phones have less room
	function label(b, p) { // the spoken name always contains the words shown (WCAG 2.5.3)
		var t = nameOf(p);
		b.textContent = t; b.w = 0;
		b.setAttribute('aria-label', p.name.toLowerCase().indexOf(t.toLowerCase()) === -1 ? t + ': ' + p.name : p.name);
	}
	function setParts(parts) {
		st.parts = parts; tagBtns = {}; sides = {};
		tags.replaceChildren.apply(tags, parts.map(function (p) {
			var b = h('button', { type: 'button', 'class': 'w3d-tag', 'aria-pressed': 'false' });
			label(b, p);
			b.addEventListener('click', function () { st.select(p.id); });
			b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') st.hover(p.id); }); // a tap would leave it lit
			b.addEventListener('pointerleave', function () { st.hover(null); });
			tagBtns[p.id] = b;
			return b;
		}));
	}
	st.setParts = function (parts) { st.selected = st.hovered = null; setParts(parts); showCard(); };

	function overlay() {
		var frag = document.createDocumentFragment(), placed = [], C = sc.C, shown = {};
		if (st.names && sc.callouts.length) {
			var list = sc.callouts.filter(function (c) { return tagBtns[c.id]; });
			list.slice().sort(function (a, b) { return a.p.u + (sides[a.id] || 0) * 24 - b.p.u - (sides[b.id] || 0) * 24; })
				.forEach(function (c, i) { sides[c.id] = i < list.length / 2 ? -1 : 1; });
			[-1, 1].forEach(function (side) {
				var col = list.filter(function (c) { return sides[c.id] === side; }).sort(function (a, b) { return a.p.v - b.p.v; });
				var rowH = 27, top = (o.keepTop && side > 0 ? o.keepTop(st) : 0) + 8, bottom = st.H - (side > 0 ? 112 : 10) - rowH, y = top - rowH;
				var ys = col.map(function (c) { return (y = Math.max(y + rowH, clamp(c.p.v - 12, top, bottom))); });
				for (var i = ys.length - 1, lim = bottom; i >= 0; i--, lim -= rowH) ys[i] = Math.max(top, Math.min(ys[i], lim));
				col.forEach(function (c, i) {
					var b = tagBtns[c.id], w = b.w || (b.w = b.offsetWidth || Math.round(b.textContent.length * 6.8 + 18)), x = side < 0 ? 8 : st.W - 8 - w, cy = ys[i] + 12, edge = side < 0 ? x + w : x;
					var on = st.selected === c.id || st.hovered === c.id;
					b.style.left = Math.round(x) + 'px'; b.style.top = Math.round(ys[i]) + 'px'; // not a transform: Chrome then sends a tap to what is behind
					shown[c.id] = true;
					placed.push([x, ys[i], x + w, ys[i] + 24]);
					frag.appendChild(s('path', { d: 'M' + edge + ' ' + cy + 'h' + (-side * 8) + 'L' + c.p.u.toFixed(1) + ' ' + c.p.v.toFixed(1), 'class': 'w3d-lead' + (on ? ' is-on' : '') }));
					frag.appendChild(s('circle', { cx: c.p.u.toFixed(1), cy: c.p.v.toFixed(1), r: on ? 3.6 : 2.6, 'class': 'w3d-pin' + (on ? ' is-on' : '') }));
				});
			});
		}
		Object.keys(tagBtns).forEach(function (id) { tagBtns[id].style.visibility = shown[id] ? '' : 'hidden'; });
		sc.labels.forEach(function (l) {
			var w = l.text.length * l.size * (l.mono ? 0.61 : 0.55), x = l.u + (l.centre ? -w / 2 : l.dx), y = l.v + (l.centre ? l.size * 0.36 : l.dy), best = null;
			if (!l.loose) {
				x = clamp(x, 4, st.W - w - 4);
				[0, 14, -14, 28, -28, 42].some(function (off) {
					var yy = clamp(y + off, l.size + 4, st.H - 6), bx = [x - 2, yy - l.size, x + w + 2, yy + 3];
					var hit = placed.some(function (p) { return bx[0] < p[2] && bx[2] > p[0] && bx[1] < p[3] && bx[3] > p[1]; });
					if (!best || !hit) best = { y: yy, b: bx };
					return !hit;
				});
				placed.push(best.b); y = best.y;
			}
			var t = s('text', { x: x.toFixed(1), y: y.toFixed(1), fill: l.color, 'font-size': l.size + 'px', 'class': 'w3d-label' + (l.mono ? ' is-mono' : '') });
			t.textContent = l.text;
			frag.appendChild(t);
		});
		if (o.overlay) o.overlay(frag, st, C);
		svg.replaceChildren(frag);
	}

	/* ---- Parts: point at one and it lights up, click it and its card opens ---- */

	var card = h('div', { 'class': 'w3d-card', 'aria-live': 'polite', hidden: '' });
	function showCard() {
		var p = st.parts.filter(function (x) { return x.id === st.selected; })[0];
		Object.keys(tagBtns).forEach(function (id) {
			tagBtns[id].setAttribute('aria-pressed', id === String(st.selected) ? 'true' : 'false');
			tagBtns[id].classList.toggle('is-hover', id === String(st.hovered));
		});
		card.hidden = !p;
		if (!p) { card.replaceChildren(); return; }
		if (card.dataset.id === String(p.id) && card.firstChild) return;
		card.dataset.id = p.id;
		var x = h('button', { type: 'button', 'class': 'w3d-card-x', 'aria-label': 'Close ' + p.title, text: '×' });
		x.addEventListener('click', function () { var b = tagBtns[p.id]; st.select(null); if (b) b.focus(); });
		card.replaceChildren(h('p', { 'class': 'w3d-card-title', text: p.title }), x, h('p', { text: p.text }));
		if (p.facts) card.appendChild(h('dl', {}, p.facts.reduce(function (out, f) { return out.concat(h('dt', { text: f[0] }), h('dd', { text: f[1] })); }, [])));
	}
	st.select = function (id) { st.selected = st.selected === id ? null : id; showCard(); st.redraw(); };
	st.hover = function (id) { if (st.hovered === id) return; st.hovered = id; showCard(); st.redraw(); };

	/* ---- Camera ---- */

	function stopMoves() { cancelAnimationFrame(tween); cancelAnimationFrame(glide); }
	st.goTo = function (az, el, zoom) {
		stopMoves(); setSpin(false);
		var a0 = cam.az, e0 = cam.el, z0 = cam.zoom, da = wrapDeg(az - a0), t0 = null;
		(function step(ts) {
			if (ts && t0 === null) t0 = ts;
			var k = CALM ? 1 : ts ? Math.min(1, (ts - t0) / 420) : 0, e = ease(k);
			cam.az = wrapDeg(a0 + da * e); cam.el = e0 + (el - e0) * e; cam.zoom = z0 + ((zoom || 1) - z0) * e;
			st.redraw();
			if (k < 1) tween = requestAnimationFrame(step);
		})();
	};
	st.frameOn = function (target, radius) { cam.target = target.slice(); v.radius = radius; st.redraw(); };
	function zoom(f) { cam.zoom = clamp(cam.zoom * f, v.minZoom || 0.4, 2); st.redraw(); }
	function orbit(du, dv) { cam.az = wrapDeg(cam.az - du * 0.45); cam.el = clamp(cam.el + dv * 0.4, minEl, maxEl); }
	function setSpin(on) {
		if (!!spin === on) return;
		cancelAnimationFrame(spin); spin = 0;
		bTurn.setAttribute('aria-pressed', on ? 'true' : 'false');
		var last = 0;
		if (on) spin = requestAnimationFrame(function turn(ts) {
			if (last && visible && !Object.keys(pointers).length) { cam.az = wrapDeg(cam.az + Math.min(60, ts - last) * 0.02); st.redraw(); }
			last = ts;
			spin = requestAnimationFrame(turn);
		});
	}

	/* ---- Mouse, touch and keyboard ---- */

	var pointers = {}, drag = null, pinch = null;
	function at(e) { var r = svg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
	function span() { var k = Object.keys(pointers), a = pointers[k[0]], b = pointers[k[1]]; return Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)); }
	// Touch: a sideways drag turns the view and a vertical swipe scrolls the page, unless it starts on something you can grab.
	svg.addEventListener('touchstart', function (e) { if (!sc.b) return; if (e.touches.length > 1 || (o.grab && o.grab(at(e.touches[0]), true))) e.preventDefault(); }, { passive: false });
	svg.addEventListener('pointerdown', function (e) {
		if (e.button || !sc.b) return; // sc.b: nothing has been drawn yet
		stopMoves();
		pointers[e.pointerId] = at(e);
		try { svg.setPointerCapture(e.pointerId); } catch (_) { /* not capturable */ }
		var n = Object.keys(pointers).length;
		if (n === 2) { if (drag && drag.held && drag.held.up) drag.held.up(); drag = null; pinch = { d: span(), z: cam.zoom }; return; }
		if (n > 2) return;
		var p = at(e);
		drag = { x: p.x, y: p.y, lx: p.x, ly: p.y, vx: 0, vy: 0, t: e.timeStamp, held: o.grab ? o.grab(p) : null, moved: false };
		svg.style.cursor = drag.held ? 'move' : 'grabbing';
	});
	svg.addEventListener('pointermove', function (e) {
		var p = at(e);
		if (pointers[e.pointerId]) pointers[e.pointerId] = p;
		if (pinch) { if (Object.keys(pointers).length === 2) { cam.zoom = clamp(pinch.z * pinch.d / span(), v.minZoom || 0.4, 2); st.redraw(); } return; }
		if (!drag) {
			if (e.pointerType !== 'mouse' || !sc.b) return;
			var hit = o.grab && o.grab(p, true) ? null : sc.pick(p.x, p.y), id = hit && hit.part;
			svg.style.cursor = o.grab && o.grab(p, true) ? 'move' : id ? 'pointer' : 'grab';
			st.hover(id || null);
			return;
		}
		if (Math.hypot(p.x - drag.x, p.y - drag.y) > 4) drag.moved = true;
		if (drag.held) { if (drag.moved) drag.held.move(p); return; }
		if (!drag.moved) return;
		if (e.pointerType !== 'mouse' && !drag.turning) { // a finger moving mostly up or down is scrolling the page
			if (Math.abs(p.x - drag.x) < Math.abs(p.y - drag.y)) return;
			drag.turning = true; drag.lx = p.x; drag.ly = p.y;
		}
		var dt = Math.max(1, e.timeStamp - drag.t);
		drag.vx = (p.x - drag.lx) / dt; drag.vy = (p.y - drag.ly) / dt; drag.t = e.timeStamp;
		orbit(p.x - drag.lx, p.y - drag.ly);
		drag.lx = p.x; drag.ly = p.y;
		st.redraw();
	});
	function end(e) {
		if (!pointers[e.pointerId]) return;
		delete pointers[e.pointerId];
		if (pinch) { if (Object.keys(pointers).length < 2) pinch = null; return; }
		var d = drag, p = at(e);
		drag = null; svg.style.cursor = 'grab';
		if (!d) return;
		if (d.held) {
			if (d.held.up) d.held.up();
			if (!d.moved && e.type === 'pointerup') { var on = sc.pick(p.x, p.y); st.select(on && on.part || d.held.part); } // clicked, not dragged; the click may pass between the fingers
			return;
		}
		if (e.type !== 'pointerup') return;
		if (!d.moved) {
			var hit = sc.pick(p.x, p.y), id = hit && hit.part;
			if (o.tap && o.tap(p, id)) return;
			if (id) st.select(id); else if (st.selected) st.select(st.selected);
			return;
		}
		var vx = d.vx, vy = d.vy, t0 = e.timeStamp; // let go while moving: glide to a stop
		if (CALM || e.timeStamp - d.t > 60 || Math.hypot(vx, vy) < 0.15) return;
		(function roll(ts) {
			if (ts) { var dt = Math.min(40, Math.max(0, ts - t0)); t0 = ts; orbit(vx * dt, vy * dt); var k = Math.exp(-dt / 160); vx *= k; vy *= k; st.redraw(); }
			if (Math.hypot(vx, vy) > 0.02) glide = requestAnimationFrame(roll);
		})();
	}
	svg.addEventListener('pointerup', end);
	svg.addEventListener('pointercancel', end);
	svg.addEventListener('pointerleave', function () { if (!drag) st.hover(null); });
	// Ctrl or Cmd + wheel zooms (a trackpad pinch arrives as that too); a plain wheel scrolls the page.
	svg.addEventListener('wheel', function (e) { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -60, 60) * 0.006)); } }, { passive: false });
	svg.addEventListener('keydown', function (e) {
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		if (o.key && o.key(e, true)) { e.preventDefault(); return; }
		var k = e.key, d = e.shiftKey ? 34 : 12;
		if (k === 'ArrowLeft') orbit(-d, 0); else if (k === 'ArrowRight') orbit(d, 0);
		else if (k === 'ArrowUp') orbit(0, d); else if (k === 'ArrowDown') orbit(0, -d);
		else if (k === '+' || k === '=') zoom(1 / 1.15); else if (k === '-' || k === '_') zoom(1.15);
		else if (k === '0' || k === 'Home') st.goTo(v.az, v.el, 1);
		else return;
		e.preventDefault(); stopMoves(); st.redraw();
	});
	svg.addEventListener('keyup', function (e) { if (o.key && o.key(e, false)) e.preventDefault(); });
	svg.addEventListener('blur', function () { if (o.blur) o.blur(); });

	/* ---- Toolbar and zoom buttons ---- */

	function tool(ic, text, label, fn, pressed) {
		var b = h('button', { type: 'button', 'class': 'w3d-tool', title: label }, [icon(ICONS[ic])]);
		if (text) b.appendChild(h('span', { text: text })); else b.setAttribute('aria-label', label);
		if (pressed !== undefined) b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
		b.addEventListener('click', fn);
		return b;
	}
	var bTurn = tool('turn', 'Rotate', 'Turn the view slowly by itself', function () { setSpin(!spin); }, false);
	var bNames = tool('name', 'Names', 'Show or hide the part names', function () { st.names = !st.names; bNames.setAttribute('aria-pressed', st.names ? 'true' : 'false'); st.redraw(); }, true);
	var bar = h('div', { 'class': 'w3d-bar', role: 'group', 'aria-label': 'View' }, [
		h('div', { 'class': 'w3d-views' }, (o.presets || []).map(function (p) {
			var b = h('button', { type: 'button', 'class': 'w3d-tool', title: p[4], text: p[0] });
			b.addEventListener('click', function () { st.goTo(p[1], p[2], p[3]); });
			return b;
		})),
		h('div', { 'class': 'w3d-toggles' }, [bTurn].concat(st.parts.length ? [bNames] : []))
	]);
	view.appendChild(h('div', { 'class': 'w3d-zoom' }, [
		tool('plus', '', 'Zoom in', function () { stopMoves(); zoom(1 / 1.25); }), tool('minus', '', 'Zoom out', function () { stopMoves(); zoom(1.25); }),
		tool('home', '', 'Reset the view', function () { st.goTo(v.az, v.el, 1); })
	]));

	st.setOverlay = function (fn) { o.overlay = fn; };
	setParts(st.parts);
	st.root = h('div', { 'class': 'w3d' }, [h('div', { 'class': 'w3d-stage' }, [bar, view]), card, o.hint ? h('p', { 'class': 'widget-note w3d-hint', text: o.hint }) : null]);

	/* Draw when there is something to see: the size is known, the widget is near the screen, or the theme changed. */
	function resized(paper) { if (!size(paper)) return false; st.parts.forEach(function (p) { label(tagBtns[p.id], p); }); return true; }
	// In the next frame, because resizing the picture inside the observer makes Safari report a loop
	if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(function () { if (Math.round(view.clientWidth) !== st.W && resized()) st.redraw(); }); }).observe(view);
	if (window.IntersectionObserver) new IntersectionObserver(function (es) {
		visible = es[es.length - 1].isIntersecting;
		if (visible) st.redraw();
	}, { rootMargin: '200px' }).observe(view);
	new MutationObserver(st.redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
	window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', st.redraw);
	// On paper: light colours whatever the theme, at a size that fits, and drawn even if nobody scrolled this far.
	window.addEventListener('beforeprint', function () { var was = visible; visible = true; resized(600); st.paint(true); visible = was; });
	window.addEventListener('afterprint', function () { resized(); st.redraw(); });
}

/* ---------- Controls shared by the widgets ---------- */

/* Live numbers under the picture: set({ X: '+0.17 m' }). Not announced; the status line is. */
function numbers(names) {
	var cell = {}, dl = h('dl', { 'class': 'w3d-nums' }, names.map(function (n) { cell[n] = h('dd'); return h('div', {}, [h('dt', { text: n }), cell[n]]); }));
	return { row: dl, set: function (vals) { Object.keys(vals).forEach(function (k) { if (cell[k].textContent !== vals[k]) cell[k].textContent = vals[k]; }); } };
}
function statusLine() {
	var p = h('p', { 'class': 'w3d-status', 'aria-live': 'polite' });
	return { row: p, set: function (t, warn) { if (p.textContent !== t) p.textContent = t; p.classList.toggle('is-warn', !!warn); } };
}
function check(id, text, on) {
	var input = h('input', { type: 'checkbox', id: id });
	input.checked = !!on;
	return { input: input, row: h('div', { 'class': 'w3d-check' }, [input, h('label', { 'for': id, text: text })]) };
}
function group(label, nodes, cls) { return h('div', { 'class': 'widget-buttons ' + (cls || ''), role: 'group', 'aria-label': label }, nodes); }
function sliders(list) { return h('div', { 'class': 'w3d-sliders' }, list.map(function (x) { return x.row; })); }
function checks(list) { return h('div', { 'class': 'w3d-checks' }, list.map(function (x) { return x.row; })); }
function choice(label, items, first, pick) { // one of several: [[value, text]]
	var row = group(label, items.map(function (it) {
		var b = button(it[1], function () { set(it[0]); pick(it[0]); });
		b.dataset.v = it[0];
		return b;
	}), 'w3d-choice');
	function set(v) { Array.prototype.forEach.call(row.children, function (b) { b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false'); }); }
	set(first);
	return row;
}
var tabCount = 0;
function tabs(label, items, changed) { // [[name, [nodes]]]; changed(i) when the reader picks another one
	var base = 'w3d-tab' + (++tabCount) + '-', heads = [], panes = [];
	function show(i, focus) {
		heads.forEach(function (b, j) { b.setAttribute('aria-selected', i === j ? 'true' : 'false'); b.tabIndex = i === j ? 0 : -1; panes[j].hidden = i !== j; });
		if (focus) heads[i].focus();
		if (changed && ready) changed(i);
	}
	var ready = false;
	items.forEach(function (it, i) {
		var b = h('button', { type: 'button', role: 'tab', id: base + i, 'aria-controls': base + 'p' + i, text: it[0] });
		b.addEventListener('click', function () { show(i); });
		b.addEventListener('keydown', function (e) {
			var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
			if (d) { e.preventDefault(); show((i + d + items.length) % items.length, true); }
		});
		heads.push(b);
		panes.push(h('div', { role: 'tabpanel', id: base + 'p' + i, 'aria-labelledby': base + i }, it[1]));
	});
	show(0);
	ready = true;
	return h('div', { 'class': 'w3d-tabs' }, [h('div', { role: 'tablist', 'aria-label': label }, heads)].concat(panes));
}
/* Repeats while held (mouse or touch); Enter or Space runs it once. */
function holdButton(text, fn, label, release) {
	var b = button(text, function (e) { if (e.detail === 0) { fn(true); if (release) release(); } }, label), t1, t2, held = false;
	b.classList.add('w3d-hold');
	function stop() { clearTimeout(t1); clearInterval(t2); if (held && release) release(); held = false; }
	b.addEventListener('pointerdown', function (e) {
		if (e.button) return;
		stop(); held = true; fn(false);
		t1 = setTimeout(function () { t2 = setInterval(function () { fn(false); }, 45); }, 300);
	});
	['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (ev) { b.addEventListener(ev, stop); });
	b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
	return b;
}
/* Runs fn(k) with k from 0 to 1 over ms milliseconds, then done. Returns a function that stops it. */
function animate(ms, fn, done) {
	var id = 0, t0 = null, off = false;
	if (CALM) { fn(1); if (done) done(); return null; } // finished: there is nothing to stop
	id = requestAnimationFrame(function step(ts) {
		if (off) return;
		if (t0 === null) t0 = ts;
		var k = Math.min(1, (ts - t0) / ms);
		fn(k);
		if (off) return;
		if (k < 1) id = requestAnimationFrame(step); else if (done) done();
	});
	return function () { off = true; cancelAnimationFrame(id); };
}
function val(sl) { return Number(sl.input.value); }
function set(sl, v) { sl.input.value = v; }
function listen(list, fn) { list.forEach(function (c) { c.input.addEventListener(c.input.type === 'checkbox' ? 'change' : 'input', fn); }); }

/* ---------- Robot arm (lesson 1.3): joints, jogging, and a taught program ---------- */

function robotArm(root) {
	var L0 = 0.14, L1 = 0.32, L2 = 0.28, L3 = 0.10, L4 = 0.08, LT = L3 + L4, REACH = L1 + L2 + LT;
	var LIM = [[-170, 170], [-60, 90], [-90, 100], [-100, 100], [-180, 180]];
	var JOINT = ['J1 waist', 'J2 shoulder', 'J3 elbow', 'J4 wrist tilt', 'J5 wrist turn'];
	var q = [25, 42, -55, 25, 0];
	var js = q.map(function (v, i) { return slider(JOINT[i], 'arm3d-j' + (i + 1), LIM[i][0], LIM[i][1], 1, v, '°'); });
	var cEnv = check('arm3d-env', 'Show the reach', true), cFrames = check('arm3d-frames', 'Show the joint frames', false);
	var PICK = [0.42, 0.26, 0.071], PLACE = [0.30, -0.40, 0.091];
	var trail = [], points = [], stop = null, note = '', jogTool = false, dragging = false, part = PICK.slice(), held = false;
	var nums = numbers(['X', 'Y', 'Z', 'Tilt', 'Turn', 'Reach used']), status = statusLine(), program = h('p', { 'class': 'w3d-program' });

	var st = new Stage({
		label: '3D robot arm with five joints, a gripper and a part to pick up.',
		view: { target: [0.06, 0, 0.36], radius: 0.7, az: 35, el: 20, cell: 0.2, mid: [0, 0, 0], reach: 1.05, size: 1.9 },
		presets: [['3/4', 35, 20, 1, 'View from one corner'], ['Front', 90, 6, 1, 'View from the front'], ['Side', 0, 6, 1, 'View from the side'], ['Top', 0, 89, 1.15, 'View from above']],
		hint: 'Drag the ringed gripper to move the tool. Drag anywhere else to turn the view. Pinch, or Ctrl + scroll, to zoom.',
		parts: [
			{ id: 'base', name: 'Waist (J1)', title: 'Waist: joint 1', text: 'Turns the whole arm about the vertical axis. {base} is the frame at the robot’s foot.', facts: [['Range here', '−170° to +170°']] },
			{ id: 'shoulder', name: 'Shoulder (J2)', title: 'Shoulder: joint 2', text: 'Tips the upper arm forward and back.', facts: [['Range here', '−60° to +90°'], ['Upper arm', '0.32 m in this model']] },
			{ id: 'elbow', name: 'Elbow (J3)', title: 'Elbow: joint 3', text: 'Bends the forearm. At 0° the arm is straight and at the edge of its reach, which is a singularity (lesson 6.10).', facts: [['Range here', '−90° to +100°'], ['Forearm', '0.28 m in this model']] },
			{ id: 'wrist', name: 'Wrist (J4, J5)', title: 'Wrist: joints 4 and 5', text: 'J4 tilts the tool and J5 turns it about its own axis. This model has five joints; the arms in this section have six.', facts: [['J4 range here', '−100° to +100°'], ['J5 range here', '−180° to +180°']] },
			{ id: 'tool', name: 'Gripper', title: 'Gripper and tool center point', text: 'The tool center point (TCP) sits midway between the fingers. {tool} is the frame there, and it moves with the wrist.' },
			{ id: 'part', name: 'Part', title: 'Part', text: 'The demo program picks this cube up from one stand and sets it down on the other.' }
		],
		draw: draw,
		grab: function (p, peek) {
			var f = fk(q), t = st.scene.project(f.tcp);
			if (Math.hypot(p.x - t.u, p.y - t.v) > 20) return null;
			if (peek) return true;
			halt(); note = ''; dragging = true;
			var z = t.depth / st.cam.focal, b = st.scene.b;
			return {
				part: 'tool',
				move: function (to) { moveTo(add(f.tcp, add(mul(b.right, (to.x - p.x) * z), mul(b.up, -(to.y - p.y) * z))), 'hand'); },
				up: function () { dragging = false; st.redraw(); }
			};
		},
		key: function (e, down) {
			var m = { a: ['y', 1], d: ['y', -1], w: ['x', 1], s: ['x', -1], r: ['z', 1], f: ['z', -1] }[e.key.toLowerCase()];
			if (!m) return false;
			if (down) jog(m[0], m[1]);
			return true;
		}
	});

	function fk(a) {
		var q1 = a[0] * RAD, q2 = a[1] * RAD, q23 = q2 + a[2] * RAD, phi = q23 + a[3] * RAD, q5 = a[4] * RAD, c1 = Math.cos(q1), s1 = Math.sin(q1);
		function at(r, z) { return [r * c1, r * s1, z]; }
		var r1 = L1 * Math.sin(q2), z1 = L0 + L1 * Math.cos(q2), r2 = r1 + L2 * Math.sin(q23), z2 = z1 + L2 * Math.cos(q23), r3 = r2 + L3 * Math.sin(phi), z3 = z2 + L3 * Math.cos(phi);
		var tz = [Math.sin(phi) * c1, Math.sin(phi) * s1, Math.cos(phi)], side = [-s1, c1, 0];
		var tx = norm(add(mul([Math.cos(phi) * c1, Math.cos(phi) * s1, -Math.sin(phi)], Math.cos(q5)), mul(side, Math.sin(q5))));
		return { shoulder: [0, 0, L0], elbow: at(r1, z1), wrist: at(r2, z2), flange: at(r3, z3), tcp: at(r3 + L4 * Math.sin(phi), z3 + L4 * Math.cos(phi)),
			tool: { x: tx, y: cross(tz, tx), z: tz }, rWrist: r2, tilt: phi / RAD, side: side, out: [c1, s1, 0] };
	}
	function ik(t, tilt, turn, cur) {
		var yaw0 = Math.atan2(t[1], t[0]) / RAD, rr = Math.hypot(t[0], t[1]), best = null, why = 'the point is out of reach';
		[[yaw0, rr], [yaw0 + 180, -rr]].forEach(function (c) {
			var y = wrapDeg(c[0]);
			if (Math.abs(y + 360 - cur[0]) < Math.abs(y - cur[0])) y += 360;
			else if (Math.abs(y - 360 - cur[0]) < Math.abs(y - cur[0])) y -= 360;
			var ph = (Math.cos((y - cur[0]) * RAD) >= 0 ? tilt : -tilt) * RAD, rw = c[1] - LT * Math.sin(ph), zw = t[2] - L0 - LT * Math.cos(ph);
			var D = (rw * rw + zw * zw - L1 * L1 - L2 * L2) / (2 * L1 * L2);
			if (Math.abs(D) > 1) return;
			(cur[2] <= 0 ? [-1, 1] : [1, -1]).forEach(function (sg) {
				var q3 = sg * Math.acos(D), q2 = Math.atan2(rw, zw) - Math.atan2(L2 * Math.sin(q3), L1 + L2 * Math.cos(q3));
				var sol = [y, q2 / RAD, q3 / RAD, wrapDeg((ph - q2 - q3) / RAD), turn], cost = 0;
				for (var k = 0; k < 4; k++) {
					if (sol[k] < LIM[k][0] || sol[k] > LIM[k][1]) { why = JOINT[k] + ' would pass its limit'; return; }
					cost += Math.abs(sol[k] - cur[k]);
				}
				if (!best || cost < best.cost) best = { q: sol, cost: cost };
			});
		});
		return best ? { q: best.q } : { err: why };
	}
	function pose(a, mode) {
		a.forEach(function (v, i) { q[i] = v; js[i].input.value = Math.round(v); js[i].out.textContent = Math.round(v) + '°'; });
		var p = fk(q).tcp, last = trail[trail.length - 1];
		if (!last || len(sub(p, last.p)) > 0.004) { trail.push({ p: p, mode: mode }); if (trail.length > 260) trail.shift(); }
		st.redraw();
	}
	function halt() { if (stop) { stop(); stop = null; } }
	function moveTo(target, mode) {
		target = [target[0], target[1], Math.max(0.01, target[2])]; // the floor
		var f = fk(q), r = ik(target, f.tilt, q[4], q);
		if (r.err) { note = 'Cannot move there: ' + r.err + '.'; st.redraw(); return; }
		var d = Math.abs(r.q[0] - q[0]);
		if (d > 12) note = 'J1 had to turn ' + Math.round(d) + '° for a ' + Math.round(len(sub(target, f.tcp)) * 1000) + ' mm move: the wrist is right above the base, where this arm is hard to jog.';
		else if (note.indexOf('Cannot') === 0) note = '';
		pose(r.q, mode);
	}
	function jog(axis, sign) {
		halt(); note = '';
		var f = fk(q);
		moveTo(add(f.tcp, mul((jogTool ? f.tool : WORLD)[axis], 0.01 * sign)), 'hand');
	}
	function play(goals, mode, done) {
		halt();
		trail = [];
		var i = 0;
		(function next() {
			if (i >= goals.length) { stop = null; if (done) done(); st.redraw(); return; }
			var from = q.slice(), to = goals[i], a = fk(from), b = fk(to), far = Math.max.apply(null, to.map(function (v, k) { return Math.abs(v - from[k]); }));
			var ms = mode === 'movel' ? Math.max(350, len(sub(b.tcp, a.tcp)) / 0.35 * 1000) : Math.max(300, far / 90 * 1000);
			stop = animate(ms, function (k) {
				var e = ease(k);
				if (mode === 'movel') {
					var r = ik(lerp(a.tcp, b.tcp, e), a.tilt + (b.tilt - a.tilt) * e, from[4] + (to[4] - from[4]) * e, q);
					if (r.err) {
						note = 'MoveL stopped before P' + (i + 1) + ': ' + r.err + ' on the straight line. MoveJ would still get there, along a curved path.';
						halt(); st.redraw(); i = -1; return;
					}
					pose(r.q, mode);
				} else pose(from.map(function (v, k2) { return v + (to[k2] - v) * e; }), mode);
				var tcp = fk(q).tcp;
				if (len(sub(tcp, PICK)) < 0.045) held = true;
				if (len(sub(tcp, PLACE)) < 0.045 && held) { held = false; part = PLACE.slice(); }
			}, function () { if (i < 0) return; i++; next(); });
		})();
	}
	function run(mode) {
		if (!points.length) { note = 'Teach a point first: move the arm, then press “Teach point”.'; st.redraw(); return; }
		note = ''; held = false; part = PICK.slice();
		play(points.map(function (p) { return p.slice(); }), mode, function () {
			note = mode === 'movel' ? 'MoveL finished. The gold trail is the path of the tool: straight between points.'
				: 'MoveJ finished. The purple trail is the path of the tool: the joints move freely, so it curves.';
		});
	}
	function listPoints() {
		program.textContent = points.length ? 'Program: ' + points.map(function (p, i) { return 'P' + (i + 1); }).join(' → ') : 'Program: empty. Move the arm, then press “Teach point”.';
	}

	function draw(sc) {
		var C = sc.C, f = fk(q), sd = f.side, on = st.selected || st.hovered;
		function across(p, w) { return [add(p, mul(sd, -w)), add(p, mul(sd, w))]; }
		function housing(p, w, r) { var a = across(p, w), b = across(p, w + 0.012); sc.cyl(a[0], a[1], r, r, C.joint); sc.cyl(b[0], b[1], r * 0.72, r * 0.72, C.black); }

		sc.in('base');
		sc.cyl([0, 0, 0], [0, 0, 0.028], 0.165, 0.165, C.frame);
		for (var i = 0; i < 6; i++) { var a = (i + 0.5) / 6 * 2 * Math.PI, bx = Math.cos(a) * 0.145, by = Math.sin(a) * 0.145; sc.cyl([bx, by, 0.026], [bx, by, 0.036], 0.009, 0.009, C.steel, { seg: 6 }); }
		sc.cyl([0, 0, 0.028], [0, 0, L0 - 0.02], 0.128, 0.105, C.base);
		sc.in('shoulder');
		housing(f.shoulder, 0.082, 0.07);
		sc.cyl(f.shoulder, f.elbow, 0.056, 0.045, C.link);
		sc.in('elbow');
		housing(f.elbow, 0.066, 0.056);
		sc.cyl(f.elbow, f.wrist, 0.044, 0.034, C.link);
		sc.in('wrist');
		housing(f.wrist, 0.046, 0.043);
		sc.cyl(f.wrist, f.flange, 0.03, 0.03, C.link);
		sc.cyl(f.flange, add(f.flange, mul(f.tool.z, 0.014)), 0.04, 0.04, C.steel, { gloss: 0.8 });
		sc.in('tool');
		var g = add(f.flange, mul(f.tool.z, 0.03)), gap = held ? 0.026 : 0.036;
		sc.obox(g, [0.024, 0.05, 0.016], f.tool, C.black);
		[-1, 1].forEach(function (sg) { sc.obox(add(g, add(mul(f.tool.y, gap * sg), mul(f.tool.z, 0.036))), [0.013, 0.0055, 0.026], f.tool, C.steel, { gloss: 0.8 }); });
		sc.in(null);
		[PICK, PLACE].forEach(function (p) { sc.cyl([p[0], p[1], 0], [p[0], p[1], p[2] - 0.021], 0.062, 0.062, C.frame); });
		sc.in('part');
		var at = held ? f.tcp : part;
		sc.obox(at, [0.021, 0.021, 0.021], held ? f.tool : WORLD, C.part);
		sc.in(null);

		var gold = C.gold, axis = { base: [[0, 0, 0], [0, 0, 0.75]], shoulder: across(f.shoulder, 0.24), elbow: across(f.elbow, 0.2), wrist: across(f.wrist, 0.17) }[on];
		if (axis) sc.line(axis[0], axis[1], C.orange, { w: 2, dash: [7, 4], ghost: true });
		if (cEnv.input.checked) {
			sc.path(ringPts(0, 0, 0.002, Math.sqrt(REACH * REACH - L0 * L0), 0, 360, 72), gold, { w: 1.4, dash: [6, 5] });
			var arc = [];
			for (var t = -60; t <= 100; t += 4) arc.push(add(mul(f.out, REACH * Math.sin(t * RAD)), [0, 0, L0 + REACH * Math.cos(t * RAD)]));
			sc.path(arc, gold, { w: 1.2, dash: [3, 5], alpha: 0.8 });
		}
		for (var k = 1; k < trail.length; k++) {
			var m = trail[k].mode;
			sc.line(trail[k - 1].p, trail[k].p, m === 'movel' ? gold : C.purple, { w: m === 'hand' ? 1.4 : 2.6, alpha: 0.2 + 0.79 * k / trail.length });
		}
		points.forEach(function (p, n) { var tp = fk(p).tcp; sc.dot(tp, 4, C.paper, gold); sc.label(tp, 'P' + (n + 1), { color: gold, dx: 8, dy: 14 }); });

		sc.axes([0, 0, 0.003], null, 0.3, '{base}');
		sc.axes(f.tcp, f.tool, 0.13, '{tool}');
		if (cFrames.input.checked) {
			sc.axes([0, 0, L0], { x: f.out, y: sd, z: WORLD.z }, 0.12, '{J1}', { thin: true });
			[[f.shoulder, f.elbow, '{J2}'], [f.elbow, f.wrist, '{J3}']].forEach(function (j) { var x = norm(sub(j[1], j[0])); sc.axes(j[0], { x: x, y: sd, z: cross(x, sd) }, 0.12, j[2], { thin: true }); });
			sc.axes(f.wrist, f.tool, 0.1, '{J4}', { thin: true });
		}
		sc.callout('base', add(mul(f.out, -0.1), [0, 0, 0.08])); sc.callout('shoulder', lerp(f.shoulder, f.elbow, 0.25)); sc.callout('elbow', f.elbow);
		sc.callout('wrist', f.wrist); sc.callout('tool', add(g, mul(f.tool.z, 0.01))); sc.callout('part', at);

		nums.set({ X: signed(f.tcp[0], 3) + ' m', Y: signed(f.tcp[1], 3) + ' m', Z: signed(f.tcp[2], 3) + ' m', Tilt: Math.round(f.tilt) + '°', Turn: Math.round(q[4]) + '°', 'Reach used': Math.round(len(sub(f.tcp, f.shoulder)) / REACH * 100) + '%' });
		var warn = Math.abs(f.rWrist) < 0.03 ? 'Wrist over the base: in this pose a small sideways move can need a large, fast J1 turn. Try jogging Y here.'
			: Math.abs(q[2]) < 5 ? 'Arm fully stretched (a singularity, see lesson 6.10): the wrist cannot move further out along the arm.' : '';
		var text = note ? note + (warn ? ' ' + warn : '') : warn || 'Moving a joint moves the tool: that is forward kinematics. Dragging or jogging the tool works out the joints: inverse kinematics (lesson 1.6).';
		status.set(text, !!warn || /^(Cannot|MoveL stopped|J1 had)/.test(note));
	}
	function ring(frag, stage, C) { // the ring that says "drag me"
		if (stop) return;
		var p = stage.scene.project(fk(q).tcp);
		frag.appendChild(s('circle', { cx: p.u.toFixed(1), cy: p.v.toFixed(1), r: dragging ? 17 : 14, 'class': 'w3d-grab' + (dragging ? ' is-on' : '') }));
	}
	st.setOverlay(ring);

	js.forEach(function (sl, i) { sl.input.addEventListener('input', function () { halt(); note = ''; var a = q.slice(); a[i] = val(sl); pose(a, 'hand'); }); });
	listen([cEnv, cFrames], st.redraw);
	function go(text, a) { return button(text, function () { note = ''; held = false; part = PICK.slice(); play([a], 'movej'); }); }
	function jogBtn(ax, sg) { var t = ax.toUpperCase() + (sg > 0 ? '+' : '−'); return holdButton(t, function () { jog(ax, sg); }, t + ': move the tool 1 cm (hold to repeat)'); }
	listPoints();
	root.replaceChildren(frame('3D robot arm: move it, jog it, program it', [st.root, nums.row, status.row,
		tabs('How to move the arm', [
			['Joints', [group('Ready-made poses', [go('Home', [0, 20, -20, 0, 0]), go('Pick', [40, 45, -35, -10, 0]), go('Place', [-45, 40, -30, -10, 90]), go('Arm straight', [0, 65, 0, 0, 0]), go('Wrist over base', [0, -25, 54, -29, 0])]), sliders(js)]],
			['Jog the tool', [choice('Jog along the axes of', [['base', 'Along {base}'], ['tool', 'Along {tool}']], 'base', function (v) { jogTool = v === 'tool'; }),
				group('Move the tool in a straight line', [jogBtn('x', -1), jogBtn('x', 1), jogBtn('y', -1), jogBtn('y', 1), jogBtn('z', -1), jogBtn('z', 1)], 'w3d-jog'),
				h('p', { 'class': 'widget-note', text: 'Hold a button to keep moving. With the picture selected, the keys W, S, A, D, R and F do the same along {base}.' })]],
			['Program', [group('Teach and play', [
				button('Teach point', function () { if (points.length >= 6) points.shift(); points.push(q.slice()); note = 'Taught P' + points.length + '.'; listPoints(); st.redraw(); }),
				button('Load a pick-and-place', function () {
					var seed = [30, 30, 70, 80, 0];
					points = [[0.42, 0.26, 0.24, 0], [0.42, 0.26, 0.085, 0], [0.42, 0.26, 0.24, 0], [0.30, -0.40, 0.24, 90], [0.30, -0.40, 0.105, 90]].map(function (c) {
						var r = { err: 1 };
						[180, 165, 150].some(function (tilt) { r = ik(c, tilt, c[3], seed); return !r.err; });
						if (r.q) seed = r.q;
						return r.q;
					}).filter(Boolean);
					held = false; part = PICK.slice(); trail = [];
					note = 'Loaded: approach, pick, lift, approach, place. Play it as MoveJ, then as MoveL, and compare the trails.'; listPoints(); st.redraw();
				}),
				button('Play MoveJ', function () { run('movej'); }), button('Play MoveL', function () { run('movel'); }),
				button('Clear', function () { halt(); points = []; trail = []; note = ''; held = false; part = PICK.slice(); listPoints(); st.redraw(); }, 'Clear the points and the trail')
			]), program]]
		]), checks([cEnv, cFrames])]));
}

/* ---------- Robot types (lesson 1.3): SCARA, delta and Cartesian on the same job ---------- */

function robotTypes(root) {
	var PICK = [0.18, 0.12], PLACE = [-0.18, 0.12], CUBE = 0.036, GRIP = CUBE + 0.03; // tool height that touches the part on its pad
	var S1 = 0.28, S2 = 0.24, PIVOT = [0, -0.22], ARM_Z = 0.36; // SCARA
	var D_TOP = 0.68, D_BASE = 0.2, D_PLATE = 0.07, D_UP = 0.22, D_ROD = 0.46, D_R = 0.22; // delta
	var GX = 0.36, GY = 0.30, GZ = 0.66; // gantry
	var PARTS = {
		scara: [
			{ id: 'a', name: 'Shoulder (J1)', title: 'Shoulder: joint 1', text: 'Turns about a vertical axis, so the arm swings flat above the table.', facts: [['Link', '0.28 m in this model']] },
			{ id: 'b', name: 'Elbow (J2)', title: 'Elbow: joint 2', text: 'Also turns about a vertical axis. The two parallel axes let the arm give a little sideways while it stays stiff vertically.', facts: [['Link', '0.24 m in this model']] },
			{ id: 'c', name: 'Tool shaft', title: 'Tool shaft: axes 3 and 4', text: 'One axis moves the tool straight up and down and the other turns it.', facts: [['Real example', 'Epson T6-B: 200 mm vertical stroke']] }],
		delta: [
			{ id: 'a', name: 'Fixed frame', title: 'Fixed frame', text: 'In this model the three motors sit up here and do not move with the arms.' },
			{ id: 'b', name: 'Arms', title: 'Arms', text: 'All three arms connect to one small plate, so the links form a closed loop instead of a single chain of joints.' },
			{ id: 'c', name: 'Tool plate', title: 'Tool plate', text: 'The small plate that carries the tool. All the arms move it together.', facts: [['Real example', 'ABB IRB 360: 1 to 8 kg payload']] }],
		cartesian: [
			{ id: 'a', name: 'X rails', title: 'X rails', text: 'The bridge slides along these two rails. A linear joint moves in a straight line instead of turning.' },
			{ id: 'b', name: 'Y bridge', title: 'Y bridge', text: 'The carriage slides along the bridge, at right angles to the rails.' },
			{ id: 'c', name: 'Z column', title: 'Z column', text: 'Moves the tool straight up and down.' }]
	};
	var VIEW = { scara: [[0, -0.03, 0.2], 0.44], delta: [[0, 0, 0.34], 0.52], cartesian: [[0, 0, 0.35], 0.56] };
	var mode = 'scara', stop = null, note = '', where = 'pick';
	var sx = slider('Tool X', 'rc3d-x', -0.25, 0.25, 0.01, 0.16, ' m'), sy = slider('Tool Y', 'rc3d-y', -0.20, 0.25, 0.01, 0.12, ' m'), sz = slider('Tool Z', 'rc3d-z', 0.06, 0.26, 0.01, 0.18, ' m');
	var cEnv = check('rc3d-env', 'Show where the tool can go', true), status = statusLine();
	var st = new Stage({
		label: '3D models of a SCARA, a delta and a Cartesian robot over the same table.',
		view: { target: VIEW.scara[0], radius: VIEW.scara[1], az: 206, el: 24, floor: -0.03, cell: 0.1, mid: [0, 0, 0], reach: 0.95, size: 1.5 },
		presets: [['3/4', 206, 24, 1, 'View from one corner'], ['Front', 180, 8, 1, 'View from the front'], ['Side', 90, 8, 1, 'View from the side'], ['Top', 180, 89, 1.05, 'View from above']],
		parts: PARTS.scara, draw: draw, hint: 'Drag to turn the view. Pinch, or Ctrl + scroll, to zoom.'
	});

	function halt() { if (stop) { stop(); stop = null; } }
	function cycle() {
		halt();
		var from = [val(sx), val(sy), val(sz)], up = 0.2, i = 0;
		var way = [[PICK, up], [PICK, GRIP], [PICK, up], [PLACE, up], [PLACE, GRIP], [PLACE, up], [[0.16, 0.12], 0.18]].map(function (w) { return [w[0][0], w[0][1], w[1]]; });
		where = 'pick'; note = 'Moving one part from the blue pad to the orange pad.';
		(function next() {
			if (i >= way.length) { stop = null; note = 'Done. Switch the robot type and run the same job again.'; st.redraw(); return; }
			var a = from, b = way[i];
			stop = animate(480, function (k) { var p = lerp(a, b, ease(k)); set(sx, p[0]); set(sy, p[1]); set(sz, p[2]); st.redraw(); }, function () {
				if (i === 1) where = 'held';
				if (i === 4) where = 'place';
				from = b; i++; next();
			});
		})();
	}

	function draw(sc) {
		var C = sc.C, t = [val(sx), val(sy), val(sz)], ok = true, tip, gold = C.gold;
		sx.out.textContent = signed(t[0], 2) + ' m'; sy.out.textContent = signed(t[1], 2) + ' m'; sz.out.textContent = t[2].toFixed(2) + ' m';
		sc.box([0, 0, -0.015], [0.96, 0.84, 0.03], 0, C.dark ? '#39424c' : '#d3d8de', { gloss: 0.1 });
		sc.cyl([PICK[0], PICK[1], 0], [PICK[0], PICK[1], 0.012], 0.05, 0.05, C.part); sc.cyl([PLACE[0], PLACE[1], 0], [PLACE[0], PLACE[1], 0.012], 0.05, 0.05, C.orange);
		function cup(p) { sc.cyl(add(p, [0, 0, 0.0]), add(p, [0, 0, 0.022]), 0.02, 0.012, C.black); }

		if (mode === 'scara') {
			var dx = t[0] - PIVOT[0], dy = t[1] - PIVOT[1], d = Math.hypot(dx, dy), far = clamp(d, S1 - S2 + 0.06, S1 + S2 - 0.005);
			if (Math.abs(far - d) > 1e-6) { ok = false; dx *= far / d; dy *= far / d; d = far; }
			var c2 = clamp((d * d - S1 * S1 - S2 * S2) / (2 * S1 * S2), -1, 1), q2 = Math.acos(c2), q1 = Math.atan2(dy, dx) - Math.atan2(S2 * Math.sin(q2), S1 + S2 * c2);
			var E = [PIVOT[0] + S1 * Math.cos(q1), PIVOT[1] + S1 * Math.sin(q1)], T = [PIVOT[0] + dx, PIVOT[1] + dy];
			tip = [T[0], T[1], t[2]];
			if (cEnv.input.checked) {
				sc.path(ringPts(PIVOT[0], PIVOT[1], 0.002, S1 + S2, -10, 190, 60), gold, { w: 1.6, dash: [6, 5] });
				sc.path(ringPts(PIVOT[0], PIVOT[1], 0.002, S1 - S2 + 0.06, 0, 360, 36), gold, { w: 1.2, dash: [3, 5] });
			}
			var link = function (a, b, z, w, hh, col) { // a flat arm with round ends
				var A = [a[0], a[1], z], B = [b[0], b[1], z], y = Math.atan2(b[1] - a[1], b[0] - a[0]);
				sc.box(lerp(A, B, 0.5), [len(sub(B, A)), 2 * w * 0.98, hh], y, col, { bevel: 0.006 });
				[A, B].forEach(function (p) { sc.cyl(add(p, [0, 0, -hh / 2]), add(p, [0, 0, hh / 2]), w, w, col); });
			};
			sc.in('a');
			sc.cyl([PIVOT[0], PIVOT[1], 0], [PIVOT[0], PIVOT[1], 0.02], 0.1, 0.1, C.frame); sc.cyl([PIVOT[0], PIVOT[1], 0.02], [PIVOT[0], PIVOT[1], ARM_Z - 0.03], 0.066, 0.06, C.base);
			link(PIVOT, E, ARM_Z, 0.05, 0.055, C.link);
			sc.in('b');
			link(E, T, ARM_Z + 0.06, 0.042, 0.055, C.joint);
			sc.cyl([E[0], E[1], ARM_Z + 0.088], [E[0], E[1], ARM_Z + 0.1], 0.03, 0.03, C.black);
			sc.in('c');
			sc.cyl([T[0], T[1], ARM_Z + 0.088], [T[0], T[1], ARM_Z + 0.13], 0.034, 0.03, C.link);
			sc.cyl(add(tip, [0, 0, 0.02]), [T[0], T[1], t[2] + 0.34], 0.012, 0.012, C.steel, { gloss: 1 }); cup(tip);
			sc.callout('a', [PIVOT[0], PIVOT[1], ARM_Z]); sc.callout('b', [E[0], E[1], ARM_Z + 0.06]); sc.callout('c', [T[0], T[1], lerp(tip, [0, 0, ARM_Z], 0.5)[2]]);
		} else if (mode === 'delta') {
			var r = Math.hypot(t[0], t[1]), s0 = r > D_R ? D_R / r : 1, p = [t[0] * s0, t[1] * s0, t[2]];
			ok = s0 === 1; tip = p;
			if (cEnv.input.checked) {
				sc.path(ringPts(0, 0, 0.002, D_R, 0, 360, 60), gold, { w: 1.6, dash: [6, 5] });
				sc.path(ringPts(0, 0, 0.26, D_R, 0, 360, 60), gold, { w: 1.2, dash: [3, 5], alpha: 0.8 });
			}
			sc.in('a');
			[60, 180, 300].forEach(function (a) { var x = Math.cos(a * RAD) * 0.43, y = Math.sin(a * RAD) * 0.4; sc.cyl([x, y, 0], [x, y, D_TOP], 0.016, 0.016, C.frame); sc.cyl([x, y, D_TOP - 0.01], [Math.cos(a * RAD) * 0.1, Math.sin(a * RAD) * 0.1, D_TOP - 0.01], 0.014, 0.014, C.frame); });
			sc.cyl([0, 0, D_TOP - 0.03], [0, 0, D_TOP + 0.03], 0.16, 0.13, C.base);
			var plate = add(p, [0, 0, 0.034]);
			[0, 120, 240].forEach(function (a) {
				var u = [Math.cos(a * RAD), Math.sin(a * RAD), 0], side = [-u[1], u[0], 0], hip = add(mul(u, D_BASE), [0, 0, D_TOP - 0.02]), w = add(plate, mul(u, D_PLATE)), to = sub(w, hip);
				var out = dot(to, u), lat = dot(to, side), rod = Math.sqrt(Math.max(0.02, D_ROD * D_ROD - lat * lat)), hw = Math.hypot(out, to[2]);
				var ang = Math.atan2(to[2], out) + Math.acos(clamp((hw * hw + D_UP * D_UP - rod * rod) / (2 * hw * D_UP), -1, 1)), elbow = add(hip, add(mul(u, D_UP * Math.cos(ang)), [0, 0, D_UP * Math.sin(ang)]));
				sc.in('a'); sc.cyl(add(hip, mul(side, -0.05)), add(hip, mul(side, 0.05)), 0.034, 0.034, C.black);
				sc.in('b'); sc.cyl(hip, elbow, 0.018, 0.014, C.link); sc.cyl(add(elbow, mul(side, -0.036)), add(elbow, mul(side, 0.036)), 0.011, 0.011, C.joint, { seg: 16 });
				[-0.028, 0.028].forEach(function (o) { sc.cyl(add(elbow, mul(side, o)), add(w, mul(side, o)), 0.0055, 0.0055, C.steel, { seg: 12, gloss: 0.8 }); });
				if (a === 0) sc.callout('b', lerp(elbow, w, 0.35));
			});
			sc.in('c'); sc.cyl(add(plate, [0, 0, -0.008]), add(plate, [0, 0, 0.008]), D_PLATE + 0.012, D_PLATE + 0.012, C.joint); sc.cyl(add(p, [0, 0, 0.02]), plate, 0.01, 0.01, C.steel); cup(p);
			sc.callout('a', [0, 0, D_TOP]); sc.callout('c', plate);
		} else {
			tip = t;
			if (cEnv.input.checked) {
				var lo = [-0.25, -0.2, 0.004], hi = [0.25, 0.25, 0.26], c4 = [[lo[0], lo[1]], [hi[0], lo[1]], [hi[0], hi[1]], [lo[0], hi[1]], [lo[0], lo[1]]];
				[lo[2], hi[2]].forEach(function (z) { sc.path(c4.map(function (e) { return [e[0], e[1], z]; }), gold, { w: 1.5, dash: [6, 5] }); });
				c4.slice(0, 4).forEach(function (e) { sc.line([e[0], e[1], lo[2]], [e[0], e[1], hi[2]], gold, { w: 1.2, dash: [3, 5] }); });
			}
			sc.in(null);
			[[-GX, -GY], [GX, -GY], [GX, GY], [-GX, GY]].forEach(function (e) { sc.box([e[0], e[1], GZ / 2], [0.034, 0.034, GZ], 0, C.frame); });
			sc.in('a'); [-GY, GY].forEach(function (y) { sc.box([0, y, GZ], [GX * 2 + 0.06, 0.045, 0.045], 0, C.base); sc.box([0, y, GZ + 0.027], [GX * 2, 0.014, 0.01], 0, C.steel, { gloss: 1 }); });
			sc.in('b'); sc.box([t[0], 0, GZ + 0.058], [0.06, GY * 2 + 0.07, 0.05], 0, C.link);
			sc.in('c'); sc.box([t[0], t[1], GZ + 0.06], [0.09, 0.085, 0.085], 0, C.black); sc.box([t[0], t[1], (t[2] + 0.02 + GZ + 0.16) / 2], [0.03, 0.03, GZ + 0.14 - t[2]], 0, C.joint); cup(t);
			sc.callout('a', [-0.2, -GY, GZ]); sc.callout('b', [t[0], -0.17, GZ + 0.06]); sc.callout('c', [t[0], t[1], (t[2] + GZ) / 2]);
		}
		sc.in(null);
		var at = where === 'held' ? add(tip, [0, 0, -CUBE / 2 - 0.001]) : [(where === 'pick' ? PICK : PLACE)[0], PICK[1], 0.012 + CUBE / 2];
		sc.box(at, [CUBE, CUBE, CUBE], 0, C.card, { gloss: 0.1 });
		sc.axes(tip, null, 0.1, '{tool}', { thin: true });
		status.set(note || (!ok ? 'Out of reach: this robot cannot put its tool there, so it stops at the edge of its area.'
			: { scara: 'SCARA: two joints swing the arm flat over the table, and a shaft moves the tool up and down.', delta: 'Delta: three arms hold one small plate at once.', cartesian: 'Cartesian (gantry): three straight axes at right angles, over a box-shaped space.' }[mode]), !ok && !note);
	}

	listen([sx, sy, sz], function () { halt(); note = ''; st.redraw(); });
	listen([cEnv], st.redraw);
	root.replaceChildren(frame('3D robot types: SCARA, delta and Cartesian', [
		choice('Robot type', [['scara', 'SCARA'], ['delta', 'Delta'], ['cartesian', 'Cartesian']], 'scara', function (m) { halt(); mode = m; note = ''; if (where === 'held') where = 'pick'; st.setParts(PARTS[m]); st.frameOn(VIEW[m][0], VIEW[m][1]); }),
		st.root, status.row, group('Run the job', [button('Move a part from pad to pad', cycle)]), sliders([sx, sy, sz]), checks([cEnv])]));
}

/* ---------- Coordinate frames (lesson 1.6): {world}, {wobj} on a fixture, {tool} ---------- */

function framesWidget(root) {
	var wx = slider('Fixture X', 'fr3d-wx', 0.25, 0.65, 0.01, 0.45, ' m'), wy = slider('Fixture Y', 'fr3d-wy', -0.30, 0.30, 0.01, 0, ' m'), wt = slider('Fixture turn', 'fr3d-wyaw', -90, 90, 1, 0, '°');
	var tr = slider('Tool roll (about X)', 'fr3d-tr', -180, 180, 1, 180, '°'), tp = slider('Tool pitch (about Y)', 'fr3d-tp', -90, 90, 1, 0, '°'), ty = slider('Tool yaw (about Z)', 'fr3d-ty', -180, 180, 1, 0, '°');
	var all = [wx, wy, wt, tr, tp, ty], P = [0.08, 0.05, 0.04], TOP = 0.08;
	var nums = numbers(['P measured from {wobj}', 'P measured from {world}']), status = statusLine(), stop = null;
	var st = new Stage({
		label: '3D view of a world frame, a work object frame on a movable fixture, and a tool frame.',
		view: { target: [0.27, 0, 0.14], radius: 0.4, az: 30, el: 26, cell: 0.1, mid: [0.27, 0, 0], reach: 0.85, size: 1.3 },
		presets: [['3/4', 30, 26, 1, 'View from one corner'], ['Side', 0, 6, 1, 'View from the side'], ['Top', 0, 89, 1.05, 'View from above']],
		hint: 'Drag to turn the view. Pinch, or Ctrl + scroll, to zoom.',
		parts: [
			{ id: 'world', name: 'Robot base', short: 'Base', title: '{world} and {base}', text: 'The base frame is fixed at the base of the robot. By default it coincides with the world frame.' },
			{ id: 'wobj', name: 'Fixture', title: 'Work object {wobj}', text: 'A frame attached to the fixture. Targets are measured from it, so if the fixture moves you re-teach the work object and every target moves with it.' },
			{ id: 'part', name: 'Part, point P', short: 'Part', title: 'Target P', text: 'A fixed point on top of the part. Its numbers in {wobj} never change here; its numbers in {world} do.' },
			{ id: 'tool', name: 'Tool', title: 'Tool frame {tool}', text: 'The frame at the tool center point (TCP). Roll, pitch and yaw turn it about its X, Y and Z axes.' }
		],
		draw: draw
	});
	function draw(sc) {
		var C = sc.C, x = val(wx), y = val(wy), a = val(wt) * RAD, R = yawAxes(a);
		function deg(sl) { sl.out.textContent = val(sl) + '°'; }
		wx.out.textContent = x.toFixed(2) + ' m'; wy.out.textContent = signed(y, 2) + ' m'; [wt, tr, tp, ty].forEach(deg);
		function inW(v) { return add(mul(R.x, v[0]), add(mul(R.y, v[1]), mul(R.z, v[2]))); }
		var O = [x, y, TOP], p = add(O, inW(P));
		sc.in('world'); sc.cyl([0, 0, 0], [0, 0, 0.018], 0.095, 0.095, C.frame); sc.cyl([0, 0, 0.018], [0, 0, TOP], 0.07, 0.058, C.base);
		sc.in('wobj'); sc.box([x, y, TOP - 0.012], [0.36, 0.24, 0.024], val(wt) * RAD, C.steel);
		[[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { var f = add([x, y, 0], inW([c[0] * 0.155, c[1] * 0.095, 0])); sc.cyl(f, add(f, [0, 0, TOP - 0.024]), 0.012, 0.012, C.frame, { seg: 16 }); });
		sc.in('part'); sc.obox(add(O, inW([P[0], P[1], P[2] / 2])), [0.04, 0.04, P[2] / 2], R, C.part);
		var r = val(tr) * RAD, q = val(tp) * RAD, w = val(ty) * RAD, cr = Math.cos(r), sr = Math.sin(r), cp = Math.cos(q), sp = Math.sin(q), cy = Math.cos(w), sy = Math.sin(w);
		var T = { x: inW([cy * cp, sy * cp, -sp]), y: inW([cy * sp * sr - sy * cr, sy * sp * sr + cy * cr, cp * sr]), z: inW([cy * sp * cr + sy * sr, sy * sp * cr - cy * sr, cp * cr]) };
		var tcp = add(p, [0, 0, 0.07]), back = mul(T.z, -1);
		sc.in('tool'); sc.cyl(tcp, add(tcp, mul(back, 0.035)), 0.003, 0.013, C.orange, { seg: 20 }); sc.cyl(add(tcp, mul(back, 0.035)), add(tcp, mul(back, 0.1)), 0.015, 0.015, C.black); sc.cyl(add(tcp, mul(back, 0.1)), add(tcp, mul(back, 0.112)), 0.024, 0.024, C.steel);
		sc.in(null);
		sc.line([0, 0, TOP], O, C.orange, { w: 1.8, dash: [6, 4], ghost: true });
		sc.line(O, p, C.part, { w: 1.8, dash: [6, 4], ghost: true });
		sc.dot(p, 4, C.paper, C.text); sc.label(p, 'P', { dx: 8, dy: 4 });
		sc.axes([0, 0, TOP], null, 0.2, '{world}'); sc.axes(O, R, 0.15, '{wobj}'); sc.axes(tcp, T, 0.12, '{tool}');
		sc.callout('world', [0, 0, 0.04]); sc.callout('wobj', add(O, inW([-0.12, -0.08, -0.01]))); sc.callout('part', add(O, inW([0.1, 0.02, 0.02]))); sc.callout('tool', add(tcp, mul(back, 0.08)));
		nums.set({ 'P measured from {wobj}': '+0.08, +0.05, +0.04 m', 'P measured from {world}': signed(p[0], 2) + ', ' + signed(p[1], 2) + ', ' + signed(p[2], 2) + ' m' });
		var lock = Math.abs(Math.abs(val(tp)) - 90) < 3;
		status.set(lock ? 'Gimbal lock at pitch ' + val(tp) + '°: roll and yaw now turn the tool about the same axis, so one direction of rotation is lost. Try both sliders. Quaternions avoid this (lesson 2.3).'
			: 'Move or turn the fixture: P keeps the same numbers in {wobj}, while its numbers in {world} change.', lock);
	}
	function go(to) {
		if (stop) stop();
		var from = all.map(val);
		stop = animate(500, function (k) { all.forEach(function (sl, i) { if (to[i] !== null) set(sl, from[i] + (to[i] - from[i]) * ease(k)); }); st.redraw(); });
	}
	listen(all, function () { if (stop) stop(); st.redraw(); });
	root.replaceChildren(frame('3D frames: {world}, {wobj} and {tool}', [st.root, nums.row, status.row,
		group('Examples', [button('Fixture square to the robot', function () { go([0.45, 0, 0, 180, 0, 0]); }), button('Move and turn the fixture', function () { go([0.35, 0.22, 35, null, null, null]); }), button('Gimbal lock (pitch 90°)', function () { go([null, null, null, 0, 90, 30]); })]),
		sliders(all)]));
}

/* ---------- Safety cell (lesson 5.4): ISO 13855 distance of a light curtain ----------
   S = K x T + C as the lesson gives it: K = 2000 mm/s and C = 8 x (d - 14) mm, never below 0; if S comes out above
   500 mm, work it out again with K = 1600 mm/s, and S is then at least 500 mm. */

function safetyCell(root) {
	var sT = slider('Stopping time T', 'sc3d-t', 0.05, 0.50, 0.0001, 0.1157, ' s'), sD = slider('Curtain resolution d', 'sc3d-d', 14, 40, 1, 25, ' mm'), sH = slider('Hand', 'sc3d-app', -0.25, 0.35, 0.01, -0.15, '');
	var BASE = [0, -0.30], HAZ = 0.25, X = 0.85, HIGH = 1.1, swing = 0, stop = null;
	var nums = numbers(['K', 'T', 'C', 'S = K × T + C']), status = statusLine();
	function distance(T, d) {
		var C = Math.max(0, 8 * (d - 14)), K = 2000, S = K * T + C, why = '';
		if (S > 500) {
			K = 1600; S = Math.max(500, K * T + C);
			why = K * T + C < 500 ? 'With K = 2000 mm/s S comes out above 500 mm, and with K = 1600 mm/s below it, so S is 500 mm.' : 'With K = 2000 mm/s S comes out above 500 mm, so it is worked out with K = 1600 mm/s.';
		}
		return { S: S, C: C, K: K, why: why };
	}
	var st = new Stage({
		label: '3D robot cell with a fence on three sides and a light curtain across the open side, at the safety distance S from the robot’s reach.',
		view: { target: [0.1, 0.2, 0.34], radius: 1.1, az: 122, el: 28, cell: 0.25, mid: [0, 0.1, 0], reach: 1.9, size: 3.2, phone: 1.08 },
		presets: [['3/4', 122, 28, 1, 'View from the operator’s side'], ['Side', 90, 5, 1, 'View from the side, along the light curtain'], ['Top', 90, 89, 1.05, 'View from above: S on the floor']],
		hint: 'Drag to turn the view. Pinch, or Ctrl + scroll, to zoom.',
		parts: [
			{ id: 'curtain', name: 'Light curtain', short: 'Curtain', title: 'Light curtain', text: 'A row of infrared beams across the open side. When a hand or body breaks them, it sends a stop signal.', facts: [['Resolution d', 'How fine it is. For d of 40 mm or less, C = 8 × (d − 14) mm']] },
			{ id: 'zone', name: 'Distance S', short: 'S', title: 'Safety distance S', text: 'The least distance from the light curtain to the hazard, so that the robot has stopped before a hand can get there.', facts: [['Example 1', 'T = 0.1157 s, d = 25 mm: S = 319.4 mm'], ['Example 2', 'T = 0.300 s, d = 14 mm: S = 500 mm']] },
			{ id: 'robot', name: 'Robot’s reach', short: 'Reach', title: 'Hazard zone', text: 'The dashed red circle is how far this model’s arm can reach.' },
			{ id: 'fence', name: 'Fence', title: 'Fixed fence', text: 'Closes the sides where nobody needs to get in, so the only way to the robot is through the light curtain.' }
		],
		draw: draw
	});

	function draw(sc) {
		var C = sc.C, T = val(sT), d = val(sD), hand = val(sH), r = distance(T, d), yc = HAZ + r.S / 1000, trip = hand >= 0, hot = trip ? C.red : C.orange;
		sT.out.textContent = Number(T.toFixed(4)) + ' s'; sD.out.textContent = d + ' mm';
		sH.out.textContent = Math.abs(Math.round(hand * 100)) + ' cm ' + (trip ? 'in' : 'out');

		sc.in('zone');
		sc.sheet([[-0.65, HAZ, 0.003], [0.65, HAZ, 0.003], [0.65, yc, 0.003], [-0.65, yc, 0.003]], hot, 0.32);
		sc.in(null);
		sc.sheet(ringPts(BASE[0], BASE[1], 0.002, 0.55, 0, 356, 60), C.red, 0.1);
		sc.path(ringPts(BASE[0], BASE[1], 0.004, 0.55, 0, 360, 72), C.red, { w: 2, dash: [7, 5] });
		var xd = sc.b.eye[0] > 0 ? 0.72 : -0.72, flip = sc.b.right[1] > 0 ? 1 : -1; // the dimension line, readable from either side
		sc.line([xd, HAZ, 0.004], [xd, yc, 0.004], C.text, { w: 1.8 });
		[HAZ, yc].forEach(function (y) { sc.line([xd - 0.05, y, 0.004], [xd + 0.05, y, 0.004], C.text, { w: 1.8 }); });
		sc.decal('S = ' + Number(r.S.toFixed(1)) + ' mm', [(xd > 0 ? 1 : -1) * 0.97, (HAZ + yc) / 2, 0.006], [0, flip, 0], [-flip, 0, 0], 0.085, C.text);

		sc.in('fence');
		// The side nearest you is cut down to its feet, so it never hides the cell.
		var corners = [[X, yc], [X, -0.9], [-X, -0.9], [-X, yc]], eye = sc.b.eye, near = [eye[0] > X, eye[1] < -0.9, eye[0] < -X];
		[[X, yc, near[0]], [X, (yc - 0.9) / 2, near[0]], [X, -0.9, near[0] && near[1]], [0, -0.9, near[1]], [-X, -0.9, near[1] && near[2]], [-X, (yc - 0.9) / 2, near[2]], [-X, yc, near[2]]].forEach(function (p) {
			var top = p[2] ? 0.1 : HIGH; sc.box([p[0], p[1], top / 2], [0.04, 0.04, top], 0, C.frame);
		});
		sc.in(null);
		for (var i = 0; i < 3; i++) {
			if (near[i]) { sc.line([corners[i][0], corners[i][1], 0.1], [corners[i + 1][0], corners[i + 1][1], 0.1], C.frame, { w: 2.4 }); continue; }
			var a = corners[i], b = corners[i + 1], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.09);
			[0.1, HIGH - 0.03].forEach(function (z) { sc.line([a[0], a[1], z], [b[0], b[1], z], C.frame, { w: 2.4 }); });
			for (var k = 1; k < n; k++) { var x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; sc.line([x, y, 0.1], [x, y, HIGH - 0.03], C.line, { w: 1, alpha: 0.4 }); }
			for (var z = 0.22; z < HIGH - 0.06; z += 0.12) sc.line([a[0], a[1], z], [b[0], b[1], z], C.line, { w: 1, alpha: 0.4 });
		}
		var lamp = near[2] ? X : -X; sc.cyl([lamp, yc, HIGH], [lamp, yc, HIGH + 0.13], 0.032, 0.032, trip ? C.red : C.green, { unlit: true });

		sc.in('curtain');
		[-0.65, 0.65].forEach(function (cx) { sc.box([cx, yc, 0.55], [0.055, 0.055, HIGH], 0, '#f2b705'); });
		sc.in(null);
		var beams = Math.max(4, Math.round(14 - (d - 14) / 3));
		for (var m = 0; m < beams; m++) { var bz = 0.16 + m / (beams - 1) * 0.85; sc.line([-0.62, yc, bz], [0.62, yc, bz], hot, { w: trip ? 2.2 : 1.4, alpha: trip ? 0.95 : 0.7 }); }

		// The robot
		sc.in('robot');
		var j = (50 + swing) * RAD, c = Math.cos(j), n2 = Math.sin(j), B = [BASE[0], BASE[1], 0.2], side = [-n2, c, 0];
		function arm(rr, zz) { return [BASE[0] + c * rr, BASE[1] + n2 * rr, zz]; }
		var E = arm(0.16, 0.5), W = arm(0.42, 0.36), G = arm(0.45, 0.24);
		sc.cyl([BASE[0], BASE[1], 0], [BASE[0], BASE[1], 0.03], 0.13, 0.13, C.frame); sc.cyl([BASE[0], BASE[1], 0.03], [BASE[0], BASE[1], 0.17], 0.095, 0.08, C.base);
		[[B, 0.062, 0.055], [E, 0.05, 0.045], [W, 0.034, 0.03]].forEach(function (q) { sc.cyl(add(q[0], mul(side, -q[1])), add(q[0], mul(side, q[1])), q[2], q[2], C.joint); });
		sc.cyl(B, E, 0.045, 0.036, C.link); sc.cyl(E, W, 0.034, 0.026, C.link); sc.cyl(W, G, 0.02, 0.02, C.steel); sc.box(G, [0.07, 0.03, 0.03], j, C.black);
		sc.in(null);

		// The person: the hand is `hand` metres past the beams
		var px = 0.12, hy = yc - hand, by = hy + 0.36, cloth = C.dark ? '#5b87b8' : '#3f6fa3', legs = C.dark ? '#56606b' : '#3c4650';
		[-0.055, 0.055].forEach(function (o) { sc.capsule([px + o, by, 0.05], [px + o, by, 0.5], 0.045, legs); });
		sc.capsule([px, by, 0.58], [px, by, 0.84], 0.095, cloth); sc.cyl([px, by, 0.9], [px, by, 0.98], 0.035, 0.035, C.skin); sc.ball([px, by, 1.05], 0.08, C.skin);
		var sh = [px - 0.11, by, 0.86], el = lerp(sh, [px - 0.04, hy + 0.07, 0.74], 0.5);
		sc.capsule(sh, add(el, [0, 0, -0.03]), 0.032, cloth); sc.capsule(add(el, [0, 0, -0.03]), [px - 0.04, hy + 0.07, 0.74], 0.028, cloth); sc.ball([px - 0.04, hy + 0.035, 0.74], 0.036, C.skin);
		sc.capsule([px + 0.12, by, 0.86], [px + 0.14, by + 0.02, 0.58], 0.03, cloth);

		sc.callout('curtain', [near[2] ? -0.65 : 0.65, yc, 0.95]); sc.callout('zone', [-0.3, (HAZ + yc) / 2, 0.004]); sc.callout('robot', E); sc.callout('fence', [near[2] ? X : -X, -0.3, 0.8]);
		nums.set({ K: r.K + ' mm/s', T: Number(T.toFixed(4)) + ' s', C: r.C + ' mm', 'S = K × T + C': Number(r.S.toFixed(1)) + ' mm' });
		status.set(trip ? 'Protective stop: the hand broke a beam, so the robot stops before the hand can reach it.'
			: 'The light curtain stands ' + Number(r.S.toFixed(1)) + ' mm from the robot’s reach. ' + (r.why || 'S is below 500 mm, so K = 2000 mm/s holds.'), trip);
	}
	function halt() { if (stop) { stop(); stop = null; } }
	function example(T, d) { return function () { halt(); swing = 0; set(sT, T); set(sD, d); set(sH, -0.15); st.redraw(); }; }
	function reachIn() { // the arm sweeps, the hand breaks a beam, and the arm brakes for T seconds
		halt();
		if (val(sH) >= 0) { stop = animate(500, function (k) { set(sH, 0.12 - 0.27 * ease(k)); st.redraw(); }, function () { stop = null; }); return; }
		var total = 2200, tripAt = null, T = val(sT), last = 0, speed = 55;
		stop = animate(total, function (k) {
			var t = k * total / 1000, dt = t - last; last = t;
			set(sH, CALM ? 0.12 : -0.15 + 0.27 * ease(clamp((t - 0.5) / 1.1, 0, 1)));
			if (tripAt === null && val(sH) >= 0) tripAt = t;
			var go = tripAt === null ? 1 : Math.max(0, 1 - (t - tripAt) / T);
			swing = clamp(swing + speed * go * dt, -60, 90);
			st.redraw();
		}, function () { stop = null; });
		swing = CALM ? swing : -30;
	}
	listen([sT, sD, sH], function () { halt(); st.redraw(); });
	root.replaceChildren(frame('3D robot cell: how far away must the light curtain be?', [st.root, nums.row, status.row,
		group('Examples', [button('Worked example 1 (319.4 mm)', example(0.1157, 25)), button('Worked example 2 (500 mm)', example(0.3, 14)), button('Reach in / step back', reachIn)]),
		sliders([sT, sD, sH])]));
}

/* ---------- Pallet builder (lesson 2.9) ----------
   Plan: a grid of slots, numbered the way the lesson's worked example does it. For the Euro-pallet with 2 columns and
   3 rows: X = 200 + C x 400, Y = 200 + R x 400, Z = 144 + (L + 1) x h, all in mm, and at most 1,500 kg.
   Patterns: five boxes to a layer, either the same in every layer (columnar aligned) or every second layer turned by
   180 degrees (interlocked), with a mark on every upper corner that has a corner right below it. */

function palletBuilder(root) {
	var PALLET = {
		epal: { x: 0.8, y: 1.2, z: 0.144, limit: 1500, name: 'EPAL Euro-pallet', size: '800 × 1,200 × 144 mm' },
		gma: { x: 1.219, y: 1.016, z: 0.152, limit: 0, name: '48×40 (GMA) pallet', size: '1,219 × 1,016 × 152 mm' }
	};
	var kind = 'epal', planned = 'epal', mode = 0, turned = false, n = 10, fly = null, stop = null, note = '';
	var sC = slider('Columns (C)', 'pal3d-c', 1, 4, 1, 2, ''), sR = slider('Rows (R)', 'pal3d-r', 1, 5, 1, 3, ''), sL = slider('Layers (L)', 'pal3d-l', 1, 6, 1, 4, '');
	var sH = slider('Item height h', 'pal3d-h', 100, 400, 10, 250, ' mm'), sW = slider('Item weight', 'pal3d-w', 5, 100, 5, 60, ' kg'), sN = slider('Box number', 'pal3d-n', 1, 24, 1, 10, '');
	var nums = numbers(['Slot (C, R, L)', 'X', 'Y', 'Z', 'Boxes', 'Total weight']), status = statusLine();
	function commas(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ','); }
	function mm(v) { return commas(v * 1000) + ' mm'; }
	function total() { return mode ? 20 : val(sC) * val(sR) * val(sL); }
	function slot(i) { // the i-th box (from 0): rows first, then columns, then layers
		var c = val(sC), r = val(sR), P = PALLET[kind], hgt = val(sH) / 1000, L = Math.floor(i / (c * r)), k = i % (c * r), R = k % r, C = Math.floor(k / r);
		return { C: C, R: R, L: L, x: (C + 0.5) * P.x / c, y: (R + 0.5) * P.y / r, top: P.z + (L + 1) * hgt, w: P.x / c, d: P.y / r, h: hgt };
	}
	/* Five boxes of 610 x 406 mm to a layer: three with their short side along X, two with their long side. */
	function layer(L) {
		var P = PALLET.gma, S = P.x / 3, B = P.x / 2, off = (P.y - S - B) / 2, out = [];
		for (var i = 0; i < 3; i++) out.push({ x: (i + 0.5) * S, y: off + B / 2, w: S, d: B });
		for (i = 0; i < 2; i++) out.push({ x: (i + 0.5) * B, y: off + B + S / 2, w: B, d: S });
		if (turned && L % 2) out.forEach(function (b) { b.x = P.x - b.x; b.y = P.y - b.y; });
		return out;
	}
	function corners(b) { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) { return [b.x + q[0] * b.w / 2, b.y + q[1] * b.d / 2]; }); }
	function lined() { // of the 20 box corners in an upper layer, how many stand right on a corner of the layer below
		var below = layer(0).reduce(function (a, b) { return a.concat(corners(b)); }, []), on = [];
		layer(1).forEach(function (b) { corners(b).forEach(function (q) { on.push([q, below.some(function (e) { return Math.hypot(e[0] - q[0], e[1] - q[1]) < 0.004; })]); }); });
		return on;
	}

	var st = new Stage({
		label: '3D pallet with boxes stacked on it, the slot of the current box and the path the gripper takes to it.',
		view: { target: [0.4, 0.6, 0.5], radius: 1.05, az: 32, el: 24, cell: 0.2, mid: [0.4, 0.6, 0], reach: 1.7, size: 3, phone: 1.05 },
		presets: [['3/4', 32, 24, 1, 'View from one corner'], ['Side', 90, 5, 1, 'View from the side: the layers'], ['Top', 0, 89, 1.05, 'View from above: columns and rows']],
		hint: 'Drag to turn the view. Pinch, or Ctrl + scroll, to zoom.',
		parts: [
			{ id: 'frame', name: 'Pallet frame', short: 'Frame', title: 'The pallet’s own frame', text: 'Slots are measured from this corner of the pallet. If the pallet shifts, you move the frame, and the whole job moves with it.' },
			{ id: 'box', name: 'Current box', short: 'Box', title: 'The box being placed', text: 'The arm moves to an approach position above the slot, lowers the box, releases it, and moves straight up to an exit position.' },
			{ id: 'tool', name: 'Vacuum gripper', short: 'Gripper', title: 'Vacuum gripper', text: 'Uses suction to carry items from one place to another.' },
			{ id: 'pallet', name: 'Pallet', title: 'The pallet', text: 'Its size sets the working grid. The Euro-pallet in this lesson measures 800 × 1,200 × 144 mm and carries a safe working load of 1,500 kg; the North American 48×40 pallet measures 1,219 × 1,016 × 152 mm.' }
		],
		draw: draw
	});

	function pallet(sc, P) {
		var C = sc.C, t = 0.022, euro = P === PALLET.epal, boards = euro ? 5 : 7;
		sc.in('pallet');
		for (var i = 0; i < boards; i++) sc.box([P.x * (0.06 + 0.88 * i / (boards - 1)), P.y / 2, P.z - t / 2], [P.x / (boards + 1.4), P.y, t], 0, C.wood); // top boards run along Y on both
		[0.07, 0.5, 0.93].forEach(function (u) {
			if (euro) { // three runners along Y, on blocks
				sc.box([P.x * u, P.y / 2, t / 2], [0.1, P.y, t], 0, C.wood);
				[0.07, 0.5, 0.93].forEach(function (w) { sc.box([P.x * u, P.y * w, P.z / 2], [0.1, 0.1, P.z - 2 * t], 0, C.wood); });
			} else { // three stringers along X (48 in), with boards below
				sc.box([P.x / 2, P.y * u, P.z / 2], [P.x, 0.04, P.z - 2 * t], 0, C.wood);
				sc.box([P.x * u, P.y / 2, t / 2], [0.1, P.y, t], 0, C.wood);
			}
		});
		sc.in(null);
	}
	function carton(sc, b, z0, hgt, color) { sc.box([b.x, b.y, z0 + hgt / 2], [b.w - 0.008, b.d - 0.008, hgt - 0.003], 0, color, { bevel: 0.006, gloss: 0.12 }); }
	function shade(C, L) { return L % 2 ? (C.dark ? '#b57c44' : '#bb7f44') : C.card; }

	function draw(sc) {
		var C = sc.C, P = PALLET[kind], all = total(), i;
		[sC, sR, sL].forEach(function (x) { x.out.textContent = val(x); });
		sH.out.textContent = val(sH) + ' mm'; sW.out.textContent = val(sW) + ' kg'; sN.out.textContent = val(sN) + ' of ' + all;
		pallet(sc, P);
		if (mode) { drawPattern(sc, C, P); return; }

		var here = slot(n - 1), lift = fly === null ? 0 : fly;
		for (i = 0; i < n - 1; i++) { var b = slot(i); carton(sc, b, b.top - b.h, b.h, shade(C, b.L)); }
		sc.in('box'); carton(sc, here, here.top - here.h + lift, here.h, C.part);
		sc.in('tool');
		var z = here.top + lift, wide = Math.min(here.w, here.d) * 0.6;
		sc.box([here.x, here.y, z + 0.025], [wide, wide, 0.05], 0, C.black); sc.cyl([here.x, here.y, z + 0.05], [here.x, here.y, z + 0.16], 0.03, 0.03, C.steel);
		sc.in(null);
		if (n < all) { var nx = slot(n), z1 = nx.top - nx.h + 0.004; sc.path([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(function (q) { return [nx.x + q[0] * nx.w * 0.46, nx.y + q[1] * nx.d * 0.46, z1]; }), C.orange, { w: 1.8, dash: [6, 4] }); }
		// The slot's distances from the corner of the pallet, on its top deck
		var c0 = [0, 0, P.z], dz = P.z + 0.004;
		sc.line([here.x, 0, dz], [here.x, here.y, dz], C.y, { w: 1.6, dash: [5, 4], ghost: true }); sc.line([0, here.y, dz], [here.x, here.y, dz], C.x, { w: 1.6, dash: [5, 4], ghost: true });
		sc.axes(c0, null, 0.24, '{pallet}');
		sc.callout('frame', c0); sc.callout('box', [here.x, here.y, here.top + lift - here.h * 0.4]); sc.callout('tool', [here.x, here.y, z + 0.11]); sc.callout('pallet', [P.x, P.y * 0.5, P.z * 0.5]);

		var kg = all * val(sW), over = P.limit && kg > P.limit;
		nums.set({ 'Slot (C, R, L)': here.C + ', ' + here.R + ', ' + here.L, X: mm(here.x), Y: mm(here.y), Z: mm(here.top), Boxes: String(all), 'Total weight': commas(kg) + ' kg' });
		var load = all + ' × ' + val(sW) + ' = ' + commas(kg) + ' kg';
		status.set((note ? note + ' ' : '') + (over ? (note ? 'But ' : '') + load + ' is over the Euro-pallet’s safe working load of 1,500 kg. ' + (val(sL) > 1 ? 'Take off a layer, or use lighter items.' : 'Use lighter items, or fewer of them.')
			: P.limit ? load + ', ' + (kg === P.limit ? 'exactly' : 'under') + ' the Euro-pallet’s safe working load of 1,500 kg.'
				: 'This lesson gives no load limit for the 48×40 pallet. Look it up before you plan a real stack.'), over);
	}
	function drawPattern(sc, C, P) {
		var hgt = 0.2, on = lined(), good = on.filter(function (q) { return q[1]; }).length;
		for (var L = 0; L < 4; L++) layer(L).forEach(function (b) { carton(sc, b, P.z + L * hgt, hgt, shade(C, L)); });
		[1, 2, 3].forEach(function (L) { on.forEach(function (q) { var x = q[0][0], y = q[0][1]; if (x < 0.01 || y < 0.03 || x > P.x - 0.01 || y > P.y - 0.03) sc.dot([x, y, P.z + L * hgt], 4, q[1] ? C.green : C.red, C.paper); }); });
		sc.callout('pallet', [P.x, P.y * 0.5, P.z * 0.5]);
		status.set(turned ? 'Interlocked: every second layer is turned by 180°. Only ' + good + ' of the 20 corners in a layer stand right on a corner below (green). The load is more stable, but the boxes withstand less weight from above.'
			: 'Columnar aligned: all 20 corners of every layer stand right on a corner below (green), where a box is strongest. That gives the greatest compression strength, but a less stable load.');
	}

	function halt() { if (stop) { stop(); stop = null; } fly = null; }
	function look() { // the camera follows the size of the stack
		var P = PALLET[kind], top = P.z + (mode ? 0.8 : val(sL) * val(sH) / 1000 + 0.2);
		st.frameOn([P.x / 2, P.y / 2, top / 2], Math.max(0.8, Math.hypot(P.x / 2, P.y / 2, top / 2) * 1.08));
	}
	function go(to) { halt(); note = ''; n = clamp(to, 1, total()); sN.input.max = total(); set(sN, n); look(); }
	function run() { // place the rest of the boxes, one after the other
		halt(); note = '';
		if (n >= total()) go(1);
		if (CALM) { go(total()); note = 'Done: ' + total() + ' boxes.'; st.redraw(); return; }
		(function next() {
			stop = animate(Math.max(160, 620 - n * 22), function (k) { fly = 0.42 * (1 - ease(k)); st.redraw(); }, function () {
				fly = null;
				if (n < total()) { n++; set(sN, n); next(); } else { stop = null; note = 'Done: ' + total() + ' boxes, each one from the same few numbers.'; st.redraw(); }
			});
		})();
	}
	function plan(k, c, r, l, hgt, kg, upTo) { return function () { kind = k; markPallet(k); set(sC, c); set(sR, r); set(sL, l); set(sH, hgt); set(sW, kg); go(upTo || c * r * l); }; }
	var pick = choice('Pallet', [['epal', 'Euro-pallet'], ['gma', '48×40 (GMA)']], 'epal', function (k) { kind = k; go(Math.min(n, total())); });
	function markPallet(k) { Array.prototype.forEach.call(pick.children, function (b) { b.setAttribute('aria-pressed', b.dataset.v === k ? 'true' : 'false'); }); }
	listen([sC, sR, sL, sH, sW], function () { go(Math.min(n, total())); });
	listen([sN], function () { go(val(sN)); });

	root.replaceChildren(frame('3D pallet builder', [st.root, nums.row, status.row, tabs('Pallet builder', [
		['Plan the slots', [pick, group('Program', [button('Run the program', run), button('‹ Box', function () { go(n - 1); }, '‹ Box: previous box'), button('Box ›', function () { go(n + 1); }, 'Box ›: next box')]), sliders([sN, sC, sR, sL, sH, sW]),
			group('Examples', [button('Reset to the worked example', plan('epal', 2, 3, 4, 250, 60, 1)), button('Add a fifth layer', plan('epal', 2, 3, 5, 250, 60))])]],
		['Compare patterns', [choice('Pattern', [['column', 'Columnar aligned'], ['turn', 'Interlocked']], 'column', function (v) { turned = v === 'turn'; st.redraw(); }),
			h('p', { 'class': 'widget-note', text: 'Five boxes to a layer on a 48×40 pallet. This layer is our own example.' })]]
	], function (i) { if (i === mode) return; halt(); note = ''; if (i) planned = kind; mode = i; nums.row.hidden = !!i; kind = i ? 'gma' : planned; st.setParts(i ? PARTS.slice(3) : PARTS); go(Math.min(n, total())); })]));
	var PARTS = st.parts;
	look();
}

/* ---------- Arduino Uno R3 (lesson 6.1) ----------
   Laid out from the lesson's photo of a real board: USB on the left, digital pins along the top edge, 0 on the right. */

function arduinoUno(root) {
	var mode = 'idle', tick = 0, timer = null, status = statusLine();
	var SAY = {
		idle: 'Click a part, or its name, to see what it does. Then turn the board over with “Bottom”.',
		blink: 'Blink: the sketch switches pin 13 between HIGH and LOW, over and over.',
		serial: 'Serial: the ATmega16U2 passes data between the USB cable and pins 0 (RX) and 1 (TX).',
		pwm: 'PWM: pin 9 switches on and off very fast. Here the “on” share grows and shrinks, slowed down so you can see it.'
	};
	var st = new Stage({
		label: '3D model of an Arduino Uno R3 board.',
		view: { target: [0, 0, 0.1], radius: 4.0, az: 28, el: 38, minEl: -80, cell: 1, floor: -0.5, mid: [0, 0, 0], reach: 5.4, size: 9 },
		presets: [['3/4', 28, 38, 1, 'View from one corner'], ['Top', 0, 88, 0.92, 'View from above'], ['Front', 0, 10, 0.95, 'View along the power and analog pins'], ['Bottom', 0, -72, 0.95, 'View from below']],
		hint: 'Drag to turn the board. Pinch, or Ctrl + scroll, to zoom.',
		parts: [
			{ id: 'mcu', name: 'ATmega328P', title: 'ATmega328P microcontroller', text: 'The chip that runs your sketch: setup() once after each power-up or reset, then loop() over and over.', facts: [['Memory', '32 KB flash (0.5 KB for the bootloader), 2 KB SRAM, 1 KB EEPROM'], ['One I/O pin', '20 mA listed, 40 mA absolute maximum'], ['All I/O pins', '200 mA in total at most']] },
			{ id: 'usbchip', name: 'USB chip', title: 'ATmega16U2 USB bridge', text: 'Turns USB data from your computer into serial data on pins 0 (RX) and 1 (TX), so you can upload sketches and use the Serial Monitor.' },
			{ id: 'reg', name: '5 V regulator', short: 'Regulator', title: '5 V regulator', text: 'A linear regulator. It steps 7–12 V from the barrel jack or the VIN pin down to 5 V for the board.', facts: [['Not for motors', 'Motors need their own battery and a driver']] },
			{ id: 'jack', name: 'Barrel jack', short: 'Jack', title: 'Barrel jack', text: 'Power input for a 7–12 V battery or adapter.', facts: [['Plug', '2.1 mm, center-positive']] },
			{ id: 'usb', name: 'USB-B port', short: 'USB port', title: 'USB-B port', text: 'The cable to your computer: uploads, the Serial Monitor, and power for the board.' },
			{ id: 'digital', name: 'Digital pins 0–13', short: 'Digital 0–13', title: 'Digital pins 0 to 13', text: 'Each one reads or writes HIGH (5 V) or LOW (0 V).', facts: [['PWM (~)', 'Pins 3, 5, 6, 9, 10 and 11'], ['Serial', 'Pins 0 (RX) and 1 (TX), shared with USB']] },
			{ id: 'analog', name: 'Analog pins A0–A5', short: 'A0–A5', title: 'Analog pins A0 to A5', text: 'analogRead() turns 0 to 5 V into a whole number from 0 to 1023.', facts: [['One step', 'About 4.9 mV']] },
			{ id: 'reset', name: 'Reset button', short: 'Reset', title: 'Reset button', text: 'Grounds the reset line, which restarts the chip and runs the bootloader.' }
		],
		draw: draw
	});
	var X = [1, 0, 0], Y = [0, 1, 0], OUT = [[-3.43, -2.67], [3.15, -2.67], [3.43, -2.35], [3.43, 1.85], [3.15, 2.15], [3.15, 2.67], [-3.43, 2.67]];
	var D0 = 2.786, PITCH = 0.254;
	// Pin positions along the long edges: digital 0 to 7, then 8 to 13, GND, AREF and two more; power 8; analog 6.
	var LOW = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return D0 - i * PITCH; }), HIGH = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return D0 - 8.6 * PITCH - i * PITCH; });
	var POWER = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return -0.75 + i * PITCH; }), ANALOG = [0, 1, 2, 3, 4, 5].map(function (i) { return 1.516 + i * PITCH; });

	function draw(sc) {
		var C = sc.C, pcb = C.dark ? '#0b7c80' : '#00878a', ink = '#eef6f6', black = C.dark ? '#3a4149' : '#23282e', silver = '#c5ccd4', gold = '#d9a441', T = 0.081;
		var lit = { l: mode === 'blink' ? tick % 2 === 0 : mode === 'pwm' ? tick % 20 < 10 : false, tx: mode === 'serial' && tick % 3 === 0, rx: mode === 'serial' && tick % 3 === 1 };
		var duty = mode === 'pwm' ? 0.5 - 0.5 * Math.cos(tick / 20 * 2 * Math.PI) : 0;
		function word(t, x, y, hgt, col, dirR, dirU, z) { sc.decal(t, [x, y, z || T + 0.004], dirR || X, dirU || Y, hgt, col || ink); }
		sc.extrude(OUT, -0.08, 0.08, pcb, { gloss: 0.5 });
		[[-2.0, -2.35], [-1.87, 2.47], [3.21, 0.95], [3.21, -1.85]].forEach(function (p) { sc.cyl([p[0], p[1], -0.085], [p[0], p[1], 0.085], 0.19, 0.19, gold, { seg: 28 }); sc.cyl([p[0], p[1], -0.088], [p[0], p[1], 0.088], 0.14, 0.14, C.dark ? '#14181c' : '#59636f', { seg: 28, unlit: true }); });

		sc.in('usb'); sc.box([-2.88, 1.05, 0.62], [1.6, 1.2, 1.08], 0, silver, { gloss: 0.9 }); sc.box([-3.69, 1.05, 0.62], [0.02, 0.86, 0.78], 0, '#15181c', { gloss: 0 }); sc.box([-3.7, 1.05, 0.66], [0.03, 0.56, 0.3], 0, '#e9edf1', { gloss: 0 });
		sc.in('jack'); sc.box([-2.75, -2.02, 0.6], [1.3, 0.9, 1.06], 0, black); sc.cyl([-3.38, -2.02, 0.64], [-3.72, -2.02, 0.64], 0.42, 0.42, black); sc.cyl([-3.7, -2.02, 0.64], [-3.735, -2.02, 0.64], 0.31, 0.31, '#0c0e10', { gloss: 0 }); sc.cyl([-3.6, -2.02, 0.64], [-3.76, -2.02, 0.64], 0.08, 0.08, silver, { gloss: 1 });

		function header(xs, y, id, hot) {
			sc.in(id);
			sc.box([(xs[0] + xs[xs.length - 1]) / 2, y, 0.5], [Math.abs(xs[0] - xs[xs.length - 1]) + PITCH, 0.27, 0.84], 0, black, { bevel: 0.015 });
			sc.in(null);
			xs.forEach(function (x, i) { var h2 = hot && hot[i]; sc.box([x, y, 0.921], [0.12, 0.12, 0.004], 0, h2 ? h2 : '#050607', { unlit: !!h2, gloss: 0, bevel: 0 }); sc.cyl([x, y, -0.08], [x, y, -0.17], 0.075, 0.03, silver, { seg: 12, gloss: 0.9 }); });
		}
		var glow = '#ffc93c', h1 = {}, h2 = {};
		if (lit.tx) h1[1] = glow; if (lit.rx) h1[0] = glow;
		if (mode === 'blink' && lit.l) h2[5] = glow;
		if (duty > 0.05) h2[1] = 'rgb(' + [255 * duty, 201 * duty, 60 * duty].map(Math.round).join(',') + ')';
		header(LOW, 2.42, 'digital', h1); header(HIGH, 2.42, 'digital', h2); header(POWER, -2.42, null); header(ANALOG, -2.42, 'analog');

		sc.in('mcu');
		sc.box([0.67, -1.13, 0.17], [3.7, 0.8, 0.18], 0, '#31373e', { gloss: 0.2 }); sc.box([0.67, -1.13, 0.42], [3.55, 0.66, 0.3], 0, black); sc.cyl([2.4, -1.13, 0.56], [2.4, -1.13, 0.574], 0.12, 0.12, '#0b0d0f', { gloss: 0 }); // the notch: pin 1 is at this end
		for (var i = 0; i < 14; i++) [-1, 1].forEach(function (sg) { var px = 0.67 + (i - 6.5) * PITCH; sc.box([px, -1.13 + sg * 0.365, 0.36], [0.075, 0.04, 0.2], 0, silver, { gloss: 1, bevel: 0 }); sc.cyl([px, -1.13 + sg * PITCH * 1.5, -0.08], [px, -1.13 + sg * PITCH * 1.5, -0.13], 0.07, 0.03, silver, { seg: 10, gloss: 0.9 }); });
		sc.in('usbchip'); sc.box([-1.78, 0.95, 0.14], [0.6, 0.6, 0.12], 0, black);
		sc.in('reg'); sc.box([-2.85, -0.5, 0.19], [0.5, 0.62, 0.22], 0, black); sc.box([-3.18, -0.5, 0.11], [0.18, 0.5, 0.06], 0, silver, { gloss: 1 }); [-0.2, 0, 0.2].forEach(function (o) { sc.box([-2.5, -0.5 + o, 0.1], [0.22, 0.09, 0.05], 0, silver, { gloss: 1 }); });
		sc.in(null);
		[-1.55, -2.13].forEach(function (x) { sc.cyl([x, -1.25, 0.08], [x, -1.25, 0.6], 0.26, 0.26, '#aeb7c1', { gloss: 0.9 }); });
		sc.box([-1.8, 0.12, 0.2], [1.0, 0.42, 0.24], 0, silver, { gloss: 1, bevel: 0.08 });
		sc.in('reset'); sc.box([-2.75, 2.28, 0.2], [0.58, 0.58, 0.24], 0, silver, { gloss: 0.8 }); sc.cyl([-2.75, 2.28, 0.32], [-2.75, 2.28, 0.44], 0.16, 0.16, '#d9402f');
		sc.in(null);
		sc.box([2.75, 0, 0.13], [0.5, 0.76, 0.1], 0, black);
		for (var c = 0; c < 6; c++) { var a = c % 2 ? 0.127 : -0.127, b = (Math.floor(c / 2) - 1) * PITCH; sc.box([2.75 + a, b, 0.36], [0.06, 0.06, 0.46], 0, gold, { gloss: 1 }); sc.cyl([-1.82 + a, 1.66 + b * 0.9, 0.079], [-1.82 + a, 1.66 + b * 0.9, 0.09], 0.07, 0.07, silver, { seg: 14, gloss: 0.9 }); }
		function led(x, y, isOn, col) { sc.box([x, y, 0.12], [0.16, 0.1, 0.08], 0, isOn ? col : C.dark ? '#6b6250' : '#e8dfc8', { unlit: isOn }); }
		led(2.3, 0.95, true, '#37d067'); led(-0.95, 1.62, lit.l, glow); led(-0.95, 1.17, lit.tx, glow); led(-0.95, 0.93, lit.rx, glow);

		if (sc.b.eye[2] > 0) {
			word('UNO R3', 0.75, 1.2, 0.42); word('ON', 2.62, 0.95, 0.13); word('L', -0.72, 1.62, 0.13); word('TX', -0.68, 1.17, 0.13); word('RX', -0.68, 0.93, 0.13);
			LOW.forEach(function (x, n) { word(({ 3: '~', 5: '~', 6: '~' }[n] || '') + n, x, 2.13, 0.125, ink, Y, [-1, 0, 0]); });
			HIGH.slice(0, 6).forEach(function (x, n) { word(({ 1: '~', 2: '~', 3: '~' }[n] || '') + (n + 8), x, 2.13, 0.125, ink, Y, [-1, 0, 0]); });
			word('DIGITAL (PWM ~)', 1.35, 1.82, 0.14); word('POWER', 0.15, -2.02, 0.14); word('ANALOG IN', 2.15, -2.02, 0.14);
			ANALOG.forEach(function (x, n) { word('A' + n, x, -2.2, 0.11, ink); });
			word('16 MHz', -1.8, 0.12, 0.17, '#4b545e', X, Y, 0.325);
		}
		sc.callout('mcu', [1.6, -1.13, 0.57]); sc.callout('usbchip', [-1.78, 0.95, 0.2]); sc.callout('reg', [-2.85, -0.5, 0.3]); sc.callout('jack', [-2.9, -2.02, 1.1]);
		sc.callout('usb', [-3.0, 1.05, 1.16]); sc.callout('digital', [1.9, 2.42, 0.92]); sc.callout('analog', [2.15, -2.42, 0.92]); sc.callout('reset', [-2.75, 2.28, 0.44]);
	}
	function setMode(m) {
		mode = m; tick = 0; clearInterval(timer); timer = null;
		if (m !== 'idle' && !CALM) timer = setInterval(function () { tick++; st.redraw(); }, { blink: 600, serial: 140, pwm: 110 }[m]);
		status.set(SAY[m]); st.redraw();
	}
	root.replaceChildren(frame('3D Arduino Uno R3', [choice('What the board is doing', [['idle', 'Power on'], ['blink', 'Blink pin 13'], ['serial', 'Serial data'], ['pwm', 'PWM on pin 9']], 'idle', setMode), st.root, status.row]));
	status.set(SAY.idle);
}

/* ---------- Pinhole camera (lesson 7.6): a 3D point becomes a pixel ---------- */

function pinhole(root) {
	var sX = slider('X (right)', 'pp-x', -0.25, 0.25, 0.01, 0.10, ' m'), sY = slider('Y (down)', 'pp-y', -0.20, 0.20, 0.01, 0.05, ' m'), sZ = slider('Z (distance)', 'pp-z', 0.40, 2.50, 0.05, 1.00, ' m'), sF = slider('Focal length fx = fy', 'pp-f', 400, 1200, 50, 800, ' px');
	var all = [sX, sY, sZ, sF], Z0 = 0.35, stop = null, nums = numbers(['x′ = X / Z', 'y′ = Y / Z', 'u = fx · x′ + cx', 'v = fy · y′ + cy', 'Field of view']), status = statusLine();
	var O = [0, 0, Z0], HALF = 0.03; // the target is a 6 cm cube
	var st = new Stage({
		label: '3D view of a camera, its image plane and a point in front of it, with the ray that joins them.',
		view: { target: [0, 0.56, 0.27], radius: 0.6, az: 48, el: 22, minEl: 0, cell: 0.2, mid: [0, 0.9, 0], reach: 1.7, size: 2.6, phone: 1.14 },
		presets: [['3/4', 48, 22, 1, 'View from one corner'], ['Side', 90, 4, 1, 'View from the side: distance Z along the axis'], ['Top', 90, 89, 1.05, 'View from above'], ['Through the lens', 0, 0, 0.9, 'Look along the optical axis, from behind the camera']],
		hint: 'Drag to turn the view. Pinch, or Ctrl + scroll, to zoom. The small picture is what the camera sees.',
		keepTop: function (stage) { return stage.small ? 104 : 142; },
		parts: [
			{ id: 'camera', name: 'Camera', title: 'Camera frame', text: 'X points right, Y points down and Z points into the scene, as in ROS. The origin is the camera’s optical center.' },
			{ id: 'plane', name: 'Image plane', title: 'Image plane', text: 'Where the picture forms: 640 pixels across (u) and 480 down (v). This model draws it in front of the camera, one focal length away.', facts: [['Center', '(cx, cy) = (320, 240), where the optical axis crosses it']] },
			{ id: 'point', name: 'Point P', title: 'Point P = [X, Y, Z]', text: 'Move it away (a larger Z) and its pixel moves towards the center, because X and Y are divided by Z.' },
			{ id: 'ray', name: 'Ray', title: 'Projection ray', text: 'A straight line from P to the optical center. It crosses the image plane at the pixel (u, v). Every point on this line lands on the same pixel.' }
		],
		draw: draw, overlay: finder
	});
	function pix(p, f) { return [f * p[0] / p[2] + 320, f * p[1] / p[2] + 240]; }
	function world(p) { return [p[0], p[2], Z0 - p[1]]; } // camera axes to the scene's axes

	function draw(sc) {
		var C = sc.C, X = val(sX), Y = val(sY), Z = val(sZ), f = val(sF), uv = pix([X, Y, Z], f), seen = uv[0] >= 0 && uv[0] <= 640 && uv[1] >= 0 && uv[1] <= 480;
		[sX, sY, sZ].forEach(function (sl) { sl.out.textContent = val(sl).toFixed(2) + ' m'; }); sF.out.textContent = f + ' px';
		var ds = 0.35 * f / 800, w = ds * 320 / f, hh = ds * 240 / f, P = world([X, Y, Z]), black = C.black, on = st.selected || st.hovered;

		// Looking along the axis from behind, the camera itself would be in the way, so it turns to glass.
		var behind = sc.b.fwd[1] > 0.96, body = { bevel: 0.012 }, tube = {};
		if (behind) body.alpha = tube.alpha = 0.14;
		sc.in('camera');
		sc.cyl([0, -0.1, 0], [0, -0.1, 0.014], 0.085, 0.085, C.frame); sc.cyl([0, -0.1, 0.014], [0, -0.1, Z0 - 0.05], 0.014, 0.014, C.steel, { gloss: 0.8 });
		sc.box([0, -0.11, Z0], [0.13, 0.13, 0.11], 0, black, body);
		sc.cyl([0, -0.05, Z0], [0, -0.012, Z0], 0.044, 0.044, C.frame, tube); if (!behind) sc.cyl([0, -0.014, Z0], [0, -0.004, Z0], 0.036, 0.036, C.part, { gloss: 1 });
		sc.in(null);
		var corner = [[-w, ds, Z0 + hh], [w, ds, Z0 + hh], [w, ds, Z0 - hh], [-w, ds, Z0 - hh]], pl = on === 'plane' ? C.orange : C.purple;
		corner.forEach(function (c) { sc.line(O, c, pl, { w: 1.2, alpha: 0.6 }); });
		sc.in('plane'); sc.sheet(corner, C.purple, on === 'plane' ? 0.26 : 0.13); sc.in(null);
		sc.path(corner.concat([corner[0]]), pl, { w: 2 });
		sc.line([-w, ds, Z0], [w, ds, Z0], pl, { w: 1, dash: [4, 4] }); sc.line([0, ds, Z0 + hh], [0, ds, Z0 - hh], pl, { w: 1, dash: [4, 4] });
		sc.line(O, [0, 2.6, Z0], C.z, { w: 1.4, dash: [7, 6], alpha: 0.75 });
		var ray = on === 'ray' ? C.orange : C.gold, far = add(P, mul(norm(sub(P, O)), 0.3));
		sc.line(O, P, ray, { w: on === 'ray' ? 4 : 2.6 }); sc.line(P, far, ray, { w: 1.4, dash: [4, 4], alpha: 0.7 });
		var hit = [ds * X / Z, ds, Z0 - ds * Y / Z];
		sc.dot(hit, 5, seen ? C.orange : C.red, '#ffffff'); sc.label(hit, '(' + Math.round(uv[0]) + ', ' + Math.round(uv[1]) + ')', { color: seen ? C.gold : C.red, dx: 10, dy: 18 });
		sc.label(corner[0], '(0, 0)', { color: C.muted, dx: -18, dy: -8, size: 11 });

		sc.cyl([P[0], P[1], 0], [P[0], P[1], 0.012], 0.05, 0.05, C.frame); sc.cyl([P[0], P[1], 0.012], [P[0], P[1], Math.max(0.013, P[2] - HALF)], 0.007, 0.007, C.steel, { seg: 16 });
		sc.in('point'); sc.box(P, [HALF * 2, HALF * 2, HALF * 2], 0, C.orange, { alpha: 0.55 }); sc.in(null); sc.dot(P, 4.5, C.paper, C.text);
		sc.axes(O, { x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }, 0.2, '{camera}');
		sc.callout('camera', [0, -0.12, Z0 + 0.05]); sc.callout('plane', [w * 0.6, ds, Z0 + hh * 0.7]); sc.callout('point', P); sc.callout('ray', lerp(O, P, 0.72));

		nums.set({ 'x′ = X / Z': (X / Z).toFixed(3), 'y′ = Y / Z': (Y / Z).toFixed(3), 'u = fx · x′ + cx': uv[0].toFixed(1) + ' px', 'v = fy · y′ + cy': uv[1].toFixed(1) + ' px',
			'Field of view': (2 * Math.atan(320 / f) / RAD).toFixed(1) + '° × ' + (2 * Math.atan(240 / f) / RAD).toFixed(1) + '°' });
		status.set(seen ? 'u = ' + f + ' × ' + (X / Z).toFixed(3) + ' + 320 = ' + uv[0].toFixed(1) + ' px across, and v = ' + f + ' × ' + (Y / Z).toFixed(3) + ' + 240 = ' + uv[1].toFixed(1) + ' px down.'
			: 'The ray misses the 640 × 480 image, so the camera cannot see P. Move P closer to the axis, move it away, or shorten the focal length.', !seen);
	}
	/* What the camera sees, worked out with the same formula for the cube's eight corners. */
	function finder(frag, stage, C) {
		var X = val(sX), Y = val(sY), Z = val(sZ), f = val(sF), W = stage.small ? 112 : 160, k = W / 640, x0 = stage.W - W - 9, y0 = 9, g = s('g', { 'class': 'w3d-finder' });
		function at(p) { var q = pix(p, f); return [x0 + clamp(q[0], -900, 1500) * k, y0 + clamp(q[1], -900, 1500) * k]; }
		var clip = 'w3d-finder-clip', c = s('clipPath', { id: clip });
		c.appendChild(s('rect', { x: x0, y: y0, width: W, height: 480 * k })); g.appendChild(c);
		g.appendChild(s('rect', { x: x0, y: y0, width: W, height: 480 * k, fill: C.dark ? '#0b0e11' : '#ffffff', stroke: C.purple, 'stroke-width': 1.5 }));
		var inside = s('g', { 'clip-path': 'url(#' + clip + ')' }), v = [];
		[-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { [-1, 1].forEach(function (d) { v.push(at([X + a * HALF, Y + b * HALF, Z + d * HALF])); }); }); });
		inside.appendChild(s('path', { d: 'M' + x0 + ' ' + (y0 + 240 * k) + 'h' + W + 'M' + (x0 + 320 * k) + ' ' + y0 + 'v' + 480 * k, stroke: C.muted, 'stroke-width': 0.8, 'stroke-dasharray': '3 3', fill: 'none' }));
		[[0, 1], [2, 3], [4, 5], [6, 7], [1, 3], [3, 7], [7, 5], [5, 1], [0, 2], [2, 6], [6, 4], [4, 0]].forEach(function (e) { inside.appendChild(s('line', { x1: v[e[0]][0].toFixed(1), y1: v[e[0]][1].toFixed(1), x2: v[e[1]][0].toFixed(1), y2: v[e[1]][1].toFixed(1), stroke: C.orange, 'stroke-width': 1.4 })); });
		var p = at([X, Y, Z]); inside.appendChild(s('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 2.6, fill: C.text })); g.appendChild(inside);
		frag.appendChild(g);
	}
	function go(to) {
		if (stop) stop();
		var from = all.map(val);
		stop = animate(500, function (k) { all.forEach(function (sl, i) { if (to[i] !== null) set(sl, from[i] + (to[i] - from[i]) * ease(k)); }); st.redraw(); });
	}
	listen(all, function () { if (stop) stop(); st.redraw(); });
	root.replaceChildren(frame('3D pinhole camera: from a point to a pixel', [st.root, nums.row, status.row,
		group('Examples', [button('The lesson’s example', function () { go([0.10, 0.05, 1.00, 800]); }), button('On the axis', function () { go([0, 0, 1.00, null]); }), button('Same point, half the distance', function () { go([null, null, 0.50, null]); })]), sliders(all)]));
}

/* ---------- Mobile robot (lesson 10.1): map, odom and base_link, a lidar scan, and drift ---------- */

function mobileRobot(root) {
	var XB = 2.6, YB = 2.0, R = 0.38, LZ = 0.315, WHEEL = 0.085;
	var slip = slider('Wheel slip', 'amr3d-slip', 0, 25, 1, 12, '%');
	var cAmcl = check('amr3d-cbamcl', 'Keep AMCL running', false), cScan = check('amr3d-cblidar', 'Show the laser scan', true), cRviz = check('amr3d-cbrviz', 'Draw the scan where the robot thinks it is', false), cBuf = check('amr3d-cbcost', 'Show the space the robot needs', false), cFollow = check('amr3d-cbfollow', 'Follow the robot', false);
	var nums = numbers(['Where it thinks it is', 'Where it really is', 'Error', 'map → odom', 'odom → base_link']), status = statusLine();
	var THINGS = [ // what the laser and the robot bump into; same sizes as drawn
		{ box: [1.2, 0.8, 2.0, 1.6], name: 'the shelf' }, { round: [-1.4, -0.9, 0.35], name: 'the column' }, { box: [-0.3, -1.6, 1.3, -1.2], name: 'the pallets' }];
	var truth, odom, m2o, pathT, pathE, goal, route, blocked, clock, loop = 0, last, cmd, burst, note, wheel, keys = {};
	function reset() {
		truth = { x: 0, y: 0, yaw: 0 }; odom = { x: 0, y: 0, yaw: 0 }; m2o = { x: 0, y: 0, yaw: 0 };
		pathT = [[0, 0, 0.004]]; pathE = [[0, 0, 0.004]]; goal = null; route = []; blocked = ''; clock = 0; cmd = { v: 0, w: 0 }; burst = 0; note = ''; wheel = 0;
	}
	reset();
	var st = new Stage({
		label: '3D room with a mobile robot, its laser scan and its map, odom and base_link frames.',
		view: { target: [0, 0, 0.15], radius: 1.95, az: 28, el: 44, cell: 0.4, mid: [0, 0, 0], reach: 3.6, size: 5, minZoom: 0.3, phone: 1.12 },
		presets: [['3/4', 28, 44, 1, 'View from one corner'], ['Low', 28, 14, 0.8, 'Low view across the floor'], ['Top', 0, 89, 1.1, 'View from above']],
		hint: 'Click the floor to send the robot there. Drag to turn the view. Pinch, or Ctrl + scroll, to zoom.',
		parts: [
			{ id: 'body', name: '{base_link}', title: 'Robot body: {base_link}', text: 'The frame that moves with the robot’s body. X points forward and Z up.', facts: [['Size here', '0.68 × 0.46 m']] },
			{ id: 'wheels', name: 'Drive wheels', short: 'Wheels', title: 'Drive wheels', text: 'The robot counts wheel turns to work out how far it has gone. That is odometry. When a wheel slips, the count is wrong.' },
			{ id: 'lidar', name: 'Laser scanner', short: 'Laser', title: 'Laser scanner: {lidar_link}', text: 'Measures the distance to walls and obstacles all around. Its frame is fixed to {base_link}, so that transform never changes.', facts: [['Position here', '0.315 m above {base_link}'], ['Beams here', '48 per turn']] },
			{ id: 'odom', name: '{odom}', title: '{odom}', text: 'A frame fixed in the room. The robot’s pose in it moves smoothly, without jumps, but small errors add up over time. That is drift.' },
			{ id: 'map', name: '{map}', title: '{map}', text: 'A frame fixed in the room that should not drift. AMCL compares the scan with the map and corrects map → odom, so the estimate can jump.' }
		],
		draw: draw,
		tap: function (p, id) {
			if (id) return false;
			var g = st.scene.ground(p.x, p.y, 0);
			if (!g || Math.abs(g[0]) > XB || Math.abs(g[1]) > YB) return false;
			var hit = collides(g[0], g[1]);
			if (hit) { note = 'That spot is too close to ' + hit + ' for the robot to fit.'; blocked = ''; st.redraw(); return true; }
			goal = { x: g[0], y: g[1] }; route = []; note = ''; blocked = ''; run();
			return true;
		},
		key: function (e, down) {
			var k = e.key.toLowerCase();
			if (k.length !== 1 || 'wasd'.indexOf(k) < 0) return false;
			keys[k] = down;
			if (down) { goal = null; route = []; note = ''; run(); }
			return true;
		},
		blur: function () { keys = {}; }
	});

	function join(a, b) { var c = Math.cos(a.yaw), n = Math.sin(a.yaw); return { x: a.x + b.x * c - b.y * n, y: a.y + b.x * n + b.y * c, yaw: wrapRad(a.yaw + b.yaw) }; }
	function guess() { return join(m2o, odom); }
	function drift() { var e = guess(); return Math.hypot(truth.x - e.x, truth.y - e.y); }
	function collides(x, y) {
		if (Math.abs(x) > XB - R || Math.abs(y) > YB - R) return 'the wall';
		for (var i = 0; i < THINGS.length; i++) {
			var t = THINGS[i], b = t.box, d = b ? Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3])) : Math.hypot(x - t.round[0], y - t.round[1]) - t.round[2];
			if (d < R) return t.name;
		}
		return '';
	}
	function amcl() { // this model's AMCL is perfect: it puts the estimate exactly on the robot
		var yaw = wrapRad(truth.yaw - odom.yaw), c = Math.cos(yaw), n = Math.sin(yaw);
		m2o = { yaw: yaw, x: truth.x - (odom.x * c - odom.y * n), y: truth.y - (odom.x * n + odom.y * c) };
		clock = 0; pathE.push(null, [truth.x, truth.y, 0.004]);
	}
	function step(p, v, w, dt) { var m = p.yaw + w * dt / 2; return { x: p.x + v * dt * Math.cos(m), y: p.y + v * dt * Math.sin(m), yaw: wrapRad(p.yaw + w * dt) }; }
	function trace(list, p) { var l = list[list.length - 1]; if (!l || Math.hypot(p.x - l[0], p.y - l[1]) > 0.03) { list.push([p.x, p.y, 0.004]); if (list.length > 500) list.shift(); } }
	function move(v, w, dt) {
		var sl = val(slip) / 100, vt = v * (1 - sl), t = step(truth, vt, w * (1 + sl * 0.25), dt), hit = collides(t.x, t.y);
		if (hit && !collides(truth.x, truth.y)) {
			blocked = 'Stopped: the real robot would hit ' + hit + '.' + (drift() > 0.05 ? ' It thinks it is somewhere else, so run AMCL.' : '');
			goal = null; route = []; cmd = { v: 0, w: 0 }; burst = 0; keys = {};
			return;
		}
		odom = step(odom, v, w, dt); truth = t; wheel += vt * dt / WHEEL; blocked = '';
		trace(pathT, truth); trace(pathE, guess());
		if (cAmcl.input.checked) { clock += dt; if (clock >= 1) amcl(); }
	}
	function steer() {
		var e = guess(), dx = goal.x - e.x, dy = goal.y - e.y, d = Math.hypot(dx, dy);
		if (d < 0.04) {
			var miss = Math.round(Math.hypot(goal.x - truth.x, goal.y - truth.y) * 100);
			goal = route.shift() || null;
			if (!goal) note = 'The robot thinks it has arrived. It is really ' + miss + ' cm from the goal' + (miss > 4 ? ': that gap is odometry drift. Run AMCL and send it again.' : '.');
			return { v: 0, w: 0 };
		}
		var err = wrapRad(Math.atan2(dy, dx) - e.yaw);
		return Math.abs(err) > 0.2 ? { v: 0, w: clamp(3 * err, -1.4, 1.4) } : { v: Math.min(0.55, 1.4 * d), w: clamp(2.5 * err, -1.4, 1.4) };
	}
	function run() {
		if (loop) return;
		last = null;
		loop = requestAnimationFrame(function tick(ts) {
			var dt = last === null ? 0.016 : Math.min(0.05, (ts - last) / 1000), v = (keys.w ? 0.5 : 0) - (keys.s ? 0.35 : 0), w = (keys.a ? 1.1 : 0) - (keys.d ? 1.1 : 0);
			last = ts;
			var c = v || w ? { v: v, w: w } : cmd;
			if (!(c.v || c.w) && goal) c = steer();
			if (burst > 0 && (burst -= dt) <= 0) cmd = { v: 0, w: 0 };
			if (c.v || c.w) move(c.v, c.w, dt);
			st.redraw();
			loop = goal || c.v || c.w ? requestAnimationFrame(tick) : 0;
		});
	}
	function scan(n) {
		var out = [];
		for (var i = 0; i < n; i++) {
			var a = truth.yaw + i / n * 2 * Math.PI, dx = Math.cos(a) || 1e-9, dy = Math.sin(a) || 1e-9, best = Math.min(((dx > 0 ? XB : -XB) - truth.x) / dx, ((dy > 0 ? YB : -YB) - truth.y) / dy), thing = false;
			THINGS.forEach(function (o) {
				var t = Infinity;
				if (o.box) {
					var x1 = (o.box[0] - truth.x) / dx, x2 = (o.box[2] - truth.x) / dx, y1 = (o.box[1] - truth.y) / dy, y2 = (o.box[3] - truth.y) / dy, lo = Math.max(Math.min(x1, x2), Math.min(y1, y2));
					if (lo > 0 && Math.min(Math.max(x1, x2), Math.max(y1, y2)) >= lo) t = lo;
				} else {
					var vx = o.round[0] - truth.x, vy = o.round[1] - truth.y, m = vx * dx + vy * dy, q = o.round[2] * o.round[2] - (vx * vx + vy * vy - m * m);
					if (m > 0 && q > 0) t = m - Math.sqrt(q);
				}
				if (t < best) { best = t; thing = true; }
			});
			out.push({ a: a - truth.yaw, r: best, thing: thing });
		}
		return out;
	}

	function draw(sc) {
		var C = sc.C, e = guess(), off = drift(), T = [truth.x, truth.y, 0], A = yawAxes(truth.yaw);
		slip.out.textContent = val(slip) + '%';
		st.cam.target = cFollow.input.checked ? [truth.x, truth.y, 0.15] : [0, 0, 0.15]; sc.b = basis(st.cam); // clicks use this view
		function at(x, y, z) { return add(T, add(mul(A.x, x), add(mul(A.y, y), [0, 0, z]))); }

		// The room
		var W4 = [[-XB, -YB], [XB, -YB], [XB, YB], [-XB, YB]];
		W4.forEach(function (p, i) { var q = W4[(i + 1) % 4]; sc.sheet([[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], 0.4], [p[0], p[1], 0.4]], C.steel, 0.16); sc.line([p[0], p[1], 0], [q[0], q[1], 0], C.frame, { w: 2.2 }); sc.line([p[0], p[1], 0.4], [q[0], q[1], 0.4], C.frame, { w: 1.4 }); sc.line([p[0], p[1], 0], [p[0], p[1], 0.4], C.frame, { w: 1.4 }); });
		[[1.22, 0.82], [1.98, 0.82], [1.98, 1.58], [1.22, 1.58]].forEach(function (p) { sc.box([p[0], p[1], 0.45], [0.05, 0.05, 0.9], 0, C.frame); }); // shelf
		[0.12, 0.5, 0.88].forEach(function (z) { sc.box([1.6, 1.2, z], [0.8, 0.8, 0.03], 0, C.steel); });
		[[1.42, 1.02, 0.3, 0.3], [1.8, 1.05, 0.26, 0.24], [1.5, 1.4, 0.34, 0.3]].forEach(function (b, i) { [0.135, 0.515].forEach(function (z, k) { if (i + k < 3) sc.box([b[0], b[1], z + b[3] / 2], [b[2], b[2], b[3]], 0.05 * i, C.card, { gloss: 0.05 }); }); });
		sc.cyl([-1.4, -0.9, 0], [-1.4, -0.9, 0.16], 0.352, 0.352, '#f2b705'); sc.cyl([-1.4, -0.9, 0.16], [-1.4, -0.9, 1.0], 0.33, 0.33, C.dark ? '#8a949f' : '#c3cad2', { gloss: 0.05 }); // column
		[0.1, 0.9].forEach(function (cx) { // pallets
			[-0.17, 0, 0.17].forEach(function (y) { sc.box([cx, -1.4 + y, 0.05], [0.76, 0.05, 0.08], 0, C.wood, { gloss: 0.05 }); }); sc.box([cx, -1.4, 0.105], [0.78, 0.4, 0.025], 0, C.wood, { gloss: 0.05 });
			[-0.19, 0.19].forEach(function (x) { sc.box([cx + x, -1.4, 0.27], [0.35, 0.36, 0.3], 0, C.card, { gloss: 0.05 }); });
		});
		if (cBuf.input.checked) THINGS.forEach(function (o) {
			var b = o.box, line = [];
			if (b) [[b[2], b[3], 0], [b[0], b[3], 90], [b[0], b[1], 180], [b[2], b[1], 270]].forEach(function (c) { line = line.concat(ringPts(c[0], c[1], 0.005, R, c[2], c[2] + 90, 8)); });
			else line = ringPts(o.round[0], o.round[1], 0.005, o.round[2] + R, 0, 360, 40);
			sc.path(b ? line.concat([line[0]]) : line, C.red, { w: 1.8, dash: [6, 4] });
		});

		// Where it has been (purple) and where it thinks it has been (gold)
		sc.path(pathT, C.purple, { w: 2.4 }); sc.path(pathE, C.gold, { w: 2.2, dash: [6, 5] });
		[goal].concat(route).forEach(function (g, i) { if (!g) return; sc.path(ringPts(g.x, g.y, 0.005, 0.12, 0, 360, 24), C.green, { w: 2.6 }); if (!i) { sc.line([g.x, g.y, 0], [g.x, g.y, 0.4], C.green, { w: 2 }); sc.label([g.x, g.y, 0.4], 'goal', { color: C.green }); } });

		// The robot
		sc.in('body');
		sc.extrude([[0.28, -0.2], [0.34, -0.13], [0.34, 0.13], [0.28, 0.2], [-0.28, 0.2], [-0.34, 0.13], [-0.34, -0.13], [-0.28, -0.2]].map(function (p) { var q = at(p[0], p[1], 0); return [q[0], q[1]]; }), 0.05, 0.19, C.link);
		sc.obox(at(0, 0, 0.2), [0.27, 0.17, 0.012], A, C.black);
		sc.obox(at(0.336, 0, 0.12), [0.008, 0.11, 0.012], A, blocked ? C.red : off > 0.08 ? C.orange : C.part, { unlit: true, bevel: 0 });
		var tip = at(0.24, 0, 0.214), l = at(0.13, 0.08, 0.214), r = at(0.13, -0.08, 0.214);
		sc.sheet([tip, l, r], '#fdd023', 0.99);
		sc.in('wheels');
		[1, -1].forEach(function (sg) {
			sc.cyl(at(0, sg * 0.205, WHEEL), at(0, sg * 0.255, WHEEL), WHEEL, WHEEL, C.black); sc.cyl(at(0, sg * 0.25, WHEEL), at(0, sg * 0.262, WHEEL), 0.05, 0.05, C.steel, { gloss: 0.9 });
			var sp = add(mul(A.x, Math.cos(wheel) * 0.044), [0, 0, -Math.sin(wheel) * 0.044]), o = at(0, sg * 0.264, WHEEL); sc.line(sub(o, sp), add(o, sp), C.dark ? '#14181c' : '#2a2f36', { w: 2.4 });
		});
		sc.in('lidar'); sc.cyl(at(0, 0, 0.212), at(0, 0, 0.28), 0.05, 0.045, C.steel); sc.cyl(at(0, 0, 0.28), at(0, 0, 0.35), 0.07, 0.066, C.black, { gloss: 0.9 }); sc.cyl(at(0, 0, LZ - 0.008), at(0, 0, LZ + 0.008), 0.0715, 0.0715, C.beam, { unlit: true });
		sc.in(null);
		if (off > 0.03) { // where it thinks it is: a gold ghost
			var B = yawAxes(e.yaw); sc.obox([e.x, e.y, 0.12], [0.34, 0.2, 0.07], B, '#f2b705', { alpha: 0.3 });
			sc.path([[1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]].map(function (c) { return add([e.x, e.y, 0.006], add(mul(B.x, c[0] * 0.34), mul(B.y, c[1] * 0.2))); }), C.gold, { w: 2 });
		}
		if (cScan.input.checked || cRviz.input.checked) scan(48).forEach(function (b) {
			function end(p) { return [p.x + b.r * Math.cos(p.yaw + b.a), p.y + b.r * Math.sin(p.yaw + b.a), LZ]; }
			if (cScan.input.checked) { var q = end(truth); sc.line([truth.x, truth.y, LZ], q, C.beam, { w: 1.2, alpha: b.thing ? 0.6 : 0.22 }); sc.dot(q, b.thing ? 3 : 2.2, C.beam); }
			if (cRviz.input.checked) sc.dot(end(e), 2.6, C.orange);
		});
		sc.axes([0, 0, 0.005], null, 0.42);
		var moved = Math.hypot(m2o.x, m2o.y) > 0.02 || Math.abs(m2o.yaw) > 0.03, OA = yawAxes(m2o.yaw);
		if (moved) sc.axes([m2o.x, m2o.y, 0.007], OA, 0.32, null, { thin: true });
		if (Math.hypot(truth.x, truth.y) > 0.3) sc.axes(at(0, 0, 0.006), A, 0.45, null, { thin: true });
		sc.callout('body', at(-0.24, 0, 0.19)); sc.callout('wheels', at(0, -0.262, WHEEL)); sc.callout('lidar', at(0, 0, 0.35));
		sc.callout('map', [0, 0.3, 0.005]); sc.callout('odom', moved ? [m2o.x, m2o.y, 0.007] : [0.3, 0, 0.005]);

		function say(p) { return signed(p.x, 2) + ', ' + signed(p.y, 2) + ' m, ' + Math.round(p.yaw / RAD) + '°'; }
		nums.set({ 'Where it thinks it is': say(e), 'Where it really is': say(truth), Error: Math.round(off * 100) + ' cm, ' + Math.abs(Math.round(wrapRad(truth.yaw - e.yaw) / RAD)) + '°', 'map → odom': say(m2o), 'odom → base_link': say(odom) });
		status.set(blocked || note || (off > 0.03 ? 'Drift: the gold ghost is where the robot thinks it is. Press “Run AMCL” to correct it.' : 'The robot knows where it is. Send it somewhere, then watch the wheel slip pull the gold ghost away.'), !!blocked || off > 0.03);
	}

	function drive(v, w, text, label) { return holdButton(text, function (once) { goal = null; route = []; note = ''; cmd = { v: v, w: w }; if (once) burst = 0.5; run(); }, label, function () { if (burst <= 0) cmd = { v: 0, w: 0 }; }); }
	listen([slip, cAmcl, cScan, cRviz, cBuf, cFollow], st.redraw);
	root.replaceChildren(frame('3D mobile robot: frames, laser scan and drift', [st.root, nums.row, status.row,
		group('Send the robot', [
			button('Drive a delivery round', function () { route = [[1.0, -0.6], [1.0, 0.2], [-0.9, 0.6], [-0.7, -0.4], [0, 0]].map(function (p) { return { x: p[0], y: p[1] }; }); goal = route.shift(); note = ''; blocked = ''; run(); }),
			button('Run AMCL', function () { amcl(); note = 'AMCL matched the scan to the map: map → odom jumped, and odom → base_link did not.'; st.redraw(); }),
			button('Reset', function () { cancelAnimationFrame(loop); loop = 0; reset(); st.redraw(); }, 'Reset the robot and its frames')]),
		group('Drive by hand (hold)', [drive(0.5, 0, '▲ Forward', 'Forward'), drive(-0.35, 0, '▼ Back', 'Back'), drive(0, 1.1, '↶ Left', 'Left'), drive(0, -1.1, '↷ Right', 'Right')], 'w3d-jog'),
		sliders([slip]), checks([cAmcl, cScan, cRviz, cBuf, cFollow])]));
}

K.start({
	'robot-arm-3d': robotArm,
	'robot-configs-3d': robotTypes,
	'frames-3d': framesWidget,
	'safety-cell-3d': safetyCell,
	'arduino-uno-3d': arduinoUno,
	'pinhole-projection': pinhole,
	'pallet-3d': palletBuilder,
	'amr-frames-3d': mobileRobot
});
})();
