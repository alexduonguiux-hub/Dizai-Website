/* Light / dark, by holding the logo.
   Over the logo (the pointer on it; a finger on it on a phone) a small
   ring of text comes round it: HOLD IT. Held for HOLD ms (a line runs
   round the ring meanwhile), the whole design turns over to the other
   theme, in a circle spreading from the logo (a view transition; at once
   where there is none). The choice is kept (localStorage "dz-theme"); the
   page's head puts html.is-dark on before it is first drawn. */
(function () {
  "use strict";

  var root = document.documentElement;
  var HOLD = 1000, SPREAD_MS = 900, TAP_SHOW = 3000;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LOGOS = ".type-row .seal, .work-mark:not(.work-mark--tint), .cp-mark:not(.is-tint)";

  // the ring of words (the line that runs round as it is held is .hold-load)
  var ring = document.createElement("div");
  ring.className = "hold-ring";
  ring.setAttribute("aria-hidden", "true");
  // Home's seal: its own lettering (ĐÌZAI STUDIO * SAIGON-VIETNAM) gives
  // way, and HOLD IT takes its place, the same size on the same oval
  // (dizai-studio-seal.svg, 195.432 × 231: the letters' feet on an oval
  // 24.8 in from the edge, caps 24.6 tall); the line runs just outside
  var OVAL =
    '<img class="hold-old" alt="">' +
    '<svg viewBox="0 0 195.432 231">' +
      // (the oval three times round, from the left, the words on the middle
      // round: so none is ever cut at either end)
      '<defs><path id="hold-oval" d="M24.816 115.5a72.9 90.7 0 1 1 145.8 0a72.9 90.7 0 1 1 -145.8 0a72.9 90.7 0 1 1 145.8 0a72.9 90.7 0 1 1 -145.8 0a72.9 90.7 0 1 1 145.8 0a72.9 90.7 0 1 1 -145.8 0"/></defs>' +
      // HOLD IT three times, one at the top, evenly round the oval (a
      // third of the way apart, by length), a star halfway between each
      '<g class="hold-grow"><text class="hold-seal-text" text-anchor="middle">' +
        '<textPath href="#hold-oval" startOffset="41.667%">HOLD IT</textPath>' +
        '<textPath href="#hold-oval" startOffset="47.222%">*</textPath>' +
        '<textPath href="#hold-oval" startOffset="52.778%">HOLD IT</textPath>' +
        '<textPath href="#hold-oval" startOffset="58.333%">*</textPath>' +
        '<textPath href="#hold-oval" startOffset="63.889%">HOLD IT</textPath>' +
        '<textPath href="#hold-oval" startOffset="36.111%">*</textPath>' +
      '</text></g>' +
    "</svg>";
  var kind = "", old = null;
  document.body.appendChild(ring);
  // the line that runs round while it is held: its own ring a little
  // further out than the words, thicker, fading in from where it started
  // to its head (a conic gradient, cut to a band; style.css)
  var load = document.createElement("div");
  load.className = "hold-load";
  load.setAttribute("aria-hidden", "true");
  document.body.appendChild(load);

  /* Over the content they invert, like the cursor and About's top frame:
     each is drawn twice, white in "difference" and a copy on top adding
     the ink's own colour in "plus-lighter" (over paper they read ink, over
     ink or a picture paper). The copy follows the original: its classes,
     its place, its insides (style.css: .hold-inv / .hold-tint). */
  function twin(src) {
    src.classList.add("hold-inv");
    var tw = src.cloneNode(true);
    var cls = function () { return src.className.replace(/\bhold-inv\b/, "hold-tint"); };
    tw.className = cls();
    src.parentNode.insertBefore(tw, src.nextSibling);
    new MutationObserver(function (ms) {
      var inside = false;
      ms.forEach(function (m) { if (m.target !== src || m.type === "childList") inside = true; });
      if (inside && tw.innerHTML !== src.innerHTML) tw.innerHTML = src.innerHTML;
      tw.className = cls();
      if (tw.style.cssText !== src.style.cssText) tw.style.cssText = src.style.cssText;
    }).observe(src, { attributes: true, childList: true, subtree: true });
  }
  twin(ring); twin(load);

  var cur = null, raf = 0, hideT = 0, holdT = 0, start = null;

  /* The words come out from behind the logo: they grow out from its
     middle (.hold-grow) and the ring is cut away where the logo is (an
     oval hole the logo's size), so they show only once past its edge */
  var holeKey = "";
  function hole(rx, ry) {
    var k = rx.toFixed(1) + "," + ry.toFixed(1);
    if (k === holeKey) return;
    holeKey = k;
    var m = "radial-gradient(" + rx.toFixed(1) + "px " + ry.toFixed(1) + "px at 50% 50%, transparent 97%, #000 100%)";
    ring.style.webkitMaskImage = m; ring.style.maskImage = m;
  }
  function fit(cx, cy, rx, ry) {
    load.style.width = (2 * rx).toFixed(1) + "px"; load.style.height = (2 * ry).toFixed(1) + "px";
    load.style.transform = "translate(" + (cx - rx).toFixed(1) + "px," + (cy - ry).toFixed(1) + "px)";
  }
  function place() {
    raf = 0;
    if (!cur) return;
    var r = cur.getBoundingClientRect();
    if (!r.width || getComputedStyle(cur).visibility === "hidden") { hide(true); return; }
    // the seal's box: Home's seal itself, or for a mark, the seal it would
    // sit in (the mark is the seal's inner oval: 38.06 in, 154.79 tall)
    var sx = r.left, sy = r.top, sw = r.width, sh = r.height;
    if (!cur.matches(".seal")) {
      var k = r.height / 154.79;
      sx = r.left - 38.06 * k; sy = r.top - 38.06 * k; sw = 195.432 * k; sh = 231 * k;
    }
    ring.style.width = sw.toFixed(1) + "px"; ring.style.height = sh.toFixed(1) + "px";
    ring.style.transform = "translate(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px)";
    hole(sw * 59.8 / 195.432, sh * 77.4 / 231); // (the mark's oval)
    var gap = sh * 0.06; // (the running line a little outside the words)
    fit(sx + sw / 2, sy + sh / 2, sw / 2 + gap, sh / 2 + gap);
    raf = requestAnimationFrame(place); // (the logo may move: Work's mark, Home's seal)
  }
  function show(el) {
    clearTimeout(hideT);
    if (cur && cur !== el) cur.classList.remove("is-ringing");
    cur = el;
    // (every logo the same: HOLD IT on the seal's oval, as large as its
    // own lettering — round Home's seal in its place, round a mark where
    // the seal's would be)
    if (!kind) { kind = "oval"; ring.innerHTML = OVAL; ring.classList.add("is-oval"); old = ring.querySelector(".hold-old"); }
    /* Home's seal: its own lettering first sinks away behind the mark (a
       copy of the seal in the ring, its middle cut away, shrinking into
       it and blurring out; the real lettering hidden at once under it),
       and only then does HOLD IT come out (style.css: .hold-old, then
       .hold-grow after it) */
    var isSeal = el.matches(".seal");
    ring.classList.toggle("has-old", isSeal);
    if (isSeal && old.getAttribute("src") !== (el.currentSrc || el.src)) old.setAttribute("src", el.currentSrc || el.src);
    el.classList.add("is-ringing");
    if (!raf) place();
    ring.classList.add("is-shown");
    void ring.offsetWidth; // (shown as it was, then the change runs)
    ring.classList.add("is-on"); load.classList.add("is-on");
  }
  function hide(now, wait) {
    clearTimeout(hideT);
    // (back the other way: HOLD IT goes in behind the mark, then the
    // seal's own lettering comes back out; only then is the ring put away)
    var gone = function () { ring.classList.remove("is-shown"); if (cur) cur.classList.remove("is-ringing"); cur = null; cancelAnimationFrame(raf); raf = 0; };
    var off = function () {
      ring.classList.remove("is-on", "is-holding"); load.classList.remove("is-on", "is-holding");
      if (now) gone(); else hideT = setTimeout(gone, 900);
    };
    if (now) off(); else hideT = setTimeout(off, wait || 250);
  }

  function release() {
    clearTimeout(holdT);
    start = null;
    ring.classList.remove("is-holding"); load.classList.remove("is-holding");
  }
  function press(el, e) {
    show(el);
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    ring.classList.remove("is-holding"); load.classList.remove("is-holding");
    void load.offsetWidth; // (the line starts again from nothing)
    ring.classList.add("is-holding"); load.classList.add("is-holding");
    holdT = setTimeout(function () { release(); turn(el); }, HOLD);
  }

  // the browser's bar takes the paper's colour too
  var meta = document.querySelector('meta[name="theme-color"]'), META = { light: "#f0efee", dark: "#1c1c1c" }; // (as in the head: the light one is in the page, the dark one put there by its script)
  function paint(dark) {
    root.classList.toggle("is-dark", dark);
    if (meta) meta.content = dark ? META.dark : META.light;
    window.dispatchEvent(new Event("dz-theme"));
  }
  function setTheme(dark) {
    try { localStorage.setItem("dz-theme", dark ? "dark" : "light"); } catch (e) {}
    paint(dark);
  }
  /* Not chosen here (nothing kept): the theme follows the system's, also
     when that changes while the page is open. Chosen in another tab, or
     the page shown again from the back / forward cache: as it is kept. */
  var sys = matchMedia("(prefers-color-scheme: dark)");
  function kept() { try { return localStorage.getItem("dz-theme"); } catch (e) { return null; } }
  function sync() {
    var t = kept(), dark = t === "dark" || (t !== "light" && sys.matches);
    if (dark !== root.classList.contains("is-dark")) paint(dark);
  }
  if (sys.addEventListener) sys.addEventListener("change", sync); else if (sys.addListener) sys.addListener(sync);
  window.addEventListener("storage", function (e) { if (e.key === "dz-theme" || e.key === null) sync(); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) sync(); });
  function turn(el) {
    var dark = !root.classList.contains("is-dark");
    var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    hide(true);
    if (reduce || !document.startViewTransition) { setTheme(dark); return; }
    var far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    /* (the grain and the cursor hold still first, for two frames: with
       them moving, the browser's picture of the page as it was now and
       then came out blank, and the circle spread over an empty sheet) */
    root.classList.add("is-turning");
    var off = function () { root.classList.remove("is-turning"); };
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      var vt;
      try { vt = document.startViewTransition(function () { setTheme(dark); }); } catch (e) { setTheme(dark); off(); return; }
      vt.ready.then(function () {
        root.animate({ clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + far.toFixed(0) + "px at " + x + "px " + y + "px)"] },
                     { duration: SPREAD_MS, easing: "cubic-bezier(0.65, 0, 0.25, 1)", pseudoElement: "::view-transition-new(root)" });
      }).catch(function () {});
      vt.finished.then(off, off);
    }); });
  }

  function hook(el) {
    if (el.dataset.hold) return;
    el.dataset.hold = "1";
    el.classList.add("dz-holdable");
    if (el.tagName === "IMG") el.draggable = false;
    el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(el); });
    el.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { release(); hide(); } });
    el.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      if (e.pointerType !== "mouse") e.preventDefault(); // (no text selection, no long-press menu)
      press(el, e);
    });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  }
  // a finger lifted, or moved away (a swipe, not a hold)
  window.addEventListener("pointerup", function (e) {
    if (!start || e.pointerId !== start.id) return;
    release();
    // (a finger: a tap leaves HOLD IT up a while to be read, the way the
    // pointer's hover keeps it; a touch anywhere else puts it away)
    if (e.pointerType !== "mouse") hide(false, TAP_SHOW);
  });
  window.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse" && cur && !start && !(e.target.closest && e.target.closest(".dz-holdable"))) hide();
  }, true);
  window.addEventListener("pointercancel", function (e) {
    if (!start || e.pointerId !== start.id) return;
    release(); hide();
  });
  window.addEventListener("pointermove", function (e) {
    if (!start || e.pointerId !== start.id) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > (e.pointerType === "mouse" ? 12 : 16)) { /* (a finger is less still) */ release(); if (e.pointerType !== "mouse") hide(); }
  });

  function hookAll() { [].forEach.call(document.querySelectorAll(LOGOS), hook); }
  hookAll();
  // (the twins and Work's copies are made by the page scripts, some later)
  window.addEventListener("load", hookAll);
  setTimeout(hookAll, 1500);
})();
