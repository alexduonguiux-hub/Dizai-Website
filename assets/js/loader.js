/* Loading screen (Figma "Improved" → LOADING 172:10967)
   1. The mark grows like a seedling (CSS, .is-growing): seed → stem →
      leaves → the oval drawn round it. ĐÌZAI STUDIO then rises letter by
      letter (assets/js/roll.js, the motion the whole site uses).
   2. Once the growth has played and the page has loaded, the name rolls
      away and the mark shrinks and glides into the middle of Home's seal,
      then turns over once there; the seal's lettering then comes out of
      a blur round it; Home's text rolls in, block after block.
   prefers-reduced-motion gets the finished mark and a short fade. */
(function () {
  "use strict";

  var root = document.documentElement;
  var loader = document.querySelector(".loader");
  if (!loader || !root.classList.contains("is-loading")) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var GROW_MS = reduce ? 300 : 3150;  // seed … oval closed … name risen (style.css timings)
  var NAME_AT = 2450, NAME_MS = 700;  // the name rises as the oval closes
  var HOLD_MS = reduce ? 0 : 700;     // the finished logo, before the hand-off

  var mark = loader.querySelector(".sprout");
  var name = loader.querySelector(".loader-name");
  var Roll = window.DzRoll;

  var loaded = document.readyState === "complete";
  var grown = false;
  window.addEventListener("load", function () { loaded = true; maybeReveal(); });

  /* ---------------- Growth ---------------- */

  function grow() {
    loader.classList.add("is-growing");
    if (!reduce && Roll && name) {
      var r = Roll.text(name, "in");
      r.set(0);
      name.classList.add("is-in");
      var t0 = performance.now();
      setTimeout(function step() {
        var k = (performance.now() - t0 - NAME_AT) / NAME_MS;
        r.set(k < 0 ? 0 : k > 1 ? 1 : k);
        if (k < 1) requestAnimationFrame(step);
      }, 0);
    } else if (name) name.classList.add("is-in");
    setTimeout(function () { grown = true; maybeReveal(); }, GROW_MS);
  }
  // the name is measured letter by letter: wait for its font
  var started = false;
  var DELAY_MS = reduce ? 0 : 300; // a breath on the empty paper before the seed appears
  function start() { if (!started) { started = true; setTimeout(grow, DELAY_MS); } }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
  setTimeout(start, 600); // never hold the seed back for a slow font

  /* ---------------- Reveal ---------------- */

  var revealed = false;
  function maybeReveal() {
    if (revealed || !grown || !loaded) return;
    revealed = true;
    setTimeout(reveal, HOLD_MS);
  }

  function cleanup() {
    root.classList.remove("is-loading", "is-loaded", "is-emerging");
    loader.remove();
    try { sessionStorage.setItem("dz-seen", "1"); } catch (e) {} // once per visit
  }

  function fadeOut() {
    root.classList.add("is-loaded");
    var done = false;
    function end() { if (!done) { done = true; cleanup(); } }
    if (reduce) return end();
    loader.addEventListener("transitionend", end);
    setTimeout(end, 800);
  }

  function reveal() {
    if (reduce || !Roll) return fadeOut();
    try { handOff(); } catch (e) { fadeOut(); }
  }

  /* ---------------- Hand-off: the mark settles into Home's seal ---------------- */

  // the mark's oval inside the seal artwork (dizai-studio-seal.svg, 195.432 × 231)
  var SEAL_W = 195.432, SEAL_H = 231, IN_X = 38.06, IN_Y = 38.06, IN_H = 154.79;

  var OUT_MS = 520;                              // the name rolling away
  var MARK_AT = 120, MARK_MS = 800;              // the mark gliding to the seal
  var FLIP_MS = 800;                             // landed: it turns over once
  var RING_MS = 600;                             // then the seal's lettering comes out of the blur
  var RING_BLUR = 10;                            // px, at the start of that
  var IN_AT = 650, IN_MS = 700, IN_STAGGER = 140; // Home rolling in: once the mark is nearly there (seen on its own first)
  var SMALL_STAGGER = 120;                       // the small type, after the title and the seal

  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeInOut(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeOut(x) { return 1 - Math.pow(1 - x, 3); }

  function handOff() {
    function shown(el) { return el && el.getClientRects().length > 0; }
    var coin = document.querySelector(".type-row .seal");
    if (!shown(coin)) coin = null;

    var out = name ? [Roll.text(name, "out")] : [];
    /* In the order the eye goes: the title from the top down (DESIGN,
       STUDIO, EST 2024), ending beside the seal, whose lettering closes
       round the mark just then; then the small type, the left column
       (contact, social) and then the right one (services, the scroll hint) */
    var TITLE = [".line-design", ".line-studio", ".line-est", ".line-year"];
    var SMALL = [".contact", ".social", ".services", ".scroll-hint"];
    function rolls(list) {
      return list.map(function (q) { return document.querySelector(q); })
        .filter(shown)
        .map(function (el) { var r = Roll.text(el, "in"); r.set(0); return r; }); // blank windows
    }
    var ins = rolls(TITLE), smalls = rolls(SMALL);

    // the seal waits until the mark has landed in it
    if (coin) coin.style.opacity = "0";
    root.classList.add("is-emerging");

    // the mark's flight: from its loader box to the oval inside the seal
    // (FLIP); landed, it turns over once about its upright axis, like a
    // coin given a flick, and comes face up exactly on the seal's own mark
    var from = mark.getBoundingClientRect(), to = null;
    if (coin) {
      var c = coin.getBoundingClientRect();
      to = { left: c.left + c.width * IN_X / SEAL_W, top: c.top + c.height * IN_Y / SEAL_H, height: c.height * IN_H / SEAL_H };
    } else {
      // no seal on screen (phones): it turns over where it is, shrinking away
      to = { left: from.left + from.width * 0.2, top: from.top + from.height * 0.2, height: from.height * 0.6 };
    }
    mark.style.transformOrigin = "0 0";
    var half = (from.width / 2).toFixed(2);
    var landed = MARK_AT + MARK_MS, flipped = landed + FLIP_MS;

    var items = [];
    out.forEach(function (r) { items.push({ r: r, start: 0, dur: OUT_MS }); });
    ins.forEach(function (r, i) { items.push({ r: r, start: IN_AT + i * IN_STAGGER, dur: IN_MS }); });
    // (the small type once the seal's lettering is coming: no seal, after the title)
    var smallAt = coin ? flipped : IN_AT + ins.length * IN_STAGGER;
    smalls.forEach(function (r, i) { items.push({ r: r, start: smallAt + i * SMALL_STAGGER, dur: IN_MS }); });
    ins = ins.concat(smalls); // (all set to their end when done)
    var total = Math.max(flipped + (coin ? RING_MS : 0), Math.max.apply(null, items.map(function (it) { return it.start + it.dur; })));

    var t0 = performance.now();
    (function frame() {
      var t = performance.now() - t0;
      var k = easeInOut(clamp01((t - MARK_AT) / MARK_MS));
      var sc = 1 + (to.height / from.height - 1) * k;
      var dx = (to.left - from.left) * k, dy = (to.top - from.top) * k;
      var turn = (360 * easeInOut(clamp01((t - landed) / FLIP_MS))).toFixed(2);
      mark.style.transform = "translate(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px) scale(" + sc.toFixed(5) + ") " +
        "translateX(" + half + "px) perspective(900px) rotateY(" + turn + "deg) translateX(-" + half + "px)";
      if (coin) {
        // landed: the seal comes in under the mark, its lettering
        // going from blurred to sharp; then the mark hands over
        var r = easeOut(clamp01((t - flipped) / RING_MS));
        if (t >= flipped) {
          coin.style.opacity = r.toFixed(3);
          coin.style.filter = r < 1 ? "blur(" + (RING_BLUR * (1 - r)).toFixed(2) + "px)" : "";
        }
        if (r >= 1) mark.style.visibility = "hidden";
      } else {
        mark.style.opacity = String(1 - clamp01((t - landed) / FLIP_MS));
      }
      items.forEach(function (it) { it.r.set(clamp01((t - it.start) / it.dur)); });

      if (t < total) return requestAnimationFrame(frame);
      ins.forEach(function (r) { r.set(1); }); // real text back
      if (coin) { coin.style.opacity = ""; coin.style.filter = ""; }
      cleanup();
    })();
  }
})();
