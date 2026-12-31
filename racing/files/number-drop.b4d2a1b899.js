// Number Drop (Chris, December 31, 2026): "falling numbers that are the right font colors of actual Daytona winners and you have to tap the ones that
// are Daytona 500 winners." A round is 15 winners and 21 numbers of drivers who never won it. Every one of
// them falls to the bottom, however many wrong taps there are, and the score comes at the end ("I should be able to have as many wrong taps as I want. It just
// gives me the score at the end"): the winners caught, less the wrong taps.
(function () {
  var $ = function (id) { return document.getElementById(id); }, make = function (t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  var all = JSON.parse($("numbers").textContent).map(function (a) { return { square: a[0], car: a[1], who: a[2], no: a[3], won: a[4], rr: a[5] }; });
  var WINNERS = 15, OTHERS = 21, SIZE = { square: [92, 92], car: [172, 108] }, slow = matchMedia("(prefers-reduced-motion:reduce)").matches ? .6 : 1;
  var box = $("drop"), field = $("field"), R = null;
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function years(y) { return y.length < 3 ? y.join(" and ") : y.slice(0, -1).join(", ") + " and " + y[y.length - 1]; }

  // --- a round: one paint for a driver and number, the same number never twice close together, never four of a kind in a row ---
  function deal() {
    var one = function (list, key) { var seen = {}; return mix(list).filter(function (c) { var k = key(c); return seen[k] ? false : seen[k] = true; }); };
    var win = one(all.filter(function (c) { return c.won.length; }), function (c) { return c.who + c.no; }).slice(0, WINNERS), nos = win.map(function (c) { return c.no; });
    var not = one(all.filter(function (c) { return !c.won.length; }), function (c) { return c.who; });
    // another driver's same number is the fun of it (Bill Elliott's 9 and Chase Elliott's), so those come first, two times in three
    not = not.filter(function (c) { return nos.indexOf(c.no) >= 0 && Math.random() < .67; }).concat(not).filter(function (c, i, a) { return a.indexOf(c) === i; }).slice(0, OTHERS);
    for (var go = 0; go < 400; go++) {
      var d = mix(win.concat(not)), ok = d.every(function (c, i) {
        for (var j = 1; j < 5; j++) if (d[i - j] && d[i - j].no === c.no) return false;
        return !(i > 2 && [1, 2, 3].every(function (j) { return !d[i - j].won.length === !c.won.length; }));
      });
      if (ok) break;
    }
    return d;
  }

  // --- the round being played ---
  function start(look) {
    box.hidden = false; box.className = "as-" + look; document.documentElement.classList.add("dropping");
    $("end").hidden = true; field.replaceChildren(); $("got").replaceChildren();
    var cw = Math.min(172, Math.floor((field.clientWidth - 20) / 2)); SIZE.car = [cw, Math.round(cw * 108 / 172)]; box.style.setProperty("--cw", cw + "px");      // two cars side by side on the smallest phone
    R = { look: look, deck: deal(), at: 0, up: [], got: [], gone: [], wrong: [], t: 0, next: 0, over: false, last: -1, lane: [] };
    wrongs(); count(); tell("");
    var go = make("p", "flag", "Green flag!"); field.append(go);
    var mine = R, left = R.deck.map(function (c) { return new Promise(function (ok) { var i = new Image(); i.onload = i.onerror = ok; i.src = c[look]; }); });
    Promise.all([new Promise(function (ok) { setTimeout(ok, 900); }), Promise.race([Promise.all(left), new Promise(function (ok) { setTimeout(ok, 6000); })])]).then(function () {
      go.remove(); if (R !== mine) return;
      R.was = performance.now(); requestAnimationFrame(step);
    });
  }
  function wrongs() { var n = R.wrong.length; $("wrongs").textContent = n ? n + " wrong" : ""; }
  function count() { $("tally").textContent = R.got.length; $("of").textContent = R.got.length + " of " + WINNERS; }
  function tell(t, bad) { $("last").textContent = t; $("last").classList.toggle("bad", !!bad); }
  function drop() {
    var c = R.deck[R.at++], s = SIZE[R.look], w = field.clientWidth, many = Math.max(2, Math.floor((w - 8) / (s[0] + 12))), wide = w / many;
    var free = []; for (var i = 0; i < many; i++) if (!(R.lane[i] && !R.lane[i].out && R.lane[i].y < 16)) free.push(i);
    if (!free.length) { R.at--; R.next = R.t + .12; return; }
    var turn = free.filter(function (i) { return i !== R.last; }); if (turn.length) free = turn;
    var l = free[Math.floor(Math.random() * free.length)], b = make("button", "n"), i = new Image();
    i.src = c[R.look]; i.alt = "Number " + c.no; i.draggable = false; b.type = "button"; b.append(i);
    var p = { c: c, b: b, x: l * wide + (wide - s[0]) * (R.look === "car" ? .5 : .15 + Math.random() * .7), y: -s[1] - 14, r: R.look === "car" ? 0 : Math.random() * 12 - 6 };
    b.onclick = function (e) { if (!e.detail) tap(p); };                  // keys; fingers and mice are read by the field, so a number that moves is still hit
    R.lane[l] = p; R.last = l; R.up.push(p); field.append(b); put(p);
    R.next = R.t + (1.02 - .34 * R.at / R.deck.length) / slow;
  }
  function put(p) { p.b.style.transform = "translate(" + p.x.toFixed(1) + "px," + p.y.toFixed(1) + "px) rotate(" + p.r.toFixed(1) + "deg)"; }
  function step(now) {
    var mine = R; if (!mine || mine.over) return;
    var dt = Math.min(.05, (now - mine.was) / 1000), h = field.clientHeight; mine.was = now; mine.t += dt;
    if (mine.at < mine.deck.length && mine.t >= mine.next) drop();
    var speed = h / (5.6 - 1.9 * mine.at / mine.deck.length) * slow;       // from about five and a half seconds on the screen down to under four
    mine.up.slice().forEach(function (p) {
      if (p.done) { p.done -= dt; if (p.done <= 0) off(p); return; }
      p.y += speed * dt; put(p);
      if (p.y > h) { off(p); if (p.c.won.length) { mine.gone.push(p.c); tell("That was " + p.c.who + ", " + years(p.c.won), true); } }
    });
    // the round is over when the last number has left the screen (Chris, December 31, 2026: "The game stops abruptly without all the cars falling to the bottom")
    if (mine.at === mine.deck.length && !mine.up.length) { mine.over = true; return setTimeout(finish, 700, mine); }
    requestAnimationFrame(step);
  }
  function off(p) { p.out = true; p.b.remove(); if (p.say) p.say.remove(); R.up.splice(R.up.indexOf(p), 1); }
  function tap(p) {
    if (!R || R.over || p.done || p.out) return;
    var c = p.c, s = SIZE[R.look], w = field.clientWidth, yes = c.won.length > 0;
    var say = p.say = make("p", "say" + (yes ? "" : " oops"), c.who + (yes ? ", " + years(c.won) : ", no 500 win")); field.append(say);
    p.done = yes ? 1.1 : 1.5; p.r = 0; p.y = Math.max(6, Math.min(field.clientHeight - s[1] - 19 - say.offsetHeight, p.y)); put(p); p.b.classList.add(yes ? "hitit" : "oops");
    var at = Math.max(4, Math.min(w - say.offsetWidth - 4, p.x + s[0] / 2 - say.offsetWidth / 2)); say.style.transform = "translate(" + at + "px," + (p.y + s[1] + 13) + "px)";
    if (yes) { R.got.push(c); var i = new Image(); i.src = c[R.look]; i.alt = ""; $("got").prepend(i); tell(""); count(); }
    else { R.wrong.push(c); wrongs(); }
  }
  field.addEventListener("pointerdown", function (e) {
    if (!R || R.over || e.button) return;
    e.preventDefault();
    var r = field.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = SIZE[R.look], best = null, near = 1e9;
    R.up.forEach(function (p) {
      if (p.done || x < p.x - 10 || x > p.x + s[0] + 10 || y < p.y - 10 || y > p.y + s[1] + 14) return;
      var d = Math.hypot(x - p.x - s[0] / 2, y - p.y - s[1] / 2); if (d < near) { near = d; best = p; }
    });
    if (best) tap(best);
  });

  // --- the end ---
  function finish(mine) {
    if (!R || mine && mine !== R) return;
    var r = R; r.over = true; field.replaceChildren();
    var n = Math.max(0, r.got.length - r.wrong.length), w = r.wrong.length, best = 0; try { best = +localStorage.getItem("gwc:drop") || 0; } catch (e) {}
    var top = n > best; if (top) try { localStorage.setItem("gwc:drop", n); } catch (e) {}
    $("flag").textContent = n === WINNERS ? "A perfect round!" : "Checkered flag!";
    $("score").textContent = n; $("sum").textContent = r.got.length + " of " + WINNERS + " winners caught" + (w ? ", " + w + (w > 1 ? " wrong taps" : " wrong tap") + (r.got.length ? " taken off" : "") : ", no wrong taps");
    $("best").textContent = top ? "Your best so far" : best ? "Your best is " + best : "";
    $("other").textContent = r.look === "car" ? "Try the squares" : "Try the whole cars"; list("caught", r.got); list("missed", r.gone); list("wrong", r.wrong);
    $("end").hidden = false; $("end").scrollTop = 0; $("again").focus({ preventScroll: true });
  }
  function list(id, cars) {
    var s = $(id); s.hidden = !cars.length;
    s.querySelector("ul").replaceChildren.apply(s.querySelector("ul"), cars.map(function (c) {
      var li = make("li"), a = make("a"), i = new Image(); a.href = $("numbers").dataset.registry + c.rr; a.target = "_blank"; a.rel = "noopener"; i.src = c.car; i.alt = "";
      a.append(i, make("b", "", c.who), make("span", "", "No. " + c.no + (c.won.length ? ", " + years(c.won) : ""))); li.append(a); return li;
    }));
  }
  function leave() { R = null; box.hidden = true; document.documentElement.classList.remove("dropping"); field.replaceChildren(); }
  document.querySelectorAll("[data-look]").forEach(function (b) { b.onclick = function () { start(b.dataset.look); }; });
  $("again").onclick = function () { start(R.look); };
  $("other").onclick = function () { start(R.look === "car" ? "square" : "car"); };
  $("quit").onclick = $("done").onclick = leave;
  addEventListener("keydown", function (e) { if (e.key === "Escape" && !box.hidden) leave(); });
  document.documentElement.dataset.drop = "ready";
  window.gwcDrop = function () { return R; };                              // for the test that plays it
})();
