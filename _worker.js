const BACK = {
  new: "new_players",
  yesterday: "back_from_yesterday",
  "this-week": "back_within_a_week",
  longer: "back_after_longer"
};
const BUTTON = {
  share: "shared",
  copy: "copied",
  otd: "on_this_day",
  picture: "pictured",
  follow: "followed",
  xpost: "posted_x",
  xfollow: "followed_x",
  fbpost: "shared_facebook",
  fbfollow: "followed_facebook",
  card: "scanned_card",
  open: "opened",
  go: "pressed_go"
};
const FROM = { instagram: 1, facebook: 1, app: 1, browser: 1, robot: 1 };
const FROM_PREFIX = { open: "opened", go: "go" };
const FROM_COLUMNS = Object.values(FROM_PREFIX).flatMap((p) => Object.keys(FROM).map((k) => `${p}_${k}`));
const SCHEMA = `CREATE TABLE IF NOT EXISTS daily (
  date TEXT PRIMARY KEY,
  players INTEGER NOT NULL DEFAULT 0,
  returning_players INTEGER NOT NULL DEFAULT 0,
  new_players INTEGER NOT NULL DEFAULT 0,
  back_from_yesterday INTEGER NOT NULL DEFAULT 0,
  back_within_a_week INTEGER NOT NULL DEFAULT 0,
  back_after_longer INTEGER NOT NULL DEFAULT 0,
  shared INTEGER NOT NULL DEFAULT 0,
  copied INTEGER NOT NULL DEFAULT 0,
  on_this_day INTEGER NOT NULL DEFAULT 0,
  pictured INTEGER NOT NULL DEFAULT 0,
  followed INTEGER NOT NULL DEFAULT 0,
  posted_x INTEGER NOT NULL DEFAULT 0,
  followed_x INTEGER NOT NULL DEFAULT 0,
  scanned_card INTEGER NOT NULL DEFAULT 0,
  shared_facebook INTEGER NOT NULL DEFAULT 0,
  followed_facebook INTEGER NOT NULL DEFAULT 0,
  opened INTEGER NOT NULL DEFAULT 0,
  pressed_go INTEGER NOT NULL DEFAULT 0,
  ${FROM_COLUMNS.map((c) => `${c} INTEGER NOT NULL DEFAULT 0`).join(",\n  ")}
)`;
const ADDED = [
  "shared",
  "copied",
  "on_this_day",
  "pictured",
  "followed",
  "posted_x",
  "followed_x",
  "scanned_card",
  "shared_facebook",
  "followed_facebook",
  "opened",
  "pressed_go",
  ...FROM_COLUMNS
];
async function run(env, statement) {
  try {
    await statement.run();
  } catch (e) {
    const why = String(e);
    if (/no such table/i.test(why)) await env.DB.prepare(SCHEMA).run();
    else if (/no such column|has no column/i.test(why)) {
      for (const c of ADDED) {
        await env.DB.prepare(`ALTER TABLE daily ADD COLUMN ${c} INTEGER NOT NULL DEFAULT 0`).run().catch(() => {
        });
      }
    } else throw e;
    await statement.run();
  }
}
const SCORES_SCHEMA = `CREATE TABLE IF NOT EXISTS question_scores (
  date TEXT NOT NULL,
  question INTEGER NOT NULL,
  answers INTEGER NOT NULL DEFAULT 0,
  points INTEGER NOT NULL DEFAULT 0,
  perfect INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (date, question)
)`;
const BANDS_SCHEMA = `CREATE TABLE IF NOT EXISTS score_bands (
  date TEXT NOT NULL,
  band INTEGER NOT NULL,
  players INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (date, band)
)`;
const BAND = 50;
const BANDS = 20;
async function todayStats(request, env, url) {
  const today = gameDate();
  const yesterday = new Date(Date.parse(today) - 864e5).toISOString().slice(0, 10);
  const date = url.searchParams.get("date") === yesterday ? yesterday : today;
  const key = new Request(`${url.origin}/api/today?date=${date}`);
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const hit = cache && await cache.match(key).catch(() => null);
  if (hit) return hit;
  const rows = async (sql) => {
    try {
      return (await env.DB.prepare(sql).bind(date).all()).results ?? [];
    } catch {
      return [];
    }
  };
  const daily = await rows("SELECT players FROM daily WHERE date = ?1");
  const qs = await rows("SELECT question, answers, points, perfect FROM question_scores WHERE date = ?1");
  const bandRows = await rows("SELECT band, players FROM score_bands WHERE date = ?1");
  const byQ = new Map(qs.map((r) => [r.question, r]));
  const day = byQ.get(0);
  const bands = Array(BANDS).fill(0);
  for (const r of bandRows) if (r.band >= 0 && r.band < BANDS) bands[r.band] = r.players;
  const body = {
    date,
    players: daily[0]?.players ?? 0,
    finished: day?.answers ?? 0,
    average: day?.answers ? Math.round(day.points / day.answers) : null,
    perfect: day?.perfect ?? 0,
    questions: [1, 2, 3, 4, 5].map((q) => {
      const r = byQ.get(q);
      return r?.answers ? { answers: r.answers, average: Math.round(r.points / r.answers), perfectShare: Math.round(100 * r.perfect / r.answers) } : { answers: 0, average: null, perfectShare: null };
    }),
    bands
  };
  const res = new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60" }
  });
  if (cache) await cache.put(key, res.clone()).catch(() => {
  });
  return res;
}
async function allTimeStats(request, env, url) {
  const key = new Request(`${url.origin}/api/alltime`);
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const hit = cache && await cache.match(key).catch(() => null);
  if (hit) return hit;
  const since = (await heldList(request, env))?.firstDate ?? "0000-00-00";
  const rows = async (sql) => {
    try {
      return (await env.DB.prepare(sql).bind(since).all()).results ?? [];
    } catch {
      return [];
    }
  };
  const qs = await rows(
    `SELECT question, SUM(answers) AS answers, SUM(points) AS points, SUM(perfect) AS perfect,
            COUNT(DISTINCT date) AS days FROM question_scores WHERE date >= ?1 GROUP BY question`
  );
  const bandRows = await rows("SELECT band, SUM(players) AS players FROM score_bands WHERE date >= ?1 GROUP BY band");
  const byQ = new Map(qs.map((r) => [r.question, r]));
  const all = byQ.get(0);
  const bands = Array(BANDS).fill(0);
  for (const r of bandRows) if (r.band >= 0 && r.band < BANDS) bands[r.band] = r.players;
  const body = {
    since,
    days: all?.days ?? 0,
    finished: all?.answers ?? 0,
    average: all?.answers ? Math.round(all.points / all.answers) : null,
    perfect: all?.perfect ?? 0,
    questions: [1, 2, 3, 4, 5].map((q) => {
      const r = byQ.get(q);
      return r?.answers ? { answers: r.answers, average: Math.round(r.points / r.answers), perfectShare: Math.round(100 * r.perfect / r.answers) } : { answers: 0, average: null, perfectShare: null };
    }),
    bands
  };
  const res = new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60" }
  });
  if (cache) await cache.put(key, res.clone()).catch(() => {
  });
  return res;
}
async function scoreNote(request, now = /* @__PURE__ */ new Date()) {
  try {
    const text = await request.text();
    if (text.length > 200) return null;
    const { q, score, date } = JSON.parse(text);
    if (!Number.isInteger(q) || q < 0 || q > 5 || !Number.isInteger(score)) return null;
    const most = q === 0 ? 1e3 : 100;
    if (score < 0 || score > most) return null;
    const today = gameDate(now);
    const yesterday = new Date(Date.parse(today) - 864e5).toISOString().slice(0, 10);
    if (date !== today && date !== yesterday) return null;
    return { q, score, date, perfect: score === most ? 1 : 0 };
  } catch {
    return null;
  }
}
async function noteField(request, field, allowed) {
  try {
    const text = await request.text();
    if (text.length > 200) return null;
    const value = JSON.parse(text)[field];
    return typeof value === "string" && Object.hasOwn(allowed, value) ? value : null;
  } catch {
    return null;
  }
}
async function pressNote(request) {
  try {
    const text = await request.text();
    if (text.length > 200) return null;
    const note = JSON.parse(text);
    if (typeof note.button !== "string" || !Object.hasOwn(BUTTON, note.button)) return null;
    const from = typeof note.from === "string" && Object.hasOwn(FROM, note.from) && Object.hasOwn(FROM_PREFIX, note.button) ? note.from : null;
    return { button: note.button, from };
  } catch {
    return null;
  }
}
function gameDate(now = /* @__PURE__ */ new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23"
    }).formatToParts(now).map((p) => [p.type, p.value])
  );
  const date = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
  const back = Number(parts.hour) < 4 ? 864e5 : 0;
  return new Date(date - back).toISOString().slice(0, 10);
}
const answer = (status) => new Response(null, { status, headers: { "cache-control": "no-store" } });
function dayNumber(firstDate, now = /* @__PURE__ */ new Date()) {
  return Math.round((Date.parse(gameDate(now)) - Date.parse(firstDate)) / 864e5) + 1;
}
const HELD_SCHEMA = `CREATE TABLE IF NOT EXISTS held_days (
  day INTEGER PRIMARY KEY,
  sha TEXT NOT NULL,
  body BLOB NOT NULL
)`;
const MAX_DAY_BYTES = 1e6;
async function sha256(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const isPage = (r) => (r.headers.get("content-type") ?? "").includes("text/html");
async function heldList(request, env) {
  try {
    const r = await env.ASSETS.fetch(new Request(new URL("/days/held.json", request.url)));
    if (!r.ok || isPage(r)) return null;
    const list = await r.json();
    if (typeof list?.firstDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(list.firstDate)) return null;
    return list.days && typeof list.days === "object" ? list : null;
  } catch {
    return null;
  }
}
async function storedDay(env, n, want) {
  if (!want) return null;
  let row;
  try {
    row = await env.DB.prepare("SELECT sha, body FROM held_days WHERE day = ?1").bind(n).first();
  } catch {
    return null;
  }
  if (!row || row.sha !== want) return null;
  const body = new Uint8Array(row.body);
  return await sha256(body) === want ? body : null;
}
async function serveHeld(request, env, n) {
  const list = await heldList(request, env);
  if (!list || n > dayNumber(list.firstDate)) return answer(404);
  const body = await storedDay(env, n, list.days[n]);
  if (!body) return answer(404);
  return new Response(body, { headers: { "content-type": heldType(list), "cache-control": "no-store" } });
}
const heldType = (list) => list?.open === true ? "application/json; charset=utf-8" : "application/octet-stream";
async function holdDay(request, env, n) {
  const list = await heldList(request, env);
  const want = list?.days?.[n];
  if (!want) return answer(404);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_DAY_BYTES) return answer(413);
  const body = await request.arrayBuffer();
  if (!body.byteLength || body.byteLength > MAX_DAY_BYTES) return answer(400);
  if (await sha256(body) !== want) return answer(409);
  try {
    let had = null;
    try {
      had = await env.DB.prepare("SELECT sha FROM held_days WHERE day = ?1").bind(n).first();
    } catch (e) {
      if (!/no such table/i.test(String(e))) throw e;
      await env.DB.prepare(HELD_SCHEMA).run();
    }
    if (had?.sha === want) return answer(204);
    await env.DB.prepare("INSERT OR REPLACE INTO held_days (day, sha, body) VALUES (?1, ?2, ?3)").bind(n, want, body).run();
  } catch {
    return answer(500);
  }
  return answer(201);
}
async function serveHeldToAnalytics(request, env, n) {
  const list = await heldList(request, env);
  const body = list ? await storedDay(env, n, list.days[n]) : null;
  if (!body) return answer(404);
  return new Response(body, { headers: { "content-type": heldType(list), "cache-control": "no-store" } });
}
async function heldStatus(request, env) {
  const list = await heldList(request, env);
  const days = list ? Object.keys(list.days) : [];
  let rows = [];
  try {
    rows = (await env.DB.prepare("SELECT day, sha FROM held_days").all()).results ?? [];
  } catch (e) {
    if (!/no such table/i.test(String(e))) return answer(500);
  }
  const stored = rows.filter((r) => list?.days?.[r.day] === r.sha).length;
  const today = list ? dayNumber(list.firstDate) : null;
  return new Response(JSON.stringify({ today, held: days.length, stored }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
const COUNTS_KEY_SHA256 = "cbbca4b043666333ab300bec8a06b9564ee35e97905138a2ab4dcf829eabec7f";
async function countsNote(request, longest = 200) {
  try {
    const text = await request.text();
    if (text.length > longest) return null;
    const note = JSON.parse(text);
    const key = note?.key;
    if (typeof key !== "string" || !/^[0-9a-f]{64}$/.test(key)) return null;
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    let differ = 0;
    for (let i = 0; i < hex.length; i++) differ |= hex.charCodeAt(i) ^ COUNTS_KEY_SHA256.charCodeAt(i);
    return differ === 0 ? note : null;
  } catch {
    return null;
  }
}
async function holdsCountsKey(request) {
  return await countsNote(request) !== null;
}
const POSTED_SCHEMA = `CREATE TABLE IF NOT EXISTS posted (id TEXT PRIMARY KEY, at TEXT NOT NULL)`;
const POSTED_ID = /^[A-Za-z0-9:|._' &,!?()-]{1,200}$/;
async function postedList(env) {
  let rows = [];
  try {
    rows = (await env.DB.prepare("SELECT id, at FROM posted").all()).results ?? [];
  } catch (e) {
    if (!/no such table/i.test(String(e))) throw e;
  }
  return new Response(JSON.stringify({ posted: Object.fromEntries(rows.map((r) => [r.id, r.at])) }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
async function setPosted(env, note) {
  if ("id" in note) {
    if (typeof note.id !== "string" || !POSTED_ID.test(note.id) || typeof note.posted !== "boolean") return answer(400);
    const at = typeof note.at === "string" && /^\d{4}-\d{2}-\d{2}$/.test(note.at) ? note.at : gameDate();
    const write = note.posted ? env.DB.prepare("INSERT OR REPLACE INTO posted (id, at) VALUES (?1, ?2)").bind(note.id, at) : env.DB.prepare("DELETE FROM posted WHERE id = ?1").bind(note.id);
    try {
      await write.run();
    } catch (e) {
      if (!/no such table/i.test(String(e))) throw e;
      await env.DB.prepare(POSTED_SCHEMA).run();
      await write.run();
    }
  }
  return postedList(env);
}
const COUNT_TABLES = ["daily", "question_scores", "score_bands", "name_days"];
async function clearCounts(env, note) {
  const before = note.before;
  if (typeof before !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(before) || Number.isNaN(Date.parse(before))) {
    return answer(400);
  }
  const found = {};
  const removed = {};
  for (const table of COUNT_TABLES) {
    try {
      found[table] = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE date < ?1`).bind(before).first()).n;
      if (note.clear === true) {
        removed[table] = (await env.DB.prepare(`DELETE FROM ${table} WHERE date < ?1`).bind(before).run()).meta?.changes ?? 0;
      }
    } catch (e) {
      if (!/no such table/i.test(String(e))) throw e;
      found[table] = 0;
    }
  }
  const left = {};
  for (const table of COUNT_TABLES) {
    try {
      left[table] = (await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first()).n;
    } catch (e) {
      if (!/no such table/i.test(String(e))) throw e;
      left[table] = 0;
    }
  }
  return new Response(JSON.stringify({ before, cleared: note.clear === true, found, removed, left }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
async function readCounts(env) {
  let rows = [];
  try {
    rows = (await env.DB.prepare("SELECT * FROM daily ORDER BY date").all()).results ?? [];
  } catch (e) {
    if (!/no such table/i.test(String(e))) throw e;
  }
  let scores = [];
  try {
    scores = (await env.DB.prepare("SELECT * FROM question_scores ORDER BY date, question").all()).results ?? [];
  } catch (e) {
    if (!/no such table/i.test(String(e))) throw e;
  }
  let bands = [];
  try {
    bands = (await env.DB.prepare("SELECT date, band, players FROM score_bands ORDER BY date, band").all()).results ?? [];
  } catch (e) {
    if (!/no such table/i.test(String(e))) throw e;
  }
  let names = [];
  try {
    names = (await env.DB.prepare("SELECT * FROM name_days ORDER BY date").all()).results ?? [];
  } catch (e) {
    if (!/no such table/i.test(String(e))) throw e;
  }
  return new Response(JSON.stringify({ today: gameDate(), rows, scores, bands, names }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
const SCORE_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SCORE_WEIGHTS = [1, 1, 2, 3, 3];
const CARD_ORIGIN = "https://gwctrivia.com";
const CARD_DESIGN = 5;
function scoreFlagName(s) {
  if (s >= 100) return "checkered";
  if (s >= 80) return "green";
  if (s >= 60) return "white";
  if (s >= 40) return "yellow";
  if (s >= 20) return "black";
  return "red";
}
const SHORT_DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const SHORT_EPOCH = Date.UTC(2020, 0, 1);
function shortScore(url, code) {
  let n = 0;
  for (const c of code) n = n * 62 + SHORT_DIGITS.indexOf(c);
  const scores = [];
  for (let i = 0; i < 5; i++) {
    scores.unshift(n % 101);
    n = Math.floor(n / 101);
  }
  const date = new Date(SHORT_EPOCH + n * 864e5).toISOString().slice(0, 10);
  const param = `${date}-${scores.join("-")}`;
  const ok = n >= 1 && n < 2e4 && readScoreParam(param);
  const to = ok ? `${url.origin}/?s=${param}` : `${url.origin}/`;
  return new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "public, max-age=86400" } });
}
function readScoreParam(param) {
  const m = /^(\d{4})-(\d{2})-(\d{2})((?:-\d{1,3}){5})$/.exec(param || "");
  if (!m) return null;
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const scores = m[4].slice(1).split("-").map(Number);
  if (scores.some((s) => s > 100)) return null;
  const total = scores.reduce((t, s, i) => t + s * SCORE_WEIGHTS[i], 0);
  return { param, month, day, scores, total };
}
function scoreLinkTitle(p) {
  return `${SCORE_MONTHS[p.month - 1]} ${p.day} · Final score: ${p.total.toLocaleString("en-US")}`;
}
function scoreCardAlt(p) {
  const times = ["", "", ", counts twice", ", counts three times"];
  const qs = p.scores.map((s, i) => `question ${i + 1}, ${s}, ${scoreFlagName(s)} flag${times[SCORE_WEIGHTS[i]]}`);
  return `${SCORE_MONTHS[p.month - 1]} ${p.day}, final score ${p.total.toLocaleString("en-US")} of 1,000: ${qs.join("; ")}.`;
}
async function scorePage(request, env, url) {
  const page = await env.ASSETS.fetch(request);
  const p = readScoreParam(url.searchParams.get("s"));
  if (!p || !page.ok || !(page.headers.get("content-type") || "").includes("text/html")) return page;
  const title = scoreLinkTitle(p);
  const to = (value) => ({
    element(e) {
      e.setAttribute("data-plain", e.getAttribute("content") || "");
      e.setAttribute("content", value);
    }
  });
  const out = new HTMLRewriter().on("title", { element: (e) => void e.setInnerContent(title) }).on('meta[property="og:title"]', to(title)).on('meta[property="og:description"]', to("Five NASCAR questions a day. How close can you get?")).on('meta[property="og:url"]', to(url.href)).on('meta[property="og:image"]', to(`${CARD_ORIGIN}/card/${p.param}.png?v=${CARD_DESIGN}`)).on('meta[property="og:image:width"]', to("1200")).on('meta[property="og:image:height"]', to("630")).on('meta[property="og:image:alt"]', to(scoreCardAlt(p))).on('meta[name="twitter:card"]', to("summary_large_image")).transform(page);
  const res = new Response(out.body, out);
  res.headers.delete("etag");
  return res;
}
let cardPieces = null;
async function inflate(b64) {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function loadCardPieces(env, origin) {
  cardPieces ??= (async () => {
    const r = await env.ASSETS.fetch(new Request(`${origin}/card-pieces.json`));
    if (!r.ok) throw new Error(`card-pieces.json: ${r.status}`);
    const j = await r.json();
    const piece = async (p) => ({ ...p, rgba: await inflate(p.data) });
    const each = async (o) => Object.fromEntries(await Promise.all(Object.entries(o).map(async ([k, p]) => [k, await piece(p)])));
    return {
      size: j.size,
      panels: j.panels,
      background: await piece(j.background),
      flags: await each(j.flags),
      date: { ...j.date, glyphs: await each(j.date.glyphs) },
      total: { ...j.total, glyphs: await each(j.total.glyphs) },
      outOf: await piece(j.outOf),
      score: { ...j.score, glyphs: await each(j.score.glyphs) }
    };
  })().catch((e) => {
    cardPieces = null;
    throw e;
  });
  return cardPieces;
}
function blit(img, W, H, p, x, y) {
  x = Math.round(x);
  y = Math.round(y);
  for (let j = 0; j < p.h; j++) {
    const ty = y + j;
    if (ty < 0 || ty >= H) continue;
    for (let i = 0; i < p.w; i++) {
      const tx = x + i;
      if (tx < 0 || tx >= W) continue;
      const s = (j * p.w + i) * 4;
      const a = p.rgba[s + 3];
      if (!a) continue;
      const d = (ty * W + tx) * 4;
      for (let c = 0; c < 3; c++) img[d + c] = a === 255 ? p.rgba[s + c] : Math.round(img[d + c] + (p.rgba[s + c] - img[d + c]) * a / 255);
    }
  }
}
function textWidth(set, s, spacing = 0) {
  let w = 0;
  for (const ch of s) w += (ch === " " ? set.space : set.glyphs[ch].adv) + spacing;
  return w - spacing;
}
function drawText(img, W, H, set, s, x, y, spacing = 0) {
  let pen = x;
  for (const ch of s) {
    if (ch === " ") {
      pen += set.space + spacing;
      continue;
    }
    const g = set.glyphs[ch];
    blit(img, W, H, g, pen + g.dx, y + g.dy);
    pen += g.adv + spacing;
  }
  return pen - spacing;
}
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function pngChunk(type, data) {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  let crc = 4294967295;
  for (let i = 4; i < 8 + data.length; i++) crc = CRC_TABLE[(crc ^ out[i]) & 255] ^ crc >>> 8;
  view.setUint32(8 + data.length, (crc ^ 4294967295) >>> 0);
  return out;
}
async function encodePng(img, W, H) {
  const stride = 1 + W * 3;
  const raw = new Uint8Array(H * stride);
  for (let y = 0; y < H; y++) {
    raw[y * stride] = 1;
    for (let x = 0; x < W; x++) {
      const s = (y * W + x) * 4;
      const d = y * stride + 1 + x * 3;
      for (let c = 0; c < 3; c++) raw[d + c] = img[s + c] - (x ? img[s - 4 + c] : 0) & 255;
    }
  }
  const idat = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, W);
  v.setUint32(4, H);
  ihdr.set([8, 2, 0, 0, 0], 8);
  const parts = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), pngChunk("IHDR", ihdr), pngChunk("IDAT", idat), pngChunk("IEND", new Uint8Array(0))];
  const png = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    png.set(part, at);
    at += part.length;
  }
  return png;
}
async function cardImage(env, origin, p) {
  const k = await loadCardPieces(env, origin);
  const { w: W, h: H } = k.size;
  const img = k.background.rgba.slice();
  drawText(img, W, H, k.date, `${SCORE_MONTHS[p.month - 1].toUpperCase()} ${p.day}`, 296, 118, k.date.spacing);
  const end = drawText(img, W, H, k.total, p.total.toLocaleString("en-US"), 292, 228);
  blit(img, W, H, k.outOf, end + 10 + k.outOf.dx, 228 + k.outOf.dy);
  const P = k.panels;
  p.scores.forEach((s, i) => {
    const x = P.x + i * (P.w + P.gap);
    blit(img, W, H, k.flags[scoreFlagName(s)], x + (P.w - 130) / 2 + 8, P.y + 52);
    const text = String(s);
    drawText(img, W, H, k.score, text, x + P.w / 2 - textWidth(k.score, text) / 2, P.y + 236);
  });
  return encodePng(img, W, H);
}
async function cardResponse(request, env, url, param, read = readScoreParam, draw = cardImage) {
  if (!["GET", "HEAD"].includes(request.method)) return answer(405);
  const p = read(param);
  if (!p) return new Response("Not found", { status: 404 });
  const cache = caches.default;
  const kept = await cache.match(request);
  if (kept) return kept;
  try {
    const res = new Response(await draw(env, url.origin, p), {
      headers: { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable" }
    });
    if (request.method === "GET") await cache.put(request, res.clone());
    return res;
  } catch {
    return env.ASSETS.fetch(new Request(`${url.origin}/logo.jpg`));
  }
}
const NAME_GAME = "Name Rail";
const NAME_CARD_DESIGN = 4;
const NAME_NUMBERS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const NAME_MARKS = ["no", "place", "right", "empty"];
function readNameCode(code) {
  if (!/^[0-9A-Za-z]{4,40}$/.test(code || "")) return null;
  let n = 0n;
  for (const c of code) n = n * 62n + BigInt(SHORT_DIGITS.indexOf(c));
  const pop = (base) => {
    const v = Number(n % BigInt(base));
    n /= BigInt(base);
    return v;
  };
  const rows = pop(6);
  const size = pop(16);
  const free = pop(16);
  const took = pop(6);
  const days = pop(32768);
  if (size < 2 || size > 14 || free > size || days < 2525 || took && rows !== took - 1) return null;
  const marks = Array.from({ length: rows }, () => Array(size).fill("no"));
  for (let r = rows - 1; r >= 0; r--) for (let i = size - 1; i >= 0; i--) marks[r][i] = NAME_MARKS[pop(4)];
  if (n > 0n) return null;
  if (took) marks.push(Array(size).fill("right"));
  const date = new Date(SHORT_EPOCH + days * 864e5);
  return { code, month: date.getUTCMonth() + 1, day: date.getUTCDate(), took, free, size, marks };
}
const nameFree = (p) => p.free ? ` with ${NAME_NUMBERS[p.free] ?? p.free} free letter${p.free === 1 ? "" : "s"}` : "";
const nameTitle = (p) => `${SCORE_MONTHS[p.month - 1]} ${p.day} · ${NAME_GAME}: ${p.took ? `got it in ${p.took}${nameFree(p)}` : "it got away"}`;
const nameAlt = (p) => `${SCORE_MONTHS[p.month - 1]} ${p.day}, ${NAME_GAME}, a driver's last name of ${p.size} letters: ${p.took ? `found in ${p.took} of 5 guesses${nameFree(p)}` : "not found"}.`;
const NAME_LINE = "Name the driver in five guesses. A new name every morning at 4 a.m. Eastern.";
const NAME_PATHS = ["/name-rail", "/name-rail/", "/namerail", "/namerail/"];
const NAME_WORDS = `
        <h1>Name Rail: guess the NASCAR driver's last name</h1>
        <p>
          Name Rail is a free daily game from Green White Checkered. Every day has a new NASCAR driver's last name, from the first
          years of the sport to today, and you get five guesses to find it.
        </p>
        <p>
          Each guess colors its letters: blue is the right letter in the right spot, white is in the name but another spot. Each miss
          earns a hint, blurred until you tap it: the years he raced, his wins, his team, then his number. Stuck? Add a free letter. Then send your result to a friend. A
          new name comes out every morning at 4 a.m. Eastern.
        </p>
        <p><a href="/">Play today's five NASCAR trivia questions too.</a></p>
        <p>
          The names and hints come from Wikipedia. Not affiliated with or endorsed by NASCAR, its drivers, teams, or sponsors.
        </p>
      `;
async function nameRailPage(env, url) {
  const page = await env.ASSETS.fetch(new Request(`${url.origin}/`));
  if (!pageInPlace(page)) return page;
  const title = `${NAME_GAME}: guess the NASCAR driver's last name`;
  const to = (value) => ({
    element(e) {
      e.setAttribute("data-plain", e.getAttribute("content") || "");
      e.setAttribute("content", value);
    }
  });
  const out = new HTMLRewriter().on("title", { element: (e) => void e.setInnerContent(`${title} | Green White Checkered`) }).on('meta[name="description"]', to("Name Rail is a free daily NASCAR game: guess the driver's last name in five tries, with a hint after every miss if you want it. A new name every day at 4 a.m. Eastern.")).on('link[rel="canonical"]', { element: (e) => void e.setAttribute("href", `${CARD_ORIGIN}/name-rail`) }).on('meta[property="og:title"]', to(title)).on('meta[property="og:description"]', to(NAME_LINE)).on('meta[property="og:url"]', to(`${CARD_ORIGIN}/name-rail`)).on("main.intro", { element: (e) => void e.setInnerContent(NAME_WORDS, { html: true }) }).transform(page);
  const res = new Response(out.body, out);
  res.headers.delete("etag");
  return res;
}
async function namePage(request, env, url) {
  const page = await env.ASSETS.fetch(request);
  const p = readNameCode(url.searchParams.get("n"));
  if (!p || !pageInPlace(page)) return page;
  const title = nameTitle(p);
  const to = (value) => ({
    element(e) {
      e.setAttribute("data-plain", e.getAttribute("content") || "");
      e.setAttribute("content", value);
    }
  });
  const out = new HTMLRewriter().on("title", { element: (e) => void e.setInnerContent(title) }).on('meta[property="og:title"]', to(title)).on('meta[property="og:description"]', to(NAME_LINE)).on('meta[property="og:url"]', to(`${CARD_ORIGIN}/?n=${p.code}`)).on('meta[property="og:image"]', to(`${CARD_ORIGIN}/card/n-${p.code}.png?v=${NAME_CARD_DESIGN}`)).on('meta[property="og:image:width"]', to("1200")).on('meta[property="og:image:height"]', to("630")).on('meta[property="og:image:alt"]', to(nameAlt(p))).on('meta[name="twitter:card"]', to("summary_large_image")).transform(page);
  const res = new Response(out.body, out);
  res.headers.delete("etag");
  return res;
}
let namePieces = null;
function loadNamePieces(env, origin) {
  namePieces ??= (async () => {
    const r = await env.ASSETS.fetch(new Request(`${origin}/name-pieces.json`));
    if (!r.ok || pageInPlace(r)) throw new Error(`name-pieces.json: ${r.status}`);
    const j = await r.json();
    const piece = async (p) => ({ ...p, rgba: await inflate(p.data) });
    const k = await loadCardPieces(env, origin);
    const tint = (c) => ({
      ...k.date,
      glyphs: Object.fromEntries(
        Object.entries(k.date.glyphs).map(([ch, g]) => {
          const rgba = g.rgba.slice();
          for (let i = 0; i < rgba.length; i += 4) rgba.set(c, i);
          return [ch, { ...g, rgba }];
        })
      )
    });
    return { k, logo: await piece(j.logo), dnf: await piece(j.dnf), white: tint([244, 241, 234]), gray: tint([159, 176, 191]) };
  })().catch((e) => {
    namePieces = null;
    throw e;
  });
  return namePieces;
}
function roundBox(img, W, x, y, w, h, r, color) {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const dx = Math.max(r - i - 0.5, i + 0.5 - (w - r), 0);
      const dy = Math.max(r - j - 0.5, j + 0.5 - (h - r), 0);
      const a = dx && dy ? Math.min(1, Math.max(0, r - Math.hypot(dx, dy) + 0.5)) : 1;
      if (!a) continue;
      const c = typeof color === "function" ? color(i, j) : color;
      const d = ((y + j) * W + x + i) * 4;
      for (let n = 0; n < 3; n++) img[d + n] = Math.round(img[d + n] + (c[n] - img[d + n]) * a);
    }
  }
}
const NAME_INK = [7, 26, 44];
const NAME_COLORS = { right: [37, 99, 169], place: [244, 241, 234], no: [56, 80, 104], empty: [9, 30, 50] };
async function nameImage(env, origin, p) {
  const { k, logo, dnf, white, gray } = await loadNamePieces(env, origin);
  const { w: W, h: H } = k.size;
  const img = k.background.rgba.slice();
  roundBox(img, W, 40, 50, 220, 220, 0, NAME_INK);
  roundBox(img, W, 0, 280, W, H - 280, 0, NAME_INK);
  blit(img, W, H, logo, 46, 56);
  const s = k.date.spacing;
  const dot = drawText(img, W, H, k.date, `${SCORE_MONTHS[p.month - 1].toUpperCase()} ${p.day}`, 296, 118, s) + 17;
  roundBox(img, W, Math.round(dot), 104, 7, 7, 3.5, [224, 173, 53]);
  drawText(img, W, H, k.date, NAME_GAME.toUpperCase(), Math.round(dot) + 24, 118, s);
  const y = p.free && p.took ? 224 : 232;
  let end = 296 + dnf.adv;
  if (p.took) end = drawText(img, W, H, k.total, String(p.took), 292, y);
  else blit(img, W, H, dnf, 296, y + dnf.dy);
  drawText(img, W, H, gray, p.took ? "OF 5 GUESSES" : "IT GOT AWAY", end + 16, y, p.took ? s : 2);
  if (p.free && p.took) drawText(img, W, H, white, nameFree(p).trim().toUpperCase(), 296, 269, s);
  roundBox(img, W, 32, 290, 1136, 300, 24, [53, 82, 109]);
  roundBox(img, W, 35, 293, 1130, 294, 21, [13, 42, 69]);
  const rows = p.marks.length ? p.marks : [Array(p.size).fill("no")];
  const gap = 8;
  const S = p.size > 12 ? 40 : 48;
  const top = Math.round(440 - (rows.length * S + (rows.length - 1) * gap) / 2);
  rows.forEach(
    (row, r) => row.forEach((m, i) => {
      const c = S / 8;
      const color = m !== "right" ? NAME_COLORS[m] : (px, py) => py < S - 2 * c ? NAME_COLORS.right : (Math.floor(px / c) + Math.floor((py - (S - 2 * c)) / c)) % 2 ? NAME_INK : [244, 241, 234];
      roundBox(img, W, 72 + i * (S + gap), top + r * (S + gap), S, S, 7, color);
    })
  );
  const mid = (72 + p.size * (S + gap) + 1140) / 2;
  const line = (set, text, at) => drawText(img, W, H, set, text, mid - textWidth(set, text, s) / 2, at, s);
  line(white, "NAME THE DRIVER", 404);
  line(gray, `${p.size} LETTERS`, 456);
  line(gray, "5 GUESSES", 500);
  return encodePng(img, W, H);
}
const NAME_SCHEMA = `CREATE TABLE IF NOT EXISTS name_days (
  date TEXT PRIMARY KEY,
  opened INTEGER NOT NULL DEFAULT 0,
  players INTEGER NOT NULL DEFAULT 0,
  returning_players INTEGER NOT NULL DEFAULT 0,
  finished INTEGER NOT NULL DEFAULT 0,
  got1 INTEGER NOT NULL DEFAULT 0,
  got2 INTEGER NOT NULL DEFAULT 0,
  got3 INTEGER NOT NULL DEFAULT 0,
  got4 INTEGER NOT NULL DEFAULT 0,
  got5 INTEGER NOT NULL DEFAULT 0,
  missed INTEGER NOT NULL DEFAULT 0,
  helped INTEGER NOT NULL DEFAULT 0,
  free_letters INTEGER NOT NULL DEFAULT 0,
  shared INTEGER NOT NULL DEFAULT 0,
  back_from_yesterday INTEGER NOT NULL DEFAULT 0,
  back_within_a_week INTEGER NOT NULL DEFAULT 0,
  back_after_longer INTEGER NOT NULL DEFAULT 0,
  shared_text INTEGER NOT NULL DEFAULT 0,
  shared_copy INTEGER NOT NULL DEFAULT 0,
  shared_facebook INTEGER NOT NULL DEFAULT 0,
  shared_instagram INTEGER NOT NULL DEFAULT 0,
  shared_x INTEGER NOT NULL DEFAULT 0,
  played_both INTEGER NOT NULL DEFAULT 0
)`;
const NAME_SHARE = {
  text: "shared_text",
  copy: "shared_copy",
  facebook: "shared_facebook",
  instagram: "shared_instagram",
  x: "shared_x"
};
const NAME_ADDED = ["back_from_yesterday", "back_within_a_week", "back_after_longer", ...Object.values(NAME_SHARE), "played_both"];
async function nameNote(request, now = /* @__PURE__ */ new Date()) {
  try {
    const text = await request.text();
    if (text.length > 200) return null;
    const { step, date, back, took, free, button, first } = JSON.parse(text);
    const today = gameDate(now);
    const yesterday = new Date(Date.parse(today) - 864e5).toISOString().slice(0, 10);
    if (date !== today && date !== yesterday) return null;
    if (step === "open") return { date, add: { opened: 1 } };
    if (step === "both") return { date, add: { played_both: 1 } };
    if (step === "share") {
      if (button === void 0) return { date, add: { shared: 1 } };
      if (typeof button !== "string" || !Object.hasOwn(NAME_SHARE, button) || typeof first !== "boolean") return null;
      return { date, add: { ...first ? { shared: 1 } : {}, [NAME_SHARE[button]]: 1 } };
    }
    if (step === "play") {
      if (typeof back !== "string" || !Object.hasOwn(BACK, back)) return null;
      return { date, add: { players: 1, ...back === "new" ? {} : { returning_players: 1, [BACK[back]]: 1 } } };
    }
    if (step !== "done" || !Number.isInteger(took) || took < 0 || took > 5 || !Number.isInteger(free) || free < 0 || free > 14) return null;
    return { date, add: { finished: 1, [took ? `got${took}` : "missed"]: 1, helped: free ? 1 : 0, free_letters: free } };
  } catch {
    return null;
  }
}
async function countName(request, env) {
  const note = await nameNote(request);
  if (!note) return answer(400);
  const columns = Object.keys(note.add);
  const add = env.DB.prepare(
    `INSERT INTO name_days (date, ${columns.join(", ")}) VALUES (?1, ${columns.map((_, i) => `?${i + 2}`).join(", ")})
     ON CONFLICT(date) DO UPDATE SET ${columns.map((c, i) => `${c} = ${c} + ?${i + 2}`).join(", ")}`
  ).bind(note.date, ...columns.map((c) => note.add[c]));
  try {
    try {
      await add.run();
    } catch (e) {
      const why = String(e);
      if (/no such table/i.test(why)) await env.DB.prepare(NAME_SCHEMA).run();
      else if (/no such column|has no column/i.test(why)) {
        for (const c of NAME_ADDED) {
          await env.DB.prepare(`ALTER TABLE name_days ADD COLUMN ${c} INTEGER NOT NULL DEFAULT 0`).run().catch(() => {
          });
        }
      } else throw e;
      await add.run();
    }
  } catch {
    return answer(500);
  }
  return answer(204);
}
const DIECAST_SITE = "https://gwcdiecast.com";
async function diecastOfTheDay() {
  const get = (path) => fetch(DIECAST_SITE + path, { redirect: "manual", signal: AbortSignal.timeout(9e3) });
  const kind = (r, type) => r.status === 200 && (r.headers.get("content-type") ?? "").startsWith(type);
  const about = await get("/api/diecast-of-the-day");
  const car = kind(about, "application/json") ? await about.json() : null;
  if (!car || !/^DCCE-RR-\d{6}$/.test(car.rr) || typeof car.title !== "string") return answer(404);
  const picture = await get(`/api/car-picture/${car.rr}`);
  if (!kind(picture, "image/webp")) return answer(404);
  const credit = picture.headers.get("x-car-credit");
  return new Response(picture.body, {
    headers: {
      "content-type": "image/webp",
      "cache-control": "private, max-age=300",
      "x-content-type-options": "nosniff",
      "x-robots-tag": "noindex, nofollow",
      "x-car": car.rr,
      "x-car-title": encodeURIComponent(car.title.slice(0, 200)),
      ...credit ? { "x-car-credit": credit } : {}
    }
  });
}
const pageInPlace = (r) => r.ok && (r.headers.get("content-type") || "").includes("text/html");
async function serveAsset(request, env, url) {
  const res = await env.ASSETS.fetch(request);
  if (!pageInPlace(res)) return res;
  const fresh = new URL(url);
  fresh.searchParams.set("fresh", Date.now().toString(36));
  const again = await env.ASSETS.fetch(new Request(fresh, request));
  if (!pageInPlace(again)) return again;
  return new Response("This file is not here yet. It arrives within a minute or two of a new version: try again.", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
  });
}
var stdin_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/assets/")) return serveAsset(request, env, url);
    if (url.pathname === "/") {
      const name = url.searchParams.has("n");
      if (!(name || url.searchParams.has("s")) || !["GET", "HEAD"].includes(request.method)) return env.ASSETS.fetch(request);
      try {
        return await (name ? namePage : scorePage)(request, env, url);
      } catch {
        return env.ASSETS.fetch(request);
      }
    }
    if (NAME_PATHS.includes(url.pathname.toLowerCase())) {
      if (url.pathname !== "/name-rail") return Response.redirect(`${url.origin}/name-rail`, 301);
      if (!["GET", "HEAD"].includes(request.method)) return answer(405);
      return nameRailPage(env, url);
    }
    const short = url.pathname.match(/^\/s\/([0-9A-Za-z]{1,8})$/);
    if (short) return shortScore(url, short[1]);
    const card = url.pathname.match(/^\/card\/([0-9-]+)\.png$/);
    if (card) return cardResponse(request, env, url, card[1]);
    const nameCard = url.pathname.match(/^\/card\/n-([0-9A-Za-z]{4,40})\.png$/);
    if (nameCard) return cardResponse(request, env, url, nameCard[1], readNameCode, nameImage);
    if (url.pathname.startsWith("/analytics/")) return Response.redirect(`${url.origin}/analytics`, 301);
    const heldDayApi = url.pathname.match(/^\/api\/held-day\/(\d{1,4})$/);
    if (heldDayApi) {
      if (request.method !== "POST") return answer(405);
      const origin2 = request.headers.get("origin");
      if (origin2 && origin2 !== "https://gwctrivia.com") return answer(403);
      if (!env.DB) return answer(503);
      if (!await holdsCountsKey(request)) return answer(403);
      try {
        return await serveHeldToAnalytics(request, env, Number(heldDayApi[1]));
      } catch {
        return answer(500);
      }
    }
    const dayApi = url.pathname.match(/^\/api\/day\/(\d{1,4})$/);
    if (dayApi || url.pathname === "/api/held-status") {
      const origin2 = request.headers.get("origin");
      if (origin2 && origin2 !== "https://gwctrivia.com") return answer(403);
      if (!env.DB) return answer(503);
      if (!dayApi) return request.method === "GET" ? heldStatus(request, env) : answer(405);
      if (request.method === "GET") {
        try {
          return await serveHeld(request, env, Number(dayApi[1]));
        } catch {
          return answer(500);
        }
      }
      return request.method === "POST" ? holdDay(request, env, Number(dayApi[1])) : answer(405);
    }
    if (url.pathname === "/api/today" || url.pathname === "/api/alltime") {
      if (request.method !== "GET") return answer(405);
      if (!env.DB) return answer(503);
      try {
        return await (url.pathname === "/api/today" ? todayStats : allTimeStats)(request, env, url);
      } catch {
        return answer(500);
      }
    }
    if (url.pathname === "/api/diecast-of-the-day") {
      if (request.method !== "GET") return answer(405);
      try {
        return await diecastOfTheDay();
      } catch {
        return answer(404);
      }
    }
    if (url.pathname === "/api/posted") {
      if (request.method !== "POST") return answer(405);
      const origin2 = request.headers.get("origin");
      if (origin2 && origin2 !== "https://gwctrivia.com") return answer(403);
      if (!env.DB) return answer(503);
      const note = await countsNote(request, 600);
      if (!note) return answer(403);
      try {
        return await setPosted(env, note);
      } catch {
        return answer(500);
      }
    }
    if (url.pathname === "/api/clear-counts") {
      if (request.method !== "POST") return answer(405);
      const origin2 = request.headers.get("origin");
      if (origin2 && origin2 !== "https://gwctrivia.com") return answer(403);
      if (!env.DB) return answer(503);
      const note = await countsNote(request);
      if (!note) return answer(403);
      try {
        return await clearCounts(env, note);
      } catch {
        return answer(500);
      }
    }
    const counts = url.pathname === "/api/counts";
    if (!counts && !["/api/played", "/api/pressed", "/api/scored", "/api/name"].includes(url.pathname)) return env.ASSETS.fetch(request);
    if (request.method !== "POST") return answer(405);
    const origin = request.headers.get("origin");
    if (origin && origin !== "https://gwctrivia.com") return answer(403);
    if (!env.DB) return answer(503);
    if (counts) {
      if (!await holdsCountsKey(request)) return answer(403);
      try {
        return await readCounts(env);
      } catch {
        return answer(500);
      }
    }
    if (url.pathname === "/api/name") return countName(request, env);
    if (url.pathname === "/api/scored") {
      const n = await scoreNote(request);
      if (!n) return answer(400);
      const add2 = env.DB.prepare(
        `INSERT INTO question_scores (date, question, answers, points, perfect) VALUES (?1, ?2, 1, ?3, ?4)
         ON CONFLICT(date, question) DO UPDATE SET answers = answers + 1, points = points + ?3, perfect = perfect + ?4`
      ).bind(n.date, n.q, n.score, n.perfect);
      try {
        try {
          await add2.run();
        } catch (e) {
          if (!/no such table/i.test(String(e))) throw e;
          await env.DB.prepare(SCORES_SCHEMA).run();
          await add2.run();
        }
      } catch {
        return answer(500);
      }
      if (n.q === 0) {
        const band = env.DB.prepare(
          `INSERT INTO score_bands (date, band, players) VALUES (?1, ?2, 1)
           ON CONFLICT(date, band) DO UPDATE SET players = players + 1`
        ).bind(n.date, Math.min(BANDS - 1, Math.floor(n.score / BAND)));
        try {
          try {
            await band.run();
          } catch (e) {
            if (!/no such table/i.test(String(e))) throw e;
            await env.DB.prepare(BANDS_SCHEMA).run();
            await band.run();
          }
        } catch {
        }
      }
      return answer(204);
    }
    let add;
    if (url.pathname === "/api/played") {
      const back = await noteField(request, "back", BACK);
      if (!back) return answer(400);
      const column = BACK[back];
      add = env.DB.prepare(
        `INSERT INTO daily (date, players, returning_players, ${column}) VALUES (?1, 1, ?2, 1)
         ON CONFLICT(date) DO UPDATE SET players = players + 1,
           returning_players = returning_players + ?2, ${column} = ${column} + 1`
      ).bind(gameDate(), back === "new" ? 0 : 1);
    } else {
      const note = await pressNote(request);
      if (!note) return answer(400);
      const column = BUTTON[note.button];
      const split = note.from ? `${FROM_PREFIX[note.button]}_${note.from}` : null;
      add = env.DB.prepare(
        split ? `INSERT INTO daily (date, ${column}, ${split}) VALUES (?1, 1, 1)
             ON CONFLICT(date) DO UPDATE SET ${column} = ${column} + 1, ${split} = ${split} + 1` : `INSERT INTO daily (date, ${column}) VALUES (?1, 1)
             ON CONFLICT(date) DO UPDATE SET ${column} = ${column} + 1`
      ).bind(gameDate());
    }
    try {
      await run(env, add);
    } catch {
      return answer(500);
    }
    return answer(204);
  }
};
export {
  stdin_default as default
};
