/* ============================================================
   Nikhil Mishra — Portfolio motion layer
   Lenis smooth scroll + GSAP ScrollTrigger + custom wire draw.
   Degrades gracefully: no libs / reduced-motion => static page.
   ============================================================ */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = typeof window.gsap !== "undefined";
  var hasST = hasGSAP && typeof window.ScrollTrigger !== "undefined";

  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Counters ---------- */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    if (reduce) { el.textContent = format(target, dec) + suffix; return; }
    var start = performance.now(), dur = 1400;
    function tick(now) {
      var p = Math.min((now - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = format(target * eased, dec) + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = format(target, dec) + suffix;
    }
    requestAnimationFrame(tick);
  }
  function format(n, dec) {
    if (dec > 0) return n.toFixed(dec);
    return Math.round(n).toLocaleString("en-IN");
  }

  /* ---------- Reveal + counters via IntersectionObserver (robust baseline) ---------- */
  var counted = new WeakSet();
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        e.target.querySelectorAll("[data-count]").forEach(function (c) {
          if (!counted.has(c)) { counted.add(c); animateCount(c); }
        });
        io.unobserve(e.target);
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
    // stray counters not inside a .reveal (hero)
    document.querySelectorAll(".hero [data-count]").forEach(function (c) {
      var ho = new IntersectionObserver(function (en) {
        en.forEach(function (x) {
          if (x.isIntersecting && !counted.has(c)) { counted.add(c); animateCount(c); ho.disconnect(); }
        });
      }, { threshold: 0.4 });
      ho.observe(c);
    });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
    document.querySelectorAll("[data-count]").forEach(animateCount);
  }

  /* ---------- Nav scrolled state ---------- */
  var nav = document.getElementById("nav");
  function onScrollNav() { nav.classList.toggle("scrolled", window.scrollY > 40); }
  onScrollNav();
  window.addEventListener("scroll", onScrollNav, { passive: true });

  /* ---------- Hero chips: scattered noise settles as you enter ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll(".hero__noise .chip"));
  function placeChips(progress) {
    // progress 0 = fully scattered & visible, 1 = pulled to centre & faded
    chips.forEach(function (chip) {
      var x = parseFloat(chip.getAttribute("data-x"));
      var y = parseFloat(chip.getAttribute("data-y"));
      var spread = 1 - progress;
      var tx = x * spread;
      var ty = y * spread;
      chip.style.transform = "translate(-50%,-50%) translate(" + tx + "vw," + ty + "vh)";
      chip.style.opacity = (0.55 * spread).toString();
    });
  }
  // initial reveal of chips
  requestAnimationFrame(function () { placeChips(0); });

  /* ---------- Portrait lights up ---------- */
  var portrait = document.querySelector(".portrait");
  if (portrait && "IntersectionObserver" in window) {
    var po = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { portrait.classList.add("lit"); po.disconnect(); } });
    }, { threshold: 0.5 });
    po.observe(portrait);
  }

  /* ---------- Signature wire draw + node lighting ---------- */
  var draw = document.querySelector(".spine__draw");
  var nodes = Array.prototype.slice.call(document.querySelectorAll(".spine__node"));
  var len = draw ? draw.getTotalLength() : 0;
  if (draw) { draw.style.strokeDasharray = len; draw.style.strokeDashoffset = len; }
  function updateWire() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(Math.max(window.scrollY / h, 0), 1) : 0;
    if (draw) draw.style.strokeDashoffset = (len * (1 - p)).toString();
    nodes.forEach(function (n) {
      var np = parseFloat(n.style.top) / 100;
      n.classList.toggle("lit", p >= np - 0.02);
    });
  }

  /* ---------- Lenis smooth scroll (optional) ---------- */
  var lenis = null;
  if (!reduce && typeof window.Lenis !== "undefined") {
    lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
    lenis.on("scroll", function () {
      updateWire();
      if (hasST) window.ScrollTrigger.update();
    });
    // anchor links through Lenis
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href");
        if (id.length < 2) return;
        var t = document.querySelector(id);
        if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -70 }); }
      });
    });
  }
  window.addEventListener("scroll", updateWire, { passive: true });
  updateWire();

  /* ---------- GSAP: hero chips settle on scroll out of hero ---------- */
  if (hasST && !reduce) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    window.ScrollTrigger.create({
      trigger: ".hero",
      start: "top top",
      end: "bottom top",
      onUpdate: function (self) { placeChips(self.progress); }
    });
    // keep ScrollTrigger synced if Lenis present
    if (lenis) window.ScrollTrigger.addEventListener("refresh", function () { lenis.resize(); });
    window.ScrollTrigger.refresh();
  } else {
    // fade chips out quickly on normal scroll
    window.addEventListener("scroll", function () {
      var hero = document.querySelector(".hero");
      if (!hero) return;
      var p = Math.min(Math.max(window.scrollY / hero.offsetHeight, 0), 1);
      placeChips(p);
    }, { passive: true });
  }

  window.addEventListener("load", function () { if (hasST) window.ScrollTrigger.refresh(); });
})();
