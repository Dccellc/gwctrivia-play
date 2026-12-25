// The front page's parts that change with the day: this day in history, the die-cast of the day, the next race.
// build.py writes one block for each coming day; this puts today's in place. The day turns over at 4 a.m. Eastern, as
// the games' day does.
(function () {
  function date(back) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - back * 36e5));
  }
  var today = date(4);
  var forced = /[?&]date=(\d{4}-\d\d-\d\d)/.exec(location.search);
  if (forced) today = forced[1];
  document.querySelectorAll("[data-daily]").forEach(function (spot) {
    var t = document.querySelector('template[data-for="' + spot.dataset.daily + '"][data-day="' + today + '"]');
    if (t) spot.replaceChildren(t.content.cloneNode(true));
  });
  var races = document.getElementById("races");
  var line = document.getElementById("next-race");
  if (races && line) {
    var next = JSON.parse(races.textContent).find(function (r) { return r[0] >= (forced ? today : date(0)); });
    if (next) {
      var d = new Date(next[0] + "T12:00:00Z");
      line.textContent = next[1] + ", " + new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(d);
    } else line.closest(".next").remove();
  }
})();
