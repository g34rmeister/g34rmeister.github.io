/*
	robOSStics: practice widgets, where you decide something and find out why
	"which-tool" (4.5), "pr-check" (3.3), "find-the-fault" (9.4) and "teach-by-showing" (4.11). Loaded only by those
	lessons, after widgets-core.js. Every rule, number and tool shown comes from the lesson the widget is in; the
	situations, pull requests and faults themselves are made up. The numbers in "Section NN" point into that lesson.
*/
(function () {
'use strict';

var K = window.RoboWidgets;
if (!K) return;
var h = K.h, s = K.s, frame = K.frame, button = K.button;
var CALM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---------- Shared parts ---------- */

function group(label, nodes, cls) { return h('div', { 'class': 'widget-buttons ' + (cls || ''), role: 'group', 'aria-label': label }, nodes); }
function note(text) { return h('p', { 'class': 'widget-note', text: text }); }
function press(b, on) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
/* What the widget answers: a line that is read out, green or red at the edge once there is a verdict. */
function answer() {
	var p = h('p', { 'class': 'pw-say', 'aria-live': 'polite' });
	return { row: p, set: function (text, state) { p.textContent = text; p.className = 'pw-say' + (state ? ' is-' + state : ''); } };
}
/* "2 of 9" with a button on each side. */
function pager(what, count, go) {
	var at = 0, label = h('span', { 'class': 'pw-at', 'aria-live': 'polite' });
	function show(i) { at = (i + count) % count; label.textContent = what + ' ' + (at + 1) + ' of ' + count; go(at); }
	return {
		row: group(what + 's', [button('‹ Back', function () { show(at - 1); }), label, button('Next ›', function () { show(at + 1); })], 'pw-pager'),
		show: show
	};
}
function picture(w, hgt, label) { return s('svg', { viewBox: '0 0 ' + w + ' ' + hgt, 'class': 'widget-plot lesson-diagram pw-pic', role: 'img', 'aria-label': label }); }
function put(svg, tag, attrs, text) {
	var n = s(tag, attrs);
	if (text !== undefined) n.textContent = text;
	svg.appendChild(n);
	return n;
}
function words(svg, x, y, text, cls, anchor) { return put(svg, 'text', { x: x, y: y, 'class': cls || 'd-muted', 'text-anchor': anchor || 'start' }, text); }
function rng(seed) { // the same "random" numbers every time, so everybody sees the same result
	return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
}

/* ---------- Which tool shows it? (lesson 4.5) ---------- */

var TOOLS = [
	{ id: 'rviz', name: 'RViz2', shows: 'RViz2 draws the data that flows through ROS in 3D: the robot, its scans, its maps. It simulates nothing.', draw: function (svg, pic) {
		for (var i = 0; i < 7; i++) { put(svg, 'line', { x1: 30 + i * 40, y1: 148, x2: 90 + i * 20, y2: 58, 'class': 'plot-axis' }); if (i < 5) put(svg, 'line', { x1: 34 + i * 12.5, y1: 142 - i * 20, x2: 266 - i * 12.5, y2: 142 - i * 20, 'class': 'plot-axis' }); }
		// In a moving Fixed Frame the old scans do not stay behind: they pile up in front of the robot.
		for (var k = 0; k < (pic === 'moving' ? 4 : 1); k++) for (var x = 60; x <= 240; x += 9) if (x + k * 17 < 128 || x + k * 17 > 172) put(svg, 'circle', { cx: x + k * 5, cy: 72 + k * 9 + Math.abs(x - 150) * 0.02, r: 2.4, 'class': 'pw-red' });
		if (pic !== 'moving') put(svg, 'path', { d: 'M150 118 L128 74 M150 118 L172 74', 'class': 'd-line', 'stroke-dasharray': '4 3' });
		put(svg, 'rect', { x: 134, y: 112, width: 32, height: 20, rx: 4, 'class': 'd-fill' });
		words(svg, 10, 20, 'Fixed Frame: ' + (pic === 'moving' ? 'base_link' : 'map')); words(svg, 290, 20, 'Laser Scan', 'd-muted', 'end'); words(svg, 150, 50, pic === 'moving' ? 'four scans, one on top of the other' : 'doorway', 'd-muted', 'middle');
	} },
	{ id: 'graph', name: 'rqt_graph', shows: 'rqt_graph draws the running nodes (ovals) and the topics that connect them (boxes).', draw: function (svg, pic) {
		if (pic !== 'typo') { // one topic between the two nodes
			[[52, 'lidar'], [248, 'planner']].forEach(function (n) { put(svg, 'ellipse', { cx: n[0], cy: 76, rx: 44, ry: 20, 'class': 'd-box' }); words(svg, n[0], 80, n[1], 'd-text', 'middle'); });
			put(svg, 'rect', { x: 116, y: 62, width: 68, height: 28, 'class': 'd-box-gold' }); words(svg, 150, 81, '/scan', 'd-text', 'middle');
			put(svg, 'path', { d: 'M96 76h12M184 76h12', 'class': 'd-strong' }); put(svg, 'path', { d: 'M116 76l-10 -5v10zM204 76l-10 -5v10z', 'class': 'd-fill' });
			if (pic === 'qos') { put(svg, 'rect', { x: 113, y: 59, width: 74, height: 34, 'class': 'pw-redline' }); words(svg, 150, 116, 'flagged: QoS does not match', 'd-title', 'middle'); }
			return;
		}
		[[62, 'lidar'], [238, 'planner']].forEach(function (n) { put(svg, 'ellipse', { cx: n[0], cy: n[1] === 'lidar' ? 42 : 118, rx: 50, ry: 20, 'class': 'd-box' }); words(svg, n[0], n[1] === 'lidar' ? 46 : 122, n[1], 'd-text', 'middle'); });
		[[196, 28, '/scann'], [18, 104, '/scan']].forEach(function (b) { put(svg, 'rect', { x: b[0], y: b[1], width: 84, height: 28, 'class': 'd-box-gold' }); words(svg, b[0] + 42, b[1] + 19, b[2], 'd-text', 'middle'); });
		put(svg, 'path', { d: 'M112 42h76M102 118h78', 'class': 'd-strong' });
		put(svg, 'path', { d: 'M196 42l-10 -5v10zM188 118l-10 -5v10z', 'class': 'd-fill' });
		words(svg, 150, 84, 'two topics: a typo', 'd-muted', 'middle');
	} },
	{ id: 'plot', name: 'rqt_plot', shows: 'rqt_plot draws one number from a topic over time.', draw: function (svg) {
		put(svg, 'path', { d: 'M40 20V126H284', 'class': 'd-line' });
		var d = ''; for (var x = 0; x <= 236; x += 4) d += (x ? 'L' : 'M') + (42 + x) + ' ' + (112 - 64 * (1 - Math.exp(-x / 38) * Math.cos(x / 17))).toFixed(1);
		put(svg, 'path', { d: d, 'class': 'plot-line', fill: 'none' });
		words(svg, 46, 16, '/turtle1/pose/x'); words(svg, 284, 142, 'time', 'd-muted', 'end');
	} },
	{ id: 'console', name: 'rqt_console', shows: 'rqt_console lists log messages. You can filter them by severity, and save them.', draw: function (svg) {
		[['INFO', 'Goal received'], ['WARN', 'Scan is late'], ['ERROR', 'No valid path found'], ['INFO', 'Trying again']].forEach(function (r, i) {
			var y = 34 + i * 28, on = r[0] === 'ERROR';
			put(svg, 'rect', { x: 12, y: y - 16, width: 276, height: 24, 'class': on ? 'd-box-gold' : 'pw-row' });
			words(svg, 22, y + 1, r[0], on ? 'd-title' : 'd-muted'); words(svg, 88, y + 1, r[1], on ? 'd-text' : 'd-muted');
		});
		words(svg, 288, 144, 'filter: ERROR', 'd-muted', 'end');
	} },
	{ id: 'caller', name: 'rqt_service_caller', shows: 'rqt_service_caller calls a service: pick it, fill in the fields, click Call.', draw: function (svg) {
		words(svg, 16, 26, 'Service'); put(svg, 'rect', { x: 80, y: 10, width: 130, height: 24, 'class': 'd-box' }); words(svg, 90, 27, '/spawn', 'd-text');
		put(svg, 'rect', { x: 224, y: 10, width: 60, height: 24, rx: 3, 'class': 'd-box-gold' }); words(svg, 254, 27, 'Call', 'd-title', 'middle');
		[['x', '5.0'], ['y', '8.0'], ['name', 'turtle2']].forEach(function (f, i) { var y = 64 + i * 30; words(svg, 16, y, f[0]); put(svg, 'line', { x1: 80, y1: y + 6, x2: 284, y2: y + 6, 'class': 'plot-axis' }); words(svg, 84, y, f[1], 'd-text'); });
	} },
	{ id: 'bag', name: 'ros2 bag', shows: 'ros2 bag records what is published on topics, and plays it back later without the robot.', draw: function (svg) {
		words(svg, 14, 22, 'my_turtle_session', 'd-title');
		[['cmd_vel', 9, 58], ['pose', 46, 96]].forEach(function (t) {
			words(svg, 14, t[2] + 4, t[0]); put(svg, 'line', { x1: 76, y1: t[2], x2: 286, y2: t[2], 'class': 'plot-axis' });
			for (var i = 0; i < t[1]; i++) { var x = 80 + (t[1] === 9 ? [2, 14, 30, 58, 71, 96, 128, 151, 186][i] : i * 4.4); put(svg, 'line', { x1: x, y1: t[2] - 8, x2: x, y2: t[2] + 8, 'class': 'd-strong', 'stroke-width': 1.5 }); }
		});
		put(svg, 'path', { d: 'M176 36V116', 'class': 'pw-redline' }); put(svg, 'path', { d: 'M170 30h12l-6 9z', 'class': 'pw-red' });
		words(svg, 76, 138, '0 s'); words(svg, 286, 138, '20 s', 'd-muted', 'end');
	} },
	{ id: 'gazebo', name: 'Gazebo', shows: 'Gazebo simulates a robot and its world, with physics and sensors.', draw: function (svg) {
		put(svg, 'path', { d: 'M10 128 L76 74 H224 L290 128 Z', 'class': 'pw-row' });
		put(svg, 'ellipse', { cx: 88, cy: 112, rx: 30, ry: 7, 'class': 'pw-shade' }); put(svg, 'rect', { x: 66, y: 72, width: 40, height: 40, 'class': 'd-box-gold' });
		put(svg, 'ellipse', { cx: 184, cy: 121, rx: 34, ry: 7, 'class': 'pw-shade' }); put(svg, 'rect', { x: 158, y: 90, width: 50, height: 22, rx: 4, 'class': 'd-fill' });
		[168, 198].forEach(function (x) { put(svg, 'circle', { cx: x, cy: 114, r: 7, 'class': 'd-box' }); });
		put(svg, 'path', { d: 'M158 96 L108 84 M158 99 L108 99', 'class': 'd-line', 'stroke-dasharray': '4 3' });
		words(svg, 14, 22, 'physics: on'); words(svg, 286, 22, 'lidar noise: on', 'd-muted', 'end'); words(svg, 184, 80, 'wheel slip', 'd-muted', 'middle');
	} }
];
var SITUATIONS = [
	{ q: 'The robot stops in front of an open doorway and will not drive through. Does its laser scanner see a clear path, or an obstacle?', a: 'rviz', sec: '02', why: 'Add the Laser Scan display, and RViz2 draws what the scanner sees around the robot.' },
	{ q: 'You start a sensor driver and a planner, and nothing moves. You suspect a typo in a topic name.', a: 'graph', pic: 'typo', sec: '04', why: 'Two nodes that should share one topic hang on two different ones. That is the typo.' },
	{ q: 'You are tuning a controller. You want to watch /turtle1/pose/x change over time.', a: 'plot', sec: '05', why: 'Enter the topic field, and rqt_plot draws its value on a 2D graph.' },
	{ q: 'Hundreds of log messages scroll past. You only want to see the ERROR ones.', a: 'console', sec: '05', why: 'rqt_console collects the log messages and filters them by severity.' },
	{ q: 'You want to call the /spawn service once, with a click and without writing code.', a: 'caller', sec: '05', why: 'Pick /spawn, fill in the request fields and click Call.' },
	{ q: 'The rover failed at a tricky spot outdoors. Tomorrow you want to look at that same run again in the lab.', a: 'bag', sec: '06', why: 'If you recorded the topics during the run, ros2 bag play publishes them again. The rover can stay in the garage.' },
	{ q: 'Before you use the real robot, you want to try your algorithm with wheel slip and noisy sensor readings.', a: 'gazebo', sec: '08', why: 'Gazebo has physics, a WheelSlip plugin, and sensors whose readings can include noise.' },
	{ q: 'Both nodes use the right topic name, but no messages arrive. Maybe their Quality of Service (QoS) settings do not fit together.', a: 'graph', pic: 'qos', sec: '04', why: 'Recent versions flag topics whose publishers and subscribers have incompatible message types or QoS settings.' },
	{ q: 'In the 3D view, everything the robot has seen stays in front of it while it drives.', a: 'rviz', pic: 'moving', sec: '03', why: 'The Fixed Frame is set to a moving frame, such as the robot’s base. Set it to map or world.' }
];

function whichTool(root) {
	var cur, solved = {}, say = answer(), ask = h('p', { 'class': 'pw-ask' }), view = h('div', { 'class': 'pw-view' }), score = note('');
	var btns = TOOLS.map(function (t) { return button(t.name, function () { open(t); }); });
	function open(t) {
		btns.forEach(function (b, i) { press(b, TOOLS[i] === t); });
		var pic = picture(300, 152, t.name + ': ' + t.shows);
		var ok = t.id === cur.a;
		t.draw(pic, ok && cur.pic);
		view.replaceChildren(pic);
		if (ok) solved[SITUATIONS.indexOf(cur)] = 1;
		say.set(ok ? 'Yes, ' + t.name + '. ' + cur.why + ' (Section ' + cur.sec + ')' : t.shows + ' That does not answer the question. Try another tool.', ok ? 'right' : 'wrong');
		count();
	}
	function count() { var n = Object.keys(solved).length; score.textContent = n ? n + ' of ' + SITUATIONS.length + ' solved.' : ''; }
	var pages = pager('Situation', SITUATIONS.length, function (i) {
		cur = SITUATIONS[i];
		ask.textContent = cur.q;
		btns.forEach(function (b) { press(b, false); });
		view.replaceChildren(h('p', { 'class': 'pw-empty', text: 'Open a tool to see what it shows.' }));
		say.set('');
	});
	root.replaceChildren(frame('which tool shows it?', [note('Read the situation, then open the tool that answers it.'), pages.row, ask, group('Tools', btns, 'pw-tools'), view, say.row, score]));
	pages.show(0);
}

/* ---------- Would this pull request pass? (lesson 3.3) ---------- */

// Each line: what it is, what it says, whether it blocks the merge, and the rule.
var PULLS = [
	{ where: 'A ROS 2 core package', title: 'Add a timeout option', into: 'jazzy', sec: '01 and 03', lines: [
		['Branch', 'Goes into jazzy, a released distribution. Not in rolling yet.', 1, 'Features and fixes must be merged into rolling first. Only then can they be backported to an older release.'],
		['Interface', 'Existing calls keep working', 0, 'A breaking API change would be prohibited in a released distribution.'],
		['Commits', 'Every message has a Signed-off-by line', 0, 'That is the Developer Certificate of Origin (DCO), which ROS 2 asks for.'],
		['Approvals', '1, from a developer who did not write it', 0, 'That is the minimum in ROS 2.']] },
	{ where: 'A ROS 2 core package', title: 'Fix a typo in the README', into: 'rolling', sec: '03', lines: [
		['Branch', 'Goes into rolling', 0, 'This is where changes land first.'],
		['Files', '1 file, 1 word', 0, 'A trivial change.'],
		['Commits', 'No Signed-off-by line', 0, 'Not needed here. Trivial changes, such as typo corrections or whitespace removal, are exempt from the sign-off.'],
		['Approvals', '1, from a developer who did not write it', 0, 'That is the minimum in ROS 2.']] },
	{ where: 'ros2_control', title: 'Smoother opening for the gripper controller', into: 'the main project', by: 'by a contributor who is not a maintainer', sec: '05', lines: [
		['Approvals', '1 maintainer', 1, 'ros2_control needs two maintainers. Only a pull request by a maintainer gets by with one.'],
		['Scope', 'Changes one thing', 0, 'Unrelated fixes belong in separate pull requests.'],
		['History', 'Force-pushed after the review', 1, 'Contributors must not do that. It breaks GitHub’s review view, and the reviewers have to read everything again.']] },
	{ where: 'MoveIt 2', title: 'Rework the planning interface', into: 'humble', sec: '04', lines: [
		['Branch', 'Goes into humble, a stable branch. Old code stops compiling.', 1, 'Stable branches only accept bug fix backports. Breaking changes go into main.'],
		['Size', '6,400 changed lines in one piece', 1, 'MoveIt asks for small, digestible chunks rather than thousands of lines.'],
		['Discussion', 'The idea was posted on Discourse first', 0, 'MoveIt encourages that for a feature you are unsure about.']] },
	{ where: 'Gazebo', title: 'Correct the noise of the simulated lidar', into: 'the main project', sec: '06', lines: [
		['Approvals', '2, one of them from the core team', 0, 'Gazebo’s guide asks for at least one from the core team, and in another place for at least two people. This has both.'],
		['Comments', '1 is still unresolved', 1, 'Gazebo asks for zero unresolved comments.'],
		['CI', 'Passing', 0, 'The automated build and tests have to pass, and they do.'],
		['DCO check', 'Passing', 0, 'It has to pass. git commit -s adds the sign-off line.']] },
	{ where: 'ros2_control', title: 'Fix a rounding error in one controller', into: 'the main project', sec: '05', lines: [
		['Approvals', '2 maintainers', 0, 'That is what ros2_control needs.'],
		['Scope', 'Changes one thing', 0, 'A limited scope keeps the review smooth.'],
		['History', 'New commits after the review, no force-push', 0, 'The reviewers can see exactly what is new.']] }
];

function prCheck(root) {
	var cur, rows, checked, say = answer(), card = h('div', { 'class': 'pw-pr' }), solved = {}, score = note('');
	var check = button('Check', function () {
		if (checked) return;
		checked = true;
		var found = 0, missed = 0, extra = 0;
		rows.forEach(function (r) {
			var on = r.btn.getAttribute('aria-pressed') === 'true', bad = !!r.line[2];
			if (on && bad) found++; else if (bad) missed++; else if (on) extra++;
			r.why.textContent = (bad ? 'Blocks the merge. ' : 'Fine. ') + r.line[3];
			r.why.hidden = false;
			r.li.className = bad ? 'is-block' : 'is-fine';
			r.btn.disabled = true;
		});
		var all = found + missed;
		var text = !all ? (extra ? 'Nothing blocks this one. It can be merged.' : 'Right. Nothing blocks this one: it can be merged.')
			: !missed && !extra ? 'Right. ' + (all === 1 ? 'One line blocks' : all + ' lines block') + ' the merge, and you found ' + (all === 1 ? 'it.' : 'them all.')
				: 'Not ready to merge: ' + (all === 1 ? 'one line blocks it.' : all + ' lines block it.') + (missed ? ' You missed ' + (missed === all && all > 1 ? 'all of them.' : missed === 1 && all === 1 ? 'it.' : missed + '.') : '') + (extra ? ' You also marked ' + (extra === 1 ? 'a line that is fine.' : extra + ' lines that are fine.') : '');
		say.set(text + ' (Section ' + cur.sec + ')', missed || extra ? 'wrong' : 'right');
		if (!missed && !extra) solved[PULLS.indexOf(cur)] = 1;
		var n = Object.keys(solved).length; score.textContent = n ? n + ' of ' + PULLS.length + ' judged right.' : '';
		check.setAttribute('aria-disabled', 'true'); // not disabled: the keyboard's focus would be lost with it
	});
	var pages = pager('Pull request', PULLS.length, function (i) {
		cur = PULLS[i]; checked = false; check.removeAttribute('aria-disabled');
		rows = cur.lines.map(function (line) {
			var why = h('p', { 'class': 'pw-why', hidden: '' });
			var btn = h('button', { type: 'button', 'class': 'pw-line', 'aria-pressed': 'false' }, [h('b', { text: line[0] + ' ' }), h('span', { text: line[1] })]);
			btn.addEventListener('click', function () { if (!checked) press(btn, btn.getAttribute('aria-pressed') !== 'true'); });
			return { line: line, btn: btn, why: why, li: h('li', {}, [btn, why]) };
		});
		card.replaceChildren(
			h('p', { 'class': 'pw-pr-title' }, [h('span', { 'class': 'pw-open', text: 'Open' }), h('b', { text: ' ' + cur.title })]),
			h('p', { 'class': 'pw-pr-sub', text: cur.where + ' · wants to merge into ' + cur.into + (cur.by ? ' · ' + cur.by : '') }),
			h('ul', { 'class': 'pw-lines' }, rows.map(function (r) { return r.li; })));
		say.set('');
	});
	root.replaceChildren(frame('would this pull request pass?', [
		note('Mark every line that blocks the merge, then press Check. If nothing blocks it, just press Check. The pull requests are made up; the rules are the projects’ own.'),
		pages.row, card, group('Your answer', [check]), say.row, score]));
	pages.show(0);
}

/* ---------- Find the fault (lesson 9.4) ---------- */

var PATH = 'Path: beep', NONE = 'No path', OFF = '0.0 V';
// The readings of a healthy circuit; each fault changes some of them. prep: what has to be done first, as the lesson says.
var PROBES = [
	{ id: 'leads', name: 'Touch the probe tips together (Ω)', good: '0.2 Ω' },
	{ id: 'A', name: 'A: AC into the supply', good: '120 V AC' },
	{ id: 'B', name: 'B: DC out of the supply', good: '24.0 V DC', prep: 'Loads taken off the supply first.' },
	{ id: 'C', name: 'C: DC after the fuse', good: '24.0 V DC' },
	{ id: 'D', name: 'D: DC at the sensor', good: '24.0 V DC' },
	{ id: 'fuse', name: 'Fuse: continuity', good: PATH, cold: 1, prep: 'Power off, fuse taken out.' },
	{ id: 'wire', name: 'Wire from C to D: continuity', good: PATH, cold: 1, prep: 'Power off, both ends taken off.' }
];
var HICCUP = 'On 2 s, off 18 s';
var FAULTS = [
	{ id: 'fuse', name: 'Blown fuse', test: 'fuse', reads: { C: OFF, D: OFF, fuse: NONE },
	  why: 'There are 24 V before the fuse and nothing after it, and the fuse has no continuity. Find and fix whatever caused the excess current before you replace it. (Section 02)' },
	{ id: 'wire', name: 'Broken wire to the sensor', test: 'wire', reads: { D: OFF, wire: NONE },
	  why: 'The voltage is there after the fuse, but it never reaches the sensor, and the wire has no continuity. (Section 02)' },
	{ id: 'leads', name: 'Broken meter lead', test: 'leads', reads: { leads: NONE, A: OFF, B: OFF, C: OFF, D: OFF, fuse: NONE, wire: NONE }, works: 1,
	  start: 'This cell works: the PLC input switches on for every part. But in a routine check, the meter reads 0 V at point A. What is wrong?',
	  why: 'The cell is fine. With a broken lead every reading is worthless: 0 V where there is voltage, and no path where there is one. That is why the first step is to “ohm out” the leads. (Section 01)' },
	{ id: 'overload', name: 'Overloaded supply', test: 'C', reads: { C: HICCUP, D: HICCUP },
	  why: 'Without its loads the supply gives 24 V. With them, too many devices draw power at once, so it switches itself off and keeps trying to restart (“hiccup mode”) until you clear the overload. (Section 01)' },
	{ id: 'mains', name: 'No AC power', test: 'A', reads: { A: OFF, B: OFF, C: OFF, D: OFF },
	  why: 'The supply cannot make 24 V DC when no AC reaches it. So check the AC input before you blame the supply. (Section 01)' },
	{ id: 'sensor', name: 'The sensor itself', test: 'D', reads: {},
	  why: 'Power arrives at the sensor, and every path is good, so the sensor is what remains. Most sensor failures come from wrong wiring. Check the new sensor’s wiring against its data sheet before you switch the power back on. (Section 03)' }
];

function findTheFault(root) {
	var cur, seen, last, say = answer(), svg, solved = {}, score = note('');
	function read(p) { return cur.reads[p.id] || p.good; }
	var probes = PROBES.map(function (p) { return button(p.name, function () { measure(p); }); });
	var picks = FAULTS.slice().sort(function (a, b) { return a.name < b.name ? -1 : 1; }).map(function (f) { return button(f.name, function () { diagnose(f); }); });
	function measure(p) {
		seen[p.id] = read(p); last = p;
		say.set((p.prep ? p.prep + ' ' : '') + p.name.replace(/^([A-D]): /, 'Point $1, ') + ': ' + (read(p) === HICCUP ? 'on for 2 seconds, then off for about 18 seconds, over and over, like the PS2001 supply in Section 01' : read(p) === NONE ? 'no path, the meter stays silent' : read(p)) + '.');
		draw();
	}
	function diagnose(f) {
		var n = Object.keys(seen).length, probe = PROBES.filter(function (p) { return p.id === f.test; })[0];
		if (f === cur) {
			solved[cur.id] = 1;
			say.set('Right: ' + cur.name.charAt(0).toLowerCase() + cur.name.slice(1) + '. ' + (n ? 'You took ' + n + (n === 1 ? ' measurement. ' : ' measurements. ') : 'But that was a guess: you have not measured anything. ') + cur.why, 'right');
		} else if (!n) say.set('Measure first. So far nothing points to one fault or another.', 'wrong');
		else if (cur.id === 'leads') say.set(seen.leads === undefined ? 'Not this one: the cell works. Can you trust the meter? You have not checked its leads yet.' : 'Not this one. The meter finds no path even through its own leads, so none of its other readings count.', 'wrong');
		else if (seen[f.test] === undefined) say.set('Not this one. This measurement would have told you: “' + probe.name + '”.', 'wrong');
		else say.set(f.id === 'sensor' ? 'Not this one. The sensor cannot work without a steady 24 V.' : 'Not this one. With that fault, “' + probe.name + '” would not read ' + seen[f.test] + '.', 'wrong');
		var k = Object.keys(solved).length; score.textContent = k ? k + ' of ' + FAULTS.length + ' faults found.' : '';
	}
	function draw() {
		svg.replaceChildren();
		function box(x, y, w, a, b, hot) { put(svg, 'rect', { x: x, y: y, width: w, height: 40, rx: 3, 'class': hot ? 'd-box-gold' : 'd-box' }); words(svg, x + w / 2, y + (b ? 17 : 24), a, 'd-text', 'middle'); if (b) words(svg, x + w / 2, y + 32, b, 'd-muted', 'middle'); }
		put(svg, 'path', { d: 'M64 60H104M190 60H230M264 80V122M264 166V204H190M104 204H72', 'class': 'd-strong' });
		box(6, 40, 58, 'Mains', 'AC'); box(104, 40, 86, 'Supply', '24 V DC', last && last.id === 'B'); box(230, 40, 64, 'Fuse', '', last && last.id === 'fuse');
		box(104, 184, 86, 'Sensor'); box(6, 184, 66, 'PLC', cur.works ? 'input: on' : 'input: off');
		var wire = last && last.id === 'wire'; words(svg, 256, 134, 'wire', wire ? 'd-title' : 'd-muted', 'end');
		put(svg, 'path', { d: 'M264 122V166', 'class': wire ? 'pw-redline' : 'd-strong' });
		[['A', 84, 60, 84, 30, 'middle'], ['B', 210, 60, 210, 30, 'middle'], ['C', 264, 100, 250, 105, 'end'], ['D', 210, 204, 212, 176, 'middle']].forEach(function (p) {
			var on = last && last.id === p[0], r = seen[p[0]];
			put(svg, 'circle', { cx: p[1], cy: p[2], r: 9, 'class': on ? 'pw-probe is-on' : 'pw-probe' }); words(svg, p[1], p[2] + 4, p[0], on ? 'pw-on' : 'd-title', 'middle');
			if (r) words(svg, p[3], p[4], r === HICCUP ? 'on, off…' : r.replace(' DC', '').replace(' AC', ''), 'd-title', p[5]);
		});
		// The meter
		put(svg, 'rect', { x: 6, y: 100, width: 184, height: 58, rx: 5, 'class': 'pw-meter' });
		put(svg, 'rect', { x: 14, y: 108, width: 168, height: 30, 'class': 'pw-lcd' });
		words(svg, 98, 129, last ? read(last) : '- - -', 'pw-digits', 'middle');
		words(svg, 98, 152, last ? (last.id === 'leads' ? 'probe tips together' : last.cold ? 'continuity, power off' : 'at point ' + last.id) : 'multimeter', 'pw-meter-text', 'middle');
	}
	var pages = pager('Fault', FAULTS.length, function (i) {
		cur = FAULTS[i]; seen = {}; last = null;
		say.set(cur.start || 'The PLC input stays off, even with a part right in front of the 24 V sensor. Where would you measure first?');
		draw();
	});
	svg = picture(300, 232, 'Circuit: mains, 24 V supply, fuse, wire, sensor and PLC input, with test points A to D and a multimeter that shows the last reading');
	root.replaceChildren(frame('find the fault', [
		note('A simulation of a 24 V sensor circuit with one fault in it. On a real machine, apply the lockout/tagout steps from 9.2 before opening an enclosure; measurements on live circuits are only for people trained and authorized to make them.'),
		pages.row, svg, say.row, h('p', { 'class': 'pw-head', text: 'Measure' }), group('Measure', probes), h('p', { 'class': 'pw-head', text: 'What is the fault?' }), group('What is the fault?', picks), score]));
	pages.show(0);
}

/* ---------- Teach by showing (lesson 4.11) ----------
   A toy of imitation learning on a table seen from above. A demonstration is a path of the gripper to the cube. The
   policy is a local linear fit: it mixes the recorded paths, those whose cube looked closest counting most. So it can
   fill gaps between demonstrations, and is lost where nothing close was ever shown. */

var TABLE = { w: 300, h: 190 }, HOME = [34, 95], SPOTS = [[150, 42], [250, 42], [200, 95], [150, 148], [250, 148]], STEPS = 26, GRIP = 11;

function teachByShowing(root) {
	var demos = [], cube = SPOTS[2].slice(), grip = HOME.slice(), hand = null, run = null, tried = null, loop = 0, random = rng(7), say = answer();
	var svg = picture(TABLE.w, TABLE.h, 'A table seen from above, with a gripper on the left, a cube, and the paths you have shown');
	var moved = h('input', { type: 'checkbox', id: 'teach-camera' });

	function demo(to) { // a person's path: a slight curve, a little shake, and never quite the same end
		var bend = (random() - 0.5) * 26, end = [to[0] + (random() - 0.5) * 9, to[1] + (random() - 0.5) * 9], out = [];
		for (var i = 0; i <= STEPS; i++) {
			var k = i / STEPS, e = 0.5 - 0.5 * Math.cos(k * Math.PI);
			out.push([HOME[0] + (end[0] - HOME[0]) * e + (random() - 0.5) * 1.5, HOME[1] + (end[1] - HOME[1]) * e + Math.sin(k * Math.PI) * bend + (random() - 0.5) * 1.5]);
		}
		return { cube: to.slice(), path: out };
	}
	function evenly(path) { // a path drawn by hand, as STEPS equal pieces
		var len = [0]; for (var i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
		var all = len[len.length - 1], out = [], j = 0;
		for (var n = 0; n <= STEPS; n++) { var at = all * n / STEPS; while (j < len.length - 2 && len[j + 1] < at) j++; var k = len[j + 1] > len[j] ? (at - len[j]) / (len[j + 1] - len[j]) : 0; out.push([path[j][0] + (path[j + 1][0] - path[j][0]) * k, path[j][1] + (path[j + 1][1] - path[j][1]) * k]); }
		return out;
	}
	function policy(real) { // the path the trained policy takes to a cube at `real`
		var looks = moved.checked ? [real[0] - 30, real[1] + 18] : real;
		// Weighted least squares with the cube's distance as input; the 1500 pulls it back to a plain average where there is little to go by.
		var S = 0, X = 0, Y = 0, XX = 1500, YY = 1500, XY = 0;
		var w = demos.map(function (d) {
			var x = d.cube[0] - looks[0], y = d.cube[1] - looks[1], v = Math.exp(-(x * x + y * y) / 4500) + 1e-9;
			S += v; X += v * x; Y += v * y; XX += v * x * x; YY += v * y * y; XY += v * x * y;
			return [v, x, y];
		});
		var a = XX * YY - XY * XY, b = XY * Y - X * YY, c = X * XY - XX * Y, det = S * a + X * b + Y * c;
		var share = w.map(function (q) { return q[0] * (a + b * q[1] + c * q[2]) / det; }), all = share.reduce(function (m, v) { return m + v; }, 0), out = [];
		for (var t = 0; t <= STEPS; t++) out.push(demos.reduce(function (p, d, k) { return [p[0] + share[k] / all * d.path[t][0], p[1] + share[k] / all * d.path[t][1]]; }, [0, 0]));
		return out;
	}
	function reaches(real) { var p = policy(real), e = p[p.length - 1]; return Math.hypot(e[0] - real[0], e[1] - real[1]) <= GRIP; }

	function draw() {
		svg.replaceChildren();
		put(svg, 'rect', { x: 1, y: 1, width: TABLE.w - 2, height: TABLE.h - 2, 'class': 'pw-table' });
		if (tried) tried.forEach(function (t) { put(svg, 'circle', { cx: t.p[0], cy: t.p[1], r: 4.2, 'class': t.ok ? 'pw-hit' : 'pw-miss' }); if (!t.ok) put(svg, 'path', { d: 'M' + (t.p[0] - 2.4) + ' ' + (t.p[1] - 2.4) + 'l4.8 4.8m0 -4.8l-4.8 4.8', 'class': 'pw-cross' }); });
		demos.forEach(function (d) { put(svg, 'path', { d: 'M' + d.path.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L'), 'class': 'pw-demo' }); });
		SPOTS.forEach(function (p, i) { words(svg, p[0], p[1] - 13, String(i + 1), 'd-muted pw-no', 'middle'); put(svg, 'rect', { x: p[0] - 9, y: p[1] - 9, width: 18, height: 18, 'class': 'pw-spot' }); });
		if (run) put(svg, 'path', { d: 'M' + run.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L'), 'class': 'pw-redline', 'stroke-dasharray': '5 3' });
		if (hand) put(svg, 'path', { d: 'M' + hand.map(function (p) { return p.join(' '); }).join('L'), 'class': 'd-strong' });
		put(svg, 'rect', { x: cube[0] - 7, y: cube[1] - 7, width: 14, height: 14, rx: 1.5, 'class': 'pw-cube' });
		var g = put(svg, 'g', { transform: 'translate(' + grip[0].toFixed(1) + ' ' + grip[1].toFixed(1) + ')', 'class': 'pw-grip' });
		g.appendChild(s('circle', { r: 13, 'class': 'pw-halo' })); g.appendChild(s('path', { d: 'M-14 0H-6M-6 -9V9M-6 -9H6M-6 9H6', 'class': 'pw-fingers' }));
		words(svg, HOME[0], TABLE.h - 10, 'start', 'd-muted', 'middle');
	}
	function changed(now) { // the last verdict no longer holds
		if (tried) say.set(now || 'Test the policy again.');
		tried = null; run = null; grip = HOME.slice(); cancelAnimationFrame(loop); }
	function spotsShown() { var n = {}; demos.forEach(function (d) { n[d.cube.map(Math.round).join()] = 1; }); return Object.keys(n).length; }
	function told() { return demos.length + (demos.length === 1 ? ' demonstration' : ' demonstrations') + ' at ' + spotsShown() + (spotsShown() === 1 ? ' spot' : ' spots'); }
	function show(times) { changed(); for (var i = 0; i < times; i++) demos.push(demo(cube)); say.set(told() + '. Move the cube to show another spot, or test the policy.'); draw(); }
	var MOVED = 'The cube has moved. Test the policy again, or show it this spot too.';
	function place(p) { changed(MOVED); cube = [Math.max(80, Math.min(TABLE.w - 14, p[0])), Math.max(16, Math.min(TABLE.h - 16, p[1]))]; draw(); }
	function test() {
		if (!demos.length) { say.set('There is nothing to copy yet. Show the robot at least one demonstration first.', 'wrong'); return; }
		cancelAnimationFrame(loop);
		tried = [];
		for (var x = 100; x <= 280; x += 30) for (var y = 23; y <= 170; y += 24) tried.push({ p: [x, y], ok: reaches([x, y]) });
		run = policy(cube);
		var good = tried.filter(function (t) { return t.ok; }).length, ok = reaches(cube), all = tried.length, part = good / all;
		say.set((ok ? 'The policy reaches this cube.' : 'The policy misses this cube.') + ' On a grid of test spots it reaches ' + good + ' of ' + all + ' (green dots). ' +
			(moved.checked ? 'The camera has moved since the demonstrations, so every cube looks to be somewhere else, and the arm goes there.'
				: part > 0.8 ? 'It has seen demonstrations from all over the table, so there is always something close to copy. Now tick “Move the camera”.'
					: spotsShown() < 4 ? 'It can only copy what it has seen. Show it cubes in other places.' : demos.length < 5 * spotsShown() ? 'No two demonstrations are quite the same, so a few at each spot leave it shaky. Show each spot more often.' : 'The misses lie where no demonstration came close.'), ok && part > 0.8 ? 'right' : 'wrong');
		var t0 = null;
		if (CALM) { grip = run[STEPS].slice(); draw(); return; }
		loop = requestAnimationFrame(function step(ts) {
			if (t0 === null) t0 = ts;
			var k = Math.min(1, (ts - t0) / 1100) * STEPS, i = Math.min(STEPS - 1, Math.floor(k)), f = k - i;
			grip = [run[i][0] + (run[i + 1][0] - run[i][0]) * f, run[i][1] + (run[i + 1][1] - run[i][1]) * f];
			draw();
			if (k < STEPS) loop = requestAnimationFrame(step);
		});
	}

	/* Drag the gripper to the cube: that is a demonstration too. Dragging the cube moves it. */
	function at(e) { var r = svg.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * TABLE.w * 10) / 10, Math.round((e.clientY - r.top) / r.height * TABLE.h * 10) / 10]; }
	var holding = null;
	function takes(p) { return Math.hypot(p[0] - grip[0], p[1] - grip[1]) < 22 ? 'grip' : Math.hypot(p[0] - cube[0], p[1] - cube[1]) < 20 ? 'cube' : null; }
	svg.addEventListener('touchstart', function (e) { if (takes(at(e.touches[0]))) e.preventDefault(); }, { passive: false }); // elsewhere a swipe scrolls the page
	svg.addEventListener('pointerdown', function (e) {
		if (e.button) return;
		holding = takes(at(e));
		if (!holding) return;
		changed(holding === 'cube' ? MOVED : 'Let go on the cube to record this path.');
		if (holding === 'grip') hand = [HOME.slice()];
		try { svg.setPointerCapture(e.pointerId); } catch (_) { /* not capturable */ }
		draw();
	});
	svg.addEventListener('pointermove', function (e) {
		var p = at(e);
		if (!holding) { svg.style.cursor = takes(p) ? 'grab' : ''; return; }
		if (holding === 'cube') { place(p); return; }
		follow(p);
		draw();
	});
	function follow(p) { grip = [Math.max(6, Math.min(TABLE.w - 6, p[0])), Math.max(6, Math.min(TABLE.h - 6, p[1]))]; hand.push(grip.slice()); }
	function drop(e) {
		if (holding === 'grip') {
			if (e.type === 'pointerup') follow(at(e)); // the last bit of the way does not always arrive as a move
			var end = hand[hand.length - 1], near = Math.hypot(end[0] - cube[0], end[1] - cube[1]) <= 20; // room for a fingertip
			if (near) { hand.push(cube.slice()); demos.push({ cube: cube.slice(), path: evenly(hand) }); say.set('Recorded. ' + told() + '. Move the cube to show another spot, or test the policy.'); }
			else say.set('That one ended beside the cube, so it was not kept. Drag the gripper onto the cube.', 'wrong');
			hand = null; grip = HOME.slice();
		}
		holding = null;
		draw();
	}
	svg.addEventListener('pointerup', drop);
	svg.addEventListener('pointercancel', drop);
	moved.addEventListener('change', function () { if (tried) test(); });

	root.replaceChildren(frame('teach a robot by showing it', [
		note('Drag the gripper onto the cube to record a demonstration, or let the buttons do it. Then test what the robot has learned. This is a toy that copies the nearest recorded moves; LeRobot’s policies are neural networks.'),
		svg, say.row,
		group('Where the cube is', [h('span', { text: 'Cube at spot: ' })].concat(SPOTS.map(function (p, i) { return button(String(i + 1), function () { place(p); }, 'Cube at spot ' + (i + 1)); })), 'pw-where'),
		group('Demonstrations', [button('Show it once', function () { show(1); }), button('Show it 10 times', function () { show(10); }), button('10 at each of the 5 spots', function () { changed(); demos = []; SPOTS.forEach(function (p) { for (var i = 0; i < 10; i++) demos.push(demo(p)); }); say.set(told() + ', the starting point that the guides in this section give. Now test the policy.'); draw(); })]),
		group('Policy', [button('Test the policy', test), button('Reset', function () { changed(); demos = []; random = rng(7); cube = SPOTS[2].slice(); moved.checked = false; hello(); draw(); })]),
		h('div', { 'class': 'pw-check' }, [moved, h('label', { 'for': 'teach-camera', text: 'Move the camera after the demonstrations' })])]));
	function hello() { say.set('No demonstrations yet.'); }
	hello(); draw();
}

K.start({
	'which-tool': whichTool,
	'pr-check': prCheck,
	'find-the-fault': findTheFault,
	'teach-by-showing': teachByShowing
});
})();
