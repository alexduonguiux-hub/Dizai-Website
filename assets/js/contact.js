/* Contact (Figma "Improved" 194:11996, mobile 194:12023): everything rolls in when the page opens, the
   same letters-rising move as the rest of the site (assets/js/roll.js);
   the "đs" mark rises with them. Going to
   another page of the site, it all rolls away first. */
(function () {
  "use strict";
  var root = document.documentElement;
  var Roll = window.DzRoll, gsap = window.gsap;
  function done() { root.classList.remove("is-entering"); }
  if (!Roll || !gsap) return done();

  var q = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  // in the order they come in: the middle first, then the frame around it
  // (not the menu: it stays as it is from page to page)
  var texts = [".cp-kicker", ".cp-email", ".cp-info", ".cp-foot > *"]
    .reduce(function (all, s) { return all.concat(q(s)); }, [])
    .filter(function (el) { return el.getClientRects().length; });
  var boxes = [".cp-mark"].reduce(function (all, s) { return all.concat(q(s)); }, []);
  /* The stack of projects (desktop): gathered up from Work's list as Work
     scrolls on to here, so then it is already in place (dz-stack: which
     pictures, front first); going back to Work it stays and spreads out
     there (dz-spread: where it is). Otherwise it rises like the rest. */
  var stack = document.querySelector(".cp-stack"), stackKept = false;
  var stackOn = !!(stack && stack.getClientRects().length);
  if (stackOn) {
    var got = null;
    try { got = JSON.parse(sessionStorage.getItem("dz-stack") || "null"); sessionStorage.removeItem("dz-stack"); } catch (e) {}
    var spans = [].slice.call(stack.children).reverse();   // front first
    if (got && Date.now() - got.t < 8000) {
      stackKept = true;
      got.srcs.forEach(function (src, j) { if (spans[j]) spans[j].firstElementChild.src = new URL(src, new URL("../", location.href)).href; });
    } else boxes.push(stack);
  }
  function leaveTo(href) {
    var b = boxes;
    if (stackOn && /#work$/.test(href.split("?")[0] + (new URL(href).hash || "")) && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var spans = [].slice.call(stack.children).reverse();
      try { sessionStorage.setItem("dz-spread", JSON.stringify({ rects: spans.map(function (sp) { var r = sp.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height }; }), t: Date.now() })); } catch (e) {}
      b = boxes.filter(function (el) { return el !== stack; });
    }
    Roll.leave(href, texts, b);
  }
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // from Work / About the mark was already here: it stays and turns over
  var keepMark = Roll.takeFlip && Roll.takeFlip();
  function enter() {
    // as on About: the page's own text rises without the blur (the big
    // email blurred letter by letter was heavy, and stuttered); the small
    // contact block top left comes in as it does on every page
    var rs = texts.map(function (el) { var r = Roll.text(el, "in", el.matches("address.contact") ? undefined : { blur: false }); r.set(0); return r; })
      .concat(keepMark ? [] : boxes.map(function (el) { var r = Roll.box(el, "in"); r.set(0); return r; }));
    done();
    if (keepMark) Roll.flip(boxes);
    if (reduce) { rs.forEach(function (r) { r.set(1); }); return; }
    rs.forEach(function (r, i) {
      var o = { v: 0 };
      gsap.to(o, { v: 1, duration: 0.9, delay: 0.1 + i * 0.08 + (window.DzRoll && DzRoll.wait ? DzRoll.wait() : 0), ease: "none",
                   onUpdate: function () { r.set(o.v); } });
    });
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(enter);

  // going to the rest of the site: roll away first
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || a.target) return;           // other sites, mail, phone
    if (url.pathname === location.pathname && !url.hash) return;      // this page
    e.preventDefault();
    leaveTo(url.href);
  });

  /* Scrolling back up goes back to Work: Contact sits right after it
     (DzRoll.gate: only from the top the page already rests at, and only a
     deliberate push; rolling away first, like the WORK link) */
  var gone = false;
  function back() {
    if (gone) return;
    gone = true;
    leaveTo(new URL(document.body.dataset.up || "../#work", location.href).href);
  }
  Roll.gate({
    scroller: document.scrollingElement, prev: back, prevLabel: "Work",
    push: function () { return [].slice.call(document.querySelectorAll(".cp-email, .cp-kicker, .cp-foot")); }, // (the stack stays: it goes on to Work)
    pieces: function () { return { texts: texts.filter(function (el) { return !el.matches("address.contact"); }) }; }
  });
})();
