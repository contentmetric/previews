/* Smooth scroll (Lenis) + calm GSAP / ScrollTrigger motion. Classic script; static and fully visible under reduced motion. */
(function () {
  var doc = document.documentElement, q = function (s, r) { return (r || document).querySelector(s); }, qa = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var rm = window.matchMedia("(prefers-reduced-motion: no-preference)");
  var vid = q(".hero-video");
  if (!rm.matches) { // reduced motion: the poster only, no playback
    if (vid) { vid.removeAttribute("autoplay"); vid.pause(); vid.currentTime = 0; }
    return;
  }
  if (vid) {
    var userPaused = false;
    var go = function () { var p = vid.play(); p && p.catch && p.catch(function () {}); }; go();
    vid.addEventListener("canplay", function () { if (!userPaused) go(); }, { once: true });
    // WCAG 2.2.2: a looping video needs a pause control
    var pb = document.createElement("button");
    pb.type = "button"; pb.className = "nja-vid-toggle"; pb.setAttribute("aria-label", "Pause background video"); pb.textContent = "Pause";
    pb.addEventListener("click", function () {
      if (vid.paused) { userPaused = false; go(); pb.textContent = "Pause"; pb.setAttribute("aria-label", "Pause background video"); }
      else { userPaused = true; vid.pause(); pb.textContent = "Play"; pb.setAttribute("aria-label", "Play background video"); }
    });
    (vid.closest(".home-hero-media") || vid.parentElement).appendChild(pb);
  }
  var late = performance.now() > 2800; // the CSS hold already revealed the hero; don't hide it again
  if (!window.gsap || !window.ScrollTrigger) return;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST); if (window.SplitText) gsap.registerPlugin(window.SplitText);
  ST.config({ ignoreMobileResize: true });
  doc.classList.add("nja-motion");

  /* ---------- Lenis, wired to GSAP's ticker ---------- */
  var lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ duration: 1.1, easing: function (t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }, smoothWheel: true, syncTouch: false, autoRaf: false });
    lenis.on("scroll", ST.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  var pin = null; // the pinned projects strip, if active (anchors must aim at its start)
  function headerOffset() {
    var n = q(".header-nav"), h = 0;
    for (; n && n !== document.body; n = n.parentElement) {
      var p = getComputedStyle(n).position;
      if (p === "sticky" || p === "fixed") h = Math.max(h, n.getBoundingClientRect().height);
    }
    return h;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || !lenis || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var id = a.getAttribute("href").slice(1), t = id === "top" || id === "" ? 0 : document.getElementById(id);
    if (t === null) return;
    e.preventDefault();
    if (t && t.id === "projects" && pin) t = pin.start; // pinned: its natural position moves
    lenis.scrollTo(t, { offset: t === 0 || typeof t === "number" ? 0 : -headerOffset(), duration: 1.4 });
    var m = q(".header-nav.is-open"); if (m) { var b = q(".header-menu-icon"); b && b.click(); }
  });

  /* ---------- Hand these elements to GSAP: drop their cm entrance so only one system moves them ---------- */
  var heads = qa("[data-cm-motion]").filter(function (el) { return el.querySelector("h2"); });
  ["#projects [data-cm-motion]", "[data-cm-motion].home-hero-media", "[data-cm-motion].home-hero-headline", "[data-cm-motion].home-intro-images", ".material-item[data-cm-motion]", ".card-item[data-cm-motion]"]
    .forEach(function (s) { qa(s).forEach(function (el) { el.removeAttribute("data-cm-motion"); }); });
  heads.forEach(function (el) { el.removeAttribute("data-cm-motion"); });

  function maskLines(self) {
    self.lines.forEach(function (l) {
      var m = document.createElement("div"); m.className = "nja-mask";
      l.parentNode.insertBefore(m, l); m.appendChild(l);
    });
  }
  var ease = "power4.out";
  var mm = gsap.matchMedia();

  mm.add("(prefers-reduced-motion: no-preference)", function () {
    /* 1. Hero headline: words rise inside a line mask, 60 ms apart */
    var h1 = q(".hero-title");
    if (h1 && window.SplitText && !late) {
      SplitText.create(h1, { type: "lines,words", autoSplit: true, onSplit: function (self) {
        maskLines(self);
        return gsap.from(self.words, { yPercent: 115, duration: 0.9, ease: ease, stagger: 0.06, delay: 0.35, clearProps: "transform" });
      } });
    }
    if (!late) gsap.from(".home-hero-headline .page-hero-eyebrow", { opacity: 0, duration: 0.8, delay: 0.2, clearProps: "opacity" });

    /* 2. Section headings reveal line by line; the rest of each heading block just fades in */
    heads.forEach(function (box) {
      gsap.from(box, { opacity: 0, duration: 0.9, ease: "power2.out", clearProps: "opacity", scrollTrigger: { trigger: box, start: "top 88%", once: true } });
    });
    if (window.SplitText) qa("h2.section-title, h2.page-title, h2.materials-title").forEach(function (h) {
      SplitText.create(h, { type: "lines", autoSplit: true, onSplit: function (self) {
        maskLines(self);
        return gsap.from(self.lines, { yPercent: 115, duration: 1, ease: ease, stagger: 0.1, clearProps: "transform", scrollTrigger: { trigger: h, start: "top 88%", once: true } });
      } });
    });

    /* 3. Hero photo frame grows from inset to full-bleed over the first 60% of a viewport; image counter-scales */
    var media = q(".home-hero-media"), frame = q(".home-hero-frame"), inner = q(".home-hero-media-inner");
    if (media && frame && inner) {
      if (!late) gsap.from(media, { opacity: 0, y: 30, duration: 0.9, delay: 0.2, ease: ease, clearProps: "opacity,transform" });
      var tl = gsap.timeline({ scrollTrigger: { trigger: ".home-hero", start: "top top", end: "+=60%", scrub: 0.6, invalidateOnRefresh: true } });
      tl.fromTo(media, { width: function () { return frame.clientWidth; }, marginLeft: 0, borderRadius: 4 },
        { width: function () { return doc.clientWidth; }, marginLeft: function () { return -frame.getBoundingClientRect().left; }, borderRadius: 0, ease: "none" }, 0)
        .fromTo(inner, { scale: 1.15 }, { scale: 1, ease: "none" }, 0);
    }

    /* 4. Photos: clip reveal on enter (once), and a gentle scrubbed drift on the big ones */
    var P = function () { return window.innerWidth < 768 ? 30 : 60; };
    var drift = qa(".home-intro-large-inner img, .craft-photo-inner img, .project-list-section img, .stories-section img");
    qa("img.page-hero-photo, img.hero-card-photo").forEach(function (im) {
      if (im.closest(".home-hero, .testimonial-photo, #projects, .material-thumb") || im.offsetWidth < 200 || im.offsetHeight < 140) return;
      var fr = im.parentElement.tagName === "PICTURE" ? im.parentElement.parentElement : im.parentElement;
      if (getComputedStyle(fr).position === "static") fr.style.position = "relative";
      fr.classList.add("nja-frame"); im.classList.add("nja-s");
      var st = { trigger: fr, start: "top 88%", once: true };
      if (!im.closest("[data-cm-motion]")) {
        gsap.fromTo(fr, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: ease, clearProps: "clipPath", scrollTrigger: st });
        gsap.fromTo(im, { "--rs": 1.12 }, { "--rs": 1, duration: 1.4, ease: "power3.out", clearProps: "--rs", scrollTrigger: st });
      }
      if (drift.indexOf(im) > -1) {
        im.classList.add("nja-par"); im.style.setProperty("--p", P() + "px");
        var sc = { trigger: fr, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true,
          onRefresh: function () { im.style.setProperty("--p", P() + "px"); } };
        gsap.fromTo(im, { y: function () { return -P(); } }, { y: P, ease: "none", scrollTrigger: sc });
        if (im.closest(".founder-section")) gsap.fromTo(im, { "--ss": 1 }, { "--ss": 1.08, ease: "none", scrollTrigger: sc });
      }
    });

    /* 5. Rows and cards stagger in */
    var rise = function (items) {
      if (!items.length) return;
      gsap.set(items, { opacity: 0, y: 32 });
      ST.batch(items, { start: "top 90%", once: true, onEnter: function (b) {
        gsap.to(b, { opacity: 1, y: 0, duration: 0.9, ease: ease, stagger: 0.08, overwrite: true, clearProps: "opacity,transform" });
      } });
    };
    rise(qa(".material-item")); rise(qa("#testimonials .card-item")); rise(qa("#areas .card-item")); rise(qa(".project-list-section .loop-row"));
  });

  /* Desktop: pinned horizontal strip for the projects; phone/tablet: normal grid, staggered rows */
  // touch tablets get the grid: native momentum scroll makes a pin jump on iOS
  mm.add("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", function () {
    var sec = q("#projects"), list = q("#projects .product-list"), fr = q("#projects .about-story-frame");
    if (!sec || !list || !fr) return;
    sec.classList.add("nja-strip");
    var dist = function () { return Math.max(0, list.scrollWidth - fr.clientWidth); };
    // scrub:true (Lenis already smooths) so the strip never lags the pin; 1.4x scroll length + a short rest on the last card before release
    var tw = gsap.timeline({ scrollTrigger: { trigger: sec, start: "top top", end: function () { return "+=" + (dist() ? Math.round(dist() * 1.4 + innerHeight * 0.3) : 0); }, pin: true, pinSpacing: true, refreshPriority: 1, scrub: true, anticipatePin: 1, invalidateOnRefresh: true } })
      .to(list, { x: function () { return -dist(); }, ease: "none", duration: 1 })
      .to({}, { duration: 0.18 });
    pin = tw.scrollTrigger;
    return function () { sec.classList.remove("nja-strip"); pin = null; };
  });
  mm.add("(prefers-reduced-motion: no-preference) and (max-width: 1023.98px), (prefers-reduced-motion: no-preference) and (hover: none), (prefers-reduced-motion: no-preference) and (pointer: coarse)", function () {
    var items = qa("#projects .loop-row");
    gsap.set(items, { opacity: 0, y: 32 });
    ST.batch(items, { start: "top 90%", once: true, onEnter: function (b) {
      gsap.to(b, { opacity: 1, y: 0, duration: 0.9, ease: ease, stagger: 0.08, overwrite: true, clearProps: "opacity,transform" });
    } });
  });

  var refresh = function () { ST.refresh(); };
  window.addEventListener("load", refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
})();
