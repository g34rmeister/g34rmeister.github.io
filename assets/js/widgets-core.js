/*
	robOSStics: what all "Try it" widgets share
	Loaded before widgets.js, widgets-3d.js and widgets-practice.js, which take these from window.RoboWidgets:
	  h, s            make an HTML or SVG element
	  slider, button  controls; frame: the box with the "Try it" title
	  start(list)     turns every data-widget="name" on the page into the widget of that name, adds a reset button and
	                  accessible names. A widget that fails leaves the text that was there.
*/
(function () {
	'use strict';

	var SVG = 'http://www.w3.org/2000/svg';

	function h(tag, attrs, children) {
		var node = document.createElement(tag);
		Object.keys(attrs || {}).forEach(function (k) {
			if (k === 'text') node.textContent = attrs[k];
			else node.setAttribute(k, attrs[k]);
		});
		(children || []).forEach(function (c) { if (c) node.appendChild(c); });
		return node;
	}

	function s(tag, attrs) {
		var node = document.createElementNS(SVG, tag);
		Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
		return node;
	}

	function slider(label, id, min, max, step, value, unit) {
		var out = h('output', { 'for': id, text: value + (unit || '') });
		var input = h('input', { type: 'range', id: id, min: min, max: max, step: step, value: value });
		var row = h('div', { 'class': 'widget-control' }, [
			h('label', { 'for': id, text: label }), input, out
		]);
		return { row: row, input: input, out: out, unit: unit || '' };
	}

	function frame(title, children) {
		return h('figure', { 'class': 'rise-widget' }, [
			h('figcaption', { 'class': 'rise-widget-title' }, [
				h('i', { 'class': 'fas fa-sliders-h', 'aria-hidden': 'true' }),
				document.createTextNode(' Try it: ' + title)
			])
		].concat(children));
	}

	function button(text, onClick, label) {
		var b = h('button', { type: 'button', 'class': 'btn-copy-bibtex', text: text });
		if (label) b.setAttribute('aria-label', label);
		b.addEventListener('click', onClick);
		return b;
	}

	/* One "Reset controls" button for every widget with sliders, choices or checkboxes: it puts each
	   control back to the value it had when the widget started and fires 'input'/'change' so the widget
	   redraws. It does not rewind a running simulation's own state, which is why the widgets that
	   already have their own Reset button are left alone. */
	function addResetControls(root) {
		var fig = root.querySelector('figure');
		if (!fig) return;
		var controls = Array.prototype.slice.call(fig.querySelectorAll('input[type="range"], input[type="checkbox"], input[type="radio"], select'));
		if (!controls.length) return;
		var hasReset = Array.prototype.some.call(fig.querySelectorAll('button'), function (b) { return /^(reset|default)/i.test(b.textContent.trim()); });
		if (hasReset) return;
		var initial = controls.map(function (c) { return c.type === 'checkbox' || c.type === 'radio' ? c.checked : c.value; });
		var btn = button('Reset controls', function () {
			controls.forEach(function (c, i) {
				if (c.type === 'checkbox' || c.type === 'radio') { if (c.checked === initial[i]) return; c.checked = initial[i]; }
				else { if (c.value === initial[i]) return; c.value = initial[i]; }
				c.dispatchEvent(new Event('input', { bubbles: true }));
				c.dispatchEvent(new Event('change', { bubbles: true }));
			});
		});
		btn.setAttribute('aria-label', 'Reset the controls of this widget to their starting values');
		fig.appendChild(h('div', { 'class': 'widget-buttons widget-reset-row' }, [btn]));
	}

	/* Label in name (WCAG 2.5.3): a button that shows words must answer to those words, so voice-control
	   users can say what they see. Where a button's aria-label does not contain its visible words, the
	   visible words are put in front of the label ("Reset controls: Reset the controls of ..."), which
	   keeps the longer description for screen readers. Buttons that show only a symbol (arrows, a cross)
	   keep their label as it is, and a leading icon (such as the arrow in "↻ Reset") is not repeated. */
	function labelInName(root) {
		Array.prototype.forEach.call(root.querySelectorAll('button[aria-label], [role="button"][aria-label]'), function (b) {
			var shown = b.textContent.replace(/\s+/g, ' ').trim().replace(/^[^A-Za-z0-9{(]+/, '');
			if (!/[A-Za-z0-9]/.test(shown)) return;
			var label = b.getAttribute('aria-label');
			var esc = shown.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
			if (new RegExp('(^|[^A-Za-z0-9])' + esc + '([^A-Za-z0-9]|$)', 'i').test(label)) return;
			b.setAttribute('aria-label', shown + ': ' + label);
		});
	}

	function start(init) {
		Array.prototype.forEach.call(document.querySelectorAll('[data-widget]'), function (el) {
			var fn = init[el.getAttribute('data-widget')];
			if (!fn) return;
			try { fn(el); addResetControls(el); labelInName(el); } catch (e) { /* keep the static fallback */ }
			// The d-* shape and text classes are styled under .lesson-diagram; make sure every widget SVG has it.
			Array.prototype.forEach.call(el.querySelectorAll('svg:not([focusable="false"])'), function (svg) { // not the icons
				if (svg.classList && !svg.classList.contains('lesson-diagram')) svg.classList.add('lesson-diagram');
				// An image must not contain controls: a plot with focusable parts is a labelled group instead.
				if (svg.getAttribute('role') === 'img' && svg.querySelector('[tabindex]')) svg.setAttribute('role', 'group');
			});
		});
	}

	window.RoboWidgets = { h: h, s: s, slider: slider, frame: frame, button: button, start: start };
})();
