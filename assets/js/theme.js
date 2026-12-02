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
  var HOLD = 1000, SPREAD_MS = 900;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LOGOS = ".type-row .seal, .work-mark:not(.work-mark--tint), .cp-mark:not(.is-tint)";

  // the ring: the words on a circle, and the line that runs round as it is held
  var ring = document.createElement("div");
  ring.className = "hold-ring";
  ring.setAttribute("aria-hidden", "true");
  // a mark: the words on a circle round it, turning slowly
  var CIRCLE =
    '<svg viewBox="0 0 100 100">' +
      '<defs><path id="hold-path" d="M50 50m-41 0a41 41 0 1 1 82 0a41 41 0 1 1 -82 0"/></defs>' +
      '<g class="hold-grow"><g class="hold-spin"><text><textPath href="#hold-path" textLength="257" lengthAdjust="spacing">HOLD IT \u2022 HOLD IT \u2022 HOLD IT \u2022 HOLD IT \u2022</textPath></text></g></g>' +
      '<circle class="hold-arc" cx="50" cy="50" r="47.5" pathLength="1"/>' +
    "</svg>";
  // Home's seal: its own lettering (ĐÌZAI STUDIO * SAIGON-VIETNAM) gives
  // way, and HOLD IT takes its place, the same size on the same oval
  // (dizai-studio-seal.svg, 195.432 × 231: the letters' feet on an oval
  // 24.8 in from the edge, caps 24.6 tall); the line runs just outside
  var OVAL =
    '<svg viewBox="0 0 195.432 231">' +
      '<defs><path id="hold-oval" d="M24.816 115.5a72.9 90.7 0 1 1 145.8 0a72.9 90.7 0 1 1 -145.8 0"/></defs>' +
      '<g class="hold-grow"><text class="hold-seal-text"><textPath href="#hold-oval" startOffset="0" textLength="515" lengthAdjust="spacing">HOLD IT * HOLD IT * HOLD IT * </textPath></text></g>' +
      '<path class="hold-arc" d="M97.716 -7a104.7 122.5 0 1 1 0 245a104.7 122.5 0 1 1 0 -245" pathLength="1"/>' +
    "</svg>";
  var kind = "";
  document.body.appendChild(ring);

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
  function place() {
    raf = 0;
    if (!cur) return;
    var r = cur.getBoundingClientRect();
    if (!r.width || getComputedStyle(cur).visibility === "hidden") { hide(true); return; }
    if (kind === "oval") {
      // (exactly over the seal)
      ring.style.width = r.width.toFixed(1) + "px"; ring.style.height = r.height.toFixed(1) + "px";
      ring.style.transform = "translate(" + r.left.toFixed(1) + "px," + r.top.toFixed(1) + "px)";
      hole(r.width * 59.8 / 195.432, r.height * 77.4 / 231); // (the mark's oval inside the seal)
    } else {
      var d = Math.max(r.width, r.height) * 1.5;
      ring.style.width = ring.style.height = d.toFixed(1) + "px";
      ring.style.transform = "translate(" + (r.left + r.width / 2 - d / 2).toFixed(1) + "px," + (r.top + r.height / 2 - d / 2).toFixed(1) + "px)";
      hole(r.width / 2, r.height / 2);
    }
    raf = requestAnimationFrame(place); // (the logo may move: Work's mark, Home's seal)
  }
  function show(el) {
    clearTimeout(hideT);
    if (cur && cur !== el) cur.classList.remove("is-ringing");
    cur = el;
    var k = el.matches(".seal") ? "oval" : "circle";
    if (k !== kind) { kind = k; ring.innerHTML = k === "oval" ? OVAL : CIRCLE; ring.classList.toggle("is-oval", k === "oval"); }
    el.classList.add("is-ringing"); // (the seal's own lettering gives way: style.css)
    if (!raf) place();
    ring.classList.add("is-on");
  }
  function hide(now) {
    clearTimeout(hideT);
    var off = function () { ring.classList.remove("is-on", "is-holding"); if (cur) cur.classList.remove("is-ringing"); cur = null; cancelAnimationFrame(raf); raf = 0; };
    if (now) off(); else hideT = setTimeout(off, 500);
  }

  function release() {
    clearTimeout(holdT);
    start = null;
    ring.classList.remove("is-holding");
  }
  function press(el, e) {
    show(el);
    start = { x: e.clientX, y: e.clientY, id: e.pointerId };
    ring.classList.remove("is-holding");
    void ring.offsetWidth; // (the line starts again from nothing)
    ring.classList.add("is-holding");
    holdT = setTimeout(function () { release(); turn(el); }, HOLD);
  }

  function setTheme(dark) {
    root.classList.toggle("is-dark", dark);
    try { localStorage.setItem("dz-theme", dark ? "dark" : "light"); } catch (e) {}
    window.dispatchEvent(new Event("dz-theme"));
  }
  function turn(el) {
    var dark = !root.classList.contains("is-dark");
    var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    hide(true);
    if (reduce || !document.startViewTransition) { setTheme(dark); return; }
    var far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add("is-turning");
    var vt = document.startViewTransition(function () { setTheme(dark); });
    vt.ready.then(function () {
      root.animate({ clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + far.toFixed(0) + "px at " + x + "px " + y + "px)"] },
                   { duration: SPREAD_MS, easing: "cubic-bezier(0.65, 0, 0.25, 1)", pseudoElement: "::view-transition-new(root)" });
    }).catch(function () {});
    vt.finished.then(function () { root.classList.remove("is-turning"); }, function () { root.classList.remove("is-turning"); });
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
    if (e.pointerType !== "mouse") hide();
  });
  window.addEventListener("pointercancel", function (e) {
    if (!start || e.pointerId !== start.id) return;
    release(); hide();
  });
  window.addEventListener("pointermove", function (e) {
    if (!start || e.pointerId !== start.id) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 12) { release(); if (e.pointerType !== "mouse") hide(); }
  });

  function hookAll() { [].forEach.call(document.querySelectorAll(LOGOS), hook); }
  hookAll();
  // (the twins and Work's copies are made by the page scripts, some later)
  window.addEventListener("load", hookAll);
  setTimeout(hookAll, 1500);
})();
