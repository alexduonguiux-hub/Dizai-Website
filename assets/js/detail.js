/* Project page (Figma Work-Detail-00 … 03; built by tools/build-details.py).
   - Opening: the title, the facts and the small picture come in (letters
     rising, assets/js/roll.js).
   - 00 → 01, over one screen of scroll: the first picture grows from its
     small slot between LAUNCH and CLIENT into its place in the column
     (696 × 434), and the facts roll away, letter by letter (scrolling back
     plays it back). Then the column runs up over the title, which sinks
     back (fades) as the pictures pass.
   - Thumbnails bottom right: the current picture lit; a click goes there.
   - Past the end, one more scroll goes on to the next project; at the top
     scrolling up stays on the page (Work is the menu's WORK, and opens on
     this project). Leaving, what shows rolls away. */
(function () {
  "use strict";
  var root = document.documentElement;
  var Roll = window.DzRoll, gsap = window.gsap;
  function done() { root.classList.remove("is-entering"); }
  if (!Roll || !gsap) return done();

  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var q = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var one = function (s) { return document.querySelector(s); };
  var clamp = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  var lerp = function (a, b, k) { return a + (b - a) * k; };
  var ease = gsap.parseEase("power3.out"); // (as About's photo: quick at first, settling into place)

  /* the menu and the contact block stay on top of the pictures and invert
     where one passes under them, like the cursor and the marks: the real
     one white in "difference", a twin on top in rgb(13 12 11)
     "plus-lighter" (over the paper: the ink #1c1c1c; over ink: the paper;
     over a picture: its negative) */
  if (window.CSS && CSS.supports("mix-blend-mode", "plus-lighter")) {
    q(".page-detail .site-nav, .dt-info").forEach(function (el) {
      var tw = el.cloneNode(true);
      tw.setAttribute("aria-hidden", "true");
      [].forEach.call(tw.querySelectorAll("a"), function (a) { a.tabIndex = -1; });
      [].forEach.call(tw.querySelectorAll("nav"), function (n) { n.removeAttribute("aria-label"); });
      el.classList.add("is-invert");
      tw.classList.add("is-tint");
      el.parentNode.insertBefore(tw, el.nextSibling);
      var real = el.querySelectorAll("a"), copy = tw.querySelectorAll("a");
      [].forEach.call(real, function (a, i) {
        a.addEventListener("pointerenter", function () { if (copy[i]) copy[i].classList.add("is-hover"); });
        a.addEventListener("pointerleave", function () { if (copy[i]) copy[i].classList.remove("is-hover"); });
      });
    });
  }

  var sc = one(".dt-scroll"), title = one(".dt-title"), ph = one(".dt-ph");
  // always opened at the top, whatever the browser kept of the last visit
  // (Back, a reload, a page from its cache puts the frame's scroll back:
  // the first picture opened grown, the facts gone)
  var userMoved = false;
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (ev) { window.addEventListener(ev, function () { userMoved = true; }, { passive: true, capture: true }); });
  if (sc) {
    sc.scrollTop = 0;
    (function hold(n) { if (n <= 0) return; if (sc.scrollTop && !userMoved) sc.scrollTop = 0; requestAnimationFrame(function () { hold(n - 1); }); })(30);
  }
  var info = q(".dt-info").filter(function (el) { return el.getClientRects().length; });
  // ({SCROLL DOWN} first: it is the first to go once the page scrolls)
  var facts = q(".dt-hint, .dt-services, .dt-desc, .dt-meta, .dt-visit");
  var factsBox = one(".dt-facts");
  /* the facts sit under the pictures, so a click on Visit project lands on
     the picture frame first; hand it on to the link when no picture is
     there (and the link has not rolled away) */
  sc.addEventListener("click", function (e) {
    if ((e.target.closest && e.target.closest(".dt-shot")) || factsBox.classList.contains("is-gone")) return;
    var v = one(".dt-visit");
    if (!v) return;
    var r = v.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8) {
      window.open(v.href, "_blank", "noopener");
    }
  });
  var shots = q(".dt-shot"), first = shots[0];
  var thumbs = q(".dt-thumbs button");
  var DOWN = new URL(document.body.dataset.down || "../../#work", location.href).href;


  // going back to Work opens on this project
  try { sessionStorage.setItem("dz-v", JSON.stringify({ p: 1, l: +document.body.dataset.project || 0 })); } catch (e) {}
  if (sc.focus) { sc.setAttribute("tabindex", "-1"); try { sc.focus({ preventScroll: true }); } catch (e) {} }

  /* the pictures are plain pictures (no paper flutter on a project page) */

  /* ---------- scroll: grow the first picture, roll the facts away ---------- */
  var outs = facts.map(function (el) { return Roll.text(el, "out"); });
  var entered = false;
  // phones: the facts start 20 under the title, however many lines it runs to
  function titleFoot() {
    var r = title.getBoundingClientRect();
    root.style.setProperty("--dt-title-bottom", (r.bottom - (parseFloat(getComputedStyle(title).marginBottom) || 0)).toFixed(1) + "px");
  }
  titleFoot();
  /* The zoom, done as About's photo is: the first picture sits in the page
     right where the small slot is (the column starts there) and only its
     scale changes with the scroll (origin top centre), from the slot's
     size to its own, over the scroll that carries it from the slot up to
     its place under the title (D). The page scrolls as it does; nothing
     is placed by hand. The other pictures come in only once it has grown.
     The scale runs on a value that glides after a wheel's notches (as on
     About), straight under a finger. */
  var shotsBox = one(".dt-shots"), others = shots.slice(1);
  var D = 1, S0 = 1, grown = false;
  function layout() {
    first.style.scale = "";
    var slot = ph.getBoundingClientRect(), frame = sc.getBoundingClientRect();
    var pad = parseFloat(getComputedStyle(sc).paddingTop) || 0;
    var zoomTop = parseFloat(getComputedStyle(one(".dt")).getPropertyValue("--zoom-top")) || 0;
    if (!zoomTop) { var pr = document.createElement("div"); pr.style.cssText = "position:absolute;visibility:hidden;height:var(--zoom-top)"; one(".dt").appendChild(pr); zoomTop = pr.offsetHeight; pr.remove(); }
    var W = first.offsetWidth || 1;
    // the column starts at the slot (on the first screen)
    shotsBox.style.marginTop = Math.max(0, slot.top - frame.top - pad).toFixed(1) + "px";
    S0 = Math.min(1, slot.width / W);
    D = Math.max(1, slot.top - (frame.top + pad + zoomTop));
    ph.style.visibility = "hidden"; // (the picture itself is there now)
  }
  var easeOut = function (x) { return 1 - Math.pow(1 - x, 3); };
  var smTop = sc.scrollTop, wheelin = false;
  sc.addEventListener("wheel", function () { wheelin = true; }, { passive: true });
  ["touchstart", "pointerdown"].forEach(function (ev) {
    window.addEventListener(ev, function (e) { if (ev === "pointerdown" && e.pointerType === "mouse") return; wheelin = false; }, { passive: true });
  });
  function showOthers(on) {
    if (on === grown) return;
    grown = on;
    gsap.killTweensOf(others);
    // (only their opacity changes: they are drawn already, hidden, so
    // showing them costs nothing — no decoding the big pictures then)
    if (on) gsap.fromTo(others, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: reduce ? 0.01 : 0.6, stagger: reduce ? 0 : 0.08, ease: "power2.out", clearProps: "transform" });
    else gsap.to(others, { opacity: 0, duration: reduce ? 0.01 : 0.2 });
  }
  function place() {
    var t = sc.scrollTop, top = wheelin ? smTop : t;
    var k = clamp(top / D), p = k;
    first.style.transformOrigin = "50% 0";
    first.style.scale = k >= 1 || reduce ? "" : (S0 + (1 - S0) * easeOut(k)).toFixed(4);
    showOthers(k >= 0.999 || reduce);
    // the facts roll away one after another as it grows (they sit under
    // the pictures, so whatever is left is covered as the pictures run up)
    /* scrolled before the facts have all come in: they are put in place
       at once (the typing and the blur end), so the scroll rolls them away
       as always instead of the typing going on over the pictures */
    if (!entered && t > 2 && ins.length) ins.slice().forEach(function (tw) { tw.progress(1); });
    if (entered) outs.forEach(function (r, i) { r.set(clamp(p * 1.7 - i * 0.15)); });
    factsBox.classList.toggle("is-gone", p > 0.35); // the link takes no clicks once it has rolled away
    // the title sinks back as the pictures run up over it
    title.style.opacity = (1 - 0.82 * clamp((t - D) / (sc.clientHeight * 0.6))).toFixed(3);
    // the picture nearest the top place is the current one
    var best = 1e9, cur = 0;
    shots.forEach(function (s, i) {
      var d = Math.abs((s.offsetTop - t) - (first.offsetTop - D));
      if (d < best) { best = d; cur = i; }
    });
    // (at the very end the last one: it no longer climbs all the way up)
    if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) cur = shots.length - 1;
    thumbs.forEach(function (b, i) { b.classList.toggle("is-on", i === cur); });
  }
  gsap.set(others, { opacity: 0 });
  // decoded up front, while the first one grows
  others.forEach(function (s) { var im = s.querySelector("img"); if (im && im.decode) im.decode().catch(function () {}); });
  sc.addEventListener("scroll", place, { passive: true });
  gsap.ticker.add(function (time, dt) {
    var t = sc.scrollTop;
    if (smTop === t) return;
    if (!wheelin || reduce || Math.abs(t - smTop) > sc.clientHeight * 2) smTop = t;
    else { smTop += (t - smTop) * (1 - Math.pow(1 - 0.22, Math.min(3, dt / 16.67))); if (Math.abs(t - smTop) < 0.5) smTop = t; }
    place();
  });
  window.addEventListener("resize", function () { titleFoot(); layout(); place(); });

  thumbs.forEach(function (b, i) {
    b.addEventListener("click", function () {
      var y = D + shots[i].offsetTop - first.offsetTop;
      sc.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    });
  });

  /* ---------- coming in ---------- */
  var ins = []; // the coming-in tweens (finished at once if the page is scrolled before they are)
  function play(r, delay, then) {
    var o = { v: 0 };
    return ins[ins.length] = gsap.to(o, { v: 1, duration: reduce ? 0.01 : r.dur || 0.85, delay: reduce ? 0 : delay + (window.DzRoll && DzRoll.wait ? DzRoll.wait() : 0), ease: "none",
                 onUpdate: function () { r.set(o.v); }, onComplete: then });
  }
  function enter() {
    titleFoot();
    layout();
    place();
    /* In turn: the title and the contact block as on every page; then the
       scope of work, the description, the launch line, then Visit
       project (and the scroll hint), each coming out of a blur as one
       block, one after another */
    function roll(el, opts) { var r = Roll.text(el, "in", opts); r.set(0); return r; }
    function pick(sel) { return facts.filter(function (el) { return el.matches(sel); }); }
    var heads = [title].concat(info).map(function (el) { return roll(el); });
    var scope = pick(".dt-services").map(function (el) { return roll(el, { whole: true }); });
    var typed = pick(".dt-desc, .dt-meta").map(function (el) { return roll(el, { whole: true }); });
    var after = pick(".dt-visit, .dt-hint").map(function (el) { return roll(el, { whole: true }); });
    var pic = Roll.box(first, "in"); pic.set(0);
    done();
    var BLOCK = 0.85;
    heads.forEach(function (r, i) { play(r, 0.05 + i * 0.14); });
    var t = 0.05 + heads.length * 0.14;
    scope.forEach(function (r) { play(r, t); });
    if (scope.length) t += BLOCK;
    // (one after the other, as they read: the description, then the launch line)
    typed.forEach(function (r) { play(r, t); t += BLOCK * 0.7; });
    if (!after.length) after = [{ set: function () {} }];
    after.forEach(function (r, i) { play(r, t + i * 0.14, i === after.length - 1 ? function () { entered = true; place(); } : null); });
    play(pic, 0.25);
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(enter);

  /* ---------- leaving ---------- */
  var gone = false;
  function leave(href) {
    if (gone) return;
    gone = true;
    Roll.leave(href, [title].concat(info, facts.filter(function (el) { return !el.classList.contains("is-rolling") && !el.classList.contains("is-fading"); })), shots);
  }
  window.addEventListener("pageshow", function (e) { if (e.persisted) gone = false; });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || a.target) return;
    if (url.pathname === location.pathname && !url.hash) return;
    e.preventDefault();
    leave(url.href);
  });

  /* ---------- past the end: the next project ----------
     (DzRoll.gate: only from the end the page already rests at, and only a
     deliberate push; scrolling up at the top stays here: back to Work is
     the menu's WORK) */
  Roll.gate({
    scroller: sc, next: function () { leave(DOWN); },
    nextLabel: document.body.dataset.nextName || "Next project",
    cueAs: function () { return title; }, // grows to the project titles' size
    push: function () { return [sc]; },
    pieces: function () { return { texts: [].slice.call(document.querySelectorAll(".dt-end")), boxes: shots }; }
  });
})();
