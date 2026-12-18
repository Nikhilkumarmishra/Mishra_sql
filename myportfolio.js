/* ============================================================
   Nikhil Mishra · Portfolio motion layer  (chaos -> clarity)
   Lenis smooth scroll + GSAP ScrollTrigger + custom wire.
   Everything degrades: no libs / reduced-motion => static page.
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = typeof window.gsap !== "undefined";
  var hasST = hasGSAP && typeof window.ScrollTrigger !== "undefined";
  var hasIO = "IntersectionObserver" in window;

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Theme toggle (light / dark) ---------- */
  var themeBtn = document.getElementById("themeToggle");
  function syncThemeLabel() {
    if (!themeBtn) return;
    var light = root.getAttribute("data-theme") === "light";
    themeBtn.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
  }
  syncThemeLabel();
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var light = root.getAttribute("data-theme") === "light";
      if (light) root.removeAttribute("data-theme");
      else root.setAttribute("data-theme", "light");
      try { localStorage.setItem("pf-theme", light ? "dark" : "light"); } catch (e) {}
      syncThemeLabel();
    });
  }

  /* ---------- Counters ---------- */
  var counted = new WeakSet();
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
    var suffix = el.getAttribute("data-suffix") || "";
    if (reduce) { el.textContent = format(target, dec) + suffix; return; }
    var start = performance.now(), dur = 1500;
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

  /* ---------- Decode / scramble text ---------- */
  var GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%<>/*".split("");
  function scramble(el) {
    var full = el.getAttribute("data-final");
    if (full === null || full === undefined) {
      full = el.textContent;
      el.setAttribute("data-final", full);
    }
    if (reduce) { el.textContent = full; return; }
    var start = performance.now();
    var dur = Math.min(300 + full.length * 32, 1100);
    el.classList.add("is-decoding");
    function tick(now) {
      var p = Math.min((now - start) / dur, 1);
      var reveal = Math.floor(p * full.length);
      var out = "";
      for (var i = 0; i < full.length; i++) {
        var c = full.charAt(i);
        if (i < reveal || c === " " || c === "\u00b7" || c === "&" || c === ",") out += c;
        else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(tick);
      else { el.textContent = full; el.classList.remove("is-decoding"); }
    }
    requestAnimationFrame(tick);
  }

  /* ---------- Reveal + counters + scramble via IntersectionObserver ---------- */
  if (hasIO) {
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

    document.querySelectorAll(".hero [data-count]").forEach(function (c) {
      var ho = new IntersectionObserver(function (en) {
        en.forEach(function (x) {
          if (x.isIntersecting && !counted.has(c)) { counted.add(c); animateCount(c); ho.disconnect(); }
        });
      }, { threshold: 0.4 });
      ho.observe(c);
    });

    /* scramble targets: tagged elements + plain-text kickers/headings */
    var scrTargets = [];
    document.querySelectorAll("[data-scramble]").forEach(function (el) { scrTargets.push(el); });
    document.querySelectorAll(".kicker, .sec-head h2, .intro__copy h2, .edu__copy h2").forEach(function (el) {
      if (el.childElementCount === 0 && !el.hasAttribute("data-scramble")) scrTargets.push(el);
    });
    if (reduce) {
      scrTargets.forEach(function (el) { el.setAttribute("data-final", el.textContent); });
    } else {
      var so = new IntersectionObserver(function (en) {
        en.forEach(function (x) { if (x.isIntersecting) { scramble(x.target); so.unobserve(x.target); } });
      }, { threshold: 0.6 });
      scrTargets.forEach(function (el) { so.observe(el); });
    }
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
    document.querySelectorAll("[data-count]").forEach(animateCount);
  }

  /* ---------- Chaos: floating data junk behind the hero ---------- */
  var junkWrap = document.querySelector(".junk");
  if (junkWrap && !reduce) {
    var tokens = ["NULL", "#REF!", "N/A", "NaN", "0.00", "undefined", "#DIV/0!", "dup row",
                  "SELECT *", "JOIN ?", "0x00", "????", "[ empty ]", "err", "00000", "{ }"];
    var jn = window.innerWidth < 640 ? 10 : 18;
    for (var j = 0; j < jn; j++) {
      var b = document.createElement("b");
      var t = tokens[(Math.random() * tokens.length) | 0];
      b.textContent = t;
      if (/[#!?]|REF|DIV|err|NaN|NULL/.test(t)) b.className = "err";
      b.style.left = (Math.random() * 94 + 3).toFixed(1) + "%";
      b.style.top = (Math.random() * 90 + 5).toFixed(1) + "%";
      b.style.fontSize = (11 + (Math.random() * 7 | 0)) + "px";
      b.style.animationDuration = (5 + Math.random() * 7).toFixed(2) + "s";
      b.style.animationDelay = (-Math.random() * 6).toFixed(2) + "s";
      junkWrap.appendChild(b);
    }
  }

  /* ---------- Nav scrolled state ---------- */
  var nav = document.getElementById("nav");
  function onScrollNav() { if (nav) nav.classList.toggle("scrolled", window.scrollY > 40); }
  onScrollNav();
  window.addEventListener("scroll", onScrollNav, { passive: true });

  /* ---------- Nav active-section ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav__links a"));
  if (hasIO && navLinks.length) {
    var secIds = ["work", "projects", "about", "contact"];
    var navIO = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        navLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
    secIds.forEach(function (id) { var s = document.getElementById(id); if (s) navIO.observe(s); });
  }

  /* ---------- Hero chips: scattered noise settles as you enter ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll(".hero__noise .chip"));
  chips.forEach(function (chip) {
    if (!reduce) {
      chip.classList.add("glitch");
      chip.style.setProperty("--gd", (Math.random() * 4).toFixed(2) + "s");
    }
  });
  function placeChips(progress) {
    chips.forEach(function (chip) {
      var x = parseFloat(chip.getAttribute("data-x"));
      var y = parseFloat(chip.getAttribute("data-y"));
      var spread = 1 - progress;
      chip.style.transform = "translate(-50%,-50%) translate(" + (x * spread) + "vw," + (y * spread) + "vh)";
      chip.style.opacity = (0.5 * spread).toString();
    });
  }
  requestAnimationFrame(function () { placeChips(0); });

  /* ---------- Staged hero entrance ---------- */
  var hero = document.querySelector(".hero");
  function loadHero() { if (hero) hero.classList.add("loaded"); }
  if (reduce) loadHero();
  else requestAnimationFrame(function () { requestAnimationFrame(loadHero); });

  /* ---------- Portrait lights up ---------- */
  var portrait = document.querySelector(".portrait");
  if (portrait && hasIO) {
    var po = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { portrait.classList.add("lit"); po.disconnect(); } });
    }, { threshold: 0.5 });
    po.observe(portrait);
  }

  /* ---------- Contact: the wire plugs in, page flashes once ---------- */
  var contact = document.getElementById("contact");
  var flash = document.querySelector(".flash");
  if (contact && hasIO) {
    var cio = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        contact.classList.add("plugged");
        if (flash && !reduce) {
          setTimeout(function () {
            flash.classList.add("go");
            setTimeout(function () { flash.classList.remove("go"); }, 1200);
          }, 560);
        }
        cio.disconnect();
      });
    }, { threshold: 0.45 });
    cio.observe(contact);
  }

  /* ---------- Signature wire: draw + traveling pulse + node lighting ---------- */
  var draw = document.querySelector(".spine__draw");
  var spine = document.querySelector(".spine");
  var pulse = document.querySelector(".spine__pulse");
  var nodes = Array.prototype.slice.call(document.querySelectorAll(".spine__node"));
  var len = 0;
  try { len = draw ? draw.getTotalLength() : 0; } catch (err) { len = 0; }
  if (draw && len) { draw.style.strokeDasharray = len; draw.style.strokeDashoffset = len; }

  function updateWire() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(Math.max(window.scrollY / h, 0), 1) : 0;
    if (draw && len) draw.style.strokeDashoffset = (len * (1 - p)).toString();
    nodes.forEach(function (n) {
      var np = parseFloat(n.style.top) / 100;
      n.classList.toggle("lit", p >= np - 0.02);
    });
    if (draw && pulse && len) {
      try {
        var pt = draw.getPointAtLength(len * p);
        pulse.style.left = pt.x + "px";
        pulse.style.top = (pt.y / 1000 * 100) + "%";
      } catch (e2) { /* ignore */ }
      if (spine) spine.classList.toggle("active", p > 0.004 && p < 0.996);
    }
  }

  /* ---------- Lenis smooth scroll (optional) ---------- */
  var lenis = null;
  if (!reduce && typeof window.Lenis !== "undefined") {
    lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
    (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(0);
    lenis.on("scroll", function () {
      updateWire();
      if (hasST) window.ScrollTrigger.update();
    });
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href");
        if (id.length < 2) return;
        var target = document.querySelector(id);
        if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: -70 }); }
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
    if (lenis) window.ScrollTrigger.addEventListener("refresh", function () { lenis.resize(); });
    window.ScrollTrigger.refresh();
  } else {
    window.addEventListener("scroll", function () {
      if (!hero) return;
      var p = Math.min(Math.max(window.scrollY / hero.offsetHeight, 0), 1);
      placeChips(p);
    }, { passive: true });
  }

  window.addEventListener("load", function () {
    if (hasST) window.ScrollTrigger.refresh();
    updateWire();
  });
})();
