/* Home → Work → Contact (Figma Home, Work-02 23:10013 / 22:66, Contact).
   Desktop and mobile share the story; only the layout differs (below).

   The page is one pinned stage with no scrollbar and two states:
     Home  the letters only Home has roll away, like the loading counter's
           digits; the seal slides up out of its window; desktop: the
           contact block slides up to its Work place
     Work  WORK rolls in, the small "đs" mark slides in, the first project
           arrives (desktop: from below; mobile: from the right) with its
           name and line beside / under it
   Going down the site: Home → About (its own page, scrolled through) →
   Work → Contact. A light scroll (or swipe, or key) down on Home goes to
   About; the menu's WORK / HOME play the move Home ⇄ Work here. In Work,
   scrolling over the projects (desktop: the names and pictures column;
   mobile: swiping sideways over the row) runs the endless list, a project
   at a time; scrolling anywhere else goes on to Contact (down) or back to
   About (up, opening at its top). The project pictures hang like
   sheets of paper pinned at the top: they sway on their own and swing as
   the list moves. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var stage = document.querySelector(".stage");
  var work = document.querySelector(".work");
  if (!stage || !work) return;
  if (!window.gsap || !window.CustomEase || !window.DzRoll) return; // Work stays a plain section
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";

  var gsap = window.gsap, Roll = window.DzRoll;
  gsap.registerPlugin(window.CustomEase);

  /* The motion curves. Each is an SVG path in a 0–1 box, exactly as an
     animation graph draws it: paste a curve from Figma / After Effects /
     the GSAP ease visualiser here and the motion follows it. */
  window.CustomEase.create("dz.move", "M0,0 C0.62,0 0.28,1 1,1");   // things travelling: slow–fast–slow
  window.CustomEase.create("dz.nav", "M0,0 C0.7,0 0.25,1 1,1");     // menu jumps (a touch longer at both ends)

  /* ---------- elements ---------- */

  var q = function (s) { return document.querySelector(s); };
  var homeText = [".line-design", ".line-studio", ".line-est", ".line-year",
                  ".services", ".scroll-hint", ".social"].map(q).filter(Boolean);
  var seal = q(".type-row .seal");
  var contact = q(".hero .contact");
  /* The stage is pinned and never scrolls: but going to the #work address,
     the browser scrolls it to the element of that name (on a short window,
     by the top margin), and everything on it sits that much higher. Kept
     at 0. */
  function unscroll() { if (stage.scrollTop || stage.scrollLeft) { stage.scrollTop = 0; stage.scrollLeft = 0; } }
  stage.addEventListener("scroll", unscroll, { passive: true });
  window.addEventListener("hashchange", unscroll);
  unscroll();
  var mark = q(".work-mark");
  /* The mark inverts where a picture passes under it, like the cursor: a
     white copy in "difference" (paper → near black, a picture → its
     negative) plus a copy in rgb(13 12 11) "plus-lighter", so on the paper
     the sum is exactly the ink #1c1c1c again (and over the ink, the
     paper). Browsers without plus-lighter keep the plain mark. */
  var marks = [mark];
  if (window.CSS && CSS.supports("mix-blend-mode", "plus-lighter")) {
    var src = mark.getAttribute("src"); // keeps the ?v= cache stamp
    var tint = mark.cloneNode(false);
    tint.src = src.replace("dizai-mark.svg", "dizai-mark-tint.svg");
    mark.src = src.replace("dizai-mark.svg", "dizai-mark-white.svg");
    mark.classList.add("work-mark--invert");
    tint.classList.add("work-mark--tint");
    mark.parentNode.insertBefore(tint, mark.nextSibling);
    marks.push(tint);
  }
  var title = q(".work-title");
  var hint = q(".work-hint");
  var caption = q(".work-caption");
  var capList = caption.querySelector(".wc-list");
  var navHome = q('.nav-list a[data-go="home"]');
  var navWork = q('.nav-list a[data-go="work"]');
  var cards = [].slice.call(work.querySelectorAll(".work-card"));
  var N = cards.length;

  /* Layout per screen size, in units of the content width (G.W).
     Desktop: Figma Work-01 10:1481 / Work-02 23:10013 (1432 grid) — a
     column of 573 × 430 pictures 40 apart at x 736, WORK at the bottom
     left. Mobile: Work-01 22:3 / Work-02 22:66 (358 grid) — a row of
     350 × 262 pictures 8 apart under WORK, the names under them. */
  // WORK: desktop 172 at the bottom left (120 tall, on the content's foot)
  // in both frames; mobile 70 (49 tall, Figma 37:31645), in the middle (402 on an
  // 812-tall screen); in Work at 140 (Figma 22:66: 156 on the screen)
  var DESK = { W: 1432, axis: "y", pitch: 470, len: 430, pitchV: 0.38,
               titleY: function () { return H - 120; }, titleY2: function () { return H - 120; },
               contactY: -251 };
  // how far Home's block sits below the top on a tall screen (see the CSS)
  function heroDrop() { var h = q(".hero"); return h ? parseFloat(getComputedStyle(h).marginTop) || 0 : 0; }
  var MOB = { W: 358, axis: "x", pitch: 358, len: 350, pitchV: 0.35,
              titleY: function () { return (H - 49) * 402 / 743; }, titleY2: function () { return 140; },
              contactY: 0 };
  // a tablet held upright (Figma 230:23600, 744 × 1133; units of the 704
  // content width): a row of 523 × 392 pictures, WORK (134, 94
  // tall) 120 down, the contact block staying top left
  var TAB_Q = "(orientation: portrait) and (min-width: 721px) and (max-width: 1100px)";
  var TABG = { W: 704, axis: "x", pitch: 531 * 350 / 523, len: 350, // (× cs: 531 and 523)
               pitchV: 0.35, tab: true,
               titleY: function () { return (H - 94) / 2; }, titleY2: function () { return 120; },
               contactY: -1 };
  var G = DESK, unit = 1, H = 733, cardTop = 249, cs = 1; // cs: picture scale (mobile)
  var list = work.querySelector(".work-list");

  /* How far the contact block goes up for Work, in px: from where it sits
     on Home to where it sits on every other page (the top margin), as
     measured, so it lands on exactly the same spot whatever the screen's
     height does to Home's layout */
  var contactLift = 0, contactShift = 0; // (shift: sideways, when Home is narrowed to fit a short screen)
  function measureContact() {
    if (!contact) return;
    // where Home has it, from the layout (offsets: no transform, no
    // translate of a roll in progress counts)
    var tf = contact.style.transform, tr = contact.style.translate;
    contact.style.transform = "none"; contact.style.translate = "none";
    var cr = contact.getBoundingClientRect(), top = cr.top;
    contact.style.transform = tf; contact.style.translate = tr;
    // the top margin (--gutter), resolved to px
    var probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;padding-top:var(--gutter)";
    document.documentElement.appendChild(probe);
    var gutter = parseFloat(getComputedStyle(probe).paddingTop) || 0;
    probe.remove();
    var want = gutter + (parseFloat(getComputedStyle(contact).marginTop) || 0);
    contactLift = want - top;
    contactShift = gutter - cr.left;
  }
  function measure() {
    measureContact();
    var r = work.getBoundingClientRect(); // transforms are GSAP's
    unit = r.width / G.W;
    H = r.height / unit;
    if (G.tab) {
      // Figma 230:23600: the pictures 523 × 392 (8 apart) from 351, the
      // names from 863 of 1093 (cs: the phone's 350 × 262 grown to 523)
      cardTop = H * 351 / 1093; cs = 523 / 350;
      list.style.setProperty("--cs", cs.toFixed(4));
      work.style.setProperty("--cap-top", (H * 863 / 1093 * unit).toFixed(1) + "px");
    } else if (G.axis === "x") {
      // Figma Work-02 22:66 (content units, 16 in from the screen): WORK 140–189, pictures from 249 (60 under it), the names (~151) 40
      // under them. Short screens for their width (a small tablet held
      // upright): lift the pictures, then make them smaller.
      var room = H - 16 - 151 - 40;              // where the pictures must end
      cardTop = Math.max(189 + 12, Math.min(249, room - 262));
      cs = Math.max(0.55, Math.min(1, (room - cardTop) / 262));
      list.style.setProperty("--cs", cs.toFixed(4));
      work.style.setProperty("--cap-top", ((cardTop + 262 * cs + 40) * unit).toFixed(1) + "px");
    } else { cs = 1; list.style.removeProperty("--cs"); work.style.removeProperty("--cap-top"); }
    if (typeof sizeSheets === "function") sizeSheets();
  }

  /* ---------- paper flutter ----------
     Each image becomes a hanging sheet made of STRIPS horizontal bands,
     nested so that every band hinges on the bottom edge of the one above.
     Small per-band angles add up into a real bend: a wave runs down from
     the pinned top edge, and scrolling blows the free end up, after which
     it ripples and settles. */

  var STRIPS = 18;
  /* Phones and touch screens: one flat sheet that sways on its pin. The
     18 nested 3D bands tear into white seams on high-density phone screens
     (and iOS Safari is unreliable with 3D nested that deep). */
  var FLAT = window.matchMedia((window.DzRoll ? DzRoll.PHONE : "(max-width: 720px)") + ", (pointer: coarse)").matches;
  var sheets = cards.map(function (c, i) {
    var a = c.querySelector("a"), img = a.querySelector("img");
    if (FLAT) return { sheet: null, a: a, bands: [], ph: i * 1.9, swing: 0, vswing: 0 };
    var src = img.currentSrc || img.src;
    var sheet = document.createElement("span");
    sheet.className = "sheet";
    sheet.style.setProperty("--n", STRIPS);
    sheet.setAttribute("aria-hidden", "true");
    var parent = sheet, bands = [];
    for (var k = 0; k < STRIPS; k++) {
      var band = document.createElement("span");
      band.className = "sheet-band";
      band.style.backgroundImage = "url(\"" + src + "\")";
      band.style.backgroundPosition = "var(--bgx, 0px) calc(var(--bh) * " + (-k) + " + var(--bgy, 0px))";
      parent.appendChild(band);
      bands.push(band);
      parent = band;
    }
    a.appendChild(sheet);
    a.classList.add("has-sheet");
    return { sheet: sheet, a: a, bands: bands, ph: i * 1.9, swing: 0, vswing: 0, fly: 0 };
  });
  // band height in px (bands overlap a hair so no seams open as they bend)
  function sizeSheets() {
    if (FLAT) return;
    sheets.forEach(function (sh) {
      var r = sh.a.getBoundingClientRect(), img = sh.a.querySelector("img");
      var ratio = (img.naturalWidth / img.naturalHeight) || (img.width / img.height) || 1;
      // cover: fill the card, crop the overflow evenly
      var bw = r.width, bh = r.width / ratio;
      if (bh < r.height) { bh = r.height; bw = r.height * ratio; }
      var st = sh.sheet.style;
      st.setProperty("--bh", (r.height / STRIPS).toFixed(3) + "px");
      st.setProperty("--bgw", bw.toFixed(2) + "px");
      st.setProperty("--bgh", bh.toFixed(2) + "px");
      st.setProperty("--bgx", ((r.width - bw) / 2).toFixed(2) + "px");
      st.setProperty("--bgy", ((r.height - bh) / 2).toFixed(2) + "px");
    });
  }
  var wind = 0;

  // vy: how far the list moved this frame, in px (it blows the sheets about)
  function swayStep(dt, t, vy) {
    // gusts from scrolling, easing off
    wind += (Math.max(-90, Math.min(90, vy)) - wind) * 0.3;
    wind *= 0.94;
    var sec = t / 1000;
    sheets.forEach(function (sh) {
      // the whole sheet swings on its pin with a little lag (damped spring)
      var gust = Math.max(-1, Math.min(1, wind / 40));
      sh.vswing += (gust * 10 - sh.swing) * 0.08 * dt; sh.vswing *= Math.pow(0.86, dt); sh.swing += sh.vswing * dt;
      if (FLAT) { // one flat sheet: a slow sway on its pin, a swing with the scroll
        var tilt = (reduce ? 0 : Math.sin(sec * 1.3 + sh.ph) * 0.6) + sh.swing * 0.12;
        sh.a.style.transform = "rotate(" + tilt.toFixed(3) + "deg)";
        return;
      }
      for (var k = 0; k < STRIPS; k++) {
        var f = k / (STRIPS - 1);            // 0 at the pin, 1 at the free end
        // breeze: a wave travelling down the sheet, stronger towards the end
        var per = 12 / STRIPS; // angles were tuned for 12 bands
        var wave = reduce ? 0 : (Math.sin(sec * 2.1 + sh.ph - k * 0.55 * per) * (0.6 + 2.2 * f)
                              + Math.sin(sec * 3.4 + sh.ph * 1.7 - k * 0.9 * per) * 0.5 * f) * per;
        // gust: the free end lifts most, the top barely moves
        var ang = (k === 0 ? sh.swing * 0.6 : 0) + wave + sh.swing * 0.55 * f * per;
        // blown in (placeCards sets sh.fly): the sheet billows like a page of
        // newspaper in the wind, a slow deep wave running down it
        if (sh.fly > 0.001) ang += Math.sin(sec * 4.2 + sh.ph - k * 0.42) * (6 + 16 * f) * per * 1.6 * sh.fly;
        // a sideways S-curve, so the flutter reads face-on (no twist: bands of
        // different widths would show steps along the edges)
        var side = reduce ? 0 : (Math.sin(sec * 1.5 + sh.ph - k * 0.45 * per) * 0.5 * (0.3 + f) + sh.swing * 0.03) * per
                   + (sh.fly > 0.001 ? Math.sin(sec * 2.6 + sh.ph * 1.3 - k * 0.3) * 4 * f * per * sh.fly : 0);
        var b = sh.bands[k];
        b.style.transform = "rotateX(" + (-ang).toFixed(2) + "deg) rotateZ(" + side.toFixed(2) + "deg)";
      }
    });
  }


  /* ---------- rolling letters ---------- */

  var outs = homeText.map(function (el) { return Roll.text(el, "out"); });
  /* Home → Work: the seal's lettering goes out of focus and fades while
     the mark comes out of it: the mark glides from the middle of the seal
     to its Work place, and only there turns over once. */
  function sealShown() { return seal && seal.getClientRects().length > 0; }
  // (it only undoes what it set itself: coming back to Home the seal is
  // held blank for its roll-in, and clearing that showed it too early)
  var sealFaded = false;
  function sealFade(v) {
    if (!seal) return;
    if (!(v > 0)) {
      if (sealFaded) { seal.style.opacity = ""; seal.style.filter = ""; seal.style.visibility = ""; sealFaded = false; }
      return;
    }
    sealFaded = true;
    seal.style.opacity = String(1 - v);
    seal.style.filter = v < 1 ? "blur(" + (8 * v).toFixed(2) + "px)" : "";
    seal.style.visibility = v >= 1 ? "hidden" : "";
  }
  var markFrom = null; // where the mark sits inside the seal, against its own Work place
  function measureMark() {
    // phones: no glide out of the seal, the mark just comes in at its place
    if (!sealShown() || matchMedia(Roll.PHONE).matches) { markFrom = null; return; }
    var keep = marks.map(function (m) { return m.style.transform; });
    marks.forEach(function (m) { m.style.transform = "none"; });
    var r = marks[0].getBoundingClientRect(), f = Roll.sealMarkRect(seal);
    marks.forEach(function (m, i) { m.style.transform = keep[i]; });
    markFrom = r.height ? { dx: f.x - r.left, dy: f.y - r.top, s: f.h / r.height, w: r.width, h: r.height } : null;
  }
  var contactOut = Roll.text(contact, "out"); // mobile Work has no contact block
  var titleIn = Roll.text(title, "in");
  var markIns = marks.map(function (m) { return Roll.box(m, "in"); });
  var hintIn = hint ? Roll.text(hint, "in") : null, hintOut = hint ? Roll.text(hint, "out") : null;

  function showTitle(v) { title.classList.toggle("is-on", v > 0); titleIn.set(v); }
  /* The mark comes in turning over, like a coin given a flick (the same
     turn as when it is carried over to another page, DzRoll.flip): from
     edge-on it spins a turn and a quarter and settles, picking up speed and
     slowing down; driven by the timeline, so going back to Home it turns
     back the other way. */
  if (window.CustomEase && !gsap.parseEase("dz.flip")) {
    window.CustomEase.create("dz.flip", "M0,0 C0.3,0 0.38,0.62 0.56,0.92 0.66,1.06 0.8,1.012 0.88,0.997 0.94,0.99 0.97,1 1,1");
  }
  var FLIP_EASE = gsap.parseEase("dz.flip") || gsap.parseEase("power3.inOut");
  var markTurned = false; // (only undone here when it was turned here: a carried-over flip runs on its own)
  /* v 0 → 1: the glide out of the seal to the Work place (with the
     timeline, so it plays back going home). Arrived, it turns over with
     the very turn the mark makes between the other pages (DzRoll.spin:
     its own time, 1.5 s, not the scroll's); going back, the turn is undone. */
  var spun = false;
  function travelMark(v) {
    if (!markFrom) return showMark(v);
    var on = v > 0;
    marks.forEach(function (m) {
      m.classList.toggle("is-on", on);
      m.style.visibility = on ? "" : "hidden";
    });
    if (v >= 1) {
      if (!spun) {
        spun = true;
        marks.forEach(function (m) { gsap.set(m, { clearProps: "transform,transformOrigin,opacity" }); });
        // (only on the move itself: not when the page opens on Work, or
        // is laid out again there)
        if (busy && !reduce && Roll.spin) Roll.spin(marks);
      }
      return;
    }
    if (spun) { spun = false; gsap.killTweensOf(marks); }
    if (!on || reduce) { marks.forEach(function (m) { gsap.set(m, { clearProps: "transform,opacity" }); }); return; }
    // going back to Home it does not fly back into the seal: it fades where
    // it is while the seal comes back into focus (as coming from About)
    if (phase === 0) {
      marks.forEach(function (m) { gsap.set(m, { clearProps: "transform", opacity: v }); });
      return;
    }
    var g = MOVE(v), S = markFrom.s + (1 - markFrom.s) * g;
    marks.forEach(function (m) {
      gsap.set(m, { x: markFrom.dx * (1 - g), y: markFrom.dy * (1 - g), scale: S, rotationY: 0, transformOrigin: "0 0", opacity: 1 });
    });
  }
  function showMark(v) {
    var on = v > 0, turning = on && v < 1 && !reduce;
    marks.forEach(function (m) {
      m.classList.toggle("is-on", on);
      m.style.visibility = on ? "" : "hidden";
      if (turning) gsap.set(m, { rotationY: 450 * (1 - FLIP_EASE(v)), transformPerspective: 700 });
      else if (markTurned) gsap.set(m, { clearProps: "transform" });
    });
    markTurned = turning;
  }
  // SCROLL DOWN rolls in (h 0 → 1), then away (1 → 2)
  function showHint(h) {
    if (!hint) return;
    hint.classList.toggle("is-on", h > 0 && h < 2);
    if (h <= 1) { hintOut.set(0); hintIn.set(h); } else { hintIn.set(1); hintOut.set(h - 1); }
  }

  /* The project names beside the pictures (Figma 37:29790 / 29:24528).
     Every project's name is listed, pale (AnNam Golden SemiBold 20, 16
     apart); the current one is in ink with its line under it. Desktop:
     three names above it and three below, going round, the second ones
     out blurred 1 px, the third 2 px; mobile: it comes first, the next
     four under it.
     The names run with the list as it scrolls (no step at a time): each
     row's place, colour, blur and line follow how far it is from the
     current spot (u, in rows), so the move is as smooth as the pictures'. */
  var GAP = 16;                  // px between the names
  var slots = [], capShown = -1, capOn = false, slotsFor = null, capKey = "", capOff = null;
  // no single word alone on the last line: the last two words are tied
  // with a no-break space (text-wrap: pretty in the CSS evens the rest)
  function noWidow(t) {
    var m = /^(.*\S)\s+(\S+)\s*$/.exec(t || "");
    return m && m[1].indexOf(" ") > -1 ? m[1] + " " + m[2] : (t || "");
  }
  // rows kept: one more each way than shown, coming in / going out faded
  function offsets() { return G.axis === "y" ? [-4, -3, -2, -1, 0, 1, 2, 3, 4] : [-1, 0, 1, 2, 3, 4, 5]; }
  function buildSlots() {
    capList.textContent = ""; slots = []; slotsFor = G;
    capList.classList.add("is-free");
    offsets().forEach(function (o) {
      var li = document.createElement("li"), n = document.createElement("span"), d = document.createElement("span"),
          c = document.createElement("span");
      li.className = "wc-item"; n.className = "wc-name"; d.className = "wc-desc"; c.className = "wc-cat";
      li.appendChild(n); li.appendChild(d); li.appendChild(c); capList.appendChild(li);
      slots.push({ o: o, li: li, name: n, desc: d, cat: c, hn: 0, e: 0 });
    });
    capShown = -1; capKey = "";
  }
  function px(v) { return parseFloat(v) || 0; }
  // each row's height: the name (with its trims) and the line under it
  function measureRows() {
    slots.forEach(function (sl) {
      var cs = getComputedStyle(sl.name);
      sl.hn = sl.name.offsetHeight + px(cs.marginTop) + px(cs.marginBottom);
      sl.e = Math.max(0, sl.li.offsetHeight - sl.hn);
      sl.db = sl.desc.offsetTop + sl.desc.offsetHeight; // the line's foot, in the row
    });
    // the list keeps the height it has at rest with one line under the
    // current name (desktop: its foot is level with the first picture's)
    var hn = slots[0].hn || 14, e = Math.min.apply(null, slots.map(function (s) { return s.e || 1e9; }));
    if (e > 1e8) e = 0;
    var above = G.axis === "y" ? 3 : 0, below = G.axis === "y" ? 3 : 4;
    capList.style.height = ((above + below) * (hn + GAP) + e + hn).toFixed(1) + "px";
    capList.dataset.focus = (above * (hn + GAP)).toFixed(1);
  }
  function fill(k) {
    slots.forEach(function (sl) {
      var c = cards[((k + sl.o) % N + N) % N];
      sl.name.textContent = noWidow(c.dataset.name);
      sl.desc.textContent = noWidow(c.dataset.desc);
      sl.cat.textContent = c.dataset.cat || "";
    });
    measureRows();
  }
  function smooth(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  // x: how far the list is past the current project (−0.5 … 0.5 rows)
  function placeRows(x) {
    var key = x.toFixed(4); if (key === capKey) return; capKey = key;
    var F = +capList.dataset.focus || 0, desk = G.axis === "y";
    // the space under row i: its name, the gap, and its line as far as it is open
    // (the line opens slowly over the whole step from the last project to
    // this one, while the last one's folds away: both move together, no
    // snapping shut and open again at the hand-over)
    function open(u) { return 1 - smooth(Math.min(1, Math.abs(u))); }
    function gapUnder(i) { var sl = slots[i]; return sl.hn + GAP + sl.e * open(sl.o - x); }
    var i0 = offsets().indexOf(0), ys = [];
    ys[i0] = x >= 0 ? F - x * gapUnder(i0) : F - x * gapUnder(i0 - 1);
    for (var i = i0 + 1; i < slots.length; i++) ys[i] = ys[i - 1] + gapUnder(i - 1);
    for (i = i0 - 1; i >= 0; i--) ys[i] = ys[i + 1] - gapUnder(i);
    slots.forEach(function (sl, i) {
      var u = sl.o - x, a = Math.abs(u), t = Math.min(1, a);
      var edge = desk ? 4 - a : u < 0 ? 1 + 2 * u : 5 - u;                 // the rows past the ends fade
      var blur = desk ? Math.max(0, a - 1) : 0;                             // Figma: 1 px two out, 2 px three out
      sl.li.style.transform = "translateY(" + ys[i].toFixed(2) + "px)";
      sl.li.style.opacity = Math.max(0, Math.min(1, edge)).toFixed(3);
      sl.li.style.filter = blur > 0.02 ? "blur(" + blur.toFixed(2) + "px)" : "";
      // (a mix of the theme's own colours, not a fixed one: turning the
      // theme over changes them at once, with nothing left behind)
      sl.name.style.color = t <= 0.001 ? "" : "color-mix(in srgb, var(--pale) " + (Math.min(1, t) * 100).toFixed(1) + "%, var(--ink))";
      // the line and the kind: only the current one; the line unfolds
      // with its space (clipped to it, never over the next name)
      var g = open(u);
      sl.desc.style.opacity = (g * g).toFixed(3); // clear only once it has its room
      var room = i + 1 < slots.length ? ys[i + 1] - ys[i] - 6 : 1e9;      // down to just above the next name
      var cut = Math.max(0, sl.db - room);
      sl.desc.style.clipPath = cut > 0.05 ? "inset(0 0 " + cut.toFixed(1) + "px 0)" : "";
      sl.cat.style.opacity = Math.max(0, 1 - 2 * a).toFixed(3);
      sl.li.classList.toggle("is-active", a < 0.5);
    });
  }
  caption.style.visibility = "hidden";
  function showCaption(k, s) {
    if (!slots.length || slotsFor !== G) buildSlots();
    if (k < 0) { // before Work-02: not there at all
      if (capOn) {
        capOn = false;
        gsap.to(caption, { autoAlpha: 0, duration: 0.25, overwrite: true });
      }
      return;
    }
    // the project the list is nearest to, and how far past it
    // (which project sits at a whole step is learnt from the pictures once, at rest)
    var r = Math.round(s);
    if (capOff == null || Math.abs(s - r) < 0.02) capOff = ((k - r) % N + N) % N;
    var kk = ((r + capOff) % N + N) % N;
    if (!capOn) {
      capOn = true;
      fill(kk); capShown = kk;
      gsap.fromTo(caption, { autoAlpha: 0 }, { autoAlpha: 1, duration: reduce ? 0.01 : 0.4, overwrite: true });
    }
    if (kk !== capShown) { capShown = kk; fill(kk); capKey = ""; }
    placeRows(reduce ? 0 : s - r);
  }

  /* ---------- the endless list ---------- */

  /* The page has two states and no scrollbar: Home (0) and Work (1, Figma
     Work-02: the first project and its name). A light scroll / swipe / key
     goes from one to the other, played as one move (the timeline below,
     PHASE_T long). In Work the projects run as an endless list of their
     own: listT is the project in place, in steps of one picture (fractions
     on the way), listS the same smoothed. */
  var PHASE_T = 1.1;            // timeline length: Home → Work
  var ENTER_AT = 0.45;          // the first picture sets off
  var CAPTION_AT = 0.85;        // the names come in
  var MOVE = gsap.parseEase("dz.move");
  var phase = 0, listT = 0, listS = 0, listV = 0, prevS = 0, following = 0, lastListPx = 0, on = false;
  var lastKey = "", active = -1, busy = null, tl = null, curSettle = null;

  function pitchPx() { return G.pitch * cs * unit; }

  /* Coming into Work the pictures fly in like loose sheets of paper and
     settle into the list one after another: the first one on its own
     first (the eye lands on it), then the others, all blown in from the
     same side (the list's side, below right) so the eye is not pulled to
     every corner of the screen (E: how far that has come, 0 … 1; the move
     from Home drives it, or flyIn when the page opens on Work). Where each
     one comes from, in units of the 1432 width: */
  var FLY = [{ x: 260, y: 760, r: 9, rx: 22 }, { x: 420, y: 820, r: -7, rx: -18 },
             { x: 160, y: 900, r: 6, rx: 20 }, { x: 520, y: 700, r: -10, rx: -16 },
             { x: 320, y: 980, r: 8, rx: 18 }, { x: 600, y: 860, r: -6, rx: -20 },
             { x: 220, y: 1040, r: -8, rx: 16 }];
  var REEL = gsap.parseEase("power4.out"), REEL_X = gsap.parseEase("power2.out"); // (fast at first, a long slow stop; the row, narrower, less fast: its pictures are seen going by)
  var flyIn = 1, flyTween = null, FLY_S = 1.7; // (one pace for the way in, whichever page it comes from)
  function startFly(delay) {
    if (flyTween) flyTween.kill();
    flyIn = 0;
    var o = { v: 0 };
    flyTween = gsap.to(o, { v: 1, duration: FLY_S, ease: "none", delay: delay || 0, onUpdate: function () { flyIn = o.v; } });
  }
  /* The way in of one sheet, blown by the wind: it sets off small, far out
     on its own side (FLY), comes in on a curve, fluttering (turning and
     tipping as it goes), and grows to full size as it lands (k: 0 … 1). */
  function windPath(i, k) {
    var fl = FLY[i % FLY.length], e = MOVE(k), u = 1 - e;
    var sway = Math.sin(k * Math.PI);           // the curve: most off the line midway
    var flt = Math.sin(k * Math.PI * 2.2 + i) * u; // the flutter (slow swoops), dying down as it lands
    return {
      x: fl.x * u + fl.y * 0.2 * sway,           // pushed sideways off the straight line
      y: fl.y * u - fl.x * 0.15 * sway,
      s: 0.45 + 0.55 * e,                        // smallish … full size
      r: fl.r * u + flt * 6,
      rx: fl.rx * u + flt * 14,
      ry: Math.sin(k * Math.PI * 1.6 + i * 1.7) * 14 * u
    };
  }
  /* More sheets than pictures on screen: a flurry of the projects' pictures,
     small, blown in from every side, landing on the pile and melting into
     it (e: the entrance, < 0 when there is none) */
  var ghosts = null, ghostFor = -1; // (one sheet for each project not on screen: no picture twice)
  function placeGhosts(e, PIT, LEN, fs, Y0) {
    if (e < 0 || e >= 1) { if (ghosts) ghosts.forEach(function (g) { g.style.opacity = "0"; g.style.visibility = "hidden"; }); return; }
    if (!ghosts) {
      ghosts = [];
      for (var i = 0; i < N; i++) {
        var g = document.createElement("li");
        g.className = "work-card work-ghost";
        g.setAttribute("aria-hidden", "true");
        g.innerHTML = "<span></span>";
        list.appendChild(g);
        ghosts.push(g);
      }
    }
    // the pictures of the projects that are not flying in themselves
    var cur = ((Math.round(listS) % N) + N) % N;
    if (ghostFor !== cur) {
      ghostFor = cur;
      var shown = onScreenCards().slice(0, 2);
      var rest = cards.filter(function (c) { return shown.indexOf(c) < 0; });
      ghosts.forEach(function (g, i) {
        var c = rest[i], im = c && c.querySelector("img");
        g.dataset.use = c ? "1" : "";
        g.firstChild.style.backgroundImage = im ? "url(\"" + (im.currentSrc || im.src) + "\")" : "";
      });
    }
    var GHOSTS = ghosts.filter(function (g) { return g.dataset.use; }).length;
    ghosts.forEach(function (g, i) {
      if (!g.dataset.use) { g.style.visibility = "hidden"; return; }
      // each its own moment, once the first picture has landed (a few
      // only: a flurry from every side pulled the eye off the picture)
      if (i >= 3) { g.style.visibility = "hidden"; return; }
      var st = 0.35 + (i / Math.min(3, GHOSTS)) * 0.25, k = Math.max(0, Math.min(1, (e - st) / 0.45));
      var land = Math.max(0, (k - 0.82) / 0.18);       // melting into the pile at the end
      var on = k > 0 && land < 1;
      g.style.visibility = on ? "visible" : "hidden";
      if (!on) { g.style.opacity = "0"; return; }
      g.style.opacity = String(Math.min(1, k * 5) * (1 - land));
      g.style.zIndex = String(110 + i);
      var w = windPath(i + 3, k), spot = (i % 2) * PIT;  // onto the first or the second picture
      // (they set off nearer than the pictures: the flurry is on screen)
      gsap.set(g, { x: (Y0 ? 0 : spot) * unit + w.x * 0.8 * fs * unit, y: ((Y0 ? spot : cardTop) + w.y * 0.8 * fs) * unit,
                    scale: w.s * 0.9, rotation: w.r, rotationX: w.rx, rotationY: w.ry, transformPerspective: 1200, transformOrigin: "50% 50%" });
      // the paper itself bends as it goes (a page of newspaper in the wind)
      var bend = Math.sin(e * 22 + i * 2.1) * (1 - k);
      g.firstChild.style.transform = "perspective(500px) rotateX(" + (bend * 38).toFixed(2) + "deg) skewY(" + (bend * 7).toFixed(2) + "deg)";
    });
  }
  function placeCards(f, steps) {
    var PIT = G.pitch * cs, LEN = G.len * cs; // mobile pictures may be scaled down
    var E = Math.min(f, flyIn), flying = E < 1 && !reduce, fs = G.W / 1432, Y0 = G.axis === "y";
    placeGhosts(-1);
    var span = PIT * N, o = steps * PIT;
    // before Work the whole list waits just off screen (below / to the
    // right) and travels in with the first picture leading
    var start = G.axis === "y" ? H : G.W;
    var shift = start * (1 - MOVE(f));
    var max = G.axis === "y" ? H : G.W + 16 / unit; // past the content edge, into the gutter
    var at = G.axis === "y" ? 324 : G.W / 2;
    // an upright tablet: the current picture in the middle of the row, a
    // part of the one before and the one after showing either side (CX:
    // how far in from the left it rests; the list lands on whole steps, so
    // the current one always comes to rest there)
    // the desktop's column the same way, the current one in the middle of
    // the height, a part of the one above and the one below showing
    var CX = G.tab ? (G.W - LEN) / 2 : Y0 ? (H - LEN) / 2 : 0, centred = G.tab || Y0;
    if (centred) at = LEN / 2;
    var best = 1e9, act = -1;
    // (where the list wraps round: a step before the current one; centred,
    // only once the one before has gone right off the screen — wrapping
    // sooner sent it to the far end while a part of it still showed,
    // leaving an empty gap beside the current one as the list moved)
    var B = centred ? Math.max(PIT, CX + LEN) : PIT;
    cards.forEach(function (c, k) {
      var pw = ((k * PIT - o + B) % span + span) % span - B; // where it rests in Work
      var p = pw + shift + CX;
      /* A pile of paper (in Work): the picture going past does not leave; it
         stays on the pile, settling back a little (smaller, darker, fading)
         while the next one slides up over it and covers it.
         d: steps from the resting spot (0 the current one, < 0 gone past). */
      var d = pw / PIT, piled = E >= 1 && d < 0 && d > -1 && !centred; // (centred: the one before stays in view, beside / above it)
      if (!flying && sheets[k] && sheets[k].fly) sheets[k].fly = Math.max(0, sheets[k].fly - 0.04); // settling, not stopping dead
      if (flying) {
        /* a long strip of all the projects' pictures is let out and runs
           past, slowing down, until it stops with the current project in
           its place: desktop's column drops from the top, the row on
           phones and upright tablets runs in from the right (REEL: how far
           the strip has still to go, in units, 1 → 0; the strip is the
           list as it rests in Work, so each picture keeps its order) */
        var go = 1 - (Y0 ? REEL : REEL_X)(E), D = span + LEN + 40;
        // (running in from the right, the pictures resting off the screen
        // on the right ride in the strip ahead of the current one, so they
        // go by on screen too, ending off it on the left)
        var pf = !Y0 && pw + CX > max ? pw - span : pw;
        var pp = Y0 ? pw - D * go : pf + D * go;              // where it is now along the list's axis
        var on = pp + CX > -LEN && pp + CX < max + (Y0 ? 0 : LEN);
        c.classList.toggle("is-on", on && go <= 0);
        c.style.opacity = on ? "1" : "0";
        c.classList.toggle("is-gone", !on);
        c.style.zIndex = String(120);
        c.style.filter = "";
        if (sheets[k]) sheets[k].fly = on ? Math.min(1, go * 1.6) * 0.5 : 0; // (the paper flutters while it runs)
        if (on) {
          var lean = Math.sin(go * Math.PI) * go * (Y0 ? 2 : -2.4);  // a little lean with the speed, gone as it stops
          gsap.set(c, { x: (Y0 ? 0 : pp + CX) * unit, y: (Y0 ? pp + CX : cardTop) * unit,
                        scale: 1, rotation: lean, rotationX: 0, rotationY: 0, transformOrigin: "50% 0%" });
        }
        var gap0 = at < pw ? pw - at : at > pw + LEN ? at - pw - LEN : 0;
        if (gap0 < best) { best = gap0; act = k; }
        return;
      }
      // while travelling in, not the picture that rests above the first
      var show = f > 0 && (piled || (p > -LEN && p < max)) && (f >= 1 || pw > -LEN * 0.5);
      if (gatherK > 0 && picks && picks.indexOf(c) >= 0) show = true; // (gathering: the third may come from below the screen)
      c.classList.toggle("is-on", show);
      if (show) {
        var pos = p, sc = 1, dim = 0, op = 1;
        if (piled && !reduce) {
          pos = d * 26;                     // it only drifts back a little
          sc = 1 + d * 0.07;                // and shrinks
          dim = -d * 0.22;                  // and darkens
          op = Math.max(0, 1 + d * 1.15);   // gone once the next one covers it (none peeks out at rest)
        } else if (piled) { op = 0; }
        // (gathering: the others fade; pulled up to About: all of them go
        // the way the words go, rising away into a blur, done well before
        // the {About} name has come all the way in)
        var fa = fadeK * fadeK;
        c.style.opacity = String(op * (1 - gatherK) * (1 - fa));
        c.classList.toggle("is-gone", !(op * (1 - gatherK) * (1 - fa) > 0.001));
        c.style.zIndex = String(100 + Math.round(d * 10)); // the next one always on top
        c.style.filter = (dim > 0.005 ? "brightness(" + (1 - dim).toFixed(3) + ") " : "") + (fa > 0.001 ? "blur(" + (fa * 14).toFixed(2) + "px)" : "");
        var lift = fa * 60;
        c.dataset.rx = (G.axis === "y" ? 0 : pos * unit).toFixed(2);
        c.dataset.ry = (G.axis === "y" ? pos * unit : cardTop * unit).toFixed(2);
        var gj = gatherK > 0 && picks ? picks.indexOf(c) : -1;
        if (gj >= 0) gatherCard(c, gj);
        else if (G.axis === "y") gsap.set(c, { x: 0, y: pos * unit - lift, scale: sc, rotation: 0, rotationX: 0, transformOrigin: "50% 0%" });
        else gsap.set(c, { x: pos * unit, y: cardTop * unit - lift, scale: sc, rotation: 0, rotationX: 0, transformOrigin: "0% 50%" });
      } else { c.style.opacity = "0"; c.classList.add("is-gone"); }
      // the current project is the picture level with its name: desktop,
      // the one spanning the current name's line (y 324: the list's foot is
      // the first picture's, Figma 309 + half a line);
      // mobile, the one over the middle of the screen, above the name
      var gap = at < pw ? pw - at : at > pw + LEN ? at - pw - LEN : 0;
      if (gap < best) { best = gap; act = k; }
    });
    return act;
  }

  function tick(time, deltaTime) {
    if (!on || root.classList.contains("is-loading")) return;
    var dt = Math.min(3, deltaTime / 16.67);
    /* The list glides on a soft spring (critically damped: it never
       overshoots and comes back). While a trackpad pushes it, it follows
       closely; landing on a project it drifts in very slowly, keeping the
       speed it had, so there is no jolt back. */
    if (dragging) { /* the finger holds it (touchmove) */ }
    else if (reduce) { listS = listT; listV = 0; }
    else {
      var fol = performance.now() - following < 160, k = fol ? 0.02 : 0.005, c = 2 * Math.sqrt(k);
      // settling: never faster towards the project than lets it come to rest
      // on it (no running past and coming back)
      if (!fol) { var gapT = listT - listS, vmax = Math.sqrt(k) * Math.abs(gapT); if (listV * gapT > 0 && Math.abs(listV) > vmax) listV = Math.sign(listV) * vmax; }
      listV += (k * (listT - listS) - c * listV) * dt;
      listS += listV * dt;
      if (Math.abs(listT - listS) < 0.0004 && Math.abs(listV) < 0.0002) { listS = listT; listV = 0; }
    }
    prevS = listS;
    var t = tl ? tl.time() : 0;
    var f = Math.max(0, Math.min(1, (t - ENTER_AT) / (PHASE_T - ENTER_AT)));
    var key = f.toFixed(4) + "|" + listS.toFixed(4) + "|" + flyIn.toFixed(4) + "|" + gatherK.toFixed(4);
    if (key !== lastKey) { active = placeCards(f, listS); lastKey = key; }
    // the names follow the picture level with them, a step at a time
    showCaption(phase === 1 && t >= CAPTION_AT ? active : -1, listS);
    var px = listS * pitchPx();
    swayStep(dt, time * 1000, Math.max(-90, Math.min(90, px - lastListPx)));
    lastListPx = px;
  }

  /* ---------- going between Home, Work and Contact ---------- */

  var gone = false;
  // Back / Forward between Home and Work (one page, two places): play the move
  window.addEventListener("popstate", function () {
    if (!on || gone || !tl) return;
    var want = location.hash === "#work" ? 1 : 0;
    if (want !== phase) goTo(want, true);
  });
  function markNav(atWork, keepUrl) {
    // the address follows: dizai.studio/#work in Work, dizai.studio/ at Home
    // (a reload or a shared link opens the same place)
    if (!keepUrl) try {
      var want = location.pathname + location.search + (atWork ? "#work" : "");
      // a step of its own in the history: Back from Home returns to Work
      if (location.pathname + location.search + location.hash !== want) history.pushState(history.state, "", want);
    } catch (e) {}
    if (atWork !== (navWork.getAttribute("aria-current") === "page")) {
      if (atWork) { navWork.setAttribute("aria-current", "page"); navHome.removeAttribute("aria-current"); }
      else { navHome.setAttribute("aria-current", "page"); navWork.removeAttribute("aria-current"); }
    }
  }
  function goTo(p, fromHistory) {
    if (!tl || gone) return;
    phase = p;
    markNav(p === 1, fromHistory);
    var to = p ? PHASE_T : 0;
    if (busy) busy.kill();
    var dist = Math.abs(to - tl.time()) / PHASE_T;
    if (reduce || dist < 0.001) { busy = null; tl.time(to); return; }
    var dur = 0.5 + 1.1 * dist;
    busy = gsap.to(tl, { time: to, duration: dur, ease: "power1.inOut",
                         onComplete: function () { busy = null; } });
    // the pictures blow in at the same pace from Home as from any other
    // page (FLY_S), not squeezed into the move's own timing
    if (p === 1 && !reduce && tl.time() < ENTER_AT) startFly(dur * (ENTER_AT - tl.time()) / PHASE_T);
    else if (p === 0) { if (flyTween) flyTween.kill(); flyIn = 1; }
  }
  /* Work → Contact (desktop and phones): the pictures on screen are gathered up into
     the little stack Contact has in its corner (Figma 194:11996): the
     current one in front, the next two behind; Contact opens with the stack
     already there. Contact → Work plays it back (spreadFrom, below). */
  function gutterPx() {
    var probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;padding-top:var(--gutter)";
    document.documentElement.appendChild(probe);
    var g = parseFloat(getComputedStyle(probe).paddingTop) || 0;
    probe.remove();
    return g;
  }
  // where Contact's stack sits on this screen (as Contact lays it out)
  function stackRects() {
    var g = gutterPx(), vh = innerHeight;
    if (G !== DESK) {
      // phones (Figma 194:12023): bottom right, 23 over the foot (two lines of the small type)
      // each picture 50% of the screen's width (30% on an upright tablet)
      var um = (innerWidth - 2 * g) / 358, wm = innerWidth * (innerWidth > 720 ? 0.3 : 0.5), hm, k, up = 23 * um;
      // (an upright tablet, Figma 230:28795: 286 wide in the 704 column, 32 over the foot — as Contact's own CSS)
      if (G.tab) { var ut = (innerWidth - 2 * g) / 704; wm = 286 * ut; up = 32 * ut; }
      hm = wm * 430 / 573; k = wm / 170.6;
      var probe = document.createElement("div");
      probe.style.cssText = "position:absolute;visibility:hidden;font-size:var(--text-sm)";
      document.body.appendChild(probe);
      var fsz = parseFloat(getComputedStyle(probe).fontSize) || 18;
      probe.remove();
      var topm = vh - g - fsz * 1.72 - up - hm;
      return [0, 16.7, 33.4].map(function (x) { return { left: innerWidth - g - 204 * k + x * k, top: topm, width: wm, height: hm }; });
    }
    var u = (innerWidth - 2 * g) / 1432;
    var top = g + (vh - 2 * g) / 2 - 129 * u + 7 * u + 130.5 * u, w = 170.6 * u, h = w * 430 / 573;
    return [0, 16.7, 33.4].map(function (x) { return { left: g + u * (1 + x), top: top, width: w, height: h }; });
  }
  // the pictures in Work's order from the current one (by where they rest)
  function onScreenCards() {
    var PIT = G.pitch * cs, span = PIT * N, o = listS * PIT;
    return cards.map(function (c, k) { return { c: c, pw: ((k * PIT - o + PIT) % span + span) % span - PIT }; })
      .filter(function (x) { return x.pw > -PIT * 0.5; })
      .sort(function (a, b) { return a.pw - b.pw; })
      .map(function (x) { return x.c; });
  }
  function cloneAt(img, r, z) {
    var d = document.createElement("div");
    d.className = "dz-fly";
    d.style.cssText = "position:fixed;z-index:" + z + ";left:0;top:0;overflow:hidden;pointer-events:none;will-change:transform,width,height";
    d.innerHTML = "<img alt='' style='display:block;width:100%;height:100%;object-fit:cover'>";
    d.firstChild.src = img.currentSrc || img.src;
    gsap.set(d, { x: r.left, y: r.top, width: r.width, height: r.height });
    document.body.appendChild(d);
    return d;
  }
  /* The gathering runs with the push towards Contact (gatherK 0 … 1, done
     well before the page changes), or by itself from the menu: the three
     pictures shrink and travel to the stack, the rest fade. */
  var fadeK = 0; // pulled towards About: the pictures fading away (0 … 1)
  var gatherK = 0, picks = null, gatherTo = null, gatherTween = null;
  function setGather(k) {
    k = Math.max(0, Math.min(1, k));
    if (k > 0 && !picks) { picks = onScreenCards().slice(0, 3); gatherTo = stackRects(); }
    gatherK = k;
    lastKey = "";               // placed again next frame
    if (k <= 0) { picks = null; gatherTo = null; }
  }
  function gatherCard(c, j) {
    var t = gatherTo[j], a = c.querySelector("a"), wr = work.getBoundingClientRect();
    // (a gentle ease: the push itself is already eased; a steep one here
    // made the middle of the gathering snap)
    var e = 0.5 - Math.cos(Math.PI * gatherK) / 2, w0 = a.offsetWidth || 1;
    var lx = wr.left + c.offsetLeft, ly = wr.top + c.offsetTop;   // its place without a transform
    var p0 = { x: parseFloat(c.dataset.rx) || 0, y: parseFloat(c.dataset.ry) || 0 };
    gsap.set(c, { x: p0.x + (t.left - lx - p0.x) * e, y: p0.y + (t.top - ly - p0.y) * e,
                  scale: 1 + (t.width / w0 - 1) * e, rotation: 0, rotationX: 0, transformOrigin: "0% 0%" });
    c.style.opacity = "1"; c.classList.remove("is-gone");
    c.style.filter = "";
    c.style.zIndex = String(300 - j);
  }
  // another page (About, Contact): what shows rolls away first; the menu stays
  function goPage(href, pulled) { // (pulled: by the scroll — the {Contact} cue is rolling away meanwhile)
    if (gone) return;
    gone = true;
    var toStack = href.split("?")[0] === CONTACT && phase === 1 && !reduce;
    function go() {
      var keep = toStack && picks ? picks : [];
      if (toStack) {
        try { sessionStorage.setItem("dz-stack", JSON.stringify({ srcs: keep.map(function (c) { return c.querySelector("img").getAttribute("src"); }), t: Date.now() })); } catch (e) {}
      }
      // (gathered: the rest has rolled away with the push already, so the
      // page changes at once instead of standing still for the roll-away)
      Roll.leave(href, [contact, title, capList].concat(homeText),
                 [seal].concat(marks, fadeK >= 1 ? [] : cards.filter(function (c) { return keep.indexOf(c) < 0; })), toStack && !pulled ? 0.12 : undefined); // (after a pull: as long as the cue's roll-away, as on every page)
    }
    if (toStack && gatherK < 1) {
      // (from the menu: gathered first, then the page changes)
      var o = { k: gatherK };
      gatherTween = gsap.to(o, { k: 1, duration: 0.7 * (1 - gatherK), ease: "none", onUpdate: function () { setGather(o.k); }, onComplete: go });
    } else go();
  }
  var ABOUT = new URL("about/", location.href).href, CONTACT = new URL("contact/", location.href).href;
  // the order going down: Home → About (scrolled through) → Work → Contact
  /* Scrolling on to the next page (DzRoll.gate: only a deliberate push,
     starting from rest, so a light touch never leaves): Home → About;
     Work → About above, Contact below. Over the projects the wheel runs
     the list instead. */
  Roll.gate({
    canNext: function () { return !busy && !gone && (!root.classList.contains("is-loading") || root.classList.contains("is-emerging")); }, // (open once Home shows through the loader's hand-off)
    canPrev: function () { return phase === 1 && !busy && !gone; },
    next: function () { goPage(phase === 0 ? ABOUT : CONTACT, true); },
    prev: function () { goPage(ABOUT, true); }, // About opens at its top
    nextLabel: function () { return phase === 1 ? "Contact" : "About"; },
    prevLabel: "About",
    // (only what makes way: the mark, the seal and the contact block stay
    // where they are; the next page's mark comes out of the seal)
    push: function () {
      // (desktop Work: the pictures stay where they are, they are gathered
      // up into Contact's stack / roll away as the page changes)
      return phase === 1 ? [caption]
                         : [".line-design", ".line-studio", ".line-est", ".line-year"].map(q).filter(Boolean);
    },
    settle: function () { lastKey = ""; capKey = ""; }, // pictures and names placed again next frame
    // pushing on to Contact: the pictures gather into its stack,
    // over most of the push (done at 85%), before the page changes
    onPull: function (p, dir) {
      if (phase !== 1 || reduce || gone) return;
      setGather(dir > 0 ? p / 0.85 : 0);
      var f = dir < 0 ? Math.min(1, p / 0.7) : 0;
      if (f !== fadeK) { fadeK = f; lastKey = ""; } // (placed again next frame)
    },
    pieces: function () {
      // (phones: the seal goes too, fading away with the text — no
      // mark glides out of it there; desktop: it stays, the next page's
      // mark comes out of it)
      return phase === 1 ? { texts: [title, capList], boxes: [] }
                         : { texts: homeText, boxes: seal && matchMedia(Roll.PHONE).matches ? [seal] : [] };
    },
    ignore: function (e) {
      if (e.type === "keydown") return false;
      if (e.touches && G.axis === "x") return false; // phone: the list runs sideways, up / down is the page's
      var p = e.touches ? e.touches[0] : e;
      return phase === 1 && !busy && p && inList(p.clientX, p.clientY);
    }
  });
  function step(d) { // one project on (+1) or back (−1)
    if (phase !== 1) return;
    listT = Math.round(listT) + d;
  }

  // where a pointer / finger is over the projects: desktop, the column of
  // names and pictures; mobile, the row of pictures and the names under it
  function inList(x, y) {
    var r = work.getBoundingClientRect();
    if (G.axis === "y") return x >= r.left + (368 - 24) * unit && x <= r.left + (736 + 573 + 24) * unit;
    var c = caption.getBoundingClientRect();
    return y >= r.top + (cardTop - 8) * unit && y <= Math.max(c.bottom, r.top + (cardTop + 262 * cs) * unit) + 16;
  }

  /* One gesture, one move: after going somewhere, the rest of that
     scroll (a trackpad's inertia goes on for a second or more) is let
     through to nothing, until the wheel has been still for a moment. */
  var locked = false, lockTimer = 0, acc = 0, lastWheel = 0, snapTimer = 0;
  function lock() {
    locked = true;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(function () { locked = false; }, 260);
  }
  function snapSoon(ms) {
    clearTimeout(snapTimer);
    snapTimer = setTimeout(function () { listT = landing(listT, lastDir); }, ms || 140);
  }
  /* the project to land on when the list is let go: onwards in the way
     it was moving once it is a fifth of the way there (never pulled back
     past where it was heading) */
  var lastDir = 0;
  function landing(x, dir) {
    return dir > 0 ? Math.ceil(x - 0.2) : dir < 0 ? Math.floor(x + 0.2) : Math.round(x);
  }
  function wheelPx(e, d) { return d * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1); }

  window.addEventListener("wheel", function (e) {
    if (!on || gone || root.classList.contains("is-loading")) return;
    if (e.ctrlKey) return; // pinch zoom on a trackpad
    e.preventDefault();
    var now = performance.now(), fresh = now - lastWheel > 200;
    lastWheel = now;
    if (locked) { lock(); return; }
    var dy = wheelPx(e, e.deltaY), dx = wheelPx(e, e.deltaX);
    if (phase === 1 && !busy && inList(e.clientX, e.clientY)) {
      // the projects: the wheel runs the list (sideways on a trackpad too)
      var d = Math.abs(dy) >= Math.abs(dx) ? dy : dx;
      acc = 0;
      // the list runs on with the wheel, smoothly (a mouse wheel's notch
      // about half a project, a trackpad following the fingers), and only
      // once the wheel is still does it settle on the project in the middle
      var big = e.deltaMode === 1 || Math.abs(d) >= 50;
      listT += big ? Math.sign(d) * Math.min(0.9, Math.abs(d) / pitchPx() * 1.6) : d / pitchPx() * 1.4;
      following = performance.now(); lastDir = d > 0 ? 1 : -1;
      snapSoon(big ? 220 : 140);
      return;
    }
    // elsewhere: the page's own scroll does nothing (DzRoll.gate decides
    // whether a deliberate push goes on to the next page)
  }, { passive: false });

  /* Touch: up / down swipes go between Home, Work and Contact; in Work a
     swipe along the list (mobile: sideways, over the pictures and names;
     desktop layout on a touch screen: up and down over the column) drags
     the projects, and lets go onto the nearest one (a flick: the next). */
  var touch = null, dragging = false;
  window.addEventListener("touchstart", function (e) {
    if (!on || gone || e.touches.length !== 1) { touch = null; return; }
    var t = e.touches[0];
    touch = { x: t.clientX, y: t.clientY, axis: null, fired: false, at: performance.now(),
              inList: phase === 1 && !busy && inList(t.clientX, t.clientY), from: listT };
  }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (!touch) return;
    if (e.cancelable) e.preventDefault(); // no page scroll, rubber band or pull-to-refresh
    var t = e.touches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    if (!touch.axis) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      touch.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    if (touch.inList && touch.axis === G.axis) {
      dragging = true;
      var d = G.axis === "x" ? -dx : -dy;
      var x = touch.from + d / pitchPx(), now = performance.now();
      if (touch.lx != null && now > touch.lt) {
        // the finger's speed, in projects per frame, to carry on with
        var v = (x - touch.lx) / ((now - touch.lt) / 16.67);
        touch.v = touch.v == null ? v : touch.v * 0.5 + v * 0.5;
        if (x !== touch.lx) touch.dir = x > touch.lx ? 1 : -1;
      }
      touch.lx = x; touch.lt = now;
      listT = listS = prevS = x;
      touch.d = d;
      return;
    }
    // up / down swipes: DzRoll.gate (a deliberate pull, let go to go on)
  }, { passive: false });
  function touchEnd() {
    if (!touch) return;
    if (dragging) {
      dragging = false;
      var d = touch.d || 0, ms = Math.max(1, performance.now() - touch.at);
      var dir = touch.dir || (d > 0 ? 1 : d < 0 ? -1 : 0);
      // let go, the list carries on with the finger's speed and slows to a
      // stop on the project nearest the middle of where it would coast to
      // (a hard flick runs on past several)
      var v = Math.max(-0.3, Math.min(0.3, touch.v || 0));
      if (performance.now() - touch.lt > 90) v = 0; // held still before letting go
      listV = v;
      var target = Math.abs(v) > 0.004 ? Math.round(listT + v * 30) : landing(listT, dir);
      // a quick flick goes on to the next one even if it moved only a little
      if (ms < 300 && Math.abs(d) > 24 && target === Math.round(touch.from)) target += d > 0 ? 1 : -1;
      listT = target;
    }
    touch = null;
  }
  window.addEventListener("touchend", touchEnd, { passive: true });
  window.addEventListener("touchcancel", touchEnd, { passive: true });

  window.addEventListener("keydown", function (e) {
    if (!on || gone || e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    // (↓ / ↑ / Page Down / Up / Space: DzRoll.gate, on to the next page)
    if (k === "Home") { e.preventDefault(); goTo(0); }
    else if (k === "ArrowRight") { e.preventDefault(); step(1); }
    else if (k === "ArrowLeft") { e.preventDefault(); step(-1); }
  });

  /* ---------- GSAP: the Home → Work timeline ---------- */

  var mm = gsap.matchMedia();
  mm.add({ mob: Roll.PHONE, desk: "(min-width: 721px) and (orientation: landscape), (min-width: 1101px)", tab: TAB_Q }, function (ctx) {
    G = ctx.conditions.desk ? DESK : ctx.conditions.tab ? TABG : MOB;
    slots = []; // the names list is rebuilt for this layout
    on = true;
    root.classList.add("has-scrub");
    window.scrollTo(0, 0);
    measure();
    lastKey = "";

    // the timeline's time runs 0 (Home) → PHASE_T (Work); goTo() plays it
    tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
    /* fn(v) runs from → to over [at, at + dur] of the timeline. The value
       is worked out from the timeline's own time, so after a resize every
       piece can be put back exactly (settle). */
    var drives = [];
    function drive(fn, from, to, at, dur) {
      var o = { v: from };
      fn(from);
      drives.push({ fn: fn, from: from, to: to, at: at, dur: dur });
      tl.fromTo(o, { v: from }, { v: to, duration: dur, immediateRender: false,
                                  onUpdate: function () { fn(o.v); } }, at);
    }
    function settle() {
      var t = tl.time();
      markNav(phase === 1, true); // (the address is read below: #work opens Work)
      drives.forEach(function (d) {
        var k = Math.max(0, Math.min(1, (t - d.at) / d.dur));
        d.fn(d.from + (d.to - d.from) * k);
      });
      lastKey = "";
    }
    curSettle = settle;

    // the letters only Home has roll away, one line after another
    outs.forEach(function (r, i) { drive(r.set, 0, 1, i < 4 ? i * 0.05 : 0.04 + (i - 4) * 0.04, i < 4 ? 0.36 : 0.28); });
    measureMark();
    drive(sealFade, 0, 1, 0.08, 0.34);
    // desktop: the contact block slides up to its Work place (251 units);
    // mobile: it rolls away with the rest of Home
    if (G.contactY) drive(function (v) { gsap.set(contact, { x: MOVE(v) * contactShift, y: MOVE(v) * contactLift }); }, 0, 1, 0.08, 0.55);
    else drive(contactOut.set, 0, 1, 0.06, 0.3);
    // Work: WORK rolls in where it stays (desktop on the foot, mobile under
    // the mark), the mark slides in
    drive(function (v) { gsap.set(title, { y: G.titleY2() * unit }); showTitle(v); }, 0, 1, 0.4, 0.45);
    // the mark: out of the seal and over to its place, then the turn;
    // no seal (phones): it slides in turning
    if (markFrom) drive(travelMark, 0, 1, 0.08, 0.62);
    else drive(showMark, 0, 1, 0.4, 0.7);
    showHint(0);
    tl.set({}, {}, PHASE_T);

    tl.time(phase ? PHASE_T : 0);
    settle();

    var rT = 0;
    function onResize() {
      clearTimeout(rT);
      rT = setTimeout(function () { measure(); measureMark(); settle(); }, 60);
    }
    window.addEventListener("resize", onResize);
    // the fonts arriving can shift Home's lines: measure again then
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
    gsap.ticker.add(tick);

    return function () { // leaving this layout: undo everything (phase and listT stay)
      if (busy) { busy.kill(); busy = null; }
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", onResize);
      on = false;
      tl.kill(); tl = null;
      root.classList.remove("has-scrub");
      outs.forEach(function (r) { r.set(0); });
      contactOut.set(0);
      sealFade(0); titleIn.revert(); marks.forEach(function (m) { m.style.visibility = ""; gsap.set(m, { clearProps: "transform" }); }); showHint(0);
      [contact, title, mark].concat(cards).forEach(function (el) {
        el.style.transform = el.style.opacity = el.style.color = el.style.filter = el.style.zIndex = "";
      });
      title.classList.remove("is-on"); marks.forEach(function (m) { m.classList.remove("is-on"); });
      showCaption(-1);
    };
  });

  /* ---------- the menu ---------- */

  document.querySelectorAll(".nav-list a[data-go]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (!on) return; // no GSAP: the plain #anchors do the job
      e.preventDefault();
      goTo(a.dataset.go === "work" ? 1 : 0);
    });
  });
  // a project's picture: its page (rolling away first, the mark stays); a
  // project with no page of its own (Farmers Market) opens its website in a
  // new tab as a plain link
  cards.forEach(function (c) {
    var a = c.querySelector("a");
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target) return;
      if (new URL(a.href, location.href).origin !== location.origin) return;
      e.preventDefault();
      goPage(a.href);
    });
  });
  // going to another page (About, Contact): what shows rolls away first
  document.querySelectorAll(".nav-list a:not([data-go])").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      goPage(a.href);
    });
  });

  // remembered for a reload and for coming back from Contact: Home or Work,
  // and which project
  window.addEventListener("pagehide", function () {
    try { sessionStorage.setItem("dz-v", JSON.stringify({ p: phase, l: Math.round(listT) % N })); } catch (e) {}
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) { gone = false; } });

  // coming back: no loading screen (once per visit); Home rolls in, or,
  // for "#work" (from Contact) or a reload in Work, Work's pieces do
  if (root.classList.contains("is-return")) {
    root.classList.add("is-back"); // the letters below start blank
    var saved = null, nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    try { saved = JSON.parse(sessionStorage.getItem("dz-v") || "null"); } catch (e) {}
    // (a reload, or Back / Forward to this page: as it was left, Home or Work)
    var again = !!(nav && (nav.type === "reload" || nav.type === "back_forward"));
    var toWork = location.hash === "#work" || !!(again && saved && saved.p === 1);
    if (saved && typeof saved.l === "number" && (toWork || again)) listT = listS = prevS = saved.l;
    if (location.hash && location.hash !== "#work") history.replaceState(null, "", location.pathname);
    markNav(toWork, true); // the menu (the address is already right)
    if (toWork && location.hash !== "#work") history.replaceState(history.state, "", location.pathname + location.search + "#work");
    // from About / Contact the mark was already there: it stays and turns over
    var keepMark = Roll.takeFlip && Roll.takeFlip();
    if (toWork && tl) {
      // every piece is put at Work before anything shows, then Work's own
      // pieces come in
      phase = 1;
      tl.time(PHASE_T);
      if (curSettle) curSettle();
      var inWork = [title].concat(G.contactY ? [contact] : [])
        .map(function (el) { var r = Roll.text(el, "in"); r.set(0); return r; })
        .concat(keepMark ? [] : marks.map(function (m) { var r = Roll.box(m, "in"); r.set(0); return r; }));
      if (keepMark) Roll.flip(marks);
      // the pictures fly in from every side (placeCards, flyIn) — or, back
      // from Contact, spread out of its stack to their places
      gsap.set(q(".work-list"), { autoAlpha: 1 });
      var spread = null;
      try { spread = JSON.parse(sessionStorage.getItem("dz-spread") || "null"); sessionStorage.removeItem("dz-spread"); } catch (e) {}
      if (spread && Date.now() - spread.t < 8000 && !reduce) {
        active = placeCards(1, listS);                  // laid out at rest, to measure
        onScreenCards().slice(0, 3).forEach(function (c, j) {
          var from = spread.rects[j]; if (!from) return;
          var a = c.querySelector("a"), r = a.getBoundingClientRect(), d = cloneAt(c.querySelector("img"), from, 60 - j);
          var hidden = c.style.opacity === "0" || !c.classList.contains("is-on");
          if (hidden) {
            // (resting off the screen in Work, e.g. the third on a phone: it
            // goes the list's way, out past the edge, fading)
            var prev = onScreenCards()[j - 1], pr = prev ? prev.querySelector("a").getBoundingClientRect() : r;
            var tx = G.axis === "y" ? pr.left : pr.right + 8, ty = G.axis === "y" ? pr.bottom + 8 : pr.top;
            gsap.to(d, { x: tx, y: ty, width: pr.width, height: pr.height, opacity: 0, duration: 0.75, delay: 0.05 + j * 0.06, ease: "power2.inOut",
                         onComplete: function () { d.remove(); } });
            return;
          }
          c.style.visibility = "hidden";
          gsap.to(d, { x: r.left, y: r.top, width: r.width, height: r.height, duration: 0.75, delay: 0.05 + j * 0.06, ease: "power2.inOut",
                       onComplete: function () { c.style.visibility = ""; d.remove(); } });
        });
      } else if (!reduce) {
        startFly(0.15 + (window.DzRoll && DzRoll.wait ? DzRoll.wait() : 0));
      }
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
        inWork.forEach(function (r, i) {
          var o = { v: 0 };
          gsap.to(o, { v: 1, duration: reduce ? 0.01 : 0.8, delay: reduce ? 0 : 0.05 + i * 0.14 + (window.DzRoll && DzRoll.wait ? DzRoll.wait() : 0), ease: "none",
                       onUpdate: function () { r.set(o.v); } });
        });
      });
    } else {
      var back = [contact].concat(homeText)
        .filter(function (el) { return el && el.getClientRects().length; })
        .map(function (el) { var r = Roll.text(el, "in"); r.set(0); return r; });
      var sealBack = seal ? Roll.box(seal, "in", { depth: true }) : null; // (the seal rises out of the depth, not up from below)
      if (sealBack) { back.push(sealBack); sealBack.set(0); }
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
        back.forEach(function (r, i) {
          var o = { v: 0 };
          gsap.to(o, { v: 1, duration: reduce ? 0.01 : 0.8, delay: reduce ? 0 : 0.05 + i * 0.08 + (window.DzRoll && DzRoll.wait ? DzRoll.wait() : 0), ease: "none",
                       onUpdate: function () { r.set(o.v); } });
        });
      });
    }
  }
})();
