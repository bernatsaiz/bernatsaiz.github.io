/* Light / dark (12 Dec 2026). The site opens light for everyone, whatever the system setting (Bernat); dark is a choice,
   made with the button this script puts at the end of every nav bar, and kept for later visits. It runs in the <head>,
   before the page is drawn, so a stored choice never flashes the light palette. Without JavaScript the site is light. */
(function () {
  var root = document.documentElement, KEY = "theme";
  var stored = null;
  try { stored = localStorage.getItem(KEY); } catch (e) {}
  if (stored === "dark") root.setAttribute("data-theme", "dark");

  function isDark() {
    return root.getAttribute("data-theme") === "dark";
  }

  var ICON = '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">' +
    '<circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
    '<path d="M10 2.75a7.25 7.25 0 0 1 0 14.5z" fill="currentColor"/></svg>';

  function scheme() { root.setAttribute("data-scheme", isDark() ? "dark" : "light"); }
  scheme();

  function sync() {
    scheme();
    var on = isDark(), btns = document.querySelectorAll(".theme-btn");
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute("aria-pressed", on ? "true" : "false");
    var foot = document.querySelector(".foot__theme");
    if (foot) foot.textContent = on ? "Light mode" : "Dark mode";
  }

  function toggle() {
    if (isDark()) { root.removeAttribute("data-theme"); try { localStorage.removeItem(KEY); } catch (e) {} }
    else { root.setAttribute("data-theme", "dark"); try { localStorage.setItem(KEY, "dark"); } catch (e) {} }
    sync();
    document.dispatchEvent(new Event("themechange"));
  }


  function add() {
    var bars = document.querySelectorAll(".nav"), navs = [];
    for (var j = 0; j < bars.length; j++) navs.push(bars[j].querySelector("nav") || bars[j]);
    for (var i = 0; i < navs.length; i++) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "theme-btn";
      b.setAttribute("aria-label", "Dark mode");
      b.title = "Dark mode";
      b.innerHTML = ICON;
      b.addEventListener("click", toggle);
      navs[i].appendChild(b);
    }
    var links = document.querySelector(".foot__links");
    if (links) {
      var f = document.createElement("button");
      f.type = "button";
      f.className = "foot__motion foot__theme";
      f.addEventListener("click", toggle);
      links.appendChild(f);
    }
    sync();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", add); else add();
})();
