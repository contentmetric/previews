/* Cafe base: motion decoded from the original (no library; the original has no smooth-scroll library either).
   1 load entrance   2 appear on view   3 header solid after hero   4 about scroll effects (desktop) + phone heading spring
   5 tickers (marquees)   6 menu panel (sweep, roll links, floating photos). Everything respects prefers-reduced-motion. */
(() => {
  "use strict";
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---- 1 load entrance: header + hero content drop in (spring 1 s, delay .3 s), hero photo settles 1.07 -> 1 (1.8 s) ---- */
  const start = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("ready")));
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();

  /* ---- 2 appear on view: y 40 -> 0, opacity 0 -> 1, spring 1 s, delay from data-appear (threshold 0 = any pixel) ---- */
  const appear = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); appear.unobserve(e.target); } }), { threshold: 0 });
  $$("[data-appear]").forEach((el) => { el.style.setProperty("--d", el.dataset.appear + "s"); if (reduce) el.classList.add("in"); else appear.observe(el); });

  /* ---- 3 header: transparent over the hero, cream once the hero is scrolled past ---- */
  const nav = $(".navigation"), hero = $(".hero");
  /* ---- 4 about section scroll effects (desktop: the photos fly out while the section is pinned) ---- */
  const sec = $("#scroll-section"), text2 = $("#text-2"), aboutHead = $(".about .heading-content");
  const FLY = [[".about-image-8", -8, 520, 320, 16], [".about-image-9", 8, -412, 320, -16], [".about-image-10", -5, 519, -320, 10], [".about-image-11", 5, -412, -320, -10]]
    .map(([s, base, x, y, r]) => ({ el: $(s), base, x, y, r }));
  let flying = false;
  function aboutFx() {
    if (reduce || !sec || !sec.offsetHeight) {
      if (flying) { FLY.forEach((f) => { f.el.style.transform = ""; }); aboutHead.style.opacity = ""; aboutHead.style.transform = ""; flying = false; }
      return;
    }
    flying = true;
    const vh = innerHeight, r = sec.getBoundingClientRect(), p = clamp((vh - r.top + 1) / r.height);
    FLY.forEach((f) => { f.el.style.transform = `translate(${f.x * p}px, ${f.y * p}px) rotate(${f.base + f.r * p}deg)`; });
    const r2 = text2.getBoundingClientRect(), q = clamp((vh - r2.top + 1) / r2.height);
    aboutHead.style.opacity = q;
    aboutHead.style.transform = `scale(${0.8 + 0.2 * q})`;
  }
  /* phone: the heading springs in (scale .8 -> 1, opacity 0 -> 1, 1.2 s) when it reaches the screen */
  if (!reduce && matchMedia("(max-width: 809.98px)").matches) {
    aboutHead.classList.add("spring-pre");
    new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { aboutHead.classList.add("spring-in"); o.disconnect(); } }), { threshold: 0 }).observe(aboutHead);
  }

  function onScroll() {
    nav.classList.toggle("is-solid", scrollY >= hero.offsetHeight);
    aboutFx();
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---- 5 tickers: translateX moves left at data-ticker px/s, wraps by one set (first clone's offset) ---- */
  const tickers = $$("[data-ticker]").map((ul) => ({ ul, speed: +ul.dataset.ticker, x: 0, period: 0, on: false }));
  const tio = new IntersectionObserver((es) => es.forEach((e) => { const t = tickers.find((k) => k.ul.parentElement === e.target); if (t) t.on = e.isIntersecting; }));
  tickers.forEach((t) => tio.observe(t.ul.parentElement));
  function measure(t) {
    // each list holds the real items followed by an identical set of clones: one loop = the first half
    const lis = [...t.ul.children];
    t.period = lis.length > 1 ? lis[lis.length / 2].offsetLeft - lis[0].offsetLeft : 0;
  }
  if (!reduce && tickers.length) {
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      for (const t of tickers) {
        if (!t.on) continue;
        if (!t.period) measure(t);
        if (!t.period) continue;
        t.x -= t.speed * dt;
        if (-t.x >= t.period) t.x += t.period;
        t.ul.style.transform = `translateX(${t.x}px)`;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    addEventListener("resize", () => tickers.forEach((t) => { t.period = 0; }));
  }

  /* ---- 6 menu panel: a full-screen cream panel sweeps in from the right (1 s, cubic-bezier .5 1 .9 1) ---- */
  const panel = $("#menu-panel"), content = $("[data-mp-content]"), opener = $("[data-menu-open]"), closer = $("[data-menu-close]");
  const bezier = (x1, y1, x2, y2) => {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (t) => ((ax * t + bx) * t + cx) * t, Y = (t) => ((ay * t + by) * t + cy) * t;
    return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 30; i++) { t = (lo + hi) / 2; if (X(t) < x) lo = t; else hi = t; } return Y(t); };
  };
  const ease = bezier(0.5, 1, 0.9, 1), DUR = 1000, CLOSED_W = 462;
  let raf = 0, openState = false, focusBack = null;
  function setP(p) {
    const vw = innerWidth, s = (CLOSED_W + (vw - CLOSED_W) * p) / vw, left = vw * (1 - p);
    panel.style.transform = p >= 1 ? "none" : `translateX(${left - vw / 2 + (s * vw) / 2}px) scaleX(${s})`;
    content.style.transform = p >= 1 ? "none" : `scaleX(${1 / s})`;
  }
  function sweep(toOpen, done) {
    cancelAnimationFrame(raf);
    if (reduce) { setP(toOpen ? 1 : 0); done(); return; }
    const t0 = performance.now();
    const step = (now) => {
      const e = ease((now - t0) / DUR);
      setP(toOpen ? e : 1 - e);
      if (now - t0 < DUR) raf = requestAnimationFrame(step); else done();
    };
    raf = requestAnimationFrame(step);
  }
  function openMenu() {
    if (openState) return;
    openState = true; focusBack = document.activeElement;
    const sbw = innerWidth - root.clientWidth; root.style.setProperty("--sbw", sbw + "px");
    root.classList.add("menu-open");
    panel.hidden = false; panel.setAttribute("aria-hidden", "false"); opener.setAttribute("aria-expanded", "true");
    setP(0); void panel.offsetWidth;
    panel.classList.add("is-open");
    sweep(true, () => { setP(1); closer.focus({ preventScroll: true }); });
  }
  function closeMenu() {
    if (!openState) return;
    openState = false;
    panel.classList.remove("is-open"); opener.setAttribute("aria-expanded", "false");
    sweep(false, () => { panel.hidden = true; panel.setAttribute("aria-hidden", "true"); root.classList.remove("menu-open"); if (focusBack) focusBack.focus({ preventScroll: true }); });
  }
  if (panel && opener) {
    opener.addEventListener("click", openMenu);
    closer.addEventListener("click", closeMenu);
    $$("a", panel).forEach((a) => a.addEventListener("click", closeMenu));
    addEventListener("keydown", (e) => {
      if (!openState) return;
      if (e.key === "Escape") closeMenu();
      if (e.key === "Tab") {
        const f = $$("a[href], button", panel).filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], lastEl = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
      }
    });
    addEventListener("resize", () => { if (openState) setP(1); });
  }
})();
