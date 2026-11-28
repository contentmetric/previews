(() => {
  // ---- Scroll reveals: shown once any pixel of the element is in view ----
  const thresholds = Array.from({ length: 100 }, (_, i) => i / 99);
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      el.style.transitionDelay = (el.getAttribute('data-appear') || '0') + 's';
      el.classList.add('in');
      observer.unobserve(el);
    }
  }, { threshold: thresholds, rootMargin: '0px' });
  document.querySelectorAll('[data-appear]').forEach((el) => observer.observe(el));

  // ---- Header: glass state after the hero (scrollY > 897) ----
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 897);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- In-page links: eased scroll to the section top (0.8 s, ease-out cubic) ----
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest && ev.target.closest('a[href]');
    if (!a || ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey || a.target === '_blank') return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname !== location.pathname || !u.hash) return;
    const target = document.getElementById(decodeURIComponent(u.hash.slice(1)));
    if (!target) return;
    ev.preventDefault();
    history.pushState(null, '', u.hash);
    const from = scrollY, to = Math.min(target.getBoundingClientRect().top + scrollY, document.documentElement.scrollHeight - innerHeight);
    if (reduce.matches) { scrollTo(0, to); return; }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min((now - t0) / 800, 1);
      scrollTo(0, from + (to - from) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  // ---- Phone menu ----
  const bar = header.querySelector('.phone-closed');
  const toggle = bar.querySelector('.navigation-menu-toggle');
  const parts = bar.querySelectorAll('.navigation-links, .navigation-quote');
  const setOpen = (open) => {
    bar.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    parts.forEach((p) => p.setAttribute('aria-hidden', String(!open)));
  };
  setOpen(false);
  toggle.addEventListener('click', () => setOpen(!bar.classList.contains('is-open')));
  bar.querySelectorAll('.navigation-links a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  matchMedia('(min-width: 810px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
})();
