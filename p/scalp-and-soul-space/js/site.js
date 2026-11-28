/* Home of Hair site script. Decoded from the reference's own page script:
   appear on view: opacity .001 + y 150 (or 0) -> in, spring bounce .2 (or a .44,0,.56,1 tween), per-element duration, threshold 0;
   text: every token blurs in (blur 10px, y 10px, opacity .001), spring bounce 0; headings stagger .05s per character,
     intro paragraphs per line (or all at once), duration 1.5s / 1s / .5s as listed in FX below;
   tickers (ribbon 100px/s, reviews 50px/s) move to the right; buttons: fill grows to 120%, text slides, arrow slides next to it;
   menu on tablet and phone: the bar grows to hold the links. */
(function () {
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var on = function (el, ev, fn) { if (el) el.addEventListener(ev, fn); };
  var B02 = "linear(0, 0.0107, 0.0395, 0.0818, 0.1338, 0.1924, 0.255, 0.3193, 0.3837, 0.4469, 0.5078, 0.5656, 0.6199, 0.6702, 0.7164, 0.7585, 0.7964, 0.8303, 0.8604, 0.8868, 0.9099, 0.9298, 0.9468, 0.9613, 0.9734, 0.9834, 0.9916, 0.9982, 1.0035, 1.0075, 1.0105, 1.0126, 1.014, 1.0148, 1.0151, 1.0151, 1.0147, 1.0142, 1.0134, 1.0126, 1.0116, 1.0107, 1.0097, 1.0087, 1.0078, 1.0069, 1.006, 1.0053, 1.0045, 1.0039, 1.0033, 1.0027, 1.0023, 1.0018, 1.0015, 1.0012, 1.0009, 1.0007, 1.0005, 1)", B0 = "linear(0, 0.011, 0.0399, 0.0811, 0.1305, 0.1849, 0.2418, 0.2993, 0.3561, 0.4111, 0.4637, 0.5134, 0.56, 0.6032, 0.6432, 0.6799, 0.7135, 0.7441, 0.7718, 0.7969, 0.8194, 0.8397, 0.858, 0.8743, 0.8888, 0.9018, 0.9133, 0.9236, 0.9327, 0.9408, 0.9479, 0.9543, 0.9598, 0.9648, 0.9691, 0.9729, 0.9763, 0.9792, 0.9818, 0.9841, 0.9861, 0.9879, 0.9894, 0.9908, 0.9919, 0.993, 0.9939, 0.9947, 0.9953, 0.9959, 0.9965, 0.9969, 0.9973, 0.9977, 0.998, 0.9982, 0.9985, 0.9987, 0.9988, 1)";
  var hasIO = "IntersectionObserver" in window;
  function io(fn, threshold) { return new IntersectionObserver(function (es, o) { es.forEach(function (e) { if (e.isIntersecting) { o.unobserve(e.target); fn(e.target); } }); }, { threshold: threshold }); }

  /* ---- appear on view ---- */
  $$("[data-appear]").forEach(function (el) {
    var tween = el.getAttribute("data-appear-type") === "tween";
    el.style.setProperty("--ad", (el.getAttribute("data-appear-dur") || "1") + "s");
    el.style.setProperty("--ae", tween ? "cubic-bezier(" + (el.getAttribute("data-appear-ease") || ".44,0,.56,1") + ")" : B02);
    var amount = el.hasAttribute("data-appear-amount") ? parseFloat(el.getAttribute("data-appear-amount")) : 0.5;
    if (reduce || !hasIO) el.classList.add("in"); else { var host = el.parentElement && getComputedStyle(el.parentElement).overflow !== "visible" ? el.parentElement : el; io(function () { el.classList.add("in"); }, amount).observe(host); }
  });

  /* ---- text effect ---- */
  /* mode: c = one token per character, w = per word, l = per line, a = all at once; gap = stagger in s; d = spring duration in s */
  var FX = [
    ["Where Hair Fin", "c", .05, 1.5], ["We are a bouti", "l", .05, 1], ["More than a sa", "c", .05, 1.5],
    ["Our Services.", "c", .05, 1.5], ["Our Prices.", "c", .05, 1.5], ["From a classic", "w", .05, .5], ["every service ", "w", .05, .5],
    ["Visit Us", "c", .05, 1.5], ["We'd love to w", "a", 0, 1], ["Book your appo", "c", .05, 1.5], ["Fill in the fo", "a", 0, 1],
    ["CLIENT LOVE", "a", 0, 1], ["What our clien", "a", 0, 1], ["GIVE THE GIFT", "a", 0, 1], ["Gift Cards", "a", 0, 1],
    ["Join Our Team", "c", .05, 1], ["We're always l", "l", .06, 1], ["Apply Today", "c", .05, 1]
  ];
  function cfg(t) { t = t.replace(/\s+/g, " ").trim(); for (var i = 0; i < FX.length; i++) if (t.indexOf(FX[i][0]) === 0) return FX[i]; return null; }
  function leaves(el) { return $$("span", el).filter(function (s) { return !s.children.length && s.textContent.trim(); }); }
  var t0 = performance.now();
  function runText(el, c, leafs) {
    var vis = leafs.filter(function (s) { return s.getClientRects().length; }), idx = {}, base = Math.max(0, .45 - (performance.now() - t0) / 1000);
    if (c[1] === "l") { var tops = []; vis.forEach(function (s) { var k = Math.round(s.offsetTop / 6); if (tops.indexOf(k) < 0) tops.push(k); idx[vis.indexOf(s)] = tops.indexOf(k); }); }
    leafs.forEach(function (s) {
      var v = vis.indexOf(s), i = v < 0 ? 0 : c[1] === "a" ? 0 : c[1] === "l" ? idx[v] : v;
      s.style.setProperty("--fd", c[3] + "s"); s.style.setProperty("--fe", B0); s.style.setProperty("--dl", (base + i * c[2]).toFixed(3) + "s");
      s.classList.add("in");
    });
  }
  $$("#main h1, #main h2, #main h3, #main h4, #main h5, #main p").forEach(function (el) {
    var c = cfg(el.textContent), ls = c ? leaves(el) : [];
    if (!c || !ls.length) return;
    ls.forEach(function (s) { s.classList.add("fx-t"); });
    if (reduce || !hasIO) ls.forEach(function (s) { s.classList.add("in"); }); else io(function () { runText(el, c, ls); }, 0).observe(el);
  });

  /* ---- tickers: the list holds a set of items plus an aria-hidden copy; it slides one set to the right, then starts over ---- */
  $$("[data-ticker]").forEach(function (ul) {
    var speed = parseFloat(ul.getAttribute("data-ticker")), items = [];
    /* lists rendered by the CMS sit inside [data-instatic-loop] wrappers (and .rbp row wrappers): look through them */
    (function flat(el) { Array.prototype.forEach.call(el.children, function (c) { if (c.hasAttribute("data-instatic-loop") || c.classList.contains("rbp")) flat(c); else items.push(c); }); })(ul);
    var clone = items.filter(function (li) { return li.getAttribute("aria-hidden") === "true"; })[0];
    if (!clone || reduce) return;
    /* on the phone the aria-hidden copy is not rendered: one set is the visible items plus the trailing gap */
    var shown = items.filter(function (li) { return li.offsetParent; });
    /* ...so append a visible copy of the set after it, or the strip empties out while it slides */
    if (!clone.offsetParent) shown.forEach(function (li) { var k = li.cloneNode(true); k.setAttribute("aria-hidden", "true"); ul.appendChild(k); });
    function width() {
      if (clone.offsetParent) return clone.offsetLeft - items[0].offsetLeft;
      var last = shown[shown.length - 1];
      return last.offsetLeft + last.offsetWidth - items[0].offsetLeft + (parseFloat(getComputedStyle(ul).columnGap) || 0);
    }
    var start = null, set = 0;
    function frame(now) {
      if (start === null) start = now;
      set = width();
      ul.style.transform = "translateX(" + (-set + ((speed * (now - start) / 1000) % set)).toFixed(2) + "px)";
      requestAnimationFrame(frame);
    }
    function go() { requestAnimationFrame(frame); }
    if (ul.hasAttribute("data-ticker-inview") || !hasIO) go(); else io(go, 0).observe(ul.parentElement && getComputedStyle(ul.parentElement).overflow !== "visible" ? ul.parentElement : ul);
  });

  /* ---- buttons ---- */
  $$('[class$="bg-fill"]').forEach(function (fill) {
    var root = fill.parentElement, txt = root.children[0], ico = root.children[2];
    if (!txt || !ico) return;
    function enter() {
      var shift = (ico.offsetWidth + (parseFloat(getComputedStyle(root).columnGap) || 10)) / 2;
      var dx = txt.offsetLeft + txt.offsetWidth - root.offsetWidth - shift;
      root.classList.add("hv"); txt.style.transform = "translateX(" + (-shift) + "px)";
      ico.style.transform = "translate(" + dx.toFixed(2) + "px, -50%)";
    }
    function leave() { root.classList.remove("hv"); txt.style.transform = ""; ico.style.transform = ""; }
    var host = root.closest("a") || root;
    on(host, "mouseenter", enter); on(host, "mouseleave", leave);
  });

  /* ---- menu (tablet and phone) ---- */
  var bar = $(".mobile-closed"), burger = $(".block-mobile-closed-div-div");
  function setMenu(v) { bar.classList.toggle("mm-open", v); burger.setAttribute("aria-expanded", v ? "true" : "false"); }
  if (bar && burger) {
    on(burger, "click", function () { setMenu(!bar.classList.contains("mm-open")); });
    $$(".mm-link, .mm-book", bar).forEach(function (a) { on(a, "click", function () { setMenu(false); }); });
  }
})();
