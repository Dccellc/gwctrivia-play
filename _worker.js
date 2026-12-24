/**
 * gwctrivia.com's daily count (Chris, 10 November 2026: "i want to know daily players and returning players").
 *
 * Cloudflare Pages runs this file for /api/* and /analytics/* (_routes.json beside it), and since 27 November 2026 for the
 * page itself, "/", and a score link's card picture, "/card/*" (scorePage and cardImage, below), and since 10 December
 * 2026 for the short score link of the X post, "/s/*" (shortScore), and since 15 December 2026 for the scripts and styles,
 * "/assets/*", so one asked for before it is there is never saved as the home page (serveAsset); every other file, the day
 * files included, is served as it is. Since 17 November 2026 the day files no longer come through here (Chris, asking
 * whether the site is ready for thousands of players at once): the free plan allows this file 100,000 requests a day,
 * about 10,000 players, and past that the game could not have loaded its day. A plain file has no such limit.
 * (gwctrivia.com is on Cloudflare's paid plan: Chris, 27 November 2026, "I have the paid version of cloudflare".)
 * scripts/publish-test.sh copies both files into the live branch, never into the test copy.
 *
 * The game sends one note a day from each device, on its first answer (site/src/game.ts countPlay): how long since that
 * device last played. This adds it to that day's totals in the D1 database bound to the Pages project as DB, table
 * `daily`, one row a game day. Nothing else is kept: no cookie, no ID, and the internet address is never stored. The
 * Privacy page (site/src/App.tsx) says exactly this; change it the day this changes.
 *
 * Since 16 November 2026 it also adds up each question's score (Chris: "Is it possible to take stats on questions each
 * day to see the average score per question to post results after a day is done", then "Yes"): game.ts countScore sends
 * { q, score, date } to /api/scored once a device locks in an answer to that day's game, q 1 to 5 with its score 0 to
 * 100, and q 0 with the day's total, 0 to 1,000, once the fifth is in; once a question a day from each device. This
 * adds it to the table `question_scores`, one row a day and question: how many answered, the points added up, and how
 * many scored the most there is. Not the answer given, and nothing that ties one question's note to another's.
 *
 * Since 17 November 2026 the day's total (q 0) also adds one to that day's row of `score_bands`, the band of 50 points
 * its total falls in (0 to 49 is band 0, up to band 19 for 950 to 1,000), which draws the curve of everyone's totals on
 * the game's stats (Chris: "maptap give stats on its page through a dropdown menu on the top left ... can we do that?",
 * then "Yes, build it"). GET /api/today?date= answers anyone with that day's totals, never anyone's own: players so far,
 * games finished, the average total, perfect games, each question's average and share of 100s, and the bands. The date
 * may be today's or yesterday's game date only, and each answer is kept a minute (Cloudflare's cache), so a crowd
 * reading it asks the database about once a minute.
 *
 * Since 19 November 2026 GET /api/alltime answers the same totals added up over every game date from day 1 on, for the
 * stats the top left button opens (Chris: "the one from clicking on the top left button data from all time. So it's a
 * bell curve with an average of every day combined with a dot for a player that has their own average for every day
 * combined"); the results screen keeps today's. Totals only, like /api/today, and kept a minute.
 *
 * Since 11 November 2026 it also counts the results screen's two buttons (Chris: "Track both buttons on analytics- copied
 * and share buttons"): game.ts countPress sends { button: "share" | "copy" } to /api/pressed, once a day for each from
 * each device, and this adds one to that day's `shared` or `copied`. The same day it began counting the On This Day tab
 * (Chris: "can we all clicks on 'on this day' to the cloudfare analytics"): { button: "otd" }, once a day from each
 * device, adds one to `on_this_day`.
 * Since 12 November 2026 the results screen's two picture buttons (the picture share card, src/shareCard.ts) send
 * { button: "picture" }, once a day from each device, which adds one to `pictured`.
 * Since 2 December 2026 "Post your score on Instagram" sends that same { button: "picture" } (the old picture buttons
 * are gone, so `pictured` from that day on is the Instagram button), and "Follow @gwctrivia on Instagram" sends
 * { button: "follow" }, once a day from each device, which adds one to `followed` (Chris: "Can you add drop down pages
 * on the analytics page for those that click on the new buttons we added, like share on Instagram").
 * Since 10 December 2026 "Post your score on X" sends { button: "xpost" }, which adds one to `posted_x`, and the X
 * button of the results screen's follow row { button: "xfollow" }, which adds one to `followed_x`, once a day each from
 * each device (Chris: "Should we add a post to x button on the victory lane page?", then "Yes").
 * Since the same day the pocket card's QR code, gwctrivia.com/#card, sends { button: "card" }, once a day from each
 * device, which adds one to `scanned_card` (Chris: "could be a barcode scanned stat").
 * Since 13 December 2026 "Share your score on Facebook" sends { button: "fbpost" }, which adds one to `shared_facebook`,
 * and the follow row's Facebook button { button: "fbfollow" }, which adds one to `followed_facebook`, once a day each
 * from each device (Chris: "do we need a button on the victory lane that says share on Facebook?").
 * Since 15 December 2026 the game sends { button: "open" } once the day's game has loaded, which adds one to `opened`,
 * and { button: "go" } when the start screen's Green Flag button is pressed, which adds one to `pressed_go`, once a day
 * each from each device (Chris: "Will it tell me just that they went to the site, but they never hit go for the first
 * question?", then "Yes"). Since the same day those two notes also carry { from: "instagram" | "facebook" | "app" |
 * "browser" | "robot" }, the kind of browser (game.ts browserKind), which adds one to `opened_<kind>` or `go_<kind>`
 * as well, so the analytics page can show where the ones who leave before Start opened the game. A note without it
 * (a page opened before then) adds to the total only.
 *
 * The last-name game (site/src/NameGame.tsx), once it is on, sends { step: "open" | "play" | "done" | "share", date } to
 * /api/name, once a day each from each device: "play", its first guess, with how long since the device last played it, and
 * "done" with how many guesses it took and how many free letters, never what was guessed; "share" says which button and
 * whether it was the first pressed that day (from that evening on; Chris: "Yes"). And "both", once the device has begun the
 * five questions and this game on the same day, so the analytics page can show who played only one ("Both only played name
 * rail and only played trivia"). This adds them to that day's row
 * of the table `name_days` (countName; Chris, 23 December 2026: "Yes").
 *
 * Since 12 November 2026 it also puts each day's set up at 4 a.m. by itself (Chris, after GitHub never started the
 * 4 a.m. job that morning: "You start the job now and create the fix"). Every later day waits, sealed as the site seals
 * it, in the same D1 database, table `held_days`; days/held.json on the site names each one's SHA-256 and day 1's date.
 * When days/N.bin is not on the site, the game asks GET /api/day/N (src/lock.ts readData): once day N's 4 a.m. Eastern
 * has come, the held copy whose hash matches the list. Before then, or when no matching copy is stored, the answer is
 * a 404, and the game shows "New set loading". scripts/publish-test.sh
 * stores the held days through /api/day/N after each publish (scripts/upload-held-days.mjs); a copy is taken only when
 * its hash is on the list, so nothing else can be stored, and nothing is ever read back before its day. The 4 a.m. job
 * (.github/workflows/daily-publish.yml) still copies each day onto the site too; either one is enough.
 *
 * Once the game is open to everyone (scripts/open-site.sh, run only at Chris's word), the held days are plain JSON
 * instead of sealed, and days/held.json says so ("open": true); they are still handed out only from their 4 a.m.
 *
 * POST /api/clear-counts with { key, before, clear } (scripts/clear-trial-counts.mjs; Chris, 17 November 2026, "how to
 * clear analytics page"): how many rows of `daily`, `question_scores` and `score_bands` are dated before `before`, and,
 * only when `clear` is true, removes them, so the analytics page starts at day 1. The counts key, as for /api/counts.
 *
 * Read the totals in Cloudflare: Storage & databases → D1 SQL database → gwctrivia-counts → the `daily` table.
 *
 * Or at gwctrivia.com/analytics (src/AnalyticsDashboard.tsx; Chris, 11 November 2026: "Yes, build it", after asking for
 * graphs and monthly totals): that page POSTs { key } to /api/counts and gets every row of `daily` back. The key is a
 * random 64-character string kept only in site/analytics-page.json, which reaches the browser sealed under the site's
 * password (analytics.json); this file holds only its SHA-256, so reading this file does not give the counts away.
 */

// what the note says → the column it adds one to (a fixed list: nothing a player sends ever becomes SQL)
const BACK = {
  new: "new_players",
  yesterday: "back_from_yesterday",
  "this-week": "back_within_a_week",
  longer: "back_after_longer",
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
  go: "pressed_go",
};
// the kinds of browser the opening and Start notes name, and the column prefix of each note's split
const FROM = { instagram: 1, facebook: 1, app: 1, browser: 1, robot: 1 };
const FROM_PREFIX = { open: "opened", go: "go" };
const FROM_COLUMNS = Object.values(FROM_PREFIX).flatMap((p) => Object.keys(FROM).map((k) => `${p}_${k}`));

// made the first time a note arrives, if it is not there yet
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
// columns added after the table was first made, added to a table that lacks them
const ADDED = ["shared", "copied", "on_this_day", "pictured", "followed", "posted_x", "followed_x", "scanned_card", "shared_facebook",
  "followed_facebook", "opened", "pressed_go", ...FROM_COLUMNS];

/** Runs one count; makes the table, or adds a missing column, the first time it is needed, and tries once more. */
async function run(env, statement) {
  try {
    await statement.run();
  } catch (e) {
    const why = String(e);
    if (/no such table/i.test(why)) await env.DB.prepare(SCHEMA).run();
    else if (/no such column|has no column/i.test(why)) {
      for (const c of ADDED) {
        await env.DB.prepare(`ALTER TABLE daily ADD COLUMN ${c} INTEGER NOT NULL DEFAULT 0`).run().catch(() => {});
      }
    } else throw e;
    await statement.run();
  }
}

// each question's scores, one row a game day and question (q 0 is the day's total out of 1,000)
const SCORES_SCHEMA = `CREATE TABLE IF NOT EXISTS question_scores (
  date TEXT NOT NULL,
  question INTEGER NOT NULL,
  answers INTEGER NOT NULL DEFAULT 0,
  points INTEGER NOT NULL DEFAULT 0,
  perfect INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (date, question)
)`;

// how many players' day totals fell in each band of 50 points, one row a game day and band
const BANDS_SCHEMA = `CREATE TABLE IF NOT EXISTS score_bands (
  date TEXT NOT NULL,
  band INTEGER NOT NULL,
  players INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (date, band)
)`;
const BAND = 50;
const BANDS = 20; // 1,000 itself goes in the last band, with 950 to 999

/** GET /api/today?date=: everyone's totals for today's game date, or yesterday's when asked, as JSON. */
async function todayStats(request, env, url) {
  const today = gameDate();
  const yesterday = new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10);
  const date = url.searchParams.get("date") === yesterday ? yesterday : today;
  const key = new Request(`${url.origin}/api/today?date=${date}`);
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const hit = cache && (await cache.match(key).catch(() => null));
  if (hit) return hit;
  // a table not made yet reads as no rows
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
      return r?.answers
        ? { answers: r.answers, average: Math.round(r.points / r.answers), perfectShare: Math.round((100 * r.perfect) / r.answers) }
        : { answers: 0, average: null, perfectShare: null };
    }),
    bands,
  };
  const res = new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60" },
  });
  if (cache) await cache.put(key, res.clone()).catch(() => {});
  return res;
}

/** GET /api/alltime: everyone's totals over every game date from day 1 on, as JSON: games finished, the average total,
 * perfect games, each question's average and share of 100s, and the bands, each added up over the days. */
async function allTimeStats(request, env, url) {
  const key = new Request(`${url.origin}/api/alltime`);
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const hit = cache && (await cache.match(key).catch(() => null));
  if (hit) return hit;
  // from day 1's date, so a count taken in the trial before it never shows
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
            COUNT(DISTINCT date) AS days FROM question_scores WHERE date >= ?1 GROUP BY question`,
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
      return r?.answers
        ? { answers: r.answers, average: Math.round(r.points / r.answers), perfectShare: Math.round((100 * r.perfect) / r.answers) }
        : { answers: 0, average: null, perfectShare: null };
    }),
    bands,
  };
  const res = new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60" },
  });
  if (cache) await cache.put(key, res.clone()).catch(() => {});
  return res;
}

/** A score note, when it is short and well formed: q 1-5 with a whole score 0-100, or q 0 with the day's total 0-1000,
 * and the game date it was played for, which must be today's or yesterday's (a game begun before 4 a.m.). */
async function scoreNote(request, now = new Date()) {
  try {
    const text = await request.text();
    if (text.length > 200) return null;
    const { q, score, date } = JSON.parse(text);
    if (!Number.isInteger(q) || q < 0 || q > 5 || !Number.isInteger(score)) return null;
    const most = q === 0 ? 1000 : 100;
    if (score < 0 || score > most) return null;
    const today = gameDate(now);
    const yesterday = new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10);
    if (date !== today && date !== yesterday) return null;
    return { q, score, date, perfect: score === most ? 1 : 0 };
  } catch {
    return null;
  }
}

/** The note's one field, when the note is short, well formed and names one of `allowed`; null otherwise. */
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

/** A button note, { button } and, on the opening and Start notes, { from }: both checked against their lists. */
async function pressNote(request) {
  try {
    const text = await request.text();
    if (text.length > 200) return null;
    const note = JSON.parse(text);
    if (typeof note.button !== "string" || !Object.hasOwn(BUTTON, note.button)) return null;
    const from = typeof note.from === "string" && Object.hasOwn(FROM, note.from) && Object.hasOwn(FROM_PREFIX, note.button)
      ? note.from
      : null;
    return { button: note.button, from };
  } catch {
    return null;
  }
}

/** The game's date, as game.ts reckons it: US Eastern, turning over at 4 a.m. */
function gameDate(now = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const date = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
  const back = Number(parts.hour) < 4 ? 86_400_000 : 0;
  return new Date(date - back).toISOString().slice(0, 10);
}

const answer = (status) => new Response(null, { status, headers: { "cache-control": "no-store" } });

/** The game's day number today: 1 on day 1's date (`firstDate`). */
function dayNumber(firstDate, now = new Date()) {
  return Math.round((Date.parse(gameDate(now)) - Date.parse(firstDate)) / 86_400_000) + 1;
}

const HELD_SCHEMA = `CREATE TABLE IF NOT EXISTS held_days (
  day INTEGER PRIMARY KEY,
  sha TEXT NOT NULL,
  body BLOB NOT NULL
)`;
const MAX_DAY_BYTES = 1_000_000;

async function sha256(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const isPage = (r) => (r.headers.get("content-type") ?? "").includes("text/html");

/** days/held.json from the site: { firstDate, version, days: { "<n>": "<sha256>" } }, or null when it is not there. */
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

/** Day n's held copy, when one is stored and its hash is `want`; null otherwise. */
async function storedDay(env, n, want) {
  if (!want) return null;
  let row;
  try {
    row = await env.DB.prepare("SELECT sha, body FROM held_days WHERE day = ?1").bind(n).first();
  } catch {
    return null; // no table yet
  }
  if (!row || row.sha !== want) return null;
  const body = new Uint8Array(row.body);
  return (await sha256(body)) === want ? body : null;
}

/** GET /api/day/N: day N's held copy, once its 4 a.m. has come and only when its hash is the one the list names. */
async function serveHeld(request, env, n) {
  const list = await heldList(request, env);
  if (!list || n > dayNumber(list.firstDate)) return answer(404);
  const body = await storedDay(env, n, list.days[n]);
  if (!body) return answer(404);
  return new Response(body, { headers: { "content-type": heldType(list), "cache-control": "no-store" } });
}

/** A held copy is sealed while the site is locked and plain JSON once it is open (days/held.json says which). */
const heldType = (list) => (list?.open === true ? "application/json; charset=utf-8" : "application/octet-stream");

/** POST /api/day/N with day N's sealed file: stored only when its hash is the one days/held.json names for day N. */
async function holdDay(request, env, n) {
  const list = await heldList(request, env);
  const want = list?.days?.[n];
  if (!want) return answer(404);
  if (Number(request.headers.get("content-length") ?? 0) > MAX_DAY_BYTES) return answer(413);
  const body = await request.arrayBuffer();
  if (!body.byteLength || body.byteLength > MAX_DAY_BYTES) return answer(400);
  if ((await sha256(body)) !== want) return answer(409);
  try {
    let had = null;
    try {
      had = await env.DB.prepare("SELECT sha FROM held_days WHERE day = ?1").bind(n).first();
    } catch (e) {
      if (!/no such table/i.test(String(e))) throw e;
      await env.DB.prepare(HELD_SCHEMA).run();
    }
    if (had?.sha === want) return answer(204);
    await env.DB.prepare("INSERT OR REPLACE INTO held_days (day, sha, body) VALUES (?1, ?2, ?3)")
      .bind(n, want, body)
      .run();
  } catch {
    return answer(500);
  }
  return answer(201);
}

/**
 * POST /api/held-day/N with { key }: day N's held copy, still sealed, for gwctrivia.com/analytics only, whatever its date
 * (Chris, 17 November 2026, of the page's On This Day card: "We have 365 days correct? Why not be able to scroll through
 * all of them"). The counts key is the page's own (sealed under its password), so no player can ask; the copy stays
 * sealed under the site's password, which the page already holds.
 */
async function serveHeldToAnalytics(request, env, n) {
  const list = await heldList(request, env);
  const body = list ? await storedDay(env, n, list.days[n]) : null;
  if (!body) return answer(404);
  return new Response(body, { headers: { "content-type": heldType(list), "cache-control": "no-store" } });
}

/** GET /api/held-status: how many days the list holds, and how many of them are stored with the right hash. */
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
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

// SHA-256 of analytics-page.json's countsKey (see the note at the top)
const COUNTS_KEY_SHA256 = "cbbca4b043666333ab300bec8a06b9564ee35e97905138a2ab4dcf829eabec7f";

/** The note, when it carries the counts key; null otherwise. Compares the key's hash, every character, whatever matches first. */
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

/** True when the note carries the counts key. */
async function holdsCountsKey(request) {
  return (await countsNote(request)) !== null;
}

/*
 * POST /api/posted (Chris, 26 November 2026: "for each section, by the numbers, trivia carousels etc, I need a small box
 * that I can check off after I have posted it ... If I uncheck it it will allow me to post it again"): the analytics
 * page's Posted boxes, kept here so a box checked on his phone shows checked on his computer too. { key } reads them;
 * { key, id, posted, at } checks one (posted true, `at` the day he posted it, YYYY-MM-DD) or unchecks it (posted false).
 * The counts key, as for /api/counts. The answer is always every checked box, { posted: { id: at } }.
 */
const POSTED_SCHEMA = `CREATE TABLE IF NOT EXISTS posted (id TEXT PRIMARY KEY, at TEXT NOT NULL)`;
// a post's id as the page makes it: its kind, then its name (letters, digits and a few marks; never SQL, which is bound)
const POSTED_ID = /^[A-Za-z0-9:|._' &,!?()-]{1,200}$/;

async function postedList(env) {
  let rows = [];
  try {
    rows = (await env.DB.prepare("SELECT id, at FROM posted").all()).results ?? [];
  } catch (e) {
    if (!/no such table/i.test(String(e))) throw e;
  }
  return new Response(JSON.stringify({ posted: Object.fromEntries(rows.map((r) => [r.id, r.at])) }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function setPosted(env, note) {
  if ("id" in note) {
    if (typeof note.id !== "string" || !POSTED_ID.test(note.id) || typeof note.posted !== "boolean") return answer(400);
    const at = typeof note.at === "string" && /^\d{4}-\d{2}-\d{2}$/.test(note.at) ? note.at : gameDate();
    const write = note.posted
      ? env.DB.prepare("INSERT OR REPLACE INTO posted (id, at) VALUES (?1, ?2)").bind(note.id, at)
      : env.DB.prepare("DELETE FROM posted WHERE id = ?1").bind(note.id);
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

// the tables whose rows are dated by game date (`date`), and so the ones the trial's counts sit in
const COUNT_TABLES = ["daily", "question_scores", "score_bands", "name_days"];

/** POST /api/clear-counts: the rows dated before `before` in each counts table, removed only when `clear` is true. */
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
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

/** Every row of `daily`, oldest first, the scores and score bands, and the game's date today. No table yet: no rows. */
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
  // each day's totals in bands of 50 points, for the results picture's bell curve (AnalyticsDashboard.tsx ScoresCard;
  // Chris, 22 November 2026: the daily Story's "yesterday's results from the game with bell curve and average")
  let bands = [];
  try {
    bands = (await env.DB.prepare("SELECT date, band, players FROM score_bands ORDER BY date, band").all()).results ?? [];
  } catch (e) {
    if (!/no such table/i.test(String(e))) throw e;
  }
  // the last-name game's own totals, once it is on (countName)
  let names = [];
  try {
    names = (await env.DB.prepare("SELECT * FROM name_days ORDER BY date").all()).results ?? [];
  } catch (e) {
    if (!/no such table/i.test(String(e))) throw e;
  }
  return new Response(JSON.stringify({ today: gameDate(), rows, scores, bands, names }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

/**
 * The score link (Chris, 27 November 2026: "Can we build it so that the score and the link goes to the recipient of the
 * text from either route but nothing changes in the game"). While a finished day's results are on the screen, the game
 * puts the date and the five scores in the page's address, gwctrivia.com/?s=2026-11-27-100-45-80-10-62, and both Share
 * buttons send that link (site/src/scoreLink.ts). Here the page answers such a link with a title of its own, "November
 * 27 · Final score: 521", worked out exactly as scoreLinkTitle does, and a picture of its own: the card picture
 * (cardImage, below), with each question's racing flag in its true color. The plain title, address and picture stay on
 * the tags as data-plain, which the game puts back before it starts; the game never reads the scores. Since that day
 * _routes.json sends "/" and "/card/*" through this file (gwctrivia.com is on Cloudflare's paid plan: Chris, the same
 * day, "I have the paid version of cloudflare"). A page with no ?s=, one this cannot read, and any error here get
 * index.html exactly as before.
 */
const SCORE_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SCORE_WEIGHTS = [1, 1, 2, 3, 3]; // site/src/game.ts WEIGHTS
const CARD_ORIGIN = "https://gwctrivia.com";
// the card picture's design, in its address, so a picture Cloudflare kept from an older design is never reused
const CARD_DESIGN = 2;

/** site/src/game.ts scoreFlag, the flag a score earns. */
function scoreFlagName(s) {
  if (s >= 100) return "checkered";
  if (s >= 80) return "green";
  if (s >= 60) return "white";
  if (s >= 40) return "yellow";
  if (s >= 20) return "black";
  return "red";
}

/**
 * gwctrivia.com/s/aB3kZ9xQ, the short score link of the X post (site/src/scoreLink.ts shortScoreCode; Chris, 10 December
 * 2026, "Short link"): base 62, days since 1 January 2020 and the five scores as base-101 digits. Sent on with a 302 to
 * the full score link, /?s=YYYY-MM-DD-a-b-c-d-e, whose page and card are scorePage's; X's crawler follows it and draws
 * the score card. A code that does not unpack to a date and five scores of 0 to 100 goes to the home page.
 */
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
  const date = new Date(SHORT_EPOCH + n * 86_400_000).toISOString().slice(0, 10);
  const param = `${date}-${scores.join("-")}`;
  const ok = n >= 1 && n < 20_000 && readScoreParam(param);
  const to = ok ? `${url.origin}/?s=${param}` : `${url.origin}/`;
  return new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "public, max-age=86400" } });
}

/** YYYY-MM-DD-a-b-c-d-e, five scores of 0 to 100, read; null when it is anything else. */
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

/** site/src/scoreLink.ts scoreLinkTitle. */
function scoreLinkTitle(p) {
  return `${SCORE_MONTHS[p.month - 1]} ${p.day} · Final score: ${p.total.toLocaleString("en-US")}`;
}

/** site/src/scoreLink.ts scoreCardAlt: the card picture, said in words. */
function scoreCardAlt(p) {
  const times = ["", "", ", counts twice", ", counts three times"];
  const qs = p.scores.map((s, i) => `question ${i + 1}, ${s}, ${scoreFlagName(s)} flag${times[SCORE_WEIGHTS[i]]}`);
  return `${SCORE_MONTHS[p.month - 1]} ${p.day}, final score ${p.total.toLocaleString("en-US")} of 1,000: ${qs.join("; ")}.`;
}

/** gwctrivia.com/?s=…: the page, its title and card picture saying the score. */
async function scorePage(request, env, url) {
  const page = await env.ASSETS.fetch(request);
  const p = readScoreParam(url.searchParams.get("s"));
  if (!p || !page.ok || !(page.headers.get("content-type") || "").includes("text/html")) return page;
  const title = scoreLinkTitle(p);
  const to = (value) => ({
    element(e) {
      e.setAttribute("data-plain", e.getAttribute("content") || "");
      e.setAttribute("content", value);
    },
  });
  const out = new HTMLRewriter()
    .on("title", { element: (e) => void e.setInnerContent(title) })
    .on('meta[property="og:title"]', to(title))
    .on('meta[property="og:description"]', to("Five NASCAR questions a day. How close can you get?"))
    .on('meta[property="og:url"]', to(url.href))
    .on('meta[property="og:image"]', to(`${CARD_ORIGIN}/card/${p.param}.png?v=${CARD_DESIGN}`))
    .on('meta[property="og:image:width"]', to("1200"))
    .on('meta[property="og:image:height"]', to("630"))
    .on('meta[property="og:image:alt"]', to(scoreCardAlt(p)))
    .on('meta[name="twitter:card"]', to("summary_large_image"))
    .transform(page);
  const res = new Response(out.body, out);
  res.headers.delete("etag");
  return res;
}

/**
 * The card picture of a score link, gwctrivia.com/card/2026-11-27-100-45-80-10-62.png, 1200 × 630 (Chris, 27 November
 * 2026, on the mockup of the card with real flags: "Ok can you make that change"): the checkered band, the logo, the
 * date and the total, and the five questions, each with its racing flag in its true color, its score and its weight.
 * Emoji has no green or yellow flag, so a picture is the one place the real flags can travel with the link, and a
 * picture shows the same on every phone. This file cannot draw, so site/scripts/card-pieces.mjs draws the pieces once
 * (public/card-pieces.json, each deflated RGBA) and this copies them into place and writes the PNG. A picture is the
 * same for the same link, so Cloudflare keeps each one; if anything here fails, the logo is answered instead.
 */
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
      score: { ...j.score, glyphs: await each(j.score.glyphs) },
    };
  })().catch((e) => {
    cardPieces = null;
    throw e;
  });
  return cardPieces;
}

/** A piece laid over the picture at (x, y), its edges blended. */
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
      for (let c = 0; c < 3; c++) img[d + c] = a === 255 ? p.rgba[s + c] : Math.round(img[d + c] + ((p.rgba[s + c] - img[d + c]) * a) / 255);
    }
  }
}

function textWidth(set, s, spacing = 0) {
  let w = 0;
  for (const ch of s) w += (ch === " " ? set.space : set.glyphs[ch].adv) + spacing;
  return w - spacing;
}

/** Text from (x, baseline y); where its pen stopped. */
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
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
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
  let crc = 0xffffffff;
  for (let i = 4; i < 8 + data.length; i++) crc = CRC_TABLE[(crc ^ out[i]) & 255] ^ (crc >>> 8);
  view.setUint32(8 + data.length, (crc ^ 0xffffffff) >>> 0);
  return out;
}

/** The picture as a PNG: RGB, each row filtered by the pixel to its left, deflated by the runtime's own zlib. */
async function encodePng(img, W, H) {
  const stride = 1 + W * 3;
  const raw = new Uint8Array(H * stride);
  for (let y = 0; y < H; y++) {
    raw[y * stride] = 1;
    for (let x = 0; x < W; x++) {
      const s = (y * W + x) * 4;
      const d = y * stride + 1 + x * 3;
      for (let c = 0; c < 3; c++) raw[d + c] = (img[s + c] - (x ? img[s - 4 + c] : 0)) & 255;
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

/** gwctrivia.com/card/<score link>.png, and card/n-<code>.png, the last-name game's (nameImage) */
async function cardResponse(request, env, url, param, read = readScoreParam, draw = cardImage) {
  if (!["GET", "HEAD"].includes(request.method)) return answer(405);
  const p = read(param);
  if (!p) return new Response("Not found", { status: 404 });
  const cache = caches.default;
  const kept = await cache.match(request);
  if (kept) return kept;
  try {
    const res = new Response(await draw(env, url.origin, p), {
      headers: { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable" },
    });
    if (request.method === "GET") await cache.put(request, res.clone());
    return res;
  } catch {
    return env.ASSETS.fetch(new Request(`${url.origin}/logo.jpg`));
  }
}

/**
 * The last-name game's shared result, gwctrivia.com/?n=4kQz81bTx0Pa7 (Chris, 23 December 2026, "Yes" to getting its picture,
 * its count and its wording ready). site/src/nameLink.ts nameCode packs the day, the guesses it took, the free letters and
 * each guess's colors into the link, never a letter or the name; this reads it back, titles the page "December 23 · Name
 * Rail: got it in 3" and draws its card, /card/n-<code>.png, laid out as the score card is and as the card Chris saw in the
 * playground (site/src/nameCard.ts). Its letters and digits are the score card's own pieces, and its logo and "DNF"
 * name-pieces.json's (scripts/name-card-pieces.mjs), which is on the site only while the game is (publish-test.sh). A code
 * this cannot read gets the plain page, and a card it cannot draw the logo.
 */
const NAME_GAME = "Name Rail"; // site/src/NameGame.tsx NAME_GAME
const NAME_CARD_DESIGN = 1; // site/src/scoreLink.ts NAME_CARD_DESIGN
const NAME_NUMBERS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const NAME_MARKS = ["no", "place", "right", "empty"];

/** site/src/nameLink.ts readNameCode. */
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
  if (size < 2 || size > 14 || free > size || days < 2525 || (took && rows !== took - 1)) return null;
  const marks = Array.from({ length: rows }, () => Array(size).fill("no"));
  for (let r = rows - 1; r >= 0; r--) for (let i = size - 1; i >= 0; i--) marks[r][i] = NAME_MARKS[pop(4)];
  if (n > 0n) return null;
  if (took) marks.push(Array(size).fill("right"));
  const date = new Date(SHORT_EPOCH + days * 86_400_000);
  return { code, month: date.getUTCMonth() + 1, day: date.getUTCDate(), took, free, size, marks };
}

/** " with two free letters", or nothing. */
const nameFree = (p) => (p.free ? ` with ${NAME_NUMBERS[p.free] ?? p.free} free letter${p.free === 1 ? "" : "s"}` : "");
/** site/src/NameGame.tsx nameTitle. */
const nameTitle = (p) =>
  `${SCORE_MONTHS[p.month - 1]} ${p.day} · ${NAME_GAME}: ${p.took ? `got it in ${p.took}${nameFree(p)}` : "it got away"}`;
const nameAlt = (p) =>
  `${SCORE_MONTHS[p.month - 1]} ${p.day}, ${NAME_GAME}, a driver's last name of ${p.size} letters: ` +
  `${p.took ? `found in ${p.took} of 5 guesses${nameFree(p)}` : "not found"}.`;

/** what a shared Name Rail link says under its title */
const NAME_LINE = "Name the driver in five guesses. A new name every morning at 4 a.m. Eastern.";

/**
 * gwctrivia.com/name-rail (Chris, 23 December 2026: "the Google search should be able to find it by name"): the same page, which
 * opens on Name Rail (src/main.tsx), with a title, a description, an address and the words a search engine reads that are the
 * game's own. The sitemap lists it (scripts/package-private.mjs). The other ways of writing it are sent here.
 */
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
  // the home page asked for plainly: a browser's "do you have a newer one" for it would come back with no page to change
  const page = await env.ASSETS.fetch(new Request(`${url.origin}/`));
  if (!pageInPlace(page)) return page;
  const title = `${NAME_GAME}: guess the NASCAR driver's last name`;
  const to = (value) => ({
    element(e) {
      e.setAttribute("data-plain", e.getAttribute("content") || "");
      e.setAttribute("content", value);
    },
  });
  const out = new HTMLRewriter()
    .on("title", { element: (e) => void e.setInnerContent(`${title} | Green White Checkered`) })
    .on('meta[name="description"]', to("Name Rail is a free daily NASCAR game: guess the driver's last name in five tries, with a hint after every miss if you want it. A new name every day at 4 a.m. Eastern."))
    .on('link[rel="canonical"]', { element: (e) => void e.setAttribute("href", `${CARD_ORIGIN}/name-rail`) })
    .on('meta[property="og:title"]', to(title))
    .on('meta[property="og:description"]', to(NAME_LINE))
    .on('meta[property="og:url"]', to(`${CARD_ORIGIN}/name-rail`))
    .on("main.intro", { element: (e) => void e.setInnerContent(NAME_WORDS, { html: true }) })
    .transform(page);
  const res = new Response(out.body, out);
  res.headers.delete("etag");
  return res;
}

/** gwctrivia.com/?n=…: the page, its title and card picture saying the result, as scorePage does for ?s=. */
async function namePage(request, env, url) {
  const page = await env.ASSETS.fetch(request);
  const p = readNameCode(url.searchParams.get("n"));
  if (!p || !pageInPlace(page)) return page;
  const title = nameTitle(p);
  const to = (value) => ({
    element(e) {
      e.setAttribute("data-plain", e.getAttribute("content") || "");
      e.setAttribute("content", value);
    },
  });
  const out = new HTMLRewriter()
    .on("title", { element: (e) => void e.setInnerContent(title) })
    .on('meta[property="og:title"]', to(title))
    .on('meta[property="og:description"]', to(NAME_LINE))
    .on('meta[property="og:url"]', to(`${CARD_ORIGIN}/?n=${p.code}`))
    .on('meta[property="og:image"]', to(`${CARD_ORIGIN}/card/n-${p.code}.png?v=${NAME_CARD_DESIGN}`))
    .on('meta[property="og:image:width"]', to("1200"))
    .on('meta[property="og:image:height"]', to("630"))
    .on('meta[property="og:image:alt"]', to(nameAlt(p)))
    .on('meta[name="twitter:card"]', to("summary_large_image"))
    .transform(page);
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
    // the score card's yellow letters again in white and gray
    const tint = (c) => ({
      ...k.date,
      glyphs: Object.fromEntries(
        Object.entries(k.date.glyphs).map(([ch, g]) => {
          const rgba = g.rgba.slice();
          for (let i = 0; i < rgba.length; i += 4) rgba.set(c, i);
          return [ch, { ...g, rgba }];
        }),
      ),
    });
    return { k, logo: await piece(j.logo), dnf: await piece(j.dnf), white: tint([244, 244, 242]), gray: tint([167, 171, 179]) };
  })().catch((e) => {
    namePieces = null;
    throw e;
  });
  return namePieces;
}

/** A box with rounded corners, its edges blended; `color` is [r, g, b], or a function of the pixel in the box. */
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

const NAME_INK = [13, 13, 13];
// site/src/nameCard.ts NAME_COLORS
const NAME_COLORS = { right: [29, 111, 224], place: [244, 244, 242], no: [58, 62, 70], empty: [31, 34, 40] };

async function nameImage(env, origin, p) {
  const { k, logo, dnf, white, gray } = await loadNamePieces(env, origin);
  const { w: W, h: H } = k.size;
  const img = k.background.rgba.slice();
  // the score card's top, with this game's logo, and its five panels gone
  roundBox(img, W, 40, 50, 220, 220, 0, NAME_INK);
  roundBox(img, W, 0, 280, W, H - 280, 0, NAME_INK);
  blit(img, W, H, logo, 46, 56);
  const s = k.date.spacing;
  const dot = drawText(img, W, H, k.date, `${SCORE_MONTHS[p.month - 1].toUpperCase()} ${p.day}`, 296, 118, s) + 17;
  roundBox(img, W, Math.round(dot), 104, 7, 7, 3.5, [245, 196, 0]);
  drawText(img, W, H, k.date, NAME_GAME.toUpperCase(), Math.round(dot) + 24, 118, s);
  // the result, higher when the free letters go under it
  const y = p.free && p.took ? 224 : 232;
  let end = 296 + dnf.adv;
  if (p.took) end = drawText(img, W, H, k.total, String(p.took), 292, y);
  else blit(img, W, H, dnf, 296, y + dnf.dy);
  drawText(img, W, H, gray, p.took ? "OF 5 GUESSES" : "IT GOT AWAY", end + 16, y, p.took ? s : 2);
  if (p.free && p.took) drawText(img, W, H, white, nameFree(p).trim().toUpperCase(), 296, 269, s);
  // the guesses in one panel, and beside them what the friend is asked
  roundBox(img, W, 32, 290, 1136, 300, 24, [47, 50, 56]);
  roundBox(img, W, 35, 293, 1130, 294, 21, [23, 24, 27]);
  const rows = p.marks.length ? p.marks : [Array(p.size).fill("no")];
  const gap = 8;
  const S = p.size > 12 ? 40 : 48;
  const top = Math.round(440 - (rows.length * S + (rows.length - 1) * gap) / 2);
  rows.forEach((row, r) =>
    row.forEach((m, i) => {
      const c = S / 8;
      // the right place carries a checkered strip along its foot, as on the board
      const color = m !== "right" ? NAME_COLORS[m] : (px, py) =>
        py < S - 2 * c ? NAME_COLORS.right : (Math.floor(px / c) + Math.floor((py - (S - 2 * c)) / c)) % 2 ? NAME_INK : [244, 244, 242];
      roundBox(img, W, 72 + i * (S + gap), top + r * (S + gap), S, S, 7, color);
    }),
  );
  const mid = (72 + p.size * (S + gap) + 1140) / 2;
  const line = (set, text, at) => drawText(img, W, H, set, text, mid - textWidth(set, text, s) / 2, at, s);
  line(white, "NAME THE DRIVER", 404);
  line(gray, `${p.size} LETTERS`, 456);
  line(gray, "5 GUESSES", 500);
  return encodePng(img, W, H);
}

/** The last-name game's own totals, one row a game day (site/src/game.ts countName). */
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
/** which button a "share" note names → its column; `shared` is the players who pressed any of them */
const NAME_SHARE = {
  text: "shared_text",
  copy: "shared_copy",
  facebook: "shared_facebook",
  instagram: "shared_instagram",
  x: "shared_x",
};
/** columns added to the table made on the afternoon of its first day (23 December 2026), all that evening: how long since a
 * returning player last played it (in the note from the start, and before anyone could come back to it), each share button, and
 * the devices that began both games */
const NAME_ADDED = ["back_from_yesterday", "back_within_a_week", "back_after_longer", ...Object.values(NAME_SHARE), "played_both"];

/** What a last-name note adds, by column: { step: "open" | "play" | "done" | "share" | "both", date }, "play" with { back } as
 * /api/played has it, "share" with { button, first }, and "done" with the guesses it took (0: not found) and the free
 * letters. A "share" with no button is from a page opened before they were told apart. null: not such a note. */
async function nameNote(request, now = new Date()) {
  try {
    const text = await request.text();
    if (text.length > 200) return null;
    const { step, date, back, took, free, button, first } = JSON.parse(text);
    const today = gameDate(now);
    const yesterday = new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10);
    if (date !== today && date !== yesterday) return null;
    if (step === "open") return { date, add: { opened: 1 } };
    if (step === "both") return { date, add: { played_both: 1 } };
    if (step === "share") {
      if (button === undefined) return { date, add: { shared: 1 } };
      if (typeof button !== "string" || !Object.hasOwn(NAME_SHARE, button) || typeof first !== "boolean") return null;
      return { date, add: { ...(first ? { shared: 1 } : {}), [NAME_SHARE[button]]: 1 } };
    }
    if (step === "play") {
      if (typeof back !== "string" || !Object.hasOwn(BACK, back)) return null;
      return { date, add: { players: 1, ...(back === "new" ? {} : { returning_players: 1, [BACK[back]]: 1 }) } };
    }
    if (step !== "done" || !Number.isInteger(took) || took < 0 || took > 5 || !Number.isInteger(free) || free < 0 || free > 14) return null;
    return { date, add: { finished: 1, [took ? `got${took}` : "missed"]: 1, helped: free ? 1 : 0, free_letters: free } };
  } catch {
    return null;
  }
}

/** POST /api/name */
async function countName(request, env) {
  const note = await nameNote(request);
  if (!note) return answer(400);
  const columns = Object.keys(note.add); // names from nameNote's own lists, never from the note
  const add = env.DB.prepare(
    `INSERT INTO name_days (date, ${columns.join(", ")}) VALUES (?1, ${columns.map((_, i) => `?${i + 2}`).join(", ")})
     ON CONFLICT(date) DO UPDATE SET ${columns.map((c, i) => `${c} = ${c} + ?${i + 2}`).join(", ")}`,
  ).bind(note.date, ...columns.map((c) => note.add[c]));
  try {
    try {
      await add.run();
    } catch (e) {
      const why = String(e);
      if (/no such table/i.test(why)) await env.DB.prepare(NAME_SCHEMA).run();
      else if (/no such column|has no column/i.test(why)) {
        for (const c of NAME_ADDED) {
          await env.DB.prepare(`ALTER TABLE name_days ADD COLUMN ${c} INTEGER NOT NULL DEFAULT 0`).run().catch(() => {});
        }
      } else throw e;
      await add.run();
    }
  } catch {
    return answer(500);
  }
  return answer(204);
}

/**
 * The scripts and styles, /assets/* (15 December 2026). Each publish names them anew, and for about 40 seconds after one
 * the page can name a new script before Cloudflare hands it out. A file not there yet came back as the home page with
 * the scripts' year-long cache header (_headers), and Cloudflare's Chicago location kept the home page under the game's
 * script name: a blank game there (Chris, the same day: "Yes, yes" to closing that). So a script or style asked for here
 * that comes back as a page is asked for once more past any saved copy, and if it still is not there the answer is "not
 * found", never saved, so the next try gets the real file.
 */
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
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/assets/")) return serveAsset(request, env, url);
    // the page itself, only so a score link's card says the score (scorePage); everything else is index.html as before
    if (url.pathname === "/") {
      const name = url.searchParams.has("n"); // the last-name game's result (namePage)
      if (!(name || url.searchParams.has("s")) || !["GET", "HEAD"].includes(request.method)) return env.ASSETS.fetch(request);
      try {
        return await (name ? namePage : scorePage)(request, env, url);
      } catch {
        return env.ASSETS.fetch(request);
      }
    }
    // Name Rail's own address (nameRailPage)
    if (NAME_PATHS.includes(url.pathname.toLowerCase())) {
      if (url.pathname !== "/name-rail") return Response.redirect(`${url.origin}/name-rail`, 301);
      if (!["GET", "HEAD"].includes(request.method)) return answer(405);
      return nameRailPage(env, url);
    }
    // a short score link, gwctrivia.com/s/<code>, sent on to the full one (shortScore)
    const short = url.pathname.match(/^\/s\/([0-9A-Za-z]{1,8})$/);
    if (short) return shortScore(url, short[1]);
    // a score link's card picture (cardImage)
    const card = url.pathname.match(/^\/card\/([0-9-]+)\.png$/);
    if (card) return cardResponse(request, env, url, card[1]);
    const nameCard = url.pathname.match(/^\/card\/n-([0-9A-Za-z]{4,40})\.png$/);
    if (nameCard) return cardResponse(request, env, url, nameCard[1], readNameCode, nameImage);
    // gwctrivia.com/analytics (src/Analytics.tsx) with a slash after it would read its scripts from /analytics/assets/,
    // which do not exist; the page's one address is /analytics
    if (url.pathname.startsWith("/analytics/")) return Response.redirect(`${url.origin}/analytics`, 301);
    const heldDayApi = url.pathname.match(/^\/api\/held-day\/(\d{1,4})$/);
    if (heldDayApi) {
      if (request.method !== "POST") return answer(405);
      const origin = request.headers.get("origin");
      if (origin && origin !== "https://gwctrivia.com") return answer(403);
      if (!env.DB) return answer(503);
      if (!(await holdsCountsKey(request))) return answer(403);
      try {
        return await serveHeldToAnalytics(request, env, Number(heldDayApi[1]));
      } catch {
        return answer(500);
      }
    }
    const dayApi = url.pathname.match(/^\/api\/day\/(\d{1,4})$/);
    if (dayApi || url.pathname === "/api/held-status") {
      const origin = request.headers.get("origin");
      if (origin && origin !== "https://gwctrivia.com") return answer(403);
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
    if (url.pathname === "/api/posted") {
      if (request.method !== "POST") return answer(405);
      const origin = request.headers.get("origin");
      if (origin && origin !== "https://gwctrivia.com") return answer(403);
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
      const origin = request.headers.get("origin");
      if (origin && origin !== "https://gwctrivia.com") return answer(403);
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
    // a browser on any other site may not add to the count, or read it
    const origin = request.headers.get("origin");
    if (origin && origin !== "https://gwctrivia.com") return answer(403);
    if (!env.DB) return answer(503);
    if (counts) {
      if (!(await holdsCountsKey(request))) return answer(403);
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
      const add = env.DB.prepare(
        `INSERT INTO question_scores (date, question, answers, points, perfect) VALUES (?1, ?2, 1, ?3, ?4)
         ON CONFLICT(date, question) DO UPDATE SET answers = answers + 1, points = points + ?3, perfect = perfect + ?4`,
      ).bind(n.date, n.q, n.score, n.perfect);
      try {
        try {
          await add.run();
        } catch (e) {
          if (!/no such table/i.test(String(e))) throw e;
          await env.DB.prepare(SCORES_SCHEMA).run();
          await add.run();
        }
      } catch {
        return answer(500);
      }
      // the day's total also counts in its band of 50 points, for the curve of everyone's totals
      if (n.q === 0) {
        const band = env.DB.prepare(
          `INSERT INTO score_bands (date, band, players) VALUES (?1, ?2, 1)
           ON CONFLICT(date, band) DO UPDATE SET players = players + 1`,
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
          /* the question totals are in; only the curve misses this one */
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
           returning_players = returning_players + ?2, ${column} = ${column} + 1`,
      ).bind(gameDate(), back === "new" ? 0 : 1);
    } else {
      const note = await pressNote(request);
      if (!note) return answer(400);
      const column = BUTTON[note.button];
      // the opening and Start notes also add to their kind of browser's column (both names come from the lists above)
      const split = note.from ? `${FROM_PREFIX[note.button]}_${note.from}` : null;
      add = env.DB.prepare(
        split
          ? `INSERT INTO daily (date, ${column}, ${split}) VALUES (?1, 1, 1)
             ON CONFLICT(date) DO UPDATE SET ${column} = ${column} + 1, ${split} = ${split} + 1`
          : `INSERT INTO daily (date, ${column}) VALUES (?1, 1)
             ON CONFLICT(date) DO UPDATE SET ${column} = ${column} + 1`,
      ).bind(gameDate());
    }
    try {
      await run(env, add);
    } catch {
      return answer(500);
    }
    return answer(204);
  },
};
