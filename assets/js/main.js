/* ATTIN redesign — interactions & motion. Content stays visible if anything below fails. */
(function () {
  "use strict";
  var doc = document;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* ---------- Navbar ---------- */
  var nav = $("#nav");
  var burger = $(".burger");
  var subs = $$(".has-sub");
  function onScroll() { nav.classList.toggle("solid", window.scrollY > 40); }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  function closeSubs(except) {
    subs.forEach(function (li) {
      if (li !== except) { li.classList.remove("open"); var b = $(".sub-btn", li); if (b) b.setAttribute("aria-expanded", "false"); }
    });
  }
  var hoverMode = window.matchMedia("(hover:hover) and (min-width:961px)").matches;
  subs.forEach(function (li) {
    var btn = $(".sub-btn", li);
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = hoverMode ? true : !li.classList.contains("open");
      closeSubs(li);
      li.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
    if (hoverMode) {
      li.addEventListener("mouseenter", function () { closeSubs(li); li.classList.add("open"); btn.setAttribute("aria-expanded", "true"); });
      li.addEventListener("mouseleave", function () { li.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); });
    }
  });
  doc.addEventListener("click", function (e) {
    if (!e.target.closest(".has-sub")) closeSubs();
    if (nav.classList.contains("open") && !e.target.closest(".nav-in") && !e.target.closest(".menu")) setMenu(false);
  });
  function setMenu(o) {
    nav.classList.toggle("open", o);
    burger.setAttribute("aria-expanded", String(o));
    burger.setAttribute("aria-label", o ? "Tutup menu" : "Buka menu");
    if (!o) closeSubs();
  }
  burger.addEventListener("click", function (e) { e.stopPropagation(); setMenu(!nav.classList.contains("open")); });
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeSubs(); setMenu(false); }
  });
  window.addEventListener("resize", function () { if (window.innerWidth > 960) setMenu(false); });

  /* ---------- Hero crossfade (5s) ---------- */
  var hero = $(".hero");
  if (hero) {
    var slides = $$(".slide", hero);
    var dots = $$(".dots i", hero);
    var idx = 0, timer = null;
    var show = function (n) {
      slides[idx].classList.remove("on"); dots[idx] && dots[idx].classList.remove("on");
      idx = n % slides.length;
      slides[idx].classList.add("on");
      if (dots[idx]) { dots[idx].classList.remove("on"); void dots[idx].offsetWidth; dots[idx].classList.add("on"); }
    };
    var start = function () { stop(); if (reduce) return; timer = setInterval(function () { show(idx + 1); }, 5000); };
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };
    slides[0].classList.add("on"); dots[0] && dots[0].classList.add("on");
    start();
    doc.addEventListener("visibilitychange", function () { if (doc.hidden) stop(); else { show(idx); start(); } });
  }

  /* ---------- Swipe indicators (mobile horizontal containers) ---------- */
  var arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  function setupSwipe(c) {
    var kids = Array.prototype.slice.call(c.children);
    if (kids.length < 2) return;
    var ui = doc.createElement("div");
    ui.className = "swipe-ui";
    ui.setAttribute("aria-hidden", "true");
    ui.innerHTML = '<span class="sd">' + kids.map(function (_, i) { return "<i" + (i === 0 ? ' class="on"' : "") + "></i>"; }).join("") + '</span><span class="hint">Geser ' + arrow + "</span>";
    c.parentNode.insertBefore(ui, c.nextSibling);
    var d = $$("i", ui);
    var tick = false;
    c.addEventListener("scroll", function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        tick = false;
        var max = c.scrollWidth - c.clientWidth;
        var i = max > 0 ? Math.round((c.scrollLeft / max) * (kids.length - 1)) : 0;
        d.forEach(function (x, k) { x.classList.toggle("on", k === i); });
        if (c.scrollLeft > 20) ui.classList.add("done");
      });
    }, { passive: true });
  }
  $$(".split, .rail, .trio, .tests, .inst").forEach(setupSwipe);

  /* ---------- Lightbox ---------- */
  var items = $$("[data-lb]");
  if (items.length) {
    var lb = doc.createElement("div");
    lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Pratinjau foto");
    lb.innerHTML = '<img alt=""><button class="x" aria-label="Tutup">&times;</button><button class="p" aria-label="Sebelumnya">&#8249;</button><button class="n" aria-label="Berikutnya">&#8250;</button>';
    doc.body.appendChild(lb);
    var lbImg = $("img", lb), cur = 0, group = [], opener = null;
    var render = function () { var el = group[cur]; var im = $("img", el); lbImg.src = im.currentSrc || im.src; lbImg.alt = im.alt; };
    var open = function (el) {
      opener = el;
      group = items.filter(function (x) { return x.getAttribute("data-lb") === el.getAttribute("data-lb"); });
      cur = group.indexOf(el); render(); lb.classList.add("on"); doc.body.style.overflow = "hidden"; $(".x", lb).focus();
      var multi = group.length > 1; $(".p", lb).style.display = $(".n", lb).style.display = multi ? "" : "none";
    };
    var close = function () { lb.classList.remove("on"); doc.body.style.overflow = ""; if (opener) opener.focus(); };
    items.forEach(function (el) { el.addEventListener("click", function () { open(el); }); });
    $(".x", lb).addEventListener("click", close);
    $(".p", lb).addEventListener("click", function () { cur = (cur - 1 + group.length) % group.length; render(); });
    $(".n", lb).addEventListener("click", function () { cur = (cur + 1) % group.length; render(); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    doc.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("on")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") $(".p", lb).click();
      if (e.key === "ArrowRight") $(".n", lb).click();
    });
  }

  /* ---------- Contact form (opens the visitor's e-mail app, addressed to the original contact e-mail) ---------- */
  var form = $("#contactForm");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      $$(".field", form).forEach(function (f) {
        var i = $("input,textarea", f);
        var bad = i.hasAttribute("required") && !i.value.trim();
        if (i.type === "email" && i.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i.value)) { bad = true; }
        f.classList.toggle("bad", bad); i.setAttribute("aria-invalid", String(bad));
        if (bad) ok = false;
      });
      var st = $(".form-status", form);
      if (!ok) { st.textContent = ""; var first = $(".field.bad input,.field.bad textarea", form); if (first) first.focus(); return; }
      var n = form.elements.firstName.value.trim(), m = form.elements.email.value.trim(), t = form.elements.message.value.trim();
      var body = (n ? "Nama: " + n + "\n" : "") + "Email: " + m + "\n\n" + t;
      window.location.href = "mailto:attinbalas@gmail.com?subject=" + encodeURIComponent("Pesan dari website ATTIN") + "&body=" + encodeURIComponent(body);
      st.textContent = "Aplikasi email Anda akan terbuka dengan pesan siap kirim.";
    });
  }

  /* ---------- GSAP motion ---------- */
  function motion() {
    if (reduce || !window.gsap || !window.ScrollTrigger) return;
    var gsap = window.gsap, ST = window.ScrollTrigger;
    gsap.registerPlugin(ST);

    // Page-load sequence (hero / page hero)
    var intro = $$(".h-in");
    if (intro.length) gsap.from(intro, { y: 38, opacity: 0, duration: 1.15, ease: "power3.out", stagger: 0.12, delay: 0.2 });

    // Section reveals
    $$(".reveal").forEach(function (el) {
      gsap.fromTo(el, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.95, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
    });
    $$("[data-stagger]").forEach(function (g) {
      gsap.fromTo(g.children, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85, ease: "power3.out", stagger: 0.11, scrollTrigger: { trigger: g, start: "top 88%", once: true } });
    });
    // Image reveal (mask wipe + settle zoom)
    $$(".img-reveal").forEach(function (w) {
      var im = $("img", w);
      gsap.fromTo(w, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1.25, ease: "power3.inOut", scrollTrigger: { trigger: w, start: "top 88%", once: true } });
      if (im && !im.classList.contains("pimg")) gsap.fromTo(im, { scale: 1.16 }, { scale: 1, duration: 1.7, ease: "power3.out", clearProps: "transform", scrollTrigger: { trigger: w, start: "top 88%", once: true } });
    });
    // Subtle parallax
    $$(".split-media:not(.flat):not(.contain) > img").forEach(function (im) {
      gsap.fromTo(im, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: im.parentNode, start: "top bottom", end: "bottom top", scrub: true } });
    });
    $$(".phero > img").forEach(function (im) {
      gsap.fromTo(im, { yPercent: 0 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: im.parentNode, start: "top top", end: "bottom top", scrub: true } });
    });
    window.addEventListener("load", function () { ST.refresh(); });
  }
  if (doc.readyState === "complete") motion(); else window.addEventListener("DOMContentLoaded", motion);
})();
