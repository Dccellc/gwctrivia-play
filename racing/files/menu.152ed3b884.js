// The menu opens and closes by itself (a popover, no script). This shuts it when the page is left, so that going back
// does not come back to an open menu.
function shut() {
  var m = document.getElementById("menu");
  if (m && m.hidePopover && m.matches(":popover-open")) m.hidePopover();
}
addEventListener("pagehide", shut);
// and when a name is tapped that is further down the same page (Standings, on the Races page)
addEventListener("click", function (e) { if (e.target.closest && e.target.closest("#menu nav a")) shut(); });
// The bar at the top stays in sight; further down a page it gets a background of its own.
var bar = document.querySelector("header"), after = bar && bar.classList.contains("bare") ? 260 : 20;
function down() { if (bar) bar.classList.toggle("on", scrollY > after); }
addEventListener("scroll", down, { passive: true });
down();
// Undercover's name of the week, in the Games box and on its door: the next one, on its Monday at 4 a.m. Eastern, before the site is built again.
[].forEach.call(document.querySelectorAll("[data-uc]"), function (x) {
  var t = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - 4 * 36e5));
  x.dataset.uc.split("|").forEach(function (n) { if (n && n.slice(0, 10) <= t) x.textContent = n.slice(11); });
});
// A page a phone kept from days ago (Chris, December 31, 2026: "Old logo is still showing up"): when it is looked at again, or comes out of the
// phone's own store, the site is asked for it once more, and it is loaded anew if the site's files are others now, or after six hours away.
// Nothing happens without a connection, nor twice in a minute.
(function () {
  if (!/^http/.test(location.protocol) || !window.fetch || !performance.getEntriesByType) return;
  var away = 0, files = function (t) { return (t.match(/files\/[\w.-]+\.(?:css|js|webp)(?=")/g) || []).filter(function (x) { return /\/(style|menu|logo|visit)\./.test(x); }).sort().filter(function (x, i, l) { return x !== l[i - 1]; }).join(); };
  var mine = files([].map.call(document.querySelectorAll('link[rel="stylesheet"],script[src],header img,#menu img'), function (x) { return '"' + (x.getAttribute("href") || x.getAttribute("src")) + '"'; }).join(" "));
  function look(long) {
    var was = 0;
    try { was = +sessionStorage.getItem("gwc:again") || 0; } catch (e) { return; }
    if (Date.now() - was < 6e4) return;
    fetch(location.pathname + location.search, { cache: "no-store" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) {
      if (!t || !mine || !files(t) || !long && files(t) === mine) return;
      try { sessionStorage.setItem("gwc:again", Date.now()); } catch (e) { return; }
      location.reload();
    }).catch(function () {});
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { away = Date.now(); return; }
    var gone = away ? Date.now() - away : 0;
    if (gone > 6e5) look(gone > 216e5);
  });
  addEventListener("pageshow", function (e) {
    var n = performance.getEntriesByType("navigation")[0];
    if (e.persisted || n && n.type !== "reload" && n.transferSize === 0) look(false);
  });
})();
