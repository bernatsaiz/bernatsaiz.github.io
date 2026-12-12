/* The site in English (as written), Catalan or Spanish (12 Dec 2026).
   English is the page itself. The translations come from work/texts-ca.md and work/texts-es.md, built by work/i18n.py into
   js/i18n-ca.js and js/i18n-es.js, and only the chosen one is loaded. This script runs in the <head>: with a stored choice
   other than English it hides the page for the moment the translation takes, so the English never flashes.
   What changes: every element with a data-t (its HTML, built from the same markup as the English), then the remaining
   text and the aria-label and title attributes whose English is in the list. Not translated: the work itself (stages,
   transcripts, anything marked with another lang). Picking a language stores it and reloads the page; ?lang=ca, ?lang=es
   or ?lang=en in a link sets it too. Without JavaScript the site is English. */
(function () {
  var root = document.documentElement, KEY = "lang", NAMES = { en: "English", ca: "Català", es: "Castellano" };
  var me = document.currentScript, base = me ? me.src : "js/lang.js";
  var q = (location.search.match(/[?&]lang=(ca|es|en)\b/) || [])[1], stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) {}
  if (q) { try { if (q === "en") localStorage.removeItem(KEY); else localStorage.setItem(KEY, q); } catch (e) {} }
  var cur = q || (stored === "ca" || stored === "es" ? stored : "en");

  var data = null, ready = false;
  if (cur !== "en") {
    root.classList.add("i18n-wait");
    root.lang = cur;
    var s = document.createElement("script");
    s.src = base.replace(/lang\.js/, "i18n-" + cur + ".js");
    s.onload = function () { data = window.I18N && window.I18N[cur]; if (ready) run(); };
    s.onerror = function () { root.classList.remove("i18n-wait"); root.lang = "en"; };
    document.head.appendChild(s);
    setTimeout(function () { root.classList.remove("i18n-wait"); }, 1500);
  }

  var SKIP = ".stage, .tr, svg, script, style, noscript, .lang-sw, .foot__lang, [lang]:not(html)";
  function textOf(n) {
    var raw = n.nodeValue, key = raw.replace(/\s+/g, " ").trim(), t = key && data.text[key];
    if (t) n.nodeValue = raw.match(/^\s*/)[0] + t + raw.match(/\s*$/)[0];
  }
  function walk(el) {
    if (el.nodeType === 3) { if (el.parentNode && !el.parentNode.closest(SKIP)) textOf(el); return; }
    if (el.nodeType !== 1 || el.closest(SKIP)) return;
    attrs(el);
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) { return n.nodeType === 1 && n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    for (var n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) textOf(n); else attrs(n); }
  }
  function attrs(el) {
    ["aria-label", "title"].forEach(function (a) {
      var v = el.getAttribute(a), t = v && data.text[v.trim()];
      if (t) el.setAttribute(a, t);
    });
  }

  function run() {
    if (!data) return;
    var seen = {}, all = document.querySelectorAll("[data-t]");
    for (var i = 0; i < all.length; i++) {
      var id = all[i].getAttribute("data-t");
      if (seen[id] || !data.ids[id]) continue;
      seen[id] = 1;
      var els = document.querySelectorAll('[data-t="' + id + '"]');
      for (var j = 0; j < els.length; j++) if (!els[j].closest(SKIP)) els[j].innerHTML = data.ids[id];
    }
    walk(document.body);
    var t = data.text[document.title.trim()];
    if (t) document.title = t;
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "attributes") { if (!m.target.closest(SKIP)) attrs(m.target); }
        else if (m.type === "characterData") walk(m.target);
        else for (var k = 0; k < m.addedNodes.length; k++) walk(m.addedNodes[k]);
      });
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["aria-label", "title"] });
    var tb = document.querySelector('.tr__langs button[data-lang="' + cur + '"]');
    if (tb) tb.click();
    root.classList.remove("i18n-wait");
  }

  function pick(l) {
    if (l === cur) return;
    try { if (l === "en") localStorage.removeItem(KEY); else localStorage.setItem(KEY, l); } catch (e) {}
    var u = new URL(location.href);
    if (!u.searchParams.has("lang")) { location.reload(); return; }
    u.searchParams.delete("lang");
    location.replace(u.href);
  }

  function group(cls) {
    var g = document.createElement("div");
    g.className = cls;
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", cur === "ca" ? "Idioma" : cur === "es" ? "Idioma" : "Language");
    ["en", "ca", "es"].forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "lang-sw__btn";
      b.lang = l;
      b.textContent = cls === "lang-sw" ? l.toUpperCase() : NAMES[l];
      if (cls === "lang-sw") b.setAttribute("aria-label", NAMES[l]);
      b.setAttribute("aria-pressed", String(l === cur));
      b.addEventListener("click", function () { pick(l); });
      g.appendChild(b);
    });
    return g;
  }
  function build() {
    var bars = document.querySelectorAll(".nav");
    for (var i = 0; i < bars.length; i++) {
      var nav = bars[i].querySelector("nav") || bars[i], theme = nav.querySelector(".theme-btn");
      nav.insertBefore(group("lang-sw"), theme);
    }
    var links = document.querySelector(".foot__links");
    if (links) links.appendChild(group("foot__lang"));
  }

  function start() {
    build();
    ready = true;
    if (cur !== "en") run();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
