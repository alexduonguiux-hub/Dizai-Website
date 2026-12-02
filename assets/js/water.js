/* The big type under water: where the pointer is over it, ripples spread
   out round the pointer (and go with it), bending the letters under them
   as water does, the light catching their crests.
   Cheap enough to run every frame: the ripples are drawn once, as FRAMES
   small pictures of a ring wave a step further out each (a canvas: the
   water's slope in red / green, the light on it in blue), and the filter
   only shows the current one where the pointer is:
     map  = mid grey (still water), the ripple picture over it
     bent = the letters moved by the map's red / green (refraction)
     the blue as light and shade on the water (the ripples' lines)
   It fades in over the type and out once the pointer has left it.
   Desktop (a fine pointer) only; not with reduced motion; never on a
   line that is rolling in or out. */
(function () {
  "use strict";
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var BIG = ".display, .cp-big, .ab-line, .ab-svc-name, .dt-title, .dt-next-title, .work-title";
  var FRAMES = 16, CYCLE = 1.2;   // pictures per ring step, seconds per step
  var RINGS = 4.5;                // rings across the ripple's radius
  var SIZE = 200;                 // px of each picture (scaled up, smooth)

  /* ---------- the ripple pictures ---------- */
  var urls = [];
  (function draw() {
    var cv = document.createElement("canvas");
    cv.width = cv.height = SIZE;
    var cx = cv.getContext("2d"), img = cx.createImageData(SIZE, SIZE), d = img.data, c = SIZE / 2;
    var L = [-0.45, -0.6, 0.66], ll = Math.hypot(L[0], L[1], L[2]); L = L.map(function (v) { return v / ll; });
    var Hv = [L[0], L[1], L[2] + 1], hl = Math.hypot(Hv[0], Hv[1], Hv[2]); Hv = Hv.map(function (v) { return v / hl; });
    function env(r) { return r >= 1 ? 0 : Math.pow(1 - r, 1.6) * Math.min(1, r / 0.08); }          // calm at the very middle, gone at the rim
    function envD(r) { return r >= 1 ? 0 : (r < 0.08 ? (Math.pow(1 - r, 1.6) - 1.6 * r * Math.pow(1 - r, 0.6)) / 0.08 : -1.6 * Math.pow(1 - r, 0.6)); }
    for (var f = 0; f < FRAMES; f++) {
      var ph = f / FRAMES;
      for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
        var dx = (x + 0.5 - c) / c, dy = (y + 0.5 - c) / c, r = Math.hypot(dx, dy), i = (y * SIZE + x) * 4;
        var gx = 0, gy = 0, shine = 0;
        if (r < 1 && r > 0.0001) {
          var a = 2 * Math.PI * (r * RINGS - ph);
          var dh = 2 * Math.PI * RINGS * Math.cos(a) * env(r) + Math.sin(a) * envD(r); // slope along the radius
          var s = dh / (2 * Math.PI * RINGS);                                              // (−1 … 1)
          gx = s * dx / r; gy = s * dy / r;
          var nx = -gx * 0.9, ny = -gy * 0.9, nl = Math.hypot(nx, ny, 1);
          // light and shade on the slopes facing / away from the light,
          // and a sharp glint on the crests
          var lit = (nx * L[0] + ny * L[1] + L[2]) / nl - L[2];
          var dot = Math.max(0, (nx * Hv[0] + ny * Hv[1] + Hv[2]) / nl);
          shine = lit * 2.4 + Math.pow(dot, 60) * Math.min(1, env(r) * 2.2);
        }
        d[i] = 128 + Math.round(Math.max(-1, Math.min(1, gx)) * 127);
        d[i + 1] = 128 + Math.round(Math.max(-1, Math.min(1, gy)) * 127);
        d[i + 2] = 128 + Math.round(Math.max(-1, Math.min(1, shine)) * 127); // (mid: flat; up: lit; down: shaded)
        d[i + 3] = 255;
      }
      cx.putImageData(img, 0, 0);
      urls.push(cv.toDataURL("image/png"));
    }
  })();

  /* ---------- the filter ---------- */
  var NS = "http://www.w3.org/2000/svg";
  var holder = document.createElementNS(NS, "svg");
  holder.setAttribute("aria-hidden", "true");
  holder.setAttribute("width", "0");
  holder.setAttribute("height", "0");
  holder.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  // (the region reaches well round the line: the ripples run out over
  // the paper, never cut off at its box)
  holder.innerHTML =
    '<filter id="dz-water" x="-25%" y="-160%" width="150%" height="420%" color-interpolation-filters="sRGB">' +
      '<feFlood flood-color="#808080" result="still"/>' +
      '<feImage id="dz-w-img" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="rip"/>' +
      '<feMerge result="map"><feMergeNode in="still"/><feMergeNode in="rip"/></feMerge>' +
      '<feDisplacementMap id="dz-w-bend" in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" result="bent"/>' +
      // the ripples themselves, drawn on the water: white where lit,
      // dark where shaded, over the letters and the paper alike
      '<feColorMatrix id="dz-w-lit" in="rip" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0 0" result="lit"/>' +
      '<feColorMatrix id="dz-w-dim" in="rip" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 0" result="dim"/>' +
      '<feMerge><feMergeNode in="bent"/><feMergeNode in="dim"/><feMergeNode in="lit"/></feMerge>' +
    "</filter>";
  document.body.appendChild(holder);
  var pic = holder.querySelector("#dz-w-img"), bend = holder.querySelector("#dz-w-bend"), litM = holder.querySelector("#dz-w-lit"), dimM = holder.querySelector("#dz-w-dim");
  // (every picture fetched once up front, so switching is only a lookup)
  urls.forEach(function (u) { var im = new Image(); im.src = u; });

  var el = null, fs = 100, amp = 0, over = false, raf = 0, px = 0, py = 0, sx = 0, sy = 0, shown = -1, t0 = performance.now();

  function busy(e) { return !!(e.closest && e.closest(".is-rolling, .is-fading")); }
  function off(e) { if (e && e.dataset.dzWater) { e.style.filter = ""; delete e.dataset.dzWater; } }
  function setOn(e) {
    if (el === e) return;
    off(el);
    el = e;
    if (el) { fs = parseFloat(getComputedStyle(el).fontSize) || 100; amp = 0; sx = px; sy = py; }
  }
  function frame(now) {
    raf = 0;
    if (!el) return;
    // in while over the type, out (slower) once off it
    amp += ((over ? 1 : 0) - amp) * (over ? 0.07 : 0.05);
    if (!over && amp < 0.01) { off(el); el = null; return; }
    if (busy(el)) { off(el); raf = requestAnimationFrame(frame); return; }
    if (!el.dataset.dzWater) { el.dataset.dzWater = "1"; el.style.filter = "url(#dz-water)"; }
    // the ripples' centre follows the pointer, a touch behind (water lags)
    sx += (px - sx) * 0.18; sy += (py - sy) * 0.18;
    var br = el.getBoundingClientRect(), D = fs * 2;
    pic.setAttribute("x", (sx - br.left - D / 2).toFixed(1));
    pic.setAttribute("y", (sy - br.top - D / 2).toFixed(1));
    pic.setAttribute("width", D.toFixed(1));
    pic.setAttribute("height", D.toFixed(1));
    var k = Math.floor(((now - t0) / 1000 / CYCLE) * FRAMES) % FRAMES;
    if (k !== shown) { shown = k; pic.setAttribute("href", urls[k]); }
    bend.setAttribute("scale", (fs * 0.09 * amp).toFixed(2));
    // (alpha from the blue: lit = 2B − 1, shaded = 1 − 2B, each scaled)
    var kl = 0.7 * amp, kd = 0.14 * amp;
    litM.setAttribute("values", "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 " + (2 * kl).toFixed(3) + " 0 " + (-kl).toFixed(3));
    dimM.setAttribute("values", "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 " + (-2 * kd).toFixed(3) + " 0 " + kd.toFixed(3));
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  document.addEventListener("pointermove", function (ev) {
    if (ev.pointerType !== "mouse") return;
    px = ev.clientX; py = ev.clientY;
    var target = ev.target && ev.target.closest ? ev.target.closest(BIG) : null;
    over = !!target;
    if (target && target !== el) setOn(target);
    kick();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", function () { over = false; kick(); });
})();
