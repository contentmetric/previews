(function () {
  if (window.__cmMotion) return;
  var Q = '(scripting: enabled) and (prefers-reduced-motion: no-preference)';
  var allowed = !!(window.matchMedia && window.matchMedia(Q).matches);
  var capable = allowed && !!window.IntersectionObserver && !!(window.Element && window.Element.prototype.animate);
  function markAll(root) {
    var all = root.querySelectorAll('[data-cm-motion]');
    for (var i = 0; i < all.length; i++) all[i].setAttribute('data-cm-ready', '');
  }
  if (!capable) {
    // The hold only applies where scripting and motion are allowed; if the browser still lacks the
    // engine, let go of it now instead of waiting out the 3 seconds.
    if (allowed) markAll(document);
    window.__cmMotion = { on: false };
    return;
  }

  function clamp(lo, hi, v) { return Math.min(hi, Math.max(lo, v)); }

  // Twin of springLinear in src/core/motion/motionPlay.ts.
  function springLinear(bounce, durationS, points) {
    if (points == null) points = 40;
    var zeta = clamp(0.05, 1, 1 - bounce), T = clamp(0.01, 10, durationS);
    function ang(f) { return f * Math.sqrt(1 - zeta * zeta); }
    var env, der;
    if (zeta < 1) {
      env = function (f) { return 0.001 - ((f * zeta) / ang(f)) * Math.exp(-f * zeta * T); };
      der = function (f) { return (0.001 - env(f) > 0 ? -1 : 1) * (-(Math.pow(zeta, 2) * Math.pow(f, 2) * T) * Math.exp(-f * zeta * T)) / ang(Math.pow(f, 2)); };
    } else {
      env = function (f) { return -0.001 + Math.exp(-f * T) * (f * T + 1); };
      der = function (f) { return Math.exp(-f * T) * (-f * T * T); };
    }
    var freq = 5 / T;
    for (var i = 1; i < 12; i++) freq -= env(freq) / der(freq);
    var w = freq / 1000, ms = T * 1000;
    function y(t) {
      if (t >= ms) return 1;
      if (zeta < 1) { var wd = ang(w), s = (zeta * w) / wd; return 1 - Math.exp(-zeta * w * t) * (s * Math.sin(wd * t) + Math.cos(wd * t)); }
      return 1 - Math.exp(-w * t) * (1 + w * t);
    }
    var out = [];
    for (var j = 0; j < points; j++) out.push(+y((j / (points - 1)) * ms).toFixed(4));
    return 'linear(' + out.join(', ') + ')';
  }

  // Twin of physicsAt in src/core/motion/motionPlay.ts: a spring from 0 to 1 starting at rest.
  function physicsAt(k, c, m, t) {
    var w0 = Math.sqrt(k / m), zeta = c / (2 * Math.sqrt(k * m));
    if (zeta < 0.9999) {
      var wd = w0 * Math.sqrt(1 - zeta * zeta);
      return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
    }
    if (zeta > 1.0001) {
      var s = w0 * Math.sqrt(zeta * zeta - 1), r1 = zeta * w0 - s, r2 = zeta * w0 + s;
      return 1 - (r2 * Math.exp(-r1 * t) - r1 * Math.exp(-r2 * t)) / (r2 - r1);
    }
    return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  }

  // Twin of physicsDuration: seconds until the spring stays within 0.5% of its end (0.05 to 10).
  function physicsDuration(k, c, m) {
    var last = 0;
    for (var i = 0; i <= 1000; i++) if (Math.abs(1 - physicsAt(k, c, m, i / 100)) > 0.005) last = i / 100;
    return Math.min(10, Math.max(0.05, last + 0.01));
  }

  // Twin of springPhysicsLinear.
  function springPhysicsLinear(k, c, m) {
    var d = physicsDuration(k, c, m), points = Math.min(300, Math.max(40, Math.ceil(d * 60))), out = [];
    for (var j = 0; j < points; j++) out.push(j === points - 1 ? 1 : +physicsAt(k, c, m, (d * j) / (points - 1)).toFixed(4));
    return 'linear(' + out.join(', ') + ')';
  }

  function physical(ease) { return ease.type === 'spring' && ease.basedOn === 'physics'; }
  function physics(ease) { return [ease.stiffness != null ? ease.stiffness : 400, ease.damping != null ? ease.damping : 30, ease.mass != null ? ease.mass : 1]; }

  var linearOk = !!(window.CSS && window.CSS.supports && window.CSS.supports('animation-timing-function', 'linear(0, 1)'));
  var springs = {};

  // Twin of durationOf: seconds the transition runs.
  function durationOf(ease) {
    if (!physical(ease)) return ease.duration;
    var p = physics(ease), key = 'd:' + p.join(':');
    return springs[key] != null ? springs[key] : (springs[key] = physicsDuration(p[0], p[1], p[2]));
  }

  // Twin of easingOf.
  function easingOf(ease) {
    if (ease.type !== 'spring') return 'cubic-bezier(' + ease.curve.join(', ') + ')';
    var p = physical(ease) ? physics(ease) : null;
    // Older engines do not know linear(): the three curves of springToEasing in portRuntimeMath.ts.
    if (!linearOk) {
      var bounce = p ? Math.max(0, 1 - p[1] / (2 * Math.sqrt(p[0] * p[2]))) : ease.bounce;
      return bounce > 0.35 ? 'cubic-bezier(0.34, 1.56, 0.64, 1)' : bounce > 0.1 ? 'cubic-bezier(0.22, 1.15, 0.36, 1)' : 'cubic-bezier(0.16, 1, 0.3, 1)';
    }
    var key = p ? 'p:' + p.join(':') : ease.bounce + ':' + ease.duration;
    return springs[key] || (springs[key] = p ? springPhysicsLinear(p[0], p[1], p[2]) : springLinear(ease.bounce, ease.duration, 40));
  }

  // Twin of stateKeyframe in src/core/motion/motionPlay.ts (and stateCss in effectState.ts).
  function stateKeyframe(s) {
    var kf = { offset: 0 };
    if (s.opacity !== undefined) kf.opacity = s.opacity;
    if (s.x !== undefined || s.y !== undefined) kf.translate = (s.x || 0) + 'px ' + (s.y || 0) + 'px';
    if (s.scale !== undefined) kf.scale = s.scale;
    if (s.rotate !== undefined) kf.rotate = s.rotate + 'deg';
    var t = [];
    if (s.rotate3d === true && (s.rotateX !== undefined || s.rotateY !== undefined)) {
      t.push('perspective(1200px)');
      if (s.rotateX !== undefined) t.push('rotateX(' + s.rotateX + 'deg)');
      if (s.rotateY !== undefined) t.push('rotateY(' + s.rotateY + 'deg)');
    }
    if (s.skewX !== undefined) t.push('skewX(' + s.skewX + 'deg)');
    if (s.skewY !== undefined) t.push('skewY(' + s.skewY + 'deg)');
    if (t.length) kf.transform = t.join(' ');
    if (s.blur !== undefined) kf.filter = 'blur(' + s.blur + 'px)';
    return kf;
  }

  // Text: the transition's delay is the gap between pieces, else the old stagger, else 0.08.
  function staggerOf(m) {
    if (m.kind === 'text') return m.ease && m.ease.delay != null ? m.ease.delay : (m.stagger != null ? m.stagger : 0.08);
    return m.stagger != null ? m.stagger : 0;
  }

  // Twin of timingFor in src/core/motion/motionPlay.ts. Appear: ease.delay, else the old top-level delay. Text: delay is the start.
  function timingFor(m, i) {
    var start = m.kind === 'text' ? (m.delay || 0) : (m.ease && m.ease.delay != null ? m.ease.delay : (m.delay || 0));
    return {
      duration: durationOf(m.ease) * 1000,
      delay: (start + i * staggerOf(m)) * 1000,
      easing: easingOf(m.ease),
      fill: 'backwards'
    };
  }

  // A paused animation per target: the start state is held until play().
  function arm(targets, m) {
    var out = [];
    for (var i = 0; i < targets.length; i++) {
      var a = targets[i].animate([stateKeyframe(m.from)], timingFor(m, i));
      a.pause();
      out.push(a);
    }
    return out;
  }
  function playAll(list) { for (var i = 0; i < list.length; i++) list[i].play(); }
  // Pause first: a finished animation that is set to 0 and then paused runs for one frame and is held a few per cent in.
  function rewind(list) { for (var i = 0; i < list.length; i++) { list[i].pause(); list[i].currentTime = 0; } }
  // Exit (Layer in view with replay): each piece glides from where it is to the Exit look (or the Enter look, when locked) with the same transition.
  function leave(list, targets, m) {
    var kf = stateKeyframe(m.exit === 'same' ? m.from : m.exit), out = [];
    kf.offset = 1;
    for (var i = 0; i < list.length; i++) {
      var t = timingFor(m, i);
      t.fill = 'forwards';
      list[i].pause();
      out.push(targets[i].animate([kf], t));
    }
    return out;
  }
  function cancelAll(list) { for (var i = 0; i < list.length; i++) list[i].cancel(); }

  // Scroll triggers. An armed animation sits at its start (the look) and ends at the element's own style, so playing it
  // backwards goes TO the look and forwards comes back; a change in the middle of a glide turns around where it is.
  // quick: jump to the end of the move (no animation), for the first reading of the page.
  function sweep(list, back, quick) {
    for (var i = 0; i < list.length; i++) {
      list[i].playbackRate = back ? -1 : 1;
      list[i].play();
      if (quick) list[i].finish();
    }
  }
  // Calls fn once on the next frame, and again after scrolling, resizing and loading (images move sections).
  function track(fn) {
    var q = 0;
    function go() { if (!q) q = window.requestAnimationFrame(function () { q = 0; fn(); }); }
    window.addEventListener('scroll', go, { passive: true });
    window.addEventListener('resize', go);
    window.addEventListener('load', go);
    go();
  }

  // On scroll: scrolling in the direction "dir" (down unless "up") goes to the look, the other way comes back. A change counts after 4 px.
  function byScroll(anims, m) {
    var last = window.pageYOffset, on = false, dead = false;
    sweep(anims, false, true);
    track(function () {
      var y = window.pageYOffset, d = y - last, hit = d > 0 !== (m.dir === 'up');
      if (dead || Math.abs(d) < 4) return;
      last = y;
      if (hit === on) return;
      on = hit;
      sweep(anims, hit);
      // Replay No: after the first return it stops listening.
      if (!hit && !m.replay) dead = true;
    });
  }

  // Section in view: the line is at the top, middle or bottom of the screen. Before the section reaches it the element
  // has the Enter look (zone 0), while it spans the line the element is as designed (1), after it has passed the
  // element has the Exit look (2, only with replay and an exit). No such section: the element stays as designed.
  function bySection(anims, targets, m) {
    var z = -1, x = null, at = m.viewport === 'bottom' ? 1 : m.viewport === 'center' ? 0.5 : 0, out = !!m.replay && m.exit != null;
    track(function () {
      if (!m.replay && z === 1) return;
      var s = document.getElementById(m.section || ''), n, was = z, quick = z < 0 || z === 9;
      if (!s) { if (z !== 9) { z = 9; sweep(anims, false, true); } return; }
      var r = s.getBoundingClientRect(), line = window.innerHeight * at;
      n = r.top > line ? 0 : out && r.bottom < line ? 2 : 1;
      if (n === z) return;
      z = n;
      if (n === 2) {
        if (was !== 1) sweep(anims, false, true);
        if (x) sweep(x, false); else { x = leave(anims, targets, m); if (quick) sweep(x, false, true); }
        return;
      }
      if (n === 0 || was !== 2) sweep(anims, n === 0, quick);
      // Only the Exit look that is in place goes back: playing a finished backward glide again would jump it to the end.
      if (x && was === 2) sweep(x, true);
    });
  }

  function ready(el) { el.setAttribute('data-cm-ready', ''); }

  var thresholds = [];
  for (var t = 0; t <= 20; t++) thresholds.push(t / 20);
  function onSeen(entries) {
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i], w = e.target.__cmWatch;
      if (!w) continue;
      if (e.isIntersecting) {
        // A share of the element, or of the screen: the second half lets an element taller than the screen trigger.
        var tall = e.intersectionRect.height >= w.amount * window.innerHeight - 1;
        var seen = e.intersectionRatio >= w.amount || tall;
        if (!w.on && seen) {
          w.on = true;
          if (!w.replay) { w.io.unobserve(e.target); w.gone = true; }
          w.enter();
        } else if (w.on && w.replay && w.exit && !seen) {
          w.on = false;
          w.exit();
        }
      } else if (w.on && w.replay) {
        w.on = false;
        if (w.exit) w.exit(); else w.reset();
      }
    }
  }
  var io = new window.IntersectionObserver(onSeen, { threshold: thresholds });

  // Text, Section in view: enter once the section's top has reached the line (top, middle or bottom of the screen); with replay, reset
  // when it is back below it. miss runs once when no element carries the name (the text is then simply shown).
  function watchSection(m, enter, reset, miss) {
    var on = false, gone = false, at = m.viewport === 'bottom' ? 1 : m.viewport === 'center' ? 0.5 : 0;
    track(function () {
      if (gone || (on && !m.replay)) return;
      var s = document.getElementById(m.section || '');
      if (!s) { gone = true; miss(); return; }
      var hit = s.getBoundingClientRect().top <= window.innerHeight * at;
      if (hit === on) return;
      on = hit;
      if (hit) enter(); else reset();
    });
  }

  // Play when the element is in view (or now, for trigger load). reset (jump back, fully out of view) and exit (animate out, below the share) are only used with replay.
  // For trigger section, exit is the miss callback.
  function watch(el, m, enter, reset, exit) {
    if (m.trigger === 'load') { enter(); return; }
    if (m.trigger === 'section') { watchSection(m, enter, reset, exit || function () { enter(); }); return; }
    el.__cmWatch = { amount: m.amount != null ? m.amount : 0.2, replay: !!m.replay, on: false, enter: enter, reset: reset, exit: exit };
    measure(el);
  }

  // An element taller than the screen never shows more than screen / element of itself: it gets its own observer with a threshold
  // there. Measured again after load and resize, because images, fonts and a turned phone change the height.
  function measure(el) {
    var w = el.__cmWatch, h = el.getBoundingClientRect().height, key = h > window.innerHeight ? h + '/' + window.innerHeight : '';
    if (w.gone || (w.io && w.key === key)) return;
    if (w.io && w.io !== io) w.io.disconnect(); else if (w.io) w.io.unobserve(el);
    w.key = key;
    w.io = key ? new window.IntersectionObserver(onSeen, { threshold: thresholds.concat([(window.innerHeight - 1) / h]) }) : io;
    w.io.observe(el);
  }
  var mt = 0;
  function remeasure() {
    window.clearTimeout(mt);
    mt = window.setTimeout(function () {
      var all = document.querySelectorAll('[data-cm-motion]');
      for (var i = 0; i < all.length; i++) if (all[i].__cmWatch) measure(all[i]);
    }, 150);
  }
  window.addEventListener('load', remeasure);
  window.addEventListener('resize', remeasure);

  // The stored value: version 2 (one slot per kind) or the flat version 1 entrance effect, which is the enter slot.
  function parse(el) {
    try {
      var m = JSON.parse(el.getAttribute('data-cm-motion'));
      if (m && m.v === 2) {
        // Breakpoint overrides: the slots for this screen (cm.bp).
        if (m.bp && window.__cmBp) m = window.__cmBp.pick(m);
        // An old { v: 2, enter: { kind: "text" } } is the text slot.
        if (m.enter && m.enter.kind === 'text') { if (!m.text) m.text = m.enter; delete m.enter; }
        if (m.text) m.text.kind = 'text';
        return m;
      }
      // The flat version 1 value is the enter slot, or the text slot for kind text.
      if (!(m && m.v === 1 && m.from && m.ease)) return null;
      return m.kind === 'text' ? { v: 2, text: m } : { v: 2, enter: m };
    } catch (e) { return null; }
  }

  // One broken element must not stop the others: it is marked ready (visible) and left alone.
  function setup(el) {
    try { run(el); } catch (e) { ready(el); }
  }

  // Kinds with their own script (ticker, scroll) register here; each runs once per element, whichever loads first.
  var ext = {};
  function runExt(el, fx, kind) {
    if (!ext[kind] || !fx[kind] || el['__cm_' + kind]) return;
    // The word-by-word text wins over a count on the same screen size (the page value may only meet it after a breakpoint pick).
    if (kind === 'count' && fx.text) return;
    el['__cm_' + kind] = true;
    try { ext[kind](el, fx[kind]); } catch (e) { if (kind === 'count' || kind === 'text') ready(el); /* else the element stays as it is */ }
  }

  function run(el) {
    if (el.hasAttribute('data-cm-ready')) return;
    var fx = parse(el);
    if (!fx) { ready(el); return; }
    var m = fx.enter;
    // An overlay's own Appear is played by cm.overlay each time the box opens, not on the page.
    if (m && !fx.overlay) {
      var kids = staggerOf(m) > 0 ? el.children : [];
      var targets = kids.length ? Array.prototype.slice.call(kids) : [el];
      var anims = arm(targets, m);
      ready(el);
      // A value with no exit is an old one: it jumps back only when fully out of view, as before.
      var outs = [], back = m.exit != null;
      if (m.trigger === 'scroll') byScroll(anims, m);
      else if (m.trigger === 'section') bySection(anims, targets, m);
      else watch(el, m, function () {
        if (back) { cancelAll(outs); outs = []; rewind(anims); }
        playAll(anims);
      }, function () { rewind(anims); }, back ? function () { outs = leave(anims, targets, m); } : null);
    } else if (!fx.count && !fx.text) ready(el);
    for (var k in ext) runExt(el, fx, k);
  }

  function scan(root) {
    var all = root.querySelectorAll('[data-cm-motion]:not([data-cm-ready])');
    for (var i = 0; i < all.length; i++) setup(all[i]);
  }

  // attach: a kind's script hands over its function, and it is applied at once to the elements already seen.
  function attach(kind, fn) {
    ext[kind] = fn;
    var all = document.querySelectorAll('[data-cm-motion]');
    for (var i = 0; i < all.length; i++) { var fx = parse(all[i]); if (fx) runExt(all[i], fx, kind); }
  }

  var api = window.__cmMotion = { on: true, arm: arm, watch: watch, ready: ready, scan: scan, attach: attach, fx: { keyframe: stateKeyframe, duration: durationOf, easing: easingOf } };
  scan(document);

  // Parts of the page that arrive later: holes, load-more rows.
  new window.MutationObserver(function (records) {
    for (var i = 0; i < records.length; i++) {
      var added = records[i].addedNodes;
      for (var j = 0; j < added.length; j++) {
        var n = added[j];
        if (n.nodeType !== 1) continue;
        if (n.hasAttribute('data-cm-motion')) setup(n);
        scan(n);
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
})();
