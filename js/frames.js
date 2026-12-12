/* Frames (11 Dec 2026, see work/frames/stages.py): the phones show the visitor's own time, the pieces of each
   stage fade in one after another as it scrolls into view, screen recordings play while visible and the dark / light
   comparisons can be dragged. Without this script everything is simply shown. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !reduce) root.classList.add("fr-js");

  function tick() {
    var d = new Date(), t = d.getHours() + ":" + ("0" + d.getMinutes()).slice(-2);
    var clocks = document.querySelectorAll(".fr .clock");
    for (var i = 0; i < clocks.length; i++) clocks[i].textContent = t;
    setTimeout(tick, (60 - d.getSeconds()) * 1000 + 50);
  }

  function reveal() {
    if (!root.classList.contains("fr-js")) return;
    var groups = document.querySelectorAll("[data-rv-group]");
    for (var g = 0; g < groups.length; g++) {
      var items = groups[g].querySelectorAll(".rv");
      for (var i = 0; i < items.length; i++) items[i].style.setProperty("--i", i);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var items = e.target.querySelectorAll(".rv");
        for (var i = 0; i < items.length; i++) items[i].classList.add("is-in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.15 });
    for (var k = 0; k < groups.length; k++) io.observe(groups[k]);
  }

  // videos (screen recordings): play only while on screen, never with reduced motion (the poster stays)
  function videos() {
    var vids = document.querySelectorAll(".fr-video");
    if (!vids.length || reduce || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { var p = e.target.play(); if (p && p.catch) p.catch(function () {}); }
        else e.target.pause();
      });
    }, { threshold: 0.25 });
    for (var i = 0; i < vids.length; i++) io.observe(vids[i]);
  }

  // dark / light comparison: the range input moves the cut; once, on first sight, a short sweep shows it can be dragged
  function swipes() {
    var sws = document.querySelectorAll(".sw");
    for (var i = 0; i < sws.length; i++) (function (sw) {
      var range = sw.querySelector(".sw__range"), touched = false;
      function set(v) { sw.style.setProperty("--x", v + "%"); }
      range.addEventListener("input", function () { touched = true; set(range.value); });
      if (reduce || !("IntersectionObserver" in window)) return;
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        var t0 = null, keys = [[0, 50], [700, 72], [1500, 28], [2200, 50]];
        function step(t) {
          if (touched) return;
          if (t0 === null) t0 = t;
          var dt = t - t0 - 600, v = 50;
          for (var k = 1; k < keys.length; k++) {
            if (dt <= keys[k][0]) { var a = keys[k - 1], b = keys[k], u = Math.max(0, (dt - a[0]) / (b[0] - a[0]));
              u = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; v = a[1] + (b[1] - a[1]) * u; break; }
          }
          set(v); range.value = v;
          if (dt < keys[keys.length - 1][0]) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      }, { threshold: 0.6 });
      io.observe(sw);
    })(sws[i]);
  }

  // A phone with a carousel and its slides beside it (Verificat V-02, 12 Dec 2026): the slides come out of the phone's
  // screen and slide to their places, one after another; and the post in the phone becomes the real carousel, to swipe
  // (touch, trackpad, mouse drag, arrow keys) through the same slides, Instagram's dots following.
  function carousels() {
    var stages = document.querySelectorAll(".stage");
    for (var i = 0; i < stages.length; i++) (function (stage) {
      var phone = stage.querySelector(":scope > .fr--phone"), slides = stage.querySelectorAll(":scope > .fr--flat");
      var post = phone && stage.querySelectorAll(":scope > .fr--phone").length === 1 && phone.querySelector(".scr__post");
      if (!post || slides.length < 2) return;
      stage.classList.add("from-phone");

      // where each slide starts: on the phone's screen, at the screen's size (centre to centre, in px)
      function measure() {
        if (stage.querySelector(".fr--flat.is-in")) return;
        stage.classList.add("is-measure"); // the entrance's own offsets off while measuring
        var p = post.getBoundingClientRect();
        for (var k = 0; k < slides.length; k++) {
          var r = slides[k].getBoundingClientRect();
          if (!r.width) continue;
          slides[k].style.setProperty("--fx", (p.left + p.width / 2 - r.left - r.width / 2) + "px");
          slides[k].style.setProperty("--fy", (p.top + p.height / 2 - r.top - r.height / 2) + "px");
          slides[k].style.setProperty("--fs", (p.width / r.width).toFixed(3));
        }
        stage.classList.remove("is-measure");
      }
      measure();
      window.addEventListener("resize", measure);

      // the carousel: the post's own picture, then a copy of each slide's
      var track = document.createElement("div"), n = slides.length + 1;
      track.className = "car";
      track.tabIndex = 0;
      track.setAttribute("role", "region");
      track.setAttribute("aria-roledescription", "carousel");
      track.setAttribute("aria-label", "The post as a carousel of " + n + " slides: swipe, or use the arrow keys");
      function cell(pic) { var c = document.createElement("div"); c.className = "car__s"; c.appendChild(pic); track.appendChild(c); }
      cell(post.firstElementChild);
      for (var k = 0; k < slides.length; k++) {
        var pic = slides[k].querySelector("picture").cloneNode(true), img = pic.querySelector("img");
        img.loading = "lazy";
        cell(pic);
      }
      post.appendChild(track);

      // Instagram's dots (circles of the interface's SVG, on one line): the current one blue
      var dots = Array.prototype.slice.call(phone.querySelectorAll('.scr__ui circle[cy="1896"]'))
        .sort(function (a, b) { return a.getAttribute("cx") - b.getAttribute("cx"); });
      var cur = 0;
      function at() { return Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); }
      function paint() {
        var k = Math.min(n - 1, at());
        if (k === cur) return;
        cur = k;
        for (var d = 0; d < dots.length; d++) dots[d].setAttribute("fill", d === Math.min(k, dots.length - 1) ? "#4295f6" : "#dcdfe3");
      }
      track.addEventListener("scroll", paint, { passive: true });
      function go(k) { k = Math.max(0, Math.min(n - 1, k)); track.scrollTo({ left: k * track.clientWidth, behavior: reduce ? "auto" : "smooth" }); }
      track.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { go(at() + 1); e.preventDefault(); }
        if (e.key === "ArrowLeft") { go(at() - 1); e.preventDefault(); }
      });

      // mouse drag (touch and trackpads scroll natively)
      var drag = null, touched = false;
      track.addEventListener("pointerdown", function (e) {
        touched = true;
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        drag = { x: e.clientX, l: track.scrollLeft, k: at() };
        track.setPointerCapture(e.pointerId);
        track.classList.add("is-drag");
        e.preventDefault();
      });
      track.addEventListener("pointermove", function (e) { if (drag) track.scrollLeft = drag.l - (e.clientX - drag.x); });
      function end(e) {
        if (!drag) return;
        var dx = e.clientX - drag.x, k = drag.k;
        if (dx < -track.clientWidth * 0.15) k++; else if (dx > track.clientWidth * 0.15) k--;
        drag = null;
        track.classList.remove("is-drag");
        go(k);
      }
      track.addEventListener("pointerup", end);
      track.addEventListener("pointercancel", end);
      track.addEventListener("wheel", function () { touched = true; }, { passive: true });

      // once, after the slides are out: the post moves a little to the side and back, to show it can be swiped
      if (reduce || !("IntersectionObserver" in window)) return;
      var io = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        setTimeout(function () {
          if (touched) return;
          track.classList.add("is-peek");
          setTimeout(function () { track.classList.remove("is-peek"); }, 900);
        }, 2600);
      }, { threshold: 0.6 });
      io.observe(stage);
    })(stages[i]);
  }

  function start() { tick(); carousels(); reveal(); videos(); swipes(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
