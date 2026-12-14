(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const light = !!document.querySelector('.not-found, .back-link');

  // ---- Appear on view: in view once the visible part reaches amount x min(height, viewport height) ----
  const thresholds = Array.from({ length: 100 }, (_, i) => i / 100);
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      const rect = entry.boundingClientRect;
      const amount = parseFloat(el.getAttribute('data-appear-amount') ?? '0.15');
      const inView = rect.height === 0 || entry.intersectionRect.height / Math.min(rect.height, innerHeight) >= amount;
      if (!inView) continue;
      // the copy hydrates about 0.15 s after first paint, so what is already on screen at load starts that much later
      // (the lighter pages, an article and the 404, hydrate sooner: 0.05 s)
      const lateStart = performance.now() < 900 ? (light ? 0.05 : 0.15) : 0;
      el.style.transitionDelay = (parseFloat(el.getAttribute('data-appear') || '0') + lateStart) + 's';
      el.classList.add('in');
      observer.unobserve(el);
    }
  }, { threshold: thresholds, rootMargin: '0px' });
  document.querySelectorAll('[data-appear]').forEach((el) => observer.observe(el));

  // ---- Tickers: each item rides a ring (it jumps one set width to the right once it has left on the left) ----
  const rings = [['.ticker-ul', 45], ['.reviews-cms-ticker-ul', 38]];
  if (!reduced) {
    for (const [sel, speed] of rings) {
      const ul = document.querySelector(sel);
      if (!ul) continue;
      const items = [...ul.children];
      let pos = 0, last = 0, setW = 0, live = false, lefts = [];
      const gap = () => parseFloat(getComputedStyle(ul).columnGap) || 0;
      const measure = () => {
        items.forEach((li) => { li.style.transform = ''; });
        lefts = items.map((li) => li.offsetLeft);
        const lastLi = items[items.length - 1];
        setW = lastLi.offsetLeft + lastLi.offsetWidth + gap();
      };
      const frame = (t) => {
        if (!live) { last = 0; return; }
        if (last) pos += (speed * (t - last)) / 1000;
        last = t;
        ul.style.transform = 'translateX(' + -pos + 'px)';
        items.forEach((li, i) => {
          const wraps = Math.max(0, Math.ceil((pos - lefts[i] - li.offsetWidth) / setW));
          li.style.transform = wraps ? 'translateX(' + wraps * setW + 'px)' : '';
        });
        requestAnimationFrame(frame);
      };
      const io = new IntersectionObserver((es) => {
        const was = live;
        live = es[es.length - 1].isIntersecting;
        if (live && !was) requestAnimationFrame(frame);
      });
      measure();
      io.observe(ul.parentElement);
      addEventListener('resize', measure);
      addEventListener('load', measure);
    }
  }

  // ---- Phone menu: the burger grows the bar (spring), links and actions centre, the burger turns to a cross ----
  const nav = document.querySelector('nav.desktop');
  const btn = nav && nav.querySelector('.menu-button');
  if (nav && btn) {
    btn.setAttribute('role', 'button'); btn.setAttribute('aria-label', 'Open menu'); btn.setAttribute('aria-expanded', 'false'); btn.tabIndex = 0;
    let anim = null;
    const toggle = () => {
      const from = nav.getBoundingClientRect().height;
      const open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      const to = nav.getBoundingClientRect().height;
      if (anim) anim.cancel();
      if (reduced || from === to) return;
      anim = nav.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: 420, easing: 'cubic-bezier(0.3, 0.8, 0.3, 1)' });
    };
    btn.addEventListener('click', toggle);
    btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    // closing: a link tap on the phone leaves the page or jumps, so fold the menu back
    nav.querySelectorAll('.links a, .actions a').forEach((a) => a.addEventListener('click', () => nav.classList.remove('is-open')));
  }

  // ---- Forms: the standalone build has nowhere to send them (the CM12 port binds them to a table) ----
  document.querySelectorAll('form').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); f.reset(); }));
})();
