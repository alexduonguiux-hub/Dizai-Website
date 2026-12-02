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

  /* ---------- the photo: a sheet of paper ----------
     Like the Work pictures: pinned at its top edge, it flutters on its own
     and swings with the speed of the scroll. Desktop: the picture is drawn
     in 18 nested bands, each hinged on the one above, so a wave runs down
     the sheet; phones and touch screens: one flat sheet swaying on its pin
     (deep nested 3D tears into seams there). */
  (function paper() {
    var box = document.querySelector(".ab-photo-box"), img = box && box.querySelector("img");
    var scroller = document.querySelector(".ab-scroll");
    if (!box || !img || !scroller) return;
    var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var FLAT = matchMedia((window.DzRoll ? DzRoll.PHONE : "(max-width: 720px)") + ", (pointer: coarse)").matches;
    var STRIPS = 18, bands = [], ph = 0.7, swing = 0, vswing = 0, wind = 0, lastY = scroller.scrollTop;
    if (FLAT) box.classList.add("is-flat");
    else {
      var src = img.currentSrc || img.src, parent = document.createElement("span");
      parent.className = "sheet"; parent.style.setProperty("--n", STRIPS); parent.setAttribute("aria-hidden", "true");
      var sheet = parent;
      for (var k = 0; k < STRIPS; k++) {
        var band = document.createElement("span");
        band.className = "sheet-band";
        band.style.backgroundImage = "url(\"" + src + "\")";
        band.style.backgroundPosition = "0px calc(var(--bh) * " + (-k) + ")";
        parent.appendChild(band); bands.push(band); parent = band;
      }
      box.appendChild(sheet);
      box.classList.add("has-sheet");
      var size = function () {
        // (the layout size: the box may be scaled while it grows, About)
        var r = { width: img.offsetWidth, height: img.offsetHeight };
        sheet.style.setProperty("--bh", (r.height / STRIPS).toFixed(3) + "px");
        sheet.style.setProperty("--bgw", r.width.toFixed(2) + "px");
        sheet.style.setProperty("--bgh", r.height.toFixed(2) + "px");
      };
      size(); window.addEventListener("resize", size);
      if (!img.complete) img.addEventListener("load", size);
    }
    gsap.ticker.add(function (time, deltaTime) {
      var dt = Math.min(3, deltaTime / 16.67), sec = time;
      var y = scroller.scrollTop, vy = y - lastY; lastY = y;
      // a finger swiping (or the page gliding on after it): the sheet
      // holds still meanwhile, so the phone's scrolling stays smooth
      if (Roll.swiping && Roll.swiping() && matchMedia("(max-width: 720px)").matches) { wind = 0; return; } // (phones only: a tablet keeps the paper moving)
      // gusts from scrolling, easing off; the sheet swings on its pin
      wind += (Math.max(-90, Math.min(90, vy)) - wind) * 0.3; wind *= 0.94;
      var gust = Math.max(-1, Math.min(1, wind / 40));
      vswing += (gust * 10 - swing) * 0.08 * dt; vswing *= Math.pow(0.86, dt); swing += vswing * dt;
      if (FLAT) {
        var tilt = (still ? 0 : Math.sin(sec * 1.3 + ph) * 0.6) + swing * 0.12;
        img.style.transform = "rotate(" + tilt.toFixed(3) + "deg)";
        return;
      }
      var per = 12 / STRIPS;
      for (var k = 0; k < STRIPS; k++) {
        var f = k / (STRIPS - 1);
        var wave = still ? 0 : (Math.sin(sec * 2.1 + ph - k * 0.55 * per) * (0.6 + 2.2 * f)
                             + Math.sin(sec * 3.4 + ph * 1.7 - k * 0.9 * per) * 0.5 * f) * per;
        var ang = (k === 0 ? swing * 0.6 : 0) + wave + swing * 0.55 * f * per;
        var side = still ? 0 : (Math.sin(sec * 1.5 + ph - k * 0.45 * per) * 0.5 * (0.3 + f) + swing * 0.03) * per;
        bands[k].style.transform = "rotateX(" + (-ang).toFixed(2) + "deg) rotateZ(" + side.toFixed(2) + "deg)";
      }
    });
  })();

  // the pieces, in page order: text rolls, pictures rise
  var frame = q(".ab-info").filter(shown);
  var marks = q(".ab-mark");
  var texts = q(".ab-line, .ab-roll, " +
                ".dt-title, .dt-desc, .dt-meta li, .dt-next-kicker, .dt-next-title").filter(shown); // About + project pages
  var photos = q(".ab-photo-box, .dt-shot");
  // the content scrolls in its own frame under the menu and mark
  var sc = document.querySelector(".ab-scroll") || document.scrollingElement;
  if (sc.focus) { sc.setAttribute("tabindex", "-1"); try { sc.focus({ preventScroll: true }); } catch (e) {} } // arrow keys scroll it
  // past the ends: About goes up to Home and down to Work; a project page
  // (body data-up / data-down) up to Work and down to the next project
  var HOME = new URL(document.body.dataset.up || "../", location.href).href,
      WORK = new URL(document.body.dataset.down || "../#work", location.href).href;

  // a project page: going back to Work opens on this project
  if (document.body.dataset.project) {
    try { sessionStorage.setItem("dz-v", JSON.stringify({ p: 1, l: +document.body.dataset.project })); } catch (e) {}
  }

  // opened from Work going back up: start at the end
  if (location.hash === "#end") {
    history.replaceState(null, "", location.pathname);
    sc.scrollTop = sc.scrollHeight;
  }

  /* ---------- rolling in ---------- */
  // (rising into view without a blur)
  var pieces = texts.filter(function (el) { return !el.closest(".ab-svc"); }) // (the services slide in instead, below)
    .map(function (el) { return { el: el, r: Roll.text(el, "in", { blur: false }), on: false, after: !!el.closest(".ab-text") }; })
    .concat(photos.map(function (el) { return { el: el, r: Roll.box(el, "in", { blur: false }), on: false, box: true }; }));
  pieces.forEach(function (p) { p.r.set(0); });

  var queued = 0, queueT = 0;
  function play(r, delay) {
    var o = { v: 0 };
    gsap.to(o, { v: 1, duration: reduce ? 0.01 : 0.9, delay: reduce ? 0 : delay + (window.DzRoll && DzRoll.wait ? DzRoll.wait() : 0), ease: "none",
                 onUpdate: function () { r.set(o.v); } });
  }
  function reveal(p) {
    if (p.on) return;
    p.on = true;
    // pieces coming into view together go one after another
    var now = performance.now();
    if (now - queueT > 250) queued = 0;
    queueT = now;
    play(p.r, 0.08 * queued++);
  }

  // from Work / Contact the mark was already here: it stays and turns over
  var keepMark = Roll.takeFlip && Roll.takeFlip();
  function enter() {
    var top = frame.map(function (el) { var r = Roll.text(el, "in"); r.set(0); return r; })
      .concat(keepMark ? [] : marks.map(function (el) { var r = Roll.box(el, "in"); r.set(0); return r; }));
    done();
    if (keepMark) Roll.flip(marks);
    top.forEach(function (r, i) { play(r, 0.1 + i * 0.07); });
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
     (Figma "Improved" About-viewport 195:12154 → About 195:12050)
     The first screen shows the photo small (215 × 143 under the title; on
     phones 169 × 112 on the screen's foot, 195:12226); as
     the page scrolls it grows to its full 696 × 464 (a scale on the box,
     the layout keeps the full size), and only then do the two paragraphs
     under it come in. Further down, the three services slide in from
     outside the screen, from both sides (USER INTERFACE from the left,
     USER EXPERIENCE from the right, DESIGN SYSTEM from the left), and meet
     in their places, with the scroll. */
  var grown = true;
  var growBox = document.querySelector(".ab .ab-photo-box");
  var svcs = q(".ab-svc");
  if ((growBox || svcs.length) && !reduce) {
    // small on the first screen: 215 of 696 wide (desktop), 169 of 358 (phones, Figma 195:12226)
    var S0 = function () { return matchMedia(Roll.PHONE).matches ? 169 / 358 : 215 / 696; };
    grown = !growBox;
    var easeOut = function (x) { return 1 - Math.pow(1 - x, 3); };
    /* Phones (Figma 195:12226): the first screen has the title in its
       middle and the photo small on its foot. Scrolling, the page holds
       still at first (pinned: the flow is moved down by as much as it
       scrolls, for PIN of the screen's height) while the title glides up
       to its place under the mark and the photo grows on its way up to its
       place under the title; there the paragraphs come in, and only then
       does the rest of the page move up. The layout is the settled one
       (title from 138, photo 40 under it): the first screen is offsets. */
    var flow = document.querySelector(".ab-flow"), title = document.querySelector(".ab-title");
    var easeIO = function (x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
    var PIN = 0.6;
    // the photo grows on a value that glides after a wheel's notches (a
    // little every frame), so it grows evenly; straight under a finger
    var smTop = sc.scrollTop, wheelin = false;
    sc.addEventListener("wheel", function () { wheelin = true; }, { passive: true });
    window.addEventListener("touchstart", function () { wheelin = false; }, { passive: true });
    gsap.ticker.add(function (time, dt) {
      var t = sc.scrollTop;
      if (smTop === t) return;
      if (!wheelin || Math.abs(t - smTop) > sc.clientHeight * 2) smTop = t;
      else { smTop += (t - smTop) * (1 - Math.pow(1 - 0.22, Math.min(3, dt / 16.67))); if (Math.abs(t - smTop) < 0.5) smTop = t; }
      stage();
    });
    var stage = function () {
      var vh = sc.clientHeight, top = wheelin ? smTop : sc.scrollTop;
      var phone = matchMedia(Roll.PHONE).matches;
      if (flow) {
        var D = phone ? vh * PIN : 0;
        flow.style.transform = D && top > 0 ? "translateY(" + Math.min(top, D).toFixed(1) + "px)" : "";
        flow.style.marginBottom = D ? D.toFixed(0) + "px" : ""; // the room the pin takes, given back at the end
      }
      if (growBox) {
        var k = Math.max(0, Math.min(1, top / (vh * (phone ? PIN : 0.45))));
        growBox.style.transformOrigin = "50% 0";
        var s0 = S0();
        growBox.style.scale = k >= 1 ? "" : (s0 + (1 - s0) * easeOut(k)).toFixed(4);
        if (phone && title) {
          /* The first screen fits any phone's height (Figma 195:12226): the
             title in the middle of the screen, the small photo on its foot
             (58 of 844 above the bottom edge), never closer than 16 to the
             title. Measured from the settled layout (sizes in layout px). */
          var u = (flow ? flow.clientWidth : sc.clientWidth) / 358, e = easeIO(k);
          // (offsets within the scrolling frame, whose top is the screen's)
          var tTop = title.offsetTop, tH = title.offsetHeight, pTop = growBox.offsetTop, pH = growBox.offsetHeight;
          var tWant = Math.max(tTop, (vh - tH) / 2);
          var pWant = Math.max(tWant + tH + 16 * u, vh - 58 * u - pH * s0);
          title.style.transform = k >= 1 ? "" : "translateY(" + ((tWant - tTop) * (1 - e)).toFixed(1) + "px)";
          // (the box's own scale applies to this move too: divided out)
          var sNow = s0 + (1 - s0) * easeOut(k);
          growBox.style.transform = k >= 1 ? "" : "translateY(" + ((pWant - pTop) * (1 - e) / sNow).toFixed(1) + "px)";
        } else {
          if (title) title.style.transform = "";
          growBox.style.transform = "";
        }
        if (k >= 1 && !grown) {
          grown = true;
          // the paragraphs already in view come in now
          pieces.forEach(function (p) {
            if (p.after) { var r = p.el.getBoundingClientRect(); if (r.top < innerHeight * 0.92) reveal(p); }
          });
        }
      }
      var W = sc.clientWidth;
      svcs.forEach(function (li, i) {
        var r = li.getBoundingClientRect();
        // in place by the time the row is a third of the way up the screen,
        // and always at the end of the page (the last row never gets that far)
        var t = atEnd() ? 1 : Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.4)));
        var dir = i % 2 ? 1 : -1;
        li.style.translate = t >= 1 ? "" : ((1 - easeOut(t)) * dir * W).toFixed(1) + "px 0";
      });
    };
    sc.addEventListener("scroll", stage, { passive: true });
    window.addEventListener("resize", stage);
    stage();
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
