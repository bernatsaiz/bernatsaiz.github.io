// Forbes: under each spread, "Spanish" (as published, the default the HTML loads) or "English translation" (Bernat's
// translation set over the same layout, 12 Dec 2026). Each spread switches on its own. The English files are the
// img/en-forbes-* twins of img/fr-forbes-* (same sizes). The switch is written here, so without JavaScript nothing shows.
// Transition: the new version wipes in over the old one behind a thin blue line, left to right across the two pages,
// as if the page were being re-set. With reduced motion the pages just change.
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var EASE = "cubic-bezier(.7, 0, .25, 1)", DUR = 900, STEP = 140; // the right page starts a little after the left
  var LABELS = { es: "Spanish", en: "English <small>translation</small>" };

  function swap(pic, lang) {
    var from = lang === "en" ? "img/fr-forbes-" : "img/en-forbes-", to = lang === "en" ? "img/en-forbes-" : "img/fr-forbes-";
    [].forEach.call(pic.querySelectorAll("source, img"), function (el) {
      ["srcset", "src"].forEach(function (a) {
        var v = el.getAttribute(a);
        if (v) el.setAttribute(a, v.split(from).join(to));
      });
    });
  }

  function show(stage, lang) {
    [].forEach.call(stage.querySelectorAll(".fr .in"), function (box, i) {
      [].forEach.call(box.querySelectorAll(".lang__edge"), function (e) { box.removeChild(e); });
      var pics = box.querySelectorAll("picture");
      var old = pics[pics.length - 1];
      for (var k = 0; k < pics.length - 1; k++) box.removeChild(pics[k]); // a wipe still running: drop what it covered
      if (old.anim) old.anim.cancel();
      if (reduce) { swap(old, lang); return; }
      var pic = old.cloneNode(true), img = pic.querySelector("img");
      swap(pic, lang);
      img.loading = "eager";
      img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;clip-path:inset(0 100% 0 0)";
      box.appendChild(pic);
      var go = function () {
        if (!pic.parentNode) return;
        var t = { duration: DUR, delay: i * STEP, easing: EASE, fill: "forwards" };
        var edge = document.createElement("span");
        edge.className = "lang__edge"; edge.style.opacity = "0";
        box.appendChild(edge);
        var a = img.animate([{ clipPath: "inset(0 100% 0 0)", filter: "brightness(1.08)" },
                             { clipPath: "inset(0 0% 0 0)", filter: "brightness(1)" }], t);
        edge.animate([{ left: "0%", opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { left: "100%", opacity: 0 }], t);
        pic.anim = a;
        a.onfinish = function () {
          if (old.parentNode) box.removeChild(old);
          if (edge.parentNode) box.removeChild(edge);
          img.style.cssText = ""; a.cancel(); pic.anim = null;
        };
      };
      (img.decode ? img.decode() : Promise.resolve()).then(go, go);
    });
  }

  [].forEach.call(document.querySelectorAll('.seq__img > [data-stage^="forbes-"]'), function (stage) {
    var bar = document.createElement("div"), tab = document.createElement("span");
    bar.className = "lang"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Language of the pages");
    tab.className = "lang__tab"; tab.setAttribute("aria-hidden", "true"); bar.appendChild(tab);
    function place(b) { bar.style.setProperty("--x", b.offsetLeft + "px"); bar.style.setProperty("--w", b.offsetWidth + "px"); }
    var btns = ["es", "en"].map(function (lang) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "lang__btn"; b.innerHTML = LABELS[lang];
      b.setAttribute("aria-pressed", String(lang === "es"));
      b.addEventListener("click", function () {
        if (b.getAttribute("aria-pressed") === "true") return;
        btns.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        place(b);
        show(stage, lang);
      });
      bar.appendChild(b);
      return b;
    });
    var item = stage.parentNode; // .seq__img
    item.parentNode.insertBefore(bar, item.nextSibling);
    var first = function () { tab.style.transition = "none"; place(btns[0]); tab.offsetWidth; tab.style.transition = ""; };
    first();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(first); // the web font changes the widths
    window.addEventListener("resize", function () { btns.forEach(function (b) { if (b.getAttribute("aria-pressed") === "true") place(b); }); });
  });
})();
