/* About (Figma 35:29437 / 35:29599): a long page with its own scroll.
   - The frame at the top (contact block, mark) rolls in when the page
     opens; every other piece rises in (letters rising, assets/js/roll.js,
     here without the blur) as it scrolls into view, so the page shows
     itself as you go down. Nothing fades away going up.
     The menu stays as it is.
   - Scrolled to the end, one more scroll down (wheel, swipe, key) goes on
     to Work; at the top, one more scroll up goes back to Home. Only a new
     push counts: the tail of the scroll that reached the end (a trackpad's
     inertia) does not leave the page.
   - The menu, the mark and the contact block stay at the top, always
     shown; where the content scrolls up under them they invert, like the
     Work mark and the cursor (a white copy in "difference" plus an ink
     copy in "plus-lighter": over paper they read ink, over ink paper).
   - Leaving, what shows rolls away first (DzRoll.leave). */
(function () {
  "use strict";
  var root = document.documentElement;
  var Roll = window.DzRoll, gsap = window.gsap;
  function done() { root.classList.remove("is-entering"); }
  if (!Roll || !gsap) return done();

  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var q = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var shown = function (el) { return el.getClientRects().length; };

  /* ---------- the top frame inverts over the content ----------
     Each of the menu, the contact block and the mark gets a twin: the
     real one turns white in "difference" (paper → near black, ink →
     light), the twin on top adds rgb(13 12 11) in "plus-lighter", so
     over the paper the sum is the ink #1c1c1c again and over the ink
     text it is the paper. Browsers without plus-lighter keep them plain. */
  var twins = [];
  if (window.CSS && CSS.supports("mix-blend-mode", "plus-lighter")) {
    q(".page-about .site-nav, .ab-info").forEach(function (el) {
      var tw = el.cloneNode(true);
      tw.setAttribute("aria-hidden", "true");
      tw.removeAttribute("aria-label");
      [].forEach.call(tw.querySelectorAll("a"), function (a) { a.tabIndex = -1; });
      [].forEach.call(tw.querySelectorAll("nav"), function (n) { n.removeAttribute("aria-label"); });
      el.classList.add("is-invert");
      tw.classList.add("is-tint");
      el.parentNode.insertBefore(tw, el.nextSibling);
      twins.push([el, tw]);
      // the twin follows the real links' hover lean
      var real = el.querySelectorAll("a"), copy = tw.querySelectorAll("a");
      [].forEach.call(real, function (a, i) {
        a.addEventListener("pointerenter", function () { if (copy[i]) copy[i].classList.add("is-hover"); });
        a.addEventListener("pointerleave", function () { if (copy[i]) copy[i].classList.remove("is-hover"); });
      });
    });
    q(".ab-mark").forEach(function (m) {
      var src = m.getAttribute("src"), tint = m.cloneNode(false);
      tint.setAttribute("src", src.replace("dizai-mark.svg", "dizai-mark-tint.svg"));
      m.setAttribute("src", src.replace("dizai-mark.svg", "dizai-mark-white.svg"));
      m.classList.add("is-invert");
      tint.classList.add("is-tint");
      m.parentNode.insertBefore(tint, m.nextSibling);
    });
  }

  /* ---------- the content fades under the top frame ----------
     Scrolled up, the words ran into the menu, the mark and the contact
     block (text over text, hard to read). The scrolling frame fades over a
     long soft band round the lowest of them, down to 20% at the head
     (style.css: .ab-scroll mask, --ab-fade-a / --ab-fade-b). As the page
     opens (not scrolled yet) the band ends above the title, which shows
     whole; the first stretch of scrolling takes it down to its place. */
  var fadeFrame = document.querySelector(".ab .ab-scroll"), fadeRest = null, fadeFull = null;
  var footBar = 0, footMark = 0, markVis = 1; // (phones: the mark goes away going down, markVis 0 … 1)
  function fadeBand() {
    if (!fadeFrame) return;
    footBar = 0; footMark = 0;
    q(".page-about .site-nav, .ab-info, .ab-mark").forEach(function (el) {
      if (el.classList.contains("is-tint") || !shown(el)) return;
      var r = el.getBoundingClientRect();
      if (!r.height || r.top >= innerHeight / 3) return;
      if (el.classList.contains("ab-mark")) {
        // (where it is when shown: measured without its going away)
        var h = el.offsetHeight, top = parseFloat(getComputedStyle(el).getPropertyValue("--ab-mark-top")) || 0;
        footMark = Math.max(footMark, root.classList.contains("ab-mark-away") && top ? top + h : r.bottom);
      } else footBar = Math.max(footBar, r.bottom);
    });
    footMark = Math.max(footMark, footBar);
    if (!footMark) return;
    fadeFull = null;
    var foot = footBar + (footMark - footBar) * markVis;
    fadeFull = [Math.max(0, foot - 40), foot + 90];
    var title = document.querySelector(".ab-title"), tr = title && title.getBoundingClientRect();
    var end = tr && tr.height ? Math.min(fadeFull[1], tr.top + fadeFrame.scrollTop - 6) : fadeFull[1];
    fadeRest = [Math.max(0, Math.min(fadeFull[0], end - 120)), end];
    fadeAt();
  }
  function fadeAt() {
    if (!fadeRest) return;
    // (the band stays as it is while scrolling: it used to grow down to
    // fadeFull over the first stretch, which read as the blur widening)
    var k = 0;
    fadeFrame.style.setProperty("--ab-fade-a", (fadeRest[0] + (fadeFull[0] - fadeRest[0]) * k).toFixed(0) + "px");
    fadeFrame.style.setProperty("--ab-fade-b", (fadeRest[1] + (fadeFull[1] - fadeRest[1]) * k).toFixed(0) + "px");
  }
  /* Phones: going down the page the mark goes away up out of the screen
     (the band under the top frame then only covers the menu, and is that
     much smaller); going back up, or near the top, it comes back */
  function markFoot() {
    if (!fadeFull) return;
    var foot = footBar + (footMark - footBar) * markVis;
    fadeFull = [Math.max(0, foot - 40), foot + 90];
    fadeAt();
  }
  function pinRoom() { // (phones: the scroll the pin takes, style.css --pin; none on desktop)
    var pin = document.querySelector(".ab-pin");
    return pin ? parseFloat(getComputedStyle(pin).getPropertyValue("--pin")) || 0 : 0;
  }
  if (fadeFrame && !reduce) {
    var lastY = fadeFrame.scrollTop, travel = 0, away = false, visTween = null;
    var setAway = function (on) {
      if (on === away) return;
      away = on;
      root.classList.add("ab-mark-hides"); // (from now on its moves are eased, style.css)
      root.classList.toggle("ab-mark-away", on);
      if (visTween) visTween.kill();
      var o = { v: markVis };
      visTween = gsap.to(o, { v: on ? 0 : 1, duration: 0.45, ease: "power2.inOut", onUpdate: function () { markVis = o.v; markFoot(); } });
    };
    fadeFrame.addEventListener("scroll", function () {
      var y = fadeFrame.scrollTop, d = y - lastY;
      lastY = y;
      if (!matchMedia(Roll.PHONE).matches) { setAway(false); return; }
      // (shown while the page holds still at the top — the pin, while the
      // photo grows — and only goes once the content starts moving up)
      var still = pinRoom() + 40;
      if (y < still) { travel = 0; setAway(false); return; }
      // (and back at the end of the page, with the foot)
      if (y + fadeFrame.clientHeight >= fadeFrame.scrollHeight - 80) { travel = 0; setAway(false); return; }
      travel = (travel > 0) === (d > 0) ? travel + d : d;           // (one way at a time)
      if (travel > 24) setAway(true);                               // a little way down: away
      else if (travel < -24) setAway(false);                        // a little way back up: back
    }, { passive: true });
  }

  fadeBand();
  if (fadeFrame) fadeFrame.addEventListener("scroll", fadeAt, { passive: true });
  window.addEventListener("resize", fadeBand);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fadeBand);

  /* the photo is a plain picture (no paper flutter on About either) */

  // the pieces, in page order: text rolls, pictures rise
  var frame = q(".ab-info").filter(shown);
  var marks = q(".ab-mark");
  var texts = q(".ab-line, .ab-roll, " +
                ".dt-title, .dt-desc, .dt-meta li, .dt-next-kicker, .dt-next-title").filter(shown); // About + project pages
  var photos = q(".ab-photo-box, .ab-shot, .dt-shot");
  // the content scrolls in its own frame under the menu and mark
  var sc = document.querySelector(".ab-scroll") || document.scrollingElement;
  if (sc.focus) { sc.setAttribute("tabindex", "-1"); try { sc.focus({ preventScroll: true }); } catch (e) {} } // arrow keys scroll it
  // past the ends: About goes up to Home and down to Work; a project page
  // (body data-up / data-down) up to Work and down to the next project
  var userMoved = false;
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (ev) { window.addEventListener(ev, function () { userMoved = true; }, { passive: true, capture: true }); });
  var HOME = new URL(document.body.dataset.up || "../", location.href).href,
      WORK = new URL(document.body.dataset.down || "../#work", location.href).href;

  // a project page: going back to Work opens on this project
  if (document.body.dataset.project) {
    try { sessionStorage.setItem("dz-v", JSON.stringify({ p: 1, l: +document.body.dataset.project })); } catch (e) {}
  }

  // opened from Work going back up: start at the end; otherwise always at
  // the top — whatever the browser kept of the last visit (Back, a reload,
  // a page brought back from its cache puts the frame's scroll back where
  // it was left: the photo opened grown and every piece already in)
  var fromEnd = location.hash === "#end";
  if (fromEnd) history.replaceState(null, "", location.pathname);
  sc.scrollTop = fromEnd ? sc.scrollHeight : 0;
  (function hold(n) { // (and again for a moment: a browser may put it back a little later)
    if (n <= 0) return;
    if (!fromEnd && sc.scrollTop && !userMoved) sc.scrollTop = 0;
    requestAnimationFrame(function () { hold(n - 1); });
  })(30);

  /* ---------- rolling in ---------- */
  // (rising into view without a blur)
  var say = document.querySelector(".ab .ab-say");
  /* The title comes in word by word, each word out of a blur and into
     focus one after another — the same way the small paragraph further
     down does with the scroll (wordScroll, below), here on a clock as the
     page opens (titleIn) */
  var titleWords = [];
  if (!reduce) q(".ab .ab-title .ab-line").forEach(function (ln) {
    [].slice.call(ln.childNodes).forEach(function (nd) {
      if (nd.nodeType === 1) { titleWords.push(nd); return; } // (IMPACTFUL: one word, in its own grey)
      if (nd.nodeType !== 3 || !nd.textContent.trim()) return;
      var frag = document.createDocumentFragment();
      nd.textContent.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
        var sp = document.createElement("span");
        sp.className = "ab-word";
        sp.textContent = w;
        frag.appendChild(sp);
        titleWords.push(sp);
      });
      ln.replaceChild(frag, nd);
    });
  });
  titleWords.forEach(function (w) { w.style.opacity = "0"; });
  var WORD_GAP = 0.09, WORD_S = 0.6, WORD_BLUR = 0.12; // (s apart, s each, em of blur at the start)
  function titleIn(delay) {
    if (!titleWords.length) return;
    var o = { t: 0 }, total = delay + (titleWords.length - 1) * WORD_GAP + WORD_S;
    gsap.to(o, { t: total, duration: total, ease: "none", onUpdate: function () {
      titleWords.forEach(function (w, i) {
        var k = Math.max(0, Math.min(1, (o.t - delay - i * WORD_GAP) / WORD_S));
        k = 1 - Math.pow(1 - k, 2); // (easing out, as the scroll's lag does)
        w.style.opacity = k >= 1 ? "" : k.toFixed(3);
        w.style.filter = k >= 1 || k <= 0 ? "" : "blur(" + (WORD_BLUR * (1 - k)).toFixed(3) + "em)";
      });
    } });
  }
  var pieces = texts.filter(function (el) { return !el.closest(".ab-svc") && !(say && !reduce && el.closest(".ab-text")) && !(titleWords.length && el.closest(".ab-title")); }) // (the services slide in instead, below; the statement and the words under it come in with the scroll; the title word by word)
    // (the small type is typed in, letter by letter; the big lines rise as before)
    .map(function (el) { var small = (parseFloat(getComputedStyle(el).fontSize) || 16) <= 26; return { el: el, r: Roll.text(el, "in", small ? { type: true } : { blur: false }), on: false, after: !!el.closest(".ab-text") }; })
    .concat(photos.filter(function (el) { return !(el.classList.contains("ab-shot") && !reduce); }).map(function (el) { return { el: el, r: Roll.box(el, "in", { blur: false }), on: false, box: true }; }));
  pieces.forEach(function (p) { p.r.set(0); });

  var queued = 0, queueT = 0;
  function play(r, delay, own) { // (own: the delay is from now, not after the contact block's glide)
    var o = { v: 0 };
    gsap.to(o, { v: 1, duration: reduce ? 0.01 : r.dur || 0.9, delay: reduce ? 0 : delay + (!own && window.DzRoll && DzRoll.wait ? DzRoll.wait() : 0), ease: "none",
                 onUpdate: function () { r.set(o.v); } });
  }
  /* Coming in, the title follows the mark: the mark goes to its place at
     the head (out of Home's seal, or rolling in), and as it gets there the
     title's lines come in one after another from the top down (T0, then
     LINE_GAP apart), leading the eye down the page; what else shows on
     the first screen comes after them */
  var T0 = 0, LINE_GAP = 0.15, arriving = 0;
  var titleLines = q(".ab-title .ab-line");
  try { T0 = sessionStorage.getItem("dz-mark") ? 0.42 : 0.3; } catch (e) { T0 = 0.3; } // (out of the seal: its glide takes 0.6 s)
  function reveal(p) {
    if (p.on) return;
    p.on = true;
    var now = performance.now(), li = titleLines.indexOf(p.el);
    if (!reduce && arriving && now < arriving) {
      if (li >= 0) return play(p.r, T0 + li * LINE_GAP, true);
      return play(p.r, T0 + Math.max(titleLines.length * LINE_GAP, titleWords.length * WORD_GAP + 0.15) + 0.14 * queued++, true);
    }
    // pieces coming into view together go one after another
    if (now - queueT > 250) queued = 0;
    queueT = now;
    play(p.r, 0.14 * queued++); // (one after another: the eye is led from one to the next)
  }

  // from Work / Contact the mark was already here: it stays and turns over
  var keepMark = Roll.takeFlip && Roll.takeFlip();
  function enter() {
    var top = frame.map(function (el) { var r = Roll.text(el, "in"); r.set(0); return r; })
      .concat(keepMark ? [] : marks.map(function (el) { var r = Roll.box(el, "in"); r.set(0); return r; }));
    done();
    arriving = performance.now() + 600; // (what comes into view now is the first screen)
    titleIn(T0);
    if (keepMark) Roll.flip(marks);
    top.forEach(function (r, i) { play(r, 0.1 + i * 0.14); });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var p = pieces.filter(function (x) { return x.el === e.target; })[0];
          if (p && p.after && !grown) return; // the paragraphs wait for the photo to have grown
          if (p) { reveal(p); io.unobserve(e.target); }
        });
      }, { rootMargin: "0px 0px -8% 0px" });
      pieces.forEach(function (p) { io.observe(p.el); });
    } else pieces.forEach(reveal);
    // at the very end everything left shows (the last line sits too close
    // to the foot to ever pass the line where pieces come in)
    function endCheck() { if (atEnd()) { grown = true; pieces.forEach(reveal); } }
    sc.addEventListener("scroll", endCheck, { passive: true });
    endCheck();
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(enter);

  /* ---------- About: the photo grows, the services come together ----------
     (Figma 221:14363) The first screen shows the photo smaller (696 of
     the 1512 width under the title; on phones 169 of 390 on the screen's
     foot, 195:12226); as the page scrolls it zooms up to the whole width
     of the screen (a scale on the box, the layout keeps the full size),
     and only then do the two paragraphs
     under it come in. Further down, the three services slide in from
     outside the screen, from both sides (USER INTERFACE from the left,
     USER EXPERIENCE from the right, DESIGN SYSTEM from the left), and meet
     in their places, with the scroll. */
  var grown = true;
  var growBox = document.querySelector(".ab .ab-photo-box");
  var svcs = q(".ab-svc");
  if ((growBox || svcs.length) && !reduce) {
    // smaller on the first screen: 696 of the screen's 1512 (the size it
    // used to have; desktop), 169 of 390 (phones, Figma 195:12226); it
    // zooms up to the whole width (Figma 221:14363)
    var S0 = function () { return matchMedia(Roll.PHONE).matches ? 169 / 390 : 696 / 1512; };
    grown = !growBox;
    var easeOut = function (x) { return 1 - Math.pow(1 - x, 3); };
    /* Phones (Figma 210:12863): the first screen has the title in its
       place under the mark and the photo small on its foot. Scrolling, the
       page holds still at first (pinned: the title and photo are sticky,
       for PIN of the screen's height of scrolling) while the photo grows
       on its way up to its place under the title; there the paragraphs
       come in, and only then does the rest of the page move up. The layout
       is the settled one (photo 40 under the title): the first screen is
       an offset of the photo. */
    var flow = document.querySelector(".ab-flow"), title = document.querySelector(".ab-title");
    var pin = document.querySelector(".ab-pin"), head = document.querySelector(".ab-head");
    var PIN = 0.6;
    var lines = q(".ab-title .ab-line"), lineDx = [], lineK = 0;
    // the photo grows on a value that glides after a wheel's notches (a
    // little every frame), so it grows evenly; straight under a finger
    var smTop = sc.scrollTop, wheelin = false;
    sc.addEventListener("wheel", function () { wheelin = true; }, { passive: true });
    window.addEventListener("touchstart", function () { wheelin = false; }, { passive: true });
    gsap.ticker.add(function (time, dt) {
      var t = sc.scrollTop;
      if (smTop === t) {
        // (the title's lines are measured as they are: while the page
        // comes in, their letters still rolling, measure them again)
        if (lineK < 1 && lines.length) stage();
        return;
      }
      if (!wheelin || Math.abs(t - smTop) > sc.clientHeight * 2) smTop = t;
      else { smTop += (t - smTop) * (1 - Math.pow(1 - 0.22, Math.min(3, dt / 16.67))); if (Math.abs(t - smTop) < 0.5) smTop = t; }
      stage();
    });
    var stage = function () {
      var vh = sc.clientHeight, top = wheelin ? smTop : sc.scrollTop;
      var phone = matchMedia(Roll.PHONE).matches;
      // (phones: the room the pin takes; the head is sticky, style.css)
      if (pin) pin.style.setProperty("--pin", phone ? (vh * PIN).toFixed(0) + "px" : "0px");
      if (growBox) {
        // (desktop: full width by the time its top is near the screen's
        // top — 12% down; phones: over the pin)
        var k;
        if (phone) k = Math.max(0, Math.min(1, top / (vh * PIN)));
        else {
          var boxAt = growBox.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop; // (its top in the page: the scale is from the top, it does not move it)
          k = Math.max(0, Math.min(1, top / Math.max(1, boxAt - vh * 0.12)));
        }
        growBox.style.transformOrigin = "50% 0";
        var s0 = S0();
        growBox.style.scale = k >= 1 ? "" : (s0 + (1 - s0) * easeOut(k)).toFixed(4);
        if (phone && title) {
          /* The first screen fits any phone's height (Figma 195:12226): the
             title in the middle of the screen, the small photo on its foot
             (58 of 844 above the bottom edge), never closer than 16 to the
             title. Measured from the settled layout (sizes in layout px). */
          var u = (flow ? flow.clientWidth : sc.clientWidth) / 358, e = easeOut(k); // (the move on the scale's own ease: its foot then goes steadily from the screen's foot to its place, never past the edge)
          // (offsets within the scrolling frame, whose top is the screen's)
          // (the head is held still while this runs: offsets within it,
          // plus where it is, are places on the screen)
          var hTop = head ? head.getBoundingClientRect().top - sc.getBoundingClientRect().top : 0;
          var tTop = hTop + title.offsetTop, tH = title.offsetHeight, pTop = hTop + growBox.offsetTop, pH = growBox.offsetHeight;
          // (Figma 210:12863: the title holds still in its place, 40 under
          // the mark; only the photo moves, from the foot — 36 above the
          // bottom edge — growing on its way up to its place under it)
          var pWant = Math.max(tTop + tH + 16 * u, vh - 36 * u - pH * s0);
          title.style.transform = "";
          lines.forEach(function (ln, i) { lineDx[i] = 0; ln.style.transform = ""; });
          lineK = 1;
          // (the box's own scale applies to this move too: divided out)
          var sNow = s0 + (1 - s0) * easeOut(k);
          growBox.style.transform = k >= 1 ? "" : "translateY(" + ((pWant - pTop) * (1 - e) / sNow).toFixed(1) + "px)";
        } else {
          if (title) title.style.transform = "";
          growBox.style.transform = "";
          /* (Figma 213:13589) the title's lines start centred, as on the
             first screen of old, and move out to their places (MAKE IDEAS
             left, INTO IMPACTFUL right, EXPERIENCES from the photo's
             column) as the photo grows */
          if (flow) {
            var fr = flow.getBoundingClientRect(), cx = fr.left + fr.width / 2, eT = easeOut(k);
            lineK = k;
            lines.forEach(function (ln, i) {
              var r = ln.getBoundingClientRect(), at = r.left - (lineDx[i] || 0); // (where its layout has it)
              var dx = k >= 1 ? 0 : (cx - r.width / 2 - at) * (1 - eT);
              lineDx[i] = dx;
              ln.style.transform = dx ? "translateX(" + dx.toFixed(1) + "px)" : ""; // (a transform: the rolls move it with translate)
            });
          }
        }
        if (k >= 1 && !grown) {
          grown = true;
          // the paragraphs already in view come in now
          pieces.forEach(function (p) {
            if (p.after) { var r = p.el.getBoundingClientRect(); if (r.top < innerHeight * 0.92) reveal(p); }
          });
        }
      }
      svcs.forEach(function (li, i) {
        var r = li.getBoundingClientRect();
        // in place by the time the row is a third of the way up the screen,
        // and always at the end of the page (the last row never gets that far)
        svcWant[i] = atEnd() ? 1 : Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.4)));
      });
    };
    /* The rows follow the scroll a little behind it (SVC_LAG: each frame
       they close that share of the gap, so they ease on and settle after
       the page has stopped), like GSAP's scrub with a lag */
    var SVC_LAG = 0.09, svcWant = svcs.map(function () { return 0; }), svcNow = svcs.map(function () { return -1; });
    gsap.ticker.add(function (time, dt) {
      var f = 1 - Math.pow(1 - SVC_LAG, Math.min(3, dt / 16.67)), W = sc.clientWidth;
      svcs.forEach(function (li, i) {
        var want = svcWant[i], now = svcNow[i];
        if (now === want) return;
        now = now < 0 ? want : now + (want - now) * f; // (the first time: where it is, no glide in from nowhere)
        if (Math.abs(want - now) < 0.0005) now = want;
        svcNow[i] = now;
        var dir = i % 2 ? 1 : -1;
        li.style.translate = now >= 1 ? "" : ((1 - easeOut(now)) * dir * W).toFixed(1) + "px 0";
      });
    });
    sc.addEventListener("scroll", stage, { passive: true });
    window.addEventListener("resize", stage);
    stage();
  }

  /* ---------- words that come in with the scroll ----------
     Tied to the scroll (a little behind it, so a wheel's notches glide),
     the words come in one after another, left to right and line by line,
     from when the text's top is FROM of the screen down to when its foot
     is TO; going back up they go again. Each takes the time of SPAN words.
     - The statement (Rooted in… / —crafting…) sits pale (16%) and its
       words darken as it is read.
     - Under it the paragraph and WHAT WE SERVE ↓ are hidden, and each
       word comes out of a blur, sharpening as it shows. */
  /* typed with the scroll instead (o.type): the paragraphs' letters show
     one after another as the box comes up the screen (Roll.text, type),
     each paragraph in its share of the way by its length — no blur on
     word spans (iPad Safari tore those into coloured strips) */
  function typeScroll(box, paras, o) {
    // (o.whole: those come out of a blur as one block instead, after the typing, in a share of 60 letters' worth)
    var isWhole = paras.map(function (pp) { return !!(o.whole && pp.matches(o.whole)); });
    var rs = paras.map(function (pp, i) { var r = Roll.text(pp, "in", isWhole[i] ? { whole: true } : { type: true }); r.set(0); return r; });
    var len = paras.map(function (pp, i) { return isWhole[i] ? 60 : Math.max(1, pp.textContent.replace(/\s+/g, " ").trim().length); });
    var total = len.reduce(function (a, b) { return a + b; }, 0);
    var want = 0, now = -1;
    var aim = function () {
      var vh = sc.clientHeight, r = box.getBoundingClientRect(), top0 = sc.getBoundingClientRect().top;
      var phone = matchMedia(Roll.PHONE).matches;
      var from = vh * (phone ? o.from[1] : o.from[0]), to = vh * (phone ? o.to[1] : o.to[0]);
      var a = from - (r.top - top0), b = (r.bottom - top0) - to;
      want = atEnd() ? 1 : Math.max(0, Math.min(1, a / Math.max(1, a + b)));
    };
    var paint = function (v) {
      var at = 0;
      rs.forEach(function (r, i) {
        var s0 = at / total, s1 = (at + len[i]) / total;
        r.set(Math.max(0, Math.min(1, (v - s0) / (s1 - s0))));
        at += len[i];
      });
    };
    gsap.ticker.add(function (time, dt) {
      if (now === want) return;
      var f = 1 - Math.pow(1 - 0.12, Math.min(3, dt / 16.67));
      now = now < 0 ? want : now + (want - now) * f;
      if (Math.abs(want - now) < 0.0005) now = want;
      paint(now);
    });
    paint(0);
    sc.addEventListener("scroll", aim, { passive: true });
    window.addEventListener("resize", aim);
    aim();
  }
  function wordScroll(box, paras, o) {
    var words = [];
    paras.forEach(function (pp) {
      var ws = pp.textContent.trim().split(/\s+/);
      pp.textContent = "";
      ws.forEach(function (w, i) {
        var sp = document.createElement("span");
        sp.className = "ab-word";
        sp.textContent = w + (i < ws.length - 1 ? " " : "");
        pp.appendChild(sp);
        words.push(sp);
      });
    });
    var want = 0, now = -1, N = words.length, SPAN = o.span || 3;
    var aim = function () {
      var vh = sc.clientHeight, r = box.getBoundingClientRect(), top0 = sc.getBoundingClientRect().top;
      var phone = matchMedia(Roll.PHONE).matches;
      var from = vh * (phone ? o.from[1] : o.from[0]), to = vh * (phone ? o.to[1] : o.to[0]);
      var a = from - (r.top - top0), b = (r.bottom - top0) - to; // (gone so far, still to go)
      want = atEnd() ? 1 : Math.max(0, Math.min(1, a / Math.max(1, a + b)));
    };
    var paint = function (v) {
      var x = v * (N + SPAN);
      words.forEach(function (w, i) {
        var k = Math.max(0, Math.min(1, (x - i) / SPAN));
        w.style.opacity = k >= 1 ? "" : (o.lo + (1 - o.lo) * k).toFixed(3);
        if (o.blur) w.style.filter = k >= 1 ? "" : "blur(" + (o.blur * (1 - k)).toFixed(2) + "px)";
      });
    };
    gsap.ticker.add(function (time, dt) {
      if (now === want) return;
      var f = 1 - Math.pow(1 - 0.12, Math.min(3, dt / 16.67));
      now = now < 0 ? want : now + (want - now) * f;
      if (Math.abs(want - now) < 0.0005) now = want;
      paint(now);
    });
    paint(0);
    sc.addEventListener("scroll", aim, { passive: true });
    window.addEventListener("resize", aim);
    aim();
  }
  if (say && !reduce) {
    wordScroll(say, [].slice.call(say.querySelectorAll("p")), { lo: 0.16, from: [0.85, 0.8], to: [0.5, 0.6] });
    var more = document.querySelector(".ab .ab-more-text");
    if (more) typeScroll(more, [].slice.call(more.querySelectorAll(".ab-p, .ab-serve")), { whole: ".ab-serve", from: [0.95, 0.92], to: [0.6, 0.7] }); // (the paragraph typed; WHAT WE SERVE then out of a blur, as one)
  }

  /* ---------- the picture under the statement opens with the scroll ----------
     (Figma 221:14363: the NUFF laptop) Coming up the screen it is
     uncovered from its foot upwards in its frame, the picture inside
     settling from a little larger (SHOT_Z) to its size; tied to the
     scroll, a little behind it, and closing again going back up. */
  var shot = document.querySelector(".ab .ab-shot");
  if (shot && !reduce) {
    var shotImg = shot.querySelector("img"), SHOT_Z = 0.25;
    var shotWant = 0, shotNow = -1;
    var shotAim = function () {
      var vh = sc.clientHeight, r = shot.getBoundingClientRect(), top0 = sc.getBoundingClientRect().top;
      // (from its top at the screen's foot to its top 40% of the screen higher)
      shotWant = atEnd() ? 1 : Math.max(0, Math.min(1, (vh - (r.top - top0)) / (vh * 0.55)));
    };
    var ease = function (x) { return 1 - Math.pow(1 - x, 3); };
    gsap.ticker.add(function (time, dt) {
      if (shotNow === shotWant) return;
      var f = 1 - Math.pow(1 - 0.1, Math.min(3, dt / 16.67));
      shotNow = shotNow < 0 ? shotWant : shotNow + (shotWant - shotNow) * f;
      if (Math.abs(shotWant - shotNow) < 0.0005) shotNow = shotWant;
      var e = ease(shotNow);
      shot.style.clipPath = shotNow >= 1 ? "" : "inset(" + ((1 - e) * 100).toFixed(2) + "% 0 0 0)";
      shotImg.style.scale = shotNow >= 1 ? "" : (1 + SHOT_Z * (1 - e)).toFixed(4);
    });
    sc.addEventListener("scroll", shotAim, { passive: true });
    window.addEventListener("resize", shotAim);
    shotAim();
  }

  /* ---------- the pictures slide up a little in their frames ----------
     Each picture is taller than its frame (style.css: 8% more above and
     below) and, as its frame goes up the screen with the page, slides up
     inside it: from 8% low as the frame comes in at the foot to 8% high as
     it leaves at the head, so it seems to go up a touch faster than the
     page (a depth). Straight on the scroll, so it never lags behind it. */
  var drifts = q(".ab .ab-photo-box, .ab .ab-shot").map(function (box) { return { box: box, img: box.querySelector("img"), at: null }; })
    .filter(function (d) { return d.img; });
  if (drifts.length && !reduce) {
    var DRIFT = 0.08;
    var drift = function () {
      var vh = sc.clientHeight, top0 = sc.getBoundingClientRect().top;
      drifts.forEach(function (d) {
        var r = d.box.getBoundingClientRect(), h = d.box.offsetHeight;
        var p = Math.max(0, Math.min(1, (vh - (r.top - top0)) / (vh + r.height)));
        var y = Math.round((0.5 - p) * 2 * DRIFT * h * 10) / 10;
        if (d.at === y) return;
        d.at = y;
        d.img.style.translate = "0 " + y + "px";
      });
    };
    gsap.ticker.add(drift); // (every frame: the box also moves with its zoom and its way in)
    drift();
  }

  // pieces still waiting below: measured again when the width changes
  // (their letters keep the line breaks of the width they were split at)
  var rw = innerWidth, rT = 0;
  window.addEventListener("resize", function () {
    clearTimeout(rT);
    rT = setTimeout(function () {
      if (innerWidth === rw) return;
      rw = innerWidth;
      pieces.forEach(function (p) { if (!p.on && !p.box) { p.r.revert(); p.r.set(0); } });
    }, 120);
  });

  /* ---------- leaving ---------- */
  var gone = false;
  function leave(href) {
    if (gone) return;
    gone = true;
    Roll.leave(href, frame.concat(texts), marks.concat(photos));
  }
  window.addEventListener("pageshow", function (e) { if (e.persisted) gone = false; });

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || a.target) return;           // other sites, mail, phone
    if (url.pathname === location.pathname && !url.hash) return;      // this page
    if (url.pathname === location.pathname) {                         // WHAT WE SERVE ↓: down to the services, the last screen
      e.preventDefault();
      sc.scrollTo({ top: sc.scrollHeight, behavior: reduce ? "auto" : "smooth" });
      return;
    }
    e.preventDefault();
    leave(url.href);
  });

  /* ---------- past the ends: Work below, Home above ----------
     (DzRoll.gate: only from the end the page already rests at, and only a
     deliberate push; a long scroll that reaches the end stops there) */
  function atEnd() { return sc.clientHeight + sc.scrollTop >= sc.scrollHeight - 2; }
  Roll.gate({
    scroller: sc,
    prev: function () { leave(HOME); }, prevLabel: "Home",
    next: function () { leave(WORK); }, nextLabel: "Work",
    push: function () { return [sc]; },
    pieces: function () { return { texts: texts, boxes: photos }; }
  });
})();
