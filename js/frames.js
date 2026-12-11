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

  function start() { tick(); reveal(); videos(); swipes(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
