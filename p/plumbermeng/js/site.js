(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Smooth scroll: the original runs Lenis at intensity 15 (duration 1.5 s); anchors handled by Lenis.
  if (!reduced && window.Lenis) window.lenis = new Lenis({ duration: 1.5, smoothWheel: true, autoRaf: true, anchors: true });

  // Header menu (tablet and phone): the toggle opens the nav and the phone button, a link click closes it.
  const hdr = document.querySelector('#main > .desktop');
  const tog = hdr && hdr.querySelector('.menu-toggle');
  if (tog) {
    const icon = tog.querySelector('svg');
    const burger = icon.innerHTML;
    const cross = '<g><path d="M 12 0 L 0 12" fill="transparent" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" stroke="#fff" transform="translate(6 6)"></path><path d="M 0 0 L 12 12" fill="transparent" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" stroke="#fff" transform="translate(6 6)"></path></g>';
    const set = (open) => {
      hdr.classList.toggle('is-open', open);
      icon.innerHTML = open ? cross : burger;
      tog.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      tog.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    tog.addEventListener('click', () => set(!hdr.classList.contains('is-open')));
    hdr.querySelectorAll('.links a').forEach((a) => a.addEventListener('click', () => set(false)));
    window.matchMedia('(min-width: 1200px)').addEventListener('change', (e) => e.matches && set(false));
  }

  // Before / after sliders (Our Work): drag the handle or use the arrow keys.
  document.querySelectorAll('[role=slider]').forEach((h) => {
    const box = h.parentElement;
    const before = box.querySelector('.our-work-img-2');
    const line = box.querySelector('.our-work-project-before-and-div');
    let p = 50;
    const set = (v) => {
      p = Math.max(0, Math.min(100, v));
      before.style.clipPath = `polygon(0 0, ${p}% 0, ${p}% 100%, 0 100%)`;
      line.style.left = p + '%';
      h.style.left = p + '%';
      h.setAttribute('aria-valuenow', String(Math.round(p)));
    };
    const at = (e) => { const r = box.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    h.addEventListener('pointerdown', (e) => { h.setPointerCapture(e.pointerId); h.dataset.drag = '1'; e.preventDefault(); });
    h.addEventListener('pointermove', (e) => { if (h.dataset.drag) at(e); });
    const end = (e) => { delete h.dataset.drag; try { h.releasePointerCapture(e.pointerId); } catch (_) { /* already released */ } };
    h.addEventListener('pointerup', end);
    h.addEventListener('pointercancel', end);
    h.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 5 : 1;
      if (e.key === 'ArrowLeft') { set(p - step); e.preventDefault(); }
      if (e.key === 'ArrowRight') { set(p + step); e.preventDefault(); }
    });
  });

  // About: four points. Desktop shows the list, tablet and phone show one point with Previous / Next.
  const ABOUT = [
    { img: 'img/about-1.jpg', n: '01', t: '35+ Years of Experience', d: 'Decades of professional plumbing and sanitation works behind every job.', s: '35+', c: 'Years of professional plumbing experience in Singapore' },
    { img: 'img/about-2.jpg', n: '02', t: 'Chokage & Leakage Specialist', d: 'Chokage clearance and leakage repair, with an extremely high success rate.', s: 'No Pay', c: 'No clear (chokes)? No (need) pay!' },
    { img: 'img/about-3.jpg', n: '03', t: 'Open 24 Hours, Every Day', d: 'Normal and emergency plumbing service, 24 hours a day, 7 days a week, 365 days a year.', s: '24/7', c: 'Normal and emergency plumbing service' },
    { img: 'img/about-4.jpg', n: '04', t: 'Honest, Upfront Quotes', d: 'Free, non-obligatory quotations in nett prices, with no hidden costs.', s: '1 Month', c: 'Warranty on all services, plus a money-back guarantee (terms apply)' },
  ];
  // text lives in an inner span when there is one, else in the element itself
  const put = (el, v) => { if (!el) return; const sp = el.querySelector('span'); (sp || el).textContent = v; };
  const setImg = (el, a) => { if (!el) return; if (!el.dataset.init) { el.dataset.init = '1'; el.removeAttribute('srcset'); return; } el.src = a.img; el.removeAttribute('srcset'); el.alt = 'Sample photo: ' + a.t.toLowerCase(); };
  document.querySelectorAll('[data-about]').forEach((root) => {
    const f = (k) => root.querySelector(`[data-f="${k}"]`);
    if (root.dataset.about === 'desktop') {
      const items = [...root.querySelectorAll('[data-i]')];
      const show = (i) => {
        items.forEach((it, k) => it.toggleAttribute('data-on', k === i));
        setImg(f('img'), ABOUT[i]); put(f('stat'), ABOUT[i].s); put(f('cap'), ABOUT[i].c);
      };
      items.forEach((it, k) => {
        it.addEventListener('click', () => show(k));
        it.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(k); } });
      });
      show(0);
    } else {
      let i = 0;
      const show = (k) => {
        i = (k + ABOUT.length) % ABOUT.length;
        const a = ABOUT[i];
        put(f('num'), a.n); put(f('title'), a.t); put(f('desc'), a.d); put(f('stat'), a.s); put(f('cap'), a.c);
        put(f('count'), `${a.n}/0${ABOUT.length}`); setImg(f('img'), a);
      };
      f('prev').addEventListener('click', () => show(i - 1));
      f('next').addEventListener('click', () => show(i + 1));
      show(0);
    }
  });
})();
