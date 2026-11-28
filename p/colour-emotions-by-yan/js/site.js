/* Naila interactions. Springs decoded from the template: appear and header bounce .2 over 1.4 s; menu, FAQ and lightbox bounce .2 over .4 s. */
(function () {
  "use strict";
  var SPRING = "linear(0, 0.0107, 0.0395, 0.0818, 0.1338, 0.1924, 0.255, 0.3193, 0.3837, 0.4469, 0.5078, 0.5656, 0.6199, 0.6702, 0.7164, 0.7585, 0.7964, 0.8303, 0.8604, 0.8868, 0.9099, 0.9298, 0.9468, 0.9613, 0.9734, 0.9834, 0.9916, 0.9982, 1.0035, 1.0075, 1.0105, 1.0126, 1.014, 1.0148, 1.0151, 1.0151, 1.0147, 1.0142, 1.0134, 1.0126, 1.0116, 1.0107, 1.0097, 1.0087, 1.0078, 1.0069, 1.006, 1.0053, 1.0045, 1.0039, 1.0033, 1.0027, 1.0023, 1.0018, 1.0015, 1.0012, 1.0009, 1.0007, 1.0005, 1)";
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var run = function (el, frames, ms, opts) {
    return el.animate(frames, Object.assign({ duration: calm ? 0 : ms, easing: SPRING, fill: "both" }, opts || {}));
  };

  /* entrance spring: the header drops in on load, every other block rises when first seen */
  function enter(el, delay, cls) {
    if (calm) { el.classList.remove(cls); return; }
    var from = cls === "enter-top" ? -150 : 150;
    var a = run(el, [{ opacity: 0.001, transform: "translateY(" + from + "px)" }, { opacity: 1, transform: "none" }], 1400, { delay: delay });
    a.onfinish = function () { el.classList.remove(cls); a.cancel(); };
  }
  $$(".enter-top").forEach(function (el) {
    if (el.offsetParent !== null) enter(el, 0, "enter-top"); else el.classList.remove("enter-top");
  });

  /* appear on view, once: any pixel visible (hero text block: half of it) */
  $$(".appear").forEach(function (el) {
    var hero = el.classList.contains("block-text-4");
    var o = new IntersectionObserver(function (l) {
      var e = l[l.length - 1];
      if (!e.isIntersecting || (hero && e.intersectionRatio < 0.5)) return;
      o.disconnect();
      enter(el, hero ? 150 : 0, "appear");
    }, { threshold: hero ? [0, 0.25, 0.5] : [0] });
    o.observe(el);
  });

  /* phone menu */
  var nav = $("nav.phone"), tog = nav && $(".menu-toggle", nav), menuAnim;
  function setMenu(open) {
    if (!tog || (tog.getAttribute("aria-expanded") === "true") === open) return;
    var from = nav.offsetHeight;
    tog.setAttribute("aria-expanded", open);
    tog.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (menuAnim) menuAnim.cancel();
    nav.style.height = "auto";
    var to = open ? nav.scrollHeight : 90;
    nav.style.height = to + "px";
    nav.style.backgroundColor = open ? "rgb(244, 248, 251)" : "";
    menuAnim = run(nav, [
      { height: from + "px", backgroundColor: open ? "rgba(244,248,251,0)" : "rgb(244,248,251)" },
      { height: to + "px", backgroundColor: open ? "rgb(244,248,251)" : "rgba(244,248,251,0)" }
    ], 400);
    menuAnim.onfinish = function () { menuAnim.cancel(); menuAnim = null; if (!open) nav.style.height = ""; };
  }
  if (tog) {
    tog.addEventListener("click", function () { setMenu(tog.getAttribute("aria-expanded") !== "true"); });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  }

  /* FAQ: rows open and close on their own; on phones the first row starts open */
  var rows = $$(".faq-btn");
  if (matchMedia("(max-width: 809.98px)").matches && rows[0]) rows[0].setAttribute("aria-expanded", "true");
  rows.forEach(function (b) {
    b.addEventListener("click", function () {
      var open = b.getAttribute("aria-expanded") !== "true";
      if (b._a) b._a.cancel();
      var from = b.offsetHeight;
      b.setAttribute("aria-expanded", open);
      var to = b.offsetHeight;
      b._a = run(b, [{ height: from + "px" }, { height: to + "px" }], 400);
      b._a.onfinish = function () { b._a.cancel(); b._a = null; };
    });
  });

  /* lightbox on the gallery photos: the picture grows from its thumbnail to a centred box, 600 wide at most */
  var lb;
  var box = function (r) { return { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" }; };
  function closeLb() {
    if (!lb || lb.closing) return;
    var l = lb;
    l.closing = true;
    var done = function () { l.back.remove(); l.img.remove(); if (lb === l) lb = null; };
    if (calm) return done();
    var o = { duration: 330, easing: "cubic-bezier(.44,0,.56,1)", fill: "both" };
    l.img.animate([box(l.img.getBoundingClientRect()), box(l.thumb.getBoundingClientRect())], o).onfinish = done;
    l.back.animate([{ opacity: 1 }, { opacity: 0 }], o);
  }
  $$(".masonry-gallery-div > [role=img]").forEach(function (tile) {
    tile.addEventListener("click", function () {
      if (lb) return;
      var thumb = $("img", tile), t = thumb.getBoundingClientRect();
      var w = Math.min(600, innerWidth), h = Math.min(w * t.height / t.width, innerHeight);
      var to = box({ left: (innerWidth - w) / 2, top: (innerHeight - h) / 2, width: w, height: h });
      var back = document.createElement("div");
      back.className = "lb-backdrop";
      back.style.opacity = 1;
      var img = document.createElement("img");
      img.className = "lb-img";
      img.src = thumb.currentSrc || thumb.src;
      img.alt = "";
      Object.assign(img.style, to);
      document.body.append(back, img);
      lb = { back: back, img: img, thumb: thumb };
      if (!calm) {
        img.animate([box(t), to], { duration: 400, easing: SPRING });
        back.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      }
      back.addEventListener("click", closeLb);
      img.addEventListener("click", closeLb);
    });
  });
  addEventListener("keydown", function (e) { if (e.key === "Escape") closeLb(); });
})();
