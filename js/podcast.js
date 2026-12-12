// Destruir la democràcia page: players, transcripts that follow the audio, a mini player, sparks.
// Each .pl holds a native <audio controls> (what shows without JavaScript); this hides it and shows a play button, a seek
// bar, the time and a "Text" button. One sound at a time: starting one pauses the rest. Each .tr (data-for = the player's
// id) holds the clip's sentences in three languages with the second each starts (data-s); it opens when the clip plays (or
// on "Text"), lights the sentence being said, and a click on a sentence plays from it. The trailer's .tr is a subtitle.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function motionOff() { try { return sessionStorage.getItem("motion") === "off"; } catch (e) { return false; } }

  // ---- Sparks: glowing streaks that rise, sway, cool from yellow to red and go out, like the ones on the covers.
  // Light on the machine: ~40 frames a second at most, nothing while the canvas is off screen or the tab is hidden;
  // one still frame with reduced motion, or when the reader has pressed "Pause motion" in the footer.
  document.querySelectorAll("canvas.dd-sparks").forEach(function (cv) {
    var ctx = cv.getContext && cv.getContext("2d"), host = cv.parentElement;
    if (!ctx || !host) return;
    var base = parseInt(cv.getAttribute("data-n"), 10) || 40, key = host.classList.contains("dd-key");
    var W = 0, H = 0, dpr = 1, sparks = [], visible = false, raf = 0, last = 0, clock = 0;
    function spawn(anywhere) {
      // on the key art most sparks come off the burning column (the right half); elsewhere from all along the bottom
      var x = key && Math.random() < 0.75 ? W * (0.5 + Math.random() * 0.5) : Math.random() * W;
      var big = Math.random() < 0.12;
      return { x: x, y: anywhere ? Math.random() * H : H + Math.random() * 30,
        vx: (Math.random() - 0.5) * 50, vy: -(70 + Math.random() * (key ? 200 : 130)),
        w: big ? 1.6 + Math.random() * 1.4 : 0.6 + Math.random() * 1.1,
        life: 1.2 + Math.random() * 2.6, age: anywhere ? Math.random() * 2 : 0,
        ph: Math.random() * 100, fr: 1.5 + Math.random() * 3, fl: Math.random() * 6.28 };
    }
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = host.clientWidth; H = host.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var n = Math.round(base * Math.min(1.4, Math.max(0.4, W / 1440)));
      while (sparks.length < n) sparks.push(spawn(true));
      sparks.length = n;
      if (!raf) draw(0);
    }
    function colour(heat, a) { // heat 1 = white-yellow, 0 = deep red
      var r = 255, g = Math.round(60 + 190 * Math.min(1, heat * 1.15)), b = Math.round(20 + 180 * Math.max(0, heat - 0.55) * 2.2);
      return "rgba(" + r + "," + g + "," + Math.min(255, b) + "," + a.toFixed(3) + ")";
    }
    function draw(dt) {
      clock += dt;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (var i = 0; i < sparks.length; i++) {
        var s = sparks[i];
        s.age += dt;
        // turbulence: the air above a fire pushes sparks sideways, in gusts
        s.vx += (Math.sin(clock * s.fr + s.ph) * 90 + Math.sin(clock * 0.7 + s.y * 0.01) * 40) * dt;
        s.vx *= 1 - 0.8 * dt; s.vy *= 1 - 0.25 * dt; s.vy -= 10 * dt;
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.age > s.life || s.y < -40 || s.x < -40 || s.x > W + 40) { sparks[i] = s = spawn(false); continue; }
        var k = s.age / s.life, heat = 1 - k;
        var a = Math.min(1, s.age * 4) * (1 - k * k) * (0.65 + 0.35 * Math.sin(clock * 22 + s.fl)); // fade in, flicker, go out
        var tail = 0.045 + 0.03 * s.w; // the streak: where the spark was a moment ago (motion blur)
        var x0 = s.x - s.vx * tail, y0 = s.y - s.vy * tail;
        ctx.strokeStyle = colour(heat * 0.7, a * 0.22); ctx.lineWidth = s.w * 4;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(s.x, s.y); ctx.stroke();
        ctx.strokeStyle = colour(heat, a); ctx.lineWidth = s.w;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(s.x, s.y); ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    }
    function frame(now) {
      raf = 0;
      if (!visible || document.hidden || reduce.matches || motionOff()) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      if (dt >= 1 / 42) { draw(dt); last = now; }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (!raf && visible && !document.hidden && !reduce.matches && !motionOff()) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    size();
    window.addEventListener("resize", size);
    document.addEventListener("visibilitychange", start);
    if (reduce.addEventListener) reduce.addEventListener("change", start);
    document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".foot__motion")) setTimeout(start, 0); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; start(); }).observe(host);
    else { visible = true; start(); }
  });

  var dd = document.querySelector(".dd");
  if (!dd) return;
  dd.classList.add("is-js");
  var players = [], current = null;

  function fmt(s) {
    s = Math.max(0, Math.round(s || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  // ---- Transcript language: chosen in any transcript, the same for all, kept while the tab is open
  var langBtns = dd.querySelectorAll(".tr__langs button");
  function setLang(l) {
    dd.setAttribute("data-lang", l);
    langBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === l)); });
    try { sessionStorage.setItem("dd-lang", l); } catch (e) {}
  }
  langBtns.forEach(function (b) { b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); }); });
  var saved = "en"; try { saved = sessionStorage.getItem("dd-lang") || "en"; } catch (e) {}
  setLang(/^(en|es|ca)$/.test(saved) ? saved : "en");

  // ---- The mini player: shows while the sound that last played is not on screen
  var mini = dd.querySelector(".dd-mini"), miniBtn = mini && mini.querySelector(".dd-mini__btn"), miniWhere = mini && mini.querySelector(".dd-mini__where");
  function showMini() {
    if (!mini) return;
    var P = current, on = !!P && !P.seen && (!P.audio.paused || P.audio.currentTime > 0);
    mini.hidden = !on;
    if (!P) return;
    mini.classList.toggle("is-playing", !P.audio.paused);
    miniBtn.setAttribute("aria-label", (P.audio.paused ? "Play " : "Pause ") + (P.pl.getAttribute("data-where") || "clip"));
    miniWhere.textContent = P.pl.getAttribute("data-where") || "";
    miniWhere.setAttribute("href", "#" + P.pl.id);
  }
  if (mini) miniBtn.addEventListener("click", function () { if (!current) return; if (current.audio.paused) current.play(); else current.audio.pause(); });

  // ---- Transcripts
  function sync(P) {
    if (!P.tr) return;
    var t = P.audio.currentTime + 0.05, si = 0;
    for (var i = 0; i < P.starts.length; i++) if (P.starts[i] <= t) si = i;
    if (si === P.si && P.tr.classList.contains("is-live")) return;
    P.tr.classList.add("is-live");
    P.sents.forEach(function (s) { var k = +s.getAttribute("data-i"); s.classList.toggle("is-on", k < si); s.classList.toggle("is-cur", k === si); });
    P.si = si;
    if (P.who) { // under the quote: who says it, and what they are
      var w = P.whos[si], r = P.roles[si];
      P.who.textContent = "";
      var nm = document.createElement("strong"); nm.textContent = w || "Narrator"; P.who.appendChild(nm);
      if (w && r) P.who.appendChild(document.createTextNode(", " + r));
    }
  }
  function reset(P) {
    if (!P.tr) return;
    P.tr.classList.remove("is-live");
    P.sents.forEach(function (s) { s.classList.remove("is-on", "is-cur"); });
    P.si = -1;
    if (P.who) P.who.textContent = "";
  }
  function open(P, on) {
    if (!P.tr) return;
    P.tr.classList.toggle("is-open", on);
    P.cc.setAttribute("aria-expanded", String(on));
    P.cc.setAttribute("aria-label", (on ? "Hide" : "Show") + " the transcript of " + P.label);
    if (on && P.subs && P.audio.paused && P.audio.currentTime === 0) sync(P); // the subtitle shows its first line
  }
  function loop(P) {
    cancelAnimationFrame(P.raf);
    (function f() { sync(P); if (!P.audio.paused) P.raf = requestAnimationFrame(f); })();
  }

  // ---- Players
  dd.querySelectorAll(".pl").forEach(function (pl) {
    var audio = pl.querySelector("audio"), ui = pl.querySelector(".pl__ui");
    if (!audio || !ui) return;
    var btn = ui.querySelector(".pl__btn"), seek = ui.querySelector(".pl__seek"), time = ui.querySelector(".pl__time");
    var card = pl.closest(".clip"), label = btn.getAttribute("data-label") || "clip";
    var total = parseFloat(pl.getAttribute("data-dur")) || 0;
    var tr = dd.querySelector('.tr[data-for="' + pl.id + '"]');
    audio.controls = false;
    audio.preload = "none";
    ui.hidden = false;
    pl.classList.add("is-js");

    var P = { pl: pl, audio: audio, tr: tr, label: label, cc: ui.querySelector(".pl__cc"), raf: 0, seen: true, si: -1 };
    function dur() { return isFinite(audio.duration) && audio.duration > 0 ? audio.duration : total; }
    function paint() {
      var d = dur(), t = audio.currentTime, p = d ? Math.min(1, t / d) : 0;
      pl.style.setProperty("--p", p.toFixed(4));
      seek.value = Math.round(p * 1000);
      time.textContent = t > 0 ? fmt(t) + " / " + fmt(d) : fmt(d);
      seek.setAttribute("aria-valuetext", fmt(t) + " of " + fmt(d));
      if (current === P && mini) mini.style.setProperty("--p", p.toFixed(4));
    }
    function state(playing) {
      pl.classList.toggle("is-playing", playing);
      if (card) card.classList.toggle("is-playing", playing);
      btn.setAttribute("aria-label", (playing ? "Pause " : "Play ") + label);
    }
    P.play = function () {
      players.forEach(function (o) { if (o !== P) o.audio.pause(); });
      var r = audio.play();
      if (r && r.catch) r.catch(function () { state(false); });
    };
    P.seek = function (t, thenPlay) {
      var go = function () { audio.currentTime = Math.max(0, Math.min(t, dur() - 0.05)); paint(); sync(P); if (thenPlay) P.play(); };
      if (audio.readyState > 0) go(); else { audio.preload = "metadata"; audio.addEventListener("loadedmetadata", go, { once: true }); audio.load(); }
    };
    btn.addEventListener("click", function () { if (audio.paused) P.play(); else audio.pause(); });
    seek.addEventListener("input", function () { var d = dur(); if (d) P.seek((seek.value / 1000) * d, false); });
    audio.addEventListener("play", function () { state(true); current = P; open(P, true); showMini(); loop(P); });
    audio.addEventListener("pause", function () { state(false); cancelAnimationFrame(P.raf); P.raf = 0; showMini(); });
    audio.addEventListener("ended", function () { audio.currentTime = 0; state(false); paint(); reset(P); if (P.subs) open(P, false); if (current === P) current = null; showMini(); });
    audio.addEventListener("timeupdate", paint);
    audio.addEventListener("loadedmetadata", paint);

    if (tr && P.cc) {
      P.subs = tr.classList.contains("tr--subs");
      P.who = tr.querySelector(".tr__who");
      // the same sentence exists once per language: number them, so all three light together
      tr.querySelectorAll(".tr__t").forEach(function (p) { p.querySelectorAll(".sn").forEach(function (s, k) { s.setAttribute("data-i", k); }); });
      var first = tr.querySelector(".tr__t");
      P.starts = Array.prototype.map.call(first.querySelectorAll(".sn"), function (s) { return parseFloat(s.getAttribute("data-s")); });
      P.whos = Array.prototype.map.call(first.querySelectorAll(".sn"), function (s) { return s.getAttribute("data-who"); });
      P.roles = Array.prototype.map.call(first.querySelectorAll(".sn"), function (s) { return s.getAttribute("data-role"); });
      P.sents = Array.prototype.slice.call(tr.querySelectorAll(".sn"));
      if (!P.subs) tr.addEventListener("click", function (e) {
        var el = e.target.closest(".sn");
        if (el) P.seek(parseFloat(el.getAttribute("data-s")) + 0.01, true);
      });
      P.cc.addEventListener("click", function () { open(P, !tr.classList.contains("is-open")); });
    } else if (P.cc) P.cc.hidden = true;
    players.push(P);
    state(false);
    paint();
  });

  if ("IntersectionObserver" in window && mini) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.ddPlayer.seen = e.isIntersecting; });
      showMini();
    });
    players.forEach(function (P) { var box = P.pl.closest(".clip") || P.pl; box.ddPlayer = P; io.observe(box); });
  }
})();
