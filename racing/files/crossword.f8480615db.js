// The Grid, the weekly racing crossword (Chris, December 27, 2026). The page carries its puzzle, or on /crossword/ this week's and the
// next one's; the new one comes up on Monday at 4 a.m. Eastern, as the games' days do. What is filled in stays on this device only
// (/privacy/ says so: change them together). The page made for paper is in the page already, and only shows when it is printed.
(function () {
  var $ = function (id) { return document.getElementById(id); }, all = JSON.parse($("puzzles").textContent);
  var day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - 4 * 36e5));
  var forced = /[?&]date=(\d{4}-\d\d-\d\d)/.exec(location.search);
  if (forced) day = forced[1];
  var p = all.filter(function (x) { return x.monday <= day; }).pop() || all[0];
  document.querySelectorAll(".paper").forEach(function (x) { x.classList.toggle("on", +x.dataset.no === p.no); });
  document.querySelectorAll("[data-monday]").forEach(function (a) { a.hidden = a.dataset.monday > day || +a.dataset.no === p.no; });
  $("earlier").hidden = !$("earlier").querySelector("[data-monday]:not([hidden])");
  $("which").textContent = p.label;

  // --- the squares and the words ---
  var board = $("board"), sq = {}, KEY = "gwc:grid:" + (p.trying ? "playground:" : "") + p.no, words = p.words, at = function (w, i) { return (w.dir === "A" ? w.x + i : w.x) + "," + (w.dir === "A" ? w.y : w.y + i); };
  words.forEach(function (w, n) {
    w.at = [];
    for (var i = 0; i < w.word.length; i++) {
      var k = at(w, i), s = sq[k];
      if (!s) {
        s = sq[k] = { right: w.word[i], el: document.createElement("div"), b: document.createElement("b") };
        s.el.className = "sq"; s.el.dataset.k = k; s.el.append(s.b);
        s.el.style.gridArea = (+k.split(",")[1] + 1) + "/" + (+k.split(",")[0] + 1);
        board.append(s.el);
      }
      s[w.dir] = n;
      w.at.push(k);
    }
    var first = sq[w.at[0]];
    if (!first.n) { first.n = document.createElement("i"); first.n.textContent = w.n; first.el.prepend(first.n); }
  });
  board.style.setProperty("--cols", p.cols); board.style.setProperty("--rows", p.rows);
  p.gaps.forEach(function (g) {                                          // a gap closed in on three sides reads as a square: a shade of its own
    var x = document.createElement("div"); x.className = "gap"; x.style.gridArea = (g[1] + 1) + "/" + (g[0] + 1); board.append(x);
  });
  ["A", "D"].forEach(function (d) {
    var list = $(d === "A" ? "across" : "down");
    words.forEach(function (w, n) {
      if (w.dir !== d) return;
      var b = document.createElement("button"), num = document.createElement("b"), t = document.createElement("span");
      num.textContent = w.n; t.textContent = w.clue + " (" + w.word.length + ")";
      b.append(num, t); b.type = "button"; b.onclick = function () { begin(); go(n, firstEmpty(w)); up(); };
      w.row = b; list.append(b);
    });
  });

  // --- what is kept ---
  // p is the puzzle it belongs to: a No. 1 made again is another puzzle, and what was filled in on the old one must not come back in it
  var S = { p: p.id, l: {}, g: {}, t: 0, done: false }, on = 0, cur = 0, running = false, every = false;      // every: all the answers in sight (the playground's button), over what was filled in, which stays as it was
  try { var old = JSON.parse(localStorage.getItem(KEY)); if (old && old.l && old.p === p.id) S = { p: p.id, l: old.l, g: old.g || {}, t: +old.t || 0, done: !!old.done }; } catch (e) {}
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  var order = words.map(function (_, n) { return n; });                  // all the Across, then all the Down
  function clock(t) { var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (s < 10 ? "0" : "") + s; }
  setInterval(function () {
    if (!running || S.done || document.hidden) return;
    S.t++; $("clock").textContent = clock(S.t);
    if (S.t % 5 === 0) keep();
  }, 1000);
  addEventListener("pagehide", function () { if (S.t) keep(); });
  function begin() { if (!running) { running = true; up(); } }
  function up(now) {                                                     // on a phone: every square and the keys in sight, and as much above them as fits
    if (!matchMedia("(max-width:1000px)").matches) return;
    var b = board.getBoundingClientRect(), y = Math.max(0, Math.min(b.bottom + scrollY - innerHeight + $("pad").offsetHeight + 4, b.top + scrollY - 4));
    if (Math.abs(y - scrollY) > 4) scrollTo({ top: y, behavior: now || matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  }

  // --- where we are ---
  function firstEmpty(w) { for (var i = 0; i < w.at.length; i++) if (!S.l[w.at[i]]) return i; return 0; }
  function full(w) { return w.at.every(function (k) { return S.l[k]; }); }
  function draw() {
    var w = words[on];
    Object.keys(sq).forEach(function (k) {
      var s = sq[k], c = "sq";
      if (w.at.indexOf(k) >= 0) c += k === w.at[cur] ? " cur" : " on";
      if (every ? S.l[k] !== s.right : S.g[k]) c += " given";
      if (s.bad && !every) c += " bad";
      if (s.el.className !== c) s.el.className = c;
      var l = every ? s.right : S.l[k] || "";
      if (s.b.textContent !== l) s.b.textContent = l;
    });
    words.forEach(function (x, n) { x.row.classList.toggle("now", n === on); x.row.classList.toggle("full", full(x)); });
    var name = w.n + (w.dir === "A" ? " Across" : " Down");
    $("num").textContent = name; $("clue").textContent = w.clue + " (" + w.word.length + ")";
    $("clock").textContent = clock(S.t);
    $("aloud").textContent = name + ", " + w.word.length + " letters. " + w.clue + ". " + w.at.map(function (k) { return S.l[k] || "blank"; }).join(" ") + ". Square " + (cur + 1) + ".";
    $("show").hidden = $("check").hidden = S.done;
    $("panel").hidden = !S.done; $("keys").hidden = S.done; $("cluebar").hidden = S.done;
    if (S.done) finish();
  }
  function go(n, i) { on = n; cur = Math.max(0, Math.min(i, words[n].at.length - 1)); draw(); }
  function next(step) {                                                  // the next word with something still to fill in, or simply the next one
    var n = on;
    for (var i = 0; i < order.length; i++) {
      n = (n + step + order.length) % order.length;
      if (!full(words[n])) return go(n, firstEmpty(words[n]));
    }
    go((on + step + order.length) % order.length, 0);
  }
  function say(t) { if (t) { $("num").textContent = "Check"; $("clue").textContent = $("aloud").textContent = t; } }      // over the clue, which is back with the next press

  // --- filling in ---
  function put(ch, given) {
    if (S.done || every) return;
    begin();
    var w = words[on], k = w.at[cur], had = S.l[k];
    if (!S.g[k]) { S.l[k] = ch; if (given) S.g[k] = 1; }
    sq[k].bad = false;
    keep();
    if (Object.keys(sq).every(function (x) { return S.l[x]; })) {
      if (Object.keys(sq).every(function (x) { return S.l[x] === sq[x].right; })) { S.done = true; keep(); up(); return draw(); }
      if (!had) { draw(); return say("Every square is filled, but something isn’t right. Try Check."); }
    }
    var i = cur + 1;
    if (!had) { while (i < w.at.length && S.l[w.at[i]]) i++; if (i >= w.at.length && full(w)) return next(1); }
    if (i < w.at.length) cur = i;
    draw();
  }
  function rub() {
    if (S.done || every) return;
    begin();
    var w = words[on], k = w.at[cur];
    if ((!S.l[k] || S.g[k]) && cur > 0) k = w.at[--cur];
    if (!S.g[k]) delete S.l[k];
    sq[k].bad = false; keep(); draw();
  }
  function check() {
    if (every) return;
    var wrong = 0, any = 0;
    Object.keys(sq).forEach(function (k) { var l = S.l[k]; if (l) any++; sq[k].bad = !!l && l !== sq[k].right; if (sq[k].bad) wrong++; });
    draw();
    say(!any ? "Nothing to check yet." : !wrong ? "No wrong letters so far." : wrong === 1 ? "1 letter is wrong." : wrong + " letters are wrong.");
  }
  function show() { if (!S.done) put(sq[words[on].at[cur]].right, true); }
  function move(dx, dy) {                                                // an arrow key: along the word, or across it to the other word there
    var w = words[on], along = w.dir === "A" ? dx : dy, k = w.at[cur], s = sq[k];
    if (!along) { var o = s[w.dir === "A" ? "D" : "A"]; if (o !== undefined) return go(o, words[o].at.indexOf(k)); return hop(dx, dy); }
    if (w.at[cur + along]) { cur += along; return draw(); }
    hop(dx, dy);
  }
  function hop(dx, dy) {                                                 // over the gaps to the next square that way
    var xy = words[on].at[cur].split(",").map(Number);
    for (var i = 1; i < 15; i++) {
      var k = (xy[0] + dx * i) + "," + (xy[1] + dy * i), s = sq[k];
      if (s) { var n = s[dx ? "A" : "D"]; if (n === undefined) n = s[dx ? "D" : "A"]; return go(n, words[n].at.indexOf(k)); }
    }
  }
  function finish() {
    var help = Object.keys(S.g).length;
    $("time").textContent = clock(S.t);
    $("how").textContent = help ? help + (help === 1 ? " letter" : " letters") + " shown" : "No letters shown";
  }

  // --- fingers, mouse and keys ---
  board.addEventListener("click", function (e) {
    var el = e.target.closest(".sq"); if (!el) return;
    var k = el.dataset.k, s = sq[k], w = words[on], other = s[w.dir === "A" ? "D" : "A"], first = !running;
    begin();
    if (w.at[cur] === k && other !== undefined && !first) return go(other, words[other].at.indexOf(k));
    if (w.at.indexOf(k) >= 0) return go(on, w.at.indexOf(k));
    var n = s[w.dir] !== undefined ? s[w.dir] : other;
    go(n, words[n].at.indexOf(k));
  });
  $("pad").addEventListener("mousedown", function (e) { if (e.target.closest("button")) e.preventDefault(); });
  $("keys").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var k = b.dataset.key;
    if (k === "check") check(); else if (k === "rub") rub(); else put(k);
  });
  $("prev").onclick = function () { begin(); next(-1); };
  $("next").onclick = function () { begin(); next(1); };
  $("check").onclick = check;
  $("show").onclick = show;
  if ($("every")) $("every").onclick = function () { every = !every; running = false; this.textContent = every ? "Hide" : "Show all"; draw(); };
  document.querySelectorAll(".print").forEach(function (b) { if (!window.print) b.hidden = true; b.onclick = function () { window.print(); }; });
  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey || S.done || e.target.closest && e.target.closest("input,textarea,#menu")) return;
    var button = e.target.closest && e.target.closest("a,button"), k = e.key;
    if (/^[a-z]$/i.test(k)) put(k.toUpperCase());
    else if (k === "Backspace" || k === "Delete") rub();
    else if (/^Arrow/.test(k)) move(k === "ArrowLeft" ? -1 : k === "ArrowRight" ? 1 : 0, k === "ArrowUp" ? -1 : k === "ArrowDown" ? 1 : 0);
    else if (k === " " && !button) { var w = words[on], o = sq[w.at[cur]][w.dir === "A" ? "D" : "A"]; if (o !== undefined) go(o, words[o].at.indexOf(w.at[cur])); }
    else if (k === "Enter" && !button) next(e.shiftKey ? -1 : 1);
    else return;
    begin(); e.preventDefault();
  });
  $("share").onclick = function () {
    var help = Object.keys(S.g).length, b = this;
    var text = "The Grid No. " + p.no + ", the racing crossword: finished in " + clock(S.t) + (help ? ", " + help + (help === 1 ? " letter" : " letters") + " shown" : ", no letters shown"), url = p.url;
    if (navigator.share && matchMedia("(pointer:coarse)").matches) return navigator.share({ text: text, url: url }).catch(function () {});
    var did = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Share"; }, 2000); };
    if (navigator.clipboard) navigator.clipboard.writeText(text + "\n" + url).then(did, function () { window.prompt("Copy this:", text + " " + url); });
    else window.prompt("Copy this:", text + " " + url);
  };
  var sure = 0, name = { over: "Clear the puzzle", again: "Restart" };
  function calm() { clearTimeout(sure); sure = 0; $("over").textContent = name.over; $("again").textContent = name.again; }
  $("over").onclick = $("again").onclick = function () {                 // start again: a second press within a few seconds means it
    if (!sure) {
      sure = setTimeout(function () { calm(); draw(); }, 4000);
      this.textContent = this.id === "over" ? "Press again to clear it" : "Sure?";
      return say("Press it again to clear every letter and start the clock over.");
    }
    calm();
    S = { p: p.id, l: {}, g: {}, t: 0, done: false }; running = false;
    Object.keys(sq).forEach(function (k) { sq[k].bad = false; });
    try { localStorage.removeItem(KEY); } catch (e) {}
    go(0, 0); up();
  };
  var start = 0;                                                         // back where something is still missing
  while (start < words.length - 1 && full(words[start])) start++;
  go(start, firstEmpty(words[start]));
  if (scrollY < 5) up(true);
  document.documentElement.dataset.grid = "ready";
})();
