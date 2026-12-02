/* Cool Blues: decoded motion. Springs are critically damped (omega per element). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var now = function () { return performance.now() / 1000; };
  // children of a list, looking through the [data-instatic-loop] wrapper the CMS renders around looped items
  function kids(el) {
    var out = [];
    if (el) Array.prototype.forEach.call(el.children, function (c) {
      if (c.hasAttribute('data-instatic-loop')) out = out.concat(kids(c)); else out.push(c);
    });
    return out;
  }
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  // critically damped spring progress 0..1 after t seconds
  var spring = function (t, w) { return t <= 0 ? 0 : 1 - (1 + w * t) * Math.exp(-w * t); };

  /* appear(el, {o, y, s}, start (s since navigation), omega): opacity/translateY/scale spring-in */
  function appear(el, from, start, w) {
    if (!el) return;
    var o0 = from.o == null ? 0.001 : from.o, y0 = from.y || 0, s0 = from.s == null ? 1 : from.s;
    function set(p) {
      el.style.opacity = o0 + (1 - o0) * p;
      var tr = [];
      if (y0) tr.push('translateY(' + (y0 * (1 - p)).toFixed(3) + 'px)');
      if (s0 !== 1) tr.push('scale(' + (s0 + (1 - s0) * p).toFixed(5) + ')');
      el.style.transform = tr.length ? tr.join(' ') : 'none';
    }
    if (reduce) return;
    set(0);
    (function f() {
      var p = spring(now() - start, w);
      if (p > 0.9995) { el.style.opacity = ''; el.style.transform = ''; return; }
      set(p); requestAnimationFrame(f);
    })();
  }
  function scaleIn(el, s0, start, w) {
    if (!el || reduce) return;
    (function f() {
      var p = spring(now() - start, w);
      if (p > 0.9995) { el.style.transform = ''; return; }
      el.style.transform = 'scale(' + (s0 + (1 - s0) * p).toFixed(5) + ')'; requestAnimationFrame(f);
    })();
  }

  /* ---- hero entrance ---- */
  scaleIn($(".hero-background-image-div"), 1.2, 0, 1.25);
  appear($('.site-header'), { y: -40 }, 0.1, 8);
  /* hero photo parallax: the original moves the photo down at half the scroll speed (measured dy = 0.5 * scrollY at 1440) */
  (function () {
    var bg = $('.hero-background-image'), hero = $('.hero-section'); if (!bg || !hero || reduce) return;
    function par() { var y = Math.min(scrollY, hero.offsetHeight + 200); bg.style.transform = y > 0 ? 'translateY(' + (y * 0.5).toFixed(1) + 'px)' : ''; }
    addEventListener('scroll', par, { passive: true }); par();
  })();
  appear($('.hero-eyebrow-badge'), { y: -20 }, 0.12, 11);
  appear($('.hero-section-text-2'), { y: 20 }, 0.7, 9);
  appear($('.explore-services-button'), { y: 20 }, 1.25, 9);
  appear($('.customer-stats-card'), { y: 50, s: 0.5 }, 1.85, 8);
  appear($('.hero-divider'), { y: 50, s: 0.8 }, 2.1, 11);
  // heading: per-character rise
  $$('.heading-span-span').forEach(function (c, i) { appear(c, { y: 10, o: 0 }, 0.37 + i * 0.04, 10); });

  /* ---- counters ---- */
  function counter(el, start) {
    var spacer = el.previousElementSibling, txt = spacer ? spacer.textContent.trim() : el.textContent.trim();
    var m = txt.match(/^([^\d]*)([\d.,]+)(.*)$/); if (!m) return;
    var pre = m[1], target = parseFloat(m[2].replace(/,/g, '')), suf = pre ? m[3] : m[3];
    if (reduce) { el.textContent = txt; return; }
    el.textContent = pre + '0' + suf;
    var run = function (t0) {
      (function f() {
        var p = spring(now() - t0, 8.3);
        if (p > 0.9995) { el.textContent = txt; return; }
        el.textContent = pre + Math.round(target * p) + suf; requestAnimationFrame(f);
      })();
    };
    if (start != null) return run(start);
    if (!('IntersectionObserver' in window)) return run(now());
    var io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { io.disconnect(); run(now()); }
    });
    io.observe(el);
  }
  $$('.stat-counter').forEach(function (sc) {
    var el = sc.children[1]; if (!el) return;
    counter(el, sc.closest('.hero-section') ? 0.37 : null);
  });

  /* ---- scroll header: slides in once the hero has been scrolled past, then stays ---- */
  (function () {
    var sh = $('.scroll-header'), hero = $('.hero-section'); if (!sh || !hero) return;
    var shown = false;
    function check() {
      var limit = hero.getBoundingClientRect().bottom + scrollY - 4;
      if (shown || scrollY < limit) return;
      shown = true; var t0 = now();
      (function f() {
        var p = spring(now() - t0, 14);
        if (p > 0.9995) { sh.style.opacity = 1; sh.style.transform = 'none'; return; }
        sh.style.opacity = p; sh.style.transform = 'translateY(' + (-150 * (1 - p)).toFixed(3) + 'px)'; requestAnimationFrame(f);
      })();
    }
    addEventListener('scroll', check, { passive: true }); check();
  })();

  /* ---- marquees: ul moves at `speed` px/s (dir -1 left, +1 right); each li wraps by one full loop width ---- */
  function marquee(ul, speed, dir) {
    if (!ul) return;
    var t0 = now();
    function tick() {
      var lis = $$('li', ul).filter(function (l) { return getComputedStyle(l).display !== 'none'; });
      if (lis.length) {
        var gap = parseFloat(getComputedStyle(ul).columnGap) || 0;
        lis.forEach(function (l) { l.style.transform = ''; });
        var first = lis[0].offsetLeft, last = lis[lis.length - 1];
        var total = last.offsetLeft + last.offsetWidth + gap - first;
        var sh = reduce ? 0 : dir * (now() - t0) * speed;
        lis.forEach(function (l) {
          var m = -Math.floor((l.offsetLeft - first + sh + l.offsetWidth) / total);
          if (m) l.style.transform = 'translateX(' + (m * total) + 'px)';
        });
        ul.style.transform = 'translateX(' + sh.toFixed(2) + 'px)';
      }
      requestAnimationFrame(tick);
    }
    tick();
  }
  marquee($('.logos-ul'), 60, -1);
  marquee($('.ticker-track-ul'), 60, -1);
  marquee($('.area-pills-row-ul'), 30, -1);
  marquee($('.service-areas-section-area-pills-row-ul'), 30, 1);

  /* ---- services tabs: colours spring (omega 15), panel rises in (24px, omega 15) ---- */
  (function () {
    var tabs = kids($('.tabs')), panels = kids($('.services-content')).slice(1); if (!tabs.length || tabs.length !== panels.length) return;
    var BG = { on: [255, 255, 255], off: [16, 37, 51] }, FG = { on: [27, 40, 48], off: [255, 255, 255] };
    var mix = function (a, b, p) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * p); }).join(',') + ')'; };
    function paint(tab, to) { // to: 1 active, 0 inactive
      var txt = $('p', tab), t0 = now(), from = tab._v == null ? to : tab._v; tab._v = to;
      if (reduce) from = to;
      (function f() {
        var p = spring(now() - t0, 15), k = from + (to - from) * p;
        if (tab._v !== to) return;
        tab.style.backgroundColor = mix(BG.off, BG.on, k);
        if (txt) txt.style.color = mix(FG.off, FG.on, k);
        if (p < 0.9995 && !reduce) requestAnimationFrame(f);
      })();
    }
    var cur = 0;
    tabs.forEach(function (tab, i) { tab._v = i === 0 ? 1 : 0; });
    panels.forEach(function (p, i) { p.hidden = i !== 0; p.style.display = i === 0 ? 'block' : 'none'; });
    function select(n) {
      if (n === cur) return; cur = n;
      tabs.forEach(function (t, i) { paint(t, i === n ? 1 : 0); t.setAttribute('aria-selected', i === n); });
      panels.forEach(function (p, i) {
        var on = i === n;
        p.hidden = !on; p.style.display = on ? 'block' : 'none';
        if (on) appear(p, { y: 24, o: 0 }, now(), 15);
      });
    }
    tabs.forEach(function (tab, i) {
      tab.style.cursor = 'pointer';
      tab.addEventListener('click', function () { select(i); });
      tab.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(i); } });
    });
  })();

  /* ---- reviews slider: slides shift by one pitch (spring omega 12); next from the last rewinds to the first, prev at the first does nothing ---- */
  (function () {
    var art = $('.review-slider article'); if (!art) return;
    var slides = $$(':scope > div[class^="slide-"]', art); if (slides.length < 2) return;
    var k = 0, off = 0, raf = 0;
    var pitch = function () { return slides[2].offsetLeft - slides[1].offsetLeft; };
    function render() { var x = -off * pitch(); slides.forEach(function (s) { s.style.translate = off ? x.toFixed(2) + 'px 0' : ''; }); }
    function go(n) {
      if (n === k) return;
      var from = off, to = n, t0 = now(); k = n; cancelAnimationFrame(raf);
      if (reduce) { off = to; render(); return; }
      (function f() {
        var p = spring(now() - t0, 12);
        off = p > 0.9995 ? to : from + (to - from) * p; render();
        if (p <= 0.9995) raf = requestAnimationFrame(f);
      })();
    }
    var prev = $('.previous', art.parentNode), next = $('.next', art.parentNode);
    if (prev) prev.addEventListener('click', function () { go(Math.max(0, k - 1)); });
    if (next) next.addEventListener('click', function () { go((k + 1) % slides.length); });
    addEventListener('resize', render);
    [prev, next].forEach(function (b) {
      if (!b) return;
      var row = $('.reviews-section-arrow-icon', b), glyphs = row ? row.children : [];
      if (glyphs[1]) glyphs[1].style.backgroundColor = '#fff';
      b._v = 0;
      function to(v) {
        var from = b._v, t0 = now(); b._v = v;
        (function f() {
          var p = spring(now() - t0, 16), k2 = from + (v - from) * p;
          if (b._v !== v) return;
          b.style.backgroundColor = 'rgb(' + [247 + (232 - 247) * k2, 248 + (108 - 248) * k2, 246 + (49 - 246) * k2].map(Math.round).join(',') + ')';
          if (row) row.style.transform = 'translateX(' + (-27 * k2).toFixed(2) + 'px)';
          if (p < 0.9995) requestAnimationFrame(f);
        })();
      }
      b.addEventListener('pointerenter', function () { to(1); });
      b.addEventListener('pointerleave', function () { to(0); });
    });
  })();

  /* ---- about heading: characters fade in with scroll ---- */
  (function () {
    var p = $('.about-section-text-3'); if (!p) return;
    var chars = $$('.char', p), N = chars.length;
    function upd() {
      var r = p.getBoundingClientRect(), vh = innerHeight;
      var t = clamp((0.9 * vh - r.top) / (0.4 * vh + r.height), 0, 1);
      for (var i = 0; i < N; i++) chars[i].style.opacity = (0.1 + 0.9 * clamp(t * N - i, 0, 1)).toFixed(3);
    }
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  })();

  /* ---- entrance states baked in the CSS (opacity 0, shifted, scaled): spring to rest when the element comes into view ---- */
  function reveal(el, omega, o0, y0, s0, force) {
    if (innerWidth < 1200 && !force) return null; // the tablet and phone variants have no entrance
    var p = 0, tgt = 0, run = false, last = 0;
    function paint() {
      if (p === 1) { el.style.opacity = el.style.transform = ''; return; }
      el.style.opacity = (o0 + (1 - o0) * p).toFixed(4);
      el.style.transform = 'translateY(' + (y0 * (1 - p)).toFixed(3) + 'px) scale(' + (s0 + (1 - s0) * p).toFixed(5) + ')';
    }
    function step() {
      var t = now(), dt = Math.min(0.05, t - last); last = t;
      p += (tgt - p) * (1 - Math.exp(-omega * dt));
      if (Math.abs(tgt - p) < 0.0008) { p = tgt; paint(); run = false; return; }
      paint(); requestAnimationFrame(step);
    }
    if (reduce) return null;
    paint();
    return function (to) { tgt = to; if (!run) { run = true; last = now(); requestAnimationFrame(step); } };
  }
  /* reviews-mission-row, why-choose-us-section-text, how-we-work-text-3 and the three eyebrow badges never reveal on the original: they stay at the entrance state (site.css) */
  [['brands-row', 0, 9, 1], ['service-areas-image', 1, 50, 1]].concat(['pricing-section-text-2', 'service-areas-section-text', 'about-divider'].map(function (c) { return [c, 0, 50, 0.8]; })).forEach(function (d) {
    $$('.' + d[0]).forEach(function (el) {
      var go = reveal(el, 4.8, d[1], d[2], d[3], d[0] === 'brands-row'); if (!go || !('IntersectionObserver' in window)) return;
      var back = d[0] === 'brands-row'; // the original re-hides the brands row when it leaves the screen; the other entrances play once
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { if (!back) io.disconnect(); go(1); } else if (back) go(0); }, { rootMargin: '0px 0px -55px 0px' }); // the original starts an entrance once the element is ~55px inside the screen
      io.observe(el);
    });
  });

  /* ---- phone/tablet menu: the button toggles a drop-down panel, hamburger <-> X ---- */
  (function () {
    var btn = $('.menu-button'), nav = $('.mobile-menu'); if (!btn || !nav) return;
    var burger = btn.innerHTML;
    var x = '<svg class="menu-icon" role="presentation" viewBox="0 0 24 24"><g><path d="M 0 0 L 12 12 M 12 0 L 0 12" fill="none" stroke-linecap="round" stroke-width="2" stroke="rgb(255,255,255)" transform="translate(6 6)"></path></g></svg>';
    function set(open) {
      nav.hidden = !open; btn.classList.toggle('is-open', open); btn.innerHTML = open ? x : burger;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && !reduce) appear(nav, { y: -8, o: 0 }, now(), 18);
    }
    btn.addEventListener('click', function () { set(nav.hidden); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    addEventListener('resize', function () { if (innerWidth >= 1200) set(false); });
  })();

  /* ---- button hover fills: a circle grows from its resting spot to cover the button (smoothing k 8); text, badge and phone icon follow ---- */
  (function () {
    var DARK = [27, 40, 48], ORANGE = [232, 108, 50], WHITE = [255, 255, 255];
    var END = { 'hover-fill': 42, 'footer-content-hover-fill': 81, 'block-hover-fill': 253, 'about-section-hover-fill': 253, 'hero-section-hover-fill': 223, 'pricing-section-hover-fill': 704 };
    // per button class: [fill colour at the end, text colour at the end or null, badge colour at the end or null]
    var BY = {
      'header-button': [ORANGE, WHITE, DARK], 'call-button-orange': [DARK, null, ORANGE], 'call-button-white-bg': [DARK, null, ORANGE],
      'primary-with-arrow': [WHITE, DARK, null], 'secondary': [ORANGE, WHITE, null], 'primary': [DARK, null, null],
      'header-style': [ORANGE, null, null], 'footer-style': [ORANGE, null, null]
    };
    var rgb = function (s) { var m = s.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0]; };
    var mix = function (a, b, k) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join(',') + ')'; };
    $$('[class*="hover-fill"]').forEach(function (fill) {
      var a = fill.closest('a,button'); if (!a || fill._hf) return;
      var cfg = null; Object.keys(BY).forEach(function (k) { if (!cfg && Array.prototype.some.call(a.classList, function (c) { return c === k || c.slice(-k.length - 1) === '-' + k; })) cfg = BY[k]; });
      // looped plan cards all carry the first card's classes: the second (featured) card uses the dark button
      var pcard = a.closest('.pricing-cards-div'); if (pcard && kids(pcard.parentNode).indexOf(pcard) === 1) cfg = BY['primary'];
      var D = END[Array.prototype.filter.call(fill.classList, function (c) { return END[c]; })[0]]; var hero = fill.classList.contains('hero-section-hover-fill'); if (!cfg || !D) return;
      fill._hf = 1;
      var arr = a.querySelector('.arrow-icon'), g = arr ? arr.children : [];
      var txt = $('p', a), badge = $('[class*="icon-badge"]', a), phone = $('[class*="phone-icon"]', a);
      var p = 0, tgt = 0, run = false, last = 0, rest = null, c0 = null, t0c = null, b0 = null;
      function frame() {
        var t = now(), dt = Math.min(0.05, t - last); last = t;
        p += (tgt - p) * (1 - Math.exp(-8 * dt));
        if (Math.abs(tgt - p) < 0.0008) { p = tgt; run = false; }
        var d = rest.d + (D - rest.d) * p, cx = rest.cx + (rest.ex - rest.cx) * p, cy = rest.cy + (rest.ey - rest.cy) * p;
        fill.style.width = fill.style.height = d.toFixed(2) + 'px'; fill.style.left = (cx - d / 2).toFixed(2) + 'px'; fill.style.top = (cy - d / 2).toFixed(2) + 'px';
        fill.style.right = fill.style.bottom = 'auto'; fill.style.transform = 'none'; fill.style.backgroundColor = mix(c0, cfg[0], Math.min(1, p * 1.4));
        if (txt && cfg[1]) txt.style.color = mix(t0c, cfg[1], p);
        if (badge && cfg[2]) badge.style.backgroundColor = mix(b0, cfg[2], p);
        if (g.length > 1) { g[0].style.translate = (20 * p).toFixed(2) + 'px ' + (20 * p).toFixed(2) + 'px'; g[1].style.translate = (20 * p).toFixed(2) + 'px ' + (20 * p).toFixed(2) + 'px'; g[1].style.backgroundColor = mix(WHITE, DARK, p); if (txt) txt.style.translate = (-8 * p).toFixed(2) + 'px 0'; }
        if (phone) phone.style.transform = 'translateX(' + (-24 * p).toFixed(2) + 'px)';
        if (run) requestAnimationFrame(frame);
      }
      function to(v) {
        if (!rest) {
          var ar = a.getBoundingClientRect(), fr = fill.getBoundingClientRect(); if (!fr.width) return;
          rest = { d: fr.width, cx: fr.left - ar.left + fr.width / 2, cy: fr.top - ar.top + fr.height / 2, ex: ar.width / 2, ey: ar.height / 2 };
          if (fill.className.indexOf('pricing') > -1) rest.ey = 222;
          if (hero) D = Math.round(a.offsetWidth * 1.2);
          if (hero && a.className.indexOf('not-found') > -1) { D = 200; rest.ey = 13; }
          c0 = rgb(getComputedStyle(fill).backgroundColor); if (txt) t0c = rgb(getComputedStyle(txt).color); if (badge) b0 = rgb(getComputedStyle(badge).backgroundColor);
        }
        tgt = v; if (reduce) { p = v; frame(); return; } if (!run) { run = true; last = now(); requestAnimationFrame(frame); }
      }
      a.addEventListener('pointerenter', function () { to(1); });
      a.addEventListener('pointerleave', function () { if (rest) to(0); });
    });
  })();

  /* ---- FAQ accordion: one open at a time, clicking the open one does nothing; answer height springs (omega 20) ---- */
  (function () {
    var list = $('.faq-list > div'); if (!list) return;
    var items = kids(list); if (items.length < 2) return;
    function roles(it) {
      var inner = it.children[0], content = inner.children[0], qrow = content.children[0];
      return [inner, content, qrow.children[0], qrow.children[1], content.children[1].children[0]];
    }
    var closedCls = items.map(function (it, i) { return roles(i === 0 ? items[1] : it).map(function (e) { return e.className; }); });
    // the open look (first item as drawn on the original), by role: item, content, question text, chevron, answer text
    var openCls = ['open', 'faq-section-faq-content', 'faq-section-text-3', 'akar-icons-chevron-down-small', 'faq-section-text-3'];
    roles(items[0]).forEach(function (e, k) { e.className = openCls[k]; });
    var cur = 0;
    function anim(answer, from, to) {
      if (reduce) return;
      var t0 = now(); answer.style.height = from + 'px';
      (function f() {
        var p = spring(now() - t0, 20);
        if (p > 0.9995) { answer.style.height = ''; return; }
        answer.style.height = Math.max(0, from + (to - from) * p).toFixed(2) + 'px'; requestAnimationFrame(f);
      })();
    }
    function setState(i, open) {
      var r = roles(items[i]), ans = r[1].children[1], cls = open ? openCls : closedCls[i];
      var h0 = ans.getBoundingClientRect().height;
      r.forEach(function (e, k) { e.className = cls[k]; });
      anim(ans, h0, ans.getBoundingClientRect().height);
    }
    items.forEach(function (it, i) {
      var inner = it.children[0]; inner.style.cursor = 'pointer';
      inner.addEventListener('click', function () { if (i === cur) return; var o = cur; cur = i; setState(o, false); setState(i, true); });
    });
  })();

  /* ---- how we work: the four step labels show up one after another as the photo stays pinned (scroll-linked, reversible) ---- */
  (function () {
    var sec = $('#how-we-work'), steps = [1, 2, 3, 4].map(function (n) { return $('.step-' + n); }).filter(Boolean);
    if (!sec || steps.length < 4) return;
    var go = steps.map(function (s) { return reveal(s, 8, 0, 40, 0.95); }), at = [-65, -465, -865, -1265], on = [0, 0, 0, 0];
    function upd() {
      var top = sec.getBoundingClientRect().top;
      at.forEach(function (th, i) { var v = top <= th ? 1 : 0; if (go[i] && v !== on[i]) { on[i] = v; go[i](v); } });
    }
    addEventListener('scroll', upd, { passive: true }); upd();
  })();

  /* ---- why choose us: cards ease in as the columns rise; once the row is stuck for ~620px, the side columns slide out from behind the image (spring) ---- */
  (function () {
    var row = $('.why-choose-us-reveal-row'); if (!row || reduce) return;
    var L = $('.left-card-column', row), R = $('.right-card-column', row), img = $('.why-choose-us-image', row);
    if (!L || !R || !img) return;
    var cards = $$('article', row), p = 0, last = now();
    function upd() {
      var t = now(), dt = Math.min(0.05, t - last); last = t;
      if (innerWidth >= 1200) {
        var top = row.getBoundingClientRect().top;
        var e = Math.min(4, Math.exp((top - 445) / 105));
        cards.forEach(function (c) {
          c.style.transform = e < 0.002 ? '' : 'translateY(' + (13.2 * e).toFixed(2) + 'px) scale(' + (1 - 0.0528 * e).toFixed(4) + ')';
          c.style.opacity = e < 0.002 ? '' : Math.max(0, 1 - 0.26 * e).toFixed(3);
        });
        // the row sticks at top 140 from scroll ~4205; the reveal fires ~620px of scroll later
        var track = row.parentNode.getBoundingClientRect().top;
        var tgt = track <= -530 ? 1 : 0;
        p += (tgt - p) * (1 - Math.exp(-8 * dt));
        var x = 210 * (1 - p);
        L.style.translate = x.toFixed(2) + 'px 0'; R.style.translate = (-x).toFixed(2) + 'px 0';
        img.style.opacity = p.toFixed(3); img.style.transform = 'scale(' + (0.6 + 0.4 * p).toFixed(4) + ')';
      } else {
        [L, R, img].forEach(function (n) { n.style.translate = n.style.opacity = n.style.transform = ''; });
        cards.forEach(function (c) { c.style.transform = c.style.opacity = ''; });
      }
      requestAnimationFrame(upd);
    }
    upd();
  })();
})();
