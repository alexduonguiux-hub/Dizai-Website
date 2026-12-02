/* The big type bends as the pointer runs over it (Figma 210:12872,
   "DISTORT"): within a round spot about the pointer, its edge soft, the
   letters ripple and drip a little, and blurred colour fringes — red,
   cyan, yellow — slip out from under them along the way the pointer
   goes. The faster the pointer, the stronger; it settles back to the
   plain letters once the pointer stops. One SVG filter, driven per frame
   on the line under the pointer only, and taken off again at rest.
   Desktop (a fine pointer) only; not with reduced motion. */
(function () {
  "use strict";
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var BIG = ".display, .cp-big, .ab-line, .ab-svc-name, .dt-title, .dt-next-title, .work-title";
  var NS = "http://www.w3.org/2000/svg";
  var holder = document.createElementNS(NS, "svg");
  holder.setAttribute("aria-hidden", "true");
  holder.setAttribute("width", "0");
  holder.setAttribute("height", "0");
  holder.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  // the letters bent by a stretched noise (long drips down), then three
  // tinted copies of their shape slipped out from under them
  function fringe(color, id) {
    return '<feFlood flood-color="' + color + '" flood-opacity="0.85"/>' +
           '<feComposite in2="bent" operator="in"/>' +
           '<feGaussianBlur class="dz-soft" stdDeviation="4"/>' + // (blurred fringes: a glow, not a cut-out)
           '<feOffset id="dz-off-' + id + '" dx="0" dy="0" result="' + id + '"/>';
  }
  holder.innerHTML =
    '<filter id="dz-distort" x="-8%" y="-25%" width="116%" height="170%" color-interpolation-filters="sRGB">' +
      // the spot: a light shone on a flat sheet from just above the
      // pointer, bright under it and falling off round it, made a mask
      '<feFlood flood-color="#fff" result="flat"/>' +
      '<feDiffuseLighting in="flat" surfaceScale="0" diffuseConstant="1" lighting-color="#fff" result="light"><fePointLight id="dz-light" x="0" y="0" z="100"/></feDiffuseLighting>' +
      '<feColorMatrix in="light" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="lightA"/>' +
      '<feComponentTransfer in="lightA" result="spot"><feFuncA type="linear" slope="4" intercept="-1.6"/></feComponentTransfer>' +
      // the bend: a stretched noise (long drips down), faded to "no move"
      // (mid grey) outside the spot, so the letters bend only in it and
      // stay whole and solid at its soft edge
      '<feTurbulence id="dz-noise" type="fractalNoise" baseFrequency="0.0022 0.011" numOctaves="1" seed="7" result="noise"/>' +
      '<feComposite in="noise" in2="spot" operator="in" result="noiseIn"/>' +
      '<feFlood flood-color="#808080" result="still"/>' +
      '<feMerge result="map"><feMergeNode in="still"/><feMergeNode in="noiseIn"/></feMerge>' +
      '<feDisplacementMap id="dz-bend" in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" result="bent"/>' +
      // three tinted, blurred copies of the bent letters slipping out from
      // under them, only in the spot
      fringe("#ff1f5a", "r") + fringe("#00d4ff", "c") + fringe("#ffe600", "y") +
      '<feMerge result="glow"><feMergeNode in="y"/><feMergeNode in="c"/><feMergeNode in="r"/></feMerge>' +
      '<feComposite in="glow" in2="spot" operator="in" result="glowIn"/>' +
      '<feMerge><feMergeNode in="glowIn"/><feMergeNode in="bent"/></feMerge>' +
    "</filter>";
  document.body.appendChild(holder);
  var bend = holder.querySelector("#dz-bend"), noise = holder.querySelector("#dz-noise"), light = holder.querySelector("#dz-light");
  var soft = [].slice.call(holder.querySelectorAll(".dz-soft"));
  var px = 0, py = 0; // the pointer, on the page
  var off = { r: holder.querySelector("#dz-off-r"), c: holder.querySelector("#dz-off-c"), y: holder.querySelector("#dz-off-y") };

  var el = null, fs = 100, energy = 0, want = 0, dir = { x: 1, y: 0 }, last = null, raf = 0, t0 = performance.now();

  function busy(e) { return e.classList.contains("is-rolling") || e.classList.contains("is-fading") || (e.closest && e.closest(".is-rolling, .is-fading")); }
  function setOn(e) {
    if (el === e) return;
    if (el && el.dataset.dzDistort) { el.style.filter = ""; delete el.dataset.dzDistort; }
    el = e;
    if (el) fs = parseFloat(getComputedStyle(el).fontSize) || 100;
  }
  function frame(now) {
    raf = 0;
    // up quickly with the pointer's speed, down slowly once it stops
    energy += (want - energy) * (want > energy ? 0.35 : 0.08);
    want *= 0.86;
    if (!el || energy < 0.01) {
      if (el && el.dataset.dzDistort) { el.style.filter = ""; delete el.dataset.dzDistort; }
      energy = 0;
      if (!el) return;
      if (want < 0.01) return;
    }
    if (busy(el)) { if (el.dataset.dzDistort) { el.style.filter = ""; delete el.dataset.dzDistort; } return; }
    if (!el.dataset.dzDistort) { el.dataset.dzDistort = "1"; el.style.filter = "url(#dz-distort)"; }
    var e = energy, k = fs * e;
    // the spot: about the pointer (in the line's own box), some 0.6 of the
    // type's size across its full part, fading out to about 1.3
    var br = el.getBoundingClientRect();
    light.setAttribute("x", (px - br.left).toFixed(1));
    light.setAttribute("y", (py - br.top).toFixed(1));
    light.setAttribute("z", (fs * 0.5).toFixed(1));
    soft.forEach(function (g) { g.setAttribute("stdDeviation", (fs * 0.02).toFixed(1)); });
    bend.setAttribute("scale", (k * 0.14).toFixed(2));
    // the noise drifts a little, so the bend runs like liquid
    var t = (now - t0) / 1000;
    noise.setAttribute("baseFrequency", (0.0022 + 0.0005 * Math.sin(t * 1.7)).toFixed(5) + " " + (0.011 + 0.002 * Math.sin(t * 1.1)).toFixed(4));
    // the fringes trail behind the way the pointer went, each its own way
    var s = k * 0.045;
    off.r.setAttribute("dx", (-dir.x * s * 1.0).toFixed(2)); off.r.setAttribute("dy", (-dir.y * s * 1.0 + s * 0.35).toFixed(2));
    off.c.setAttribute("dx", (dir.x * s * 0.7).toFixed(2));  off.c.setAttribute("dy", (dir.y * s * 0.7 + s * 0.6).toFixed(2));
    off.y.setAttribute("dx", (-dir.x * s * 0.45).toFixed(2)); off.y.setAttribute("dy", (s * 1.1).toFixed(2));
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  document.addEventListener("pointermove", function (ev) {
    if (ev.pointerType !== "mouse") return;
    px = ev.clientX; py = ev.clientY;
    var target = ev.target && ev.target.closest ? ev.target.closest(BIG) : null;
    // (off the type: the last line settles back by itself)
    if (!target) { last = null; kick(); return; }
    if (target !== el) { setOn(target); last = null; }
    var now = performance.now();
    if (last) {
      var dx = ev.clientX - last.x, dy = ev.clientY - last.y, dt = Math.max(8, now - last.t), d = Math.hypot(dx, dy);
      if (d > 0.5) { dir = { x: dx / d, y: dy / d }; }
      want = Math.max(want, Math.min(1, d / dt / 1.6)); // (1.6 px/ms: full strength)
    }
    last = { x: ev.clientX, y: ev.clientY, t: now };
    kick();
  }, { passive: true });
})();
