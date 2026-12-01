(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // Smooth scroll: the template's Lenis block (intensity 20 = duration 2 s)
  if (!reduced && window.Lenis) window.lenis = new Lenis({ smoothWheel: true, duration: 2, autoRaf: true, anchors: true, allowNestedScroll: true });

  // Appear on view: in view once `amount` of the element (or of the viewport, if it is taller) is visible
  const thresholds = Array.from({ length: 100 }, (_, i) => i / 100);
  const appear = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target, amount = parseFloat(el.getAttribute('data-appear-amount') ?? '0.5');
      if (e.boundingClientRect.height && e.intersectionRect.height / Math.min(e.boundingClientRect.height, innerHeight) < amount) continue;
      el.style.transitionDelay = (el.getAttribute('data-appear') || '0') + 's';
      el.classList.add('in');
      appear.unobserve(el);
    }
  }, { threshold: thresholds });
  $$('[data-appear]').forEach((el) => appear.observe(el));

  // Load entrance: after two frames, so the start state is painted first
  requestAnimationFrame(() => requestAnimationFrame(() => $$('[data-load]').forEach((el) => {
    el.style.transitionDelay = (el.getAttribute('data-load') || '0') + 's';
    el.classList.add('in');
  })));

  // Hero slideshow: 3 photos, fade 1.4 s, new photo zooms 1.08 -> 1, next one every 5 s (a click restarts the timer)
  (() => {
    const slides = $$('.hs-slide'), dots = $$('.hs-dot');
    if (slides.length < 2) return;
    let cur = 0, timer = 0;
    const go = (i) => {
      if (i === cur) return;
      const old = slides[cur], next = slides[i];
      old.classList.remove('is-on');
      setTimeout(() => old.classList.remove('zoom'), 1400);
      next.classList.remove('zoom'); void next.offsetWidth;
      next.classList.add('is-on', 'zoom');
      if (next.querySelector('img').loading === 'lazy') next.querySelector('img').loading = 'eager';
      dots.forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
      cur = i; start();
    };
    const start = () => { clearInterval(timer); if (!reduced) timer = setInterval(() => go((cur + 1) % slides.length), 5000); };
    dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
    start();
  })();

  // Tickers: move left while on screen (service strip 40 px/s, review strip 30 px/s), seamless wrap at one set
  const ticker = (ul, speed) => {
    if (!ul || reduced) return;
    let kids = [...ul.children];
    const half = kids.length / 2;
    const cloned = kids.length > 2 && Number.isInteger(half) && /-2$/.test(kids[half].className);
    if (!cloned) kids.forEach((k) => { const c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); ul.appendChild(c); });
    kids = [...ul.children];
    const n = kids.length / 2;
    let x = 0, last = 0, on = false, setW = 0;
    const measure = () => { ul.style.transform = 'translateX(0)'; setW = kids[n].getBoundingClientRect().left - kids[0].getBoundingClientRect().left; };
    const tick = (t) => {
      if (!on) { last = 0; return; }
      if (last) { x = (x + speed * (t - last) / 1000) % (setW || 1); ul.style.transform = `translateX(${-x}px)`; }
      last = t; requestAnimationFrame(tick);
    };
    new IntersectionObserver((es) => { on = es[0].isIntersecting; if (on) { measure(); ul.style.transform = `translateX(${-x}px)`; requestAnimationFrame(tick); } }, { rootMargin: '100px' }).observe(ul.parentElement);
    addEventListener('resize', () => { if (on) measure(); });
  };
  ticker($('.service-ticker-ul'), 40);
  ticker($('.review-ticker-ul'), 30);

  // Expanding gallery: hover or focus opens a panel; the row becomes a column below 700 px
  (() => {
    const row = $('[data-gallery]');
    if (!row) return;
    const panels = $$('.ex-panel', row);
    const ease = 'cubic-bezier(0.16, 1, 0.3, 1)';
    const stack = () => { row.dataset.stack = row.getBoundingClientRect().width < 700 ? '1' : '0'; };
    stack(); new ResizeObserver(stack).observe(row);
    const open = (i) => panels.forEach((p, k) => p.classList.toggle('is-open', k === i));
    panels.forEach((p, i) => { p.addEventListener('mouseenter', () => open(i)); p.addEventListener('focus', () => open(i)); });
    if (reduced) return;
    // reveal: each panel rises 80 px and fades in, 0.08 s apart, once 20% of the row is on screen
    panels.forEach((p, i) => { p.style.transition = `flex-grow 0.7s ${ease}, opacity 1.1s ${ease} ${i * 0.08}s, transform 1.1s ${ease} ${i * 0.08}s`; });
    row.classList.add('rise');
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { row.classList.remove('rise'); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(row);
  })();

  // Review stage: each review sits on its .rv-sel button as data-quote, data-name, data-service, data-photo and data-alt. Next one every 7 s, a click picks one.
  (() => {
    const fig = $('figure.quote-group'), photo = $('.client-photo img'), sels = $$('.rv-sel');
    if (!fig || !photo || sels.length < 2) return;
    const box = photo.closest('.client-photo');
    let cur = 0, timer = 0;
    const go = (i) => {
      if (i === cur) return;
      cur = i;
      sels.forEach((s, k) => { s.classList.toggle('is-active', k === i); s.setAttribute('aria-pressed', String(k === i)); });
      const swap = () => {
        const d = sels[i].dataset;
        $('p', fig).textContent = d.quote; $('h3', fig).textContent = d.name; $('figcaption p', fig).textContent = d.service;
        photo.src = d.photo; photo.alt = d.alt;
        fig.classList.remove('rv-out'); box.classList.remove('rv-out');
      };
      if (reduced) return swap();
      fig.classList.add('rv-out'); box.classList.add('rv-out');
      setTimeout(swap, 300);
      start();
    };
    const start = () => { clearInterval(timer); if (!reduced) timer = setInterval(() => go((cur + 1) % sels.length), 7000); };
    sels.forEach((s, k) => { s.setAttribute('aria-pressed', String(k === 0)); s.addEventListener('click', () => go(k)); });
    start();
  })();

  // Scroll reveal statement: each word fades from 0.16 to 1 as the line scrolls from 85% to 40% of the screen
  (() => {
    const h = $('.studio-intro-heading');
    if (!h || reduced) return;
    const words = $$('.studio-intro-heading-span > span', h), M = words.length;
    let queued = false;
    const update = () => {
      queued = false;
      const r = h.getBoundingClientRect(), vh = innerHeight;
      const p = clamp((0.85 * vh - r.top) / (0.45 * vh + r.height));
      words.forEach((w, k) => { const a = k / M, b = Math.min(1, (k + 1) / M); w.style.opacity = 0.16 + 0.84 * clamp((p - a) / (b - a)); });
    };
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
  })();

  // Nav: four states. Scrolled once the Studio section (or, without one, the bottom of the hero) reaches the page top (a crossing either way also closes the menu).
  // A change animates the bar's height + colour as a spring (0.55 s) while its children already sit at their final spots, clipped.
  (() => {
    const nav = $('.site-nav'), svc = $('#studio') || $('.hero');
    if (!nav) return;
    const bars = $$('.phone-close, .tablet-close, .desktop', nav);
    const toggles = $$('.menu-toggle, .tablet-close-menu-toggle', nav);
    const spring = getComputedStyle(nav).getPropertyValue('--spring').trim() || 'ease-out';
    let open = false, scrolled = false, closing = 0;
    const visibleBar = () => bars.find((b) => b.offsetHeight);
    const threshold = () => (!svc ? Infinity : svc.id === 'studio' ? svc.getBoundingClientRect().top + scrollY - 1 : svc.getBoundingClientRect().bottom + scrollY - 1);
    const paint = () => {
      nav.toggleAttribute('data-open', open);
      nav.toggleAttribute('data-scrolled', scrolled);
      toggles.forEach((t) => {
        t.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); t.setAttribute('aria-expanded', String(open));
      });
    };
    const change = (next, animate = true) => {
      const bar = visibleBar(), h0 = bar ? bar.offsetHeight : 0, c0 = bar ? getComputedStyle(bar).backgroundColor : '';
      const wasOpen = open;
      ({ open, scrolled } = next); paint();
      if (!bar || !animate || reduced) return;
      const h1 = bar.offsetHeight, c1 = getComputedStyle(bar).backgroundColor;
      if (h0 === h1 && c0 === c1) return;
      if (wasOpen && !open) { nav.setAttribute('data-closing', ''); closing++; }
      const a = bar.animate({ height: [h0 + 'px', h1 + 'px'], backgroundColor: [c0, c1] }, { duration: 550, easing: spring });
      a.onfinish = a.oncancel = () => { if (wasOpen && !open && !--closing) nav.removeAttribute('data-closing'); };
    };
    toggles.forEach((t) => t.addEventListener('click', () => change({ open: !open, scrolled })));
    $$('.nav-panel a', nav).forEach((a) => a.addEventListener('click', () => change({ open: false, scrolled })));
    addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !open) return;
      change({ open: false, scrolled });
      const t = toggles.find((x) => x.getClientRects().length); if (t) t.focus();
    });
    const onScroll = () => { const s = scrollY >= threshold(); if (s !== scrolled) change({ open: false, scrolled: s }); };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', () => { if (open && matchMedia('(min-width: 1200px)').matches) change({ open: false, scrolled }, false); });
    scrolled = scrollY >= threshold(); paint();
  })();

  // Your Visit (desktop only): the stage is pinned while five step cards rise in. Card k follows marker k: progress =
  // (viewport height - marker top) / marker height, clamped; opacity = progress, translateY = 800 (1 - progress).
  // The value chases that target as a critically damped spring (omega 7.1/s, about 0.8 s to settle).
  (() => {
    const cards = $$('.block-desktop .block-steps-div > article'), marks = $$('.block-desktop [class^="scroll-marker-"]').slice(0, cards.length);
    if (!cards.length || marks.length < cards.length) return;
    const wide = matchMedia('(min-width: 1200px)');
    const OMEGA = 7.1;
    const cur = cards.map(() => 0), vel = cards.map(() => 0);
    let target = cards.map(() => 0), raf = 0, last = 0;
    const paint = () => cards.forEach((c, i) => {
      if (!wide.matches) { c.style.opacity = ''; c.style.transform = ''; return; }
      c.style.opacity = cur[i].toFixed(4); c.style.transform = `translateY(${(800 * (1 - cur[i])).toFixed(2)}px)`;
    });
    const aim = () => { target = marks.map((m) => { const r = m.getBoundingClientRect(); return clamp((innerHeight - r.top) / r.height); }); };
    const step = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      let moving = false;
      cur.forEach((x, i) => {
        const d = x - target[i], a = -OMEGA * OMEGA * d - 2 * OMEGA * vel[i];
        vel[i] += a * dt; cur[i] = x + vel[i] * dt;
        if (Math.abs(cur[i] - target[i]) > 0.0005 || Math.abs(vel[i]) > 0.0005) moving = true; else { cur[i] = target[i]; vel[i] = 0; }
      });
      paint(); raf = moving ? requestAnimationFrame(step) : 0;
    };
    const onScroll = () => { aim(); if (reduced) { cur.splice(0, cur.length, ...target); paint(); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    aim(); cur.splice(0, cur.length, ...target); paint();
  })();

  // Heading word reveal: every word starts at opacity 0, 40 px down, blur 8 px and springs in (omega 15/s), 60 ms after the word before it,
  // once any part of the heading is on screen.
  (() => {
    if (reduced) return;
    const spring = 'linear(0, 0.1386, 0.3732, 0.5803, 0.7326, 0.8352, 0.9008, 0.9414, 0.9658, 0.9803, 0.9887, 0.9936, 0.9964, 0.998, 0.9989, 0.9994, 0.9997, 0.9998, 0.9999, 0.9999, 1)';
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.querySelectorAll('.ws').forEach((w, i) => {
        w.animate({ opacity: [0.001, 1], transform: ['translateY(40px)', 'none'], filter: ['blur(8px)', 'blur(0px)'] }, { duration: 1300, delay: i * 60, easing: spring, fill: 'backwards' }).onfinish = () => w.classList.remove('ws');
      });
    }));
    $$('h2').filter((h) => !h.matches('.studio-intro-heading')).forEach((h) => {
      const words = $$('span', h).filter((s) => !s.querySelector('span') && s.textContent.trim());
      if (words.length < 2) return;
      words.forEach((w) => w.classList.add('ws'));
      io.observe(h);
    });
  })();

  // Accordion rows, one open at a time; height tweens (550 ms services, 380 ms FAQ).
  const accordion = (attr, hit, ms) => {
    const rows = $$(`[data-${attr}]`);
    if (!rows.length) return;
    const sync = () => rows.forEach((r) => $$('button', r).forEach((b) => b.setAttribute('aria-expanded', String(r.dataset[attr] === 'open'))));
    const toggle = (row) => {
      const open = row.dataset[attr] !== 'open';
      const had = row.contains(document.activeElement) ? document.activeElement : null;
      const before = rows.map((r) => r.offsetHeight);
      rows.forEach((r) => { r.dataset[attr] = r === row && open ? 'open' : 'closed'; });
      sync();
      if (had && !had.getClientRects().length) { const b = $$('button', row).find((x) => x.getClientRects().length); if (b) b.focus(); }
      if (reduced) return;
      rows.forEach((r, i) => {
        const h1 = r.offsetHeight;
        if (before[i] === h1) return;
        r.style.overflow = 'clip';
        r.animate({ height: [before[i] + 'px', h1 + 'px'] }, { duration: ms, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' }).onfinish = () => { r.style.overflow = ''; };
      });
    };
    rows.forEach((r) => r.addEventListener('click', (e) => {
      if (!e.target.closest('a') && e.target.closest(hit)) toggle(r);
    }));
    sync();
  };
  accordion('acc', '.header, .services-header, .phone-closed, .closed', 550);
  accordion('faq', '.faq-header, .faq-closed', 380);
  // Booking form: never posts anywhere; it opens WhatsApp with a prefilled message.
  $$('form[data-wa]').forEach((form) => form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (n) => (form.elements[n] ? form.elements[n].value.trim() : '');
    const what = v('service') && v('service') !== 'Not sure yet' ? v('service').toLowerCase() : 'a session';
    let text = 'Hi Scalp & Soul Space, I would like to ask about ' + what + '.';
    if (v('day')) text += ' I am free on: ' + v('day') + '.';
    if (v('message')) text += ' ' + v('message');
    if (v('name')) text += ' (' + v('name') + ')';
    if (v('phone')) text += ' My number: ' + v('phone') + '.';
    window.open(form.getAttribute('data-wa') + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }));
})();
