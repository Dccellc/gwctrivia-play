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
