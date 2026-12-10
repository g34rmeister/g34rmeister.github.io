(function () {
  var heads = Array.prototype.slice.call(document.querySelectorAll('h2.article-section-title'));
  var optMin = 0, n = 0;
  heads.forEach(function (h) {
    var note = h.nextElementSibling;
    if (!note || !note.matches('p.optional-note')) return;
    var mem = [];
    for (var x = note.nextElementSibling; x && !x.matches('h2.article-section-title, .article-footer-nav, .lesson-complete-panel, .rise-tutor-slot'); x = x.nextElementSibling) mem.push(x);
    var words = 0;
    mem.forEach(function (m) { words += (m.innerText || m.textContent).split(/\s+/).filter(Boolean).length; });
    var min = Math.max(1, Math.round(words / 200)); optMin += min; n++;
    mem.forEach(function (m) { m.dataset.protoHidden = '1'; m.style.display = 'none'; });
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'proto-show';
    b.setAttribute('aria-expanded', 'false');
    b.textContent = 'Read this section (about ' + min + ' min)';
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      mem.forEach(function (m) { m.style.display = open ? '' : 'none'; });
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.textContent = open ? 'Hide this section' : 'Read this section (about ' + min + ' min)';
    });
    note.appendChild(document.createTextNode(' '));
    note.appendChild(b);
  });
  var st = document.createElement('style');
  st.textContent = '.proto-show{display:inline-block;margin:.4em 0 0;padding:.25em .8em;border:1px solid var(--wp-border,#a2a9b1);border-radius:2px;background:var(--wp-bg-2,#f8f9fa);color:var(--wp-link,#36c);font:inherit;font-size:.92em;cursor:pointer}.proto-show:hover{background:var(--wp-bg,#fff);text-decoration:underline}';
  document.head.appendChild(st);
  // About box: core time
  Array.prototype.forEach.call(document.querySelectorAll('th, dt, .lay-ib-k, .lay-info-k'), function (k) {
    if (k.textContent.trim() !== 'Reading time') return;
    var v = k.nextElementSibling; if (!v) return;
    var total = parseInt((v.textContent.match(/\d+/) || [0])[0], 10);
    v.textContent = 'About ' + (total - optMin) + ' minutes, plus ' + optMin + ' in ' + n + ' optional section' + (n === 1 ? '' : 's');
  });
  window.__proto = { n: n, optMin: optMin };
})();
