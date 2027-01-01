// Sends the players' reminders. Called by pg_cron (public.push_kick) with the cron secret:
//   {kind: "arm"}  every day 7:30am Brisbane: arm check-in, to every subscribed player, saying what's still missing from
//                  yesterday (a game, a pitch count, a bullpen) if anything is
//   {kind: "game"} 8pm Brisbane: today's game or bullpen, only if it isn't logged yet (push_due works out who and what)
//   {kind: "week"} Sunday 6pm Brisbane: how many BQ approach goals the player met this week (only if they logged a game)
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

// the words that matter go first: the phone already shows the app's name above the title
// missing: 'count' (marked Pitched, no pitch count), 'game', 'pen'
function armMsg(missing: string[]) {
  const what = missing.map((m) => ({count: "pitch count", game: "game", pen: "bullpen"}[m])).filter(Boolean);
  return {title: "Arm check-in", body: "How does your arm feel today? " + (what.length
    ? `Yesterday's ${what.join(" and ")} ${what.length > 1 ? "aren't" : "isn't"} logged yet.`
    : "Your schedule for today is in the app.")};
}
function eveningMsg(missing: string[]) {
  const game = missing.includes("count") ? "count" : missing.includes("game") ? "game" : null, pen = missing.includes("pen");
  if (game && pen) return {title: "Log today's game and bullpen", body: "Neither is logged yet."};
  if (game === "count") return {title: "Add your pitch count", body: "Today's game is marked Pitched but has no pitch count."};
  if (game) return {title: "Log your game", body: "Today's game isn't logged yet."};
  return {title: "Log your bullpen", body: "Today's bullpen isn't logged yet. Already thrown? Use Quick log."};
}
// the same goals as the app's score rings (index.html: GOALS, qabWhy, sitDone, hardOf)
const pct = (a: number, b: number) => b ? Math.round(100 * a / b) : null;
const HIT = ["1B", "2B", "3B", "HR", "BH"];
type PA = Record<string, any>;
const hard = (p: PA) => p.hh != null ? +p.hh : p.qual && !["BB", "HBP", "KS", "KL", "K", "XPA"].includes(p.res) ? (p.qual === "H" ? 1 : 0) : null;
const sitDone = (p: PA) => p.res === "SF" || p.res === "SH" || p.adv || p.r3 || p.hnr;
const qab = (p: PA) => HIT.includes(p.res) || ["BB", "HBP", "SF", "SH"].includes(p.res) || hard(p) === 1 || p.rbi > 0 || p.r3 || p.adv || p.hnr || p.p8 || p.p7;   // 8+ pitches (7+ on at-bats from before the 8-pitch rule)
function weekGoals(games: PA[], hits: PA[]) {
  const sum = (k: string, d: string) => games.reduce((t, g) => g[k] != null && g[k] !== "" && +g[d] ? [t[0] + +g[k], t[1] + +g[d]] : t, [0, 0]);
  const pas: PA[] = hits.flatMap((h) => h.pas || []), rated = pas.filter((p) => hard(p) != null), sit = pas.filter((p) => sitDone(p) || p.sitx);
  const rows: [string, number | null, number][] = [
    ["Strike %", pct(...(sum("strikes", "pitches") as [number, number])), 60], ["1st pitch %", pct(...(sum("fps", "bf") as [number, number])), 60],
    ["1:1 win", pct(...(sum("c11w", "c11") as [number, number])), 70], ["2K offspeed", pct(...(sum("os2k", "p2k") as [number, number])), 60],
    ["QAB %", pas.length ? pct(pas.filter(qab).length, pas.length) : null, 60], ["Hard hit", pct(rated.filter((p) => hard(p) === 1).length, rated.length), 50],
    ["Situational", pct(sit.filter(sitDone).length, sit.length), 60],
  ];
  return rows.filter((r) => r[1] != null) as [string, number, number][];
}

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: cfg } = await db.rpc("push_config");
  if (!cfg || req.headers.get("x-cron-secret") !== cfg.push_cron_secret) return new Response("no", {status: 401});
  const { kind } = await req.json().catch(() => ({}));
  webpush.setVapidDetails("https://nd6t545wky-png.github.io/Bq-ayc-schedule-and-pen-tracking-/", cfg.vapid_public, cfg.vapid_private);
  let sent = 0, gone = 0;
  const send = async (s: {sub: any; endpoint: string}, msg: {title: string; body: string}) => {
    try { await webpush.sendNotification(s.sub, JSON.stringify({...msg, tag: kind}), {TTL: 6*3600}); sent++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410){ await db.rpc("drop_push_sub", {p_endpoint: s.endpoint}); gone++; } }
  };

  if (kind === "week") {
    // the last 7 days in Brisbane (UTC+10)
    const day = (n: number) => new Date(Date.now() + 10*3600e3 - n*864e5).toISOString().slice(0, 10), from = day(6);
    const { data: subs } = await db.from("push_subs").select("endpoint,sub,athlete_slug").not("athlete_slug", "is", null);
    for (const s of subs || []) {
      const [g, h] = await Promise.all([
        db.from("games").select("data").eq("athlete_slug", s.athlete_slug).gte("day", from),
        db.from("hitting").select("data").eq("athlete_slug", s.athlete_slug).gte("day", from)]);
      const goals = weekGoals((g.data || []).map((r) => r.data), (h.data || []).map((r) => r.data));
      if (!goals.length) continue;   // nothing logged this week: no message
      const met = goals.filter(([, v, t]) => v >= t);
      await send(s, {title: `${met.length} of ${goals.length} goals met this week`, body: goals.map(([n, v, t]) => `${n} ${v}${v >= t ? " ✓" : ""}`).join(", ")});
    }
    return new Response(JSON.stringify({kind, sent, gone}), {headers: {"Content-Type": "application/json"}});
  }

  if (kind !== "arm" && kind !== "game") return new Response("bad kind", {status: 400});
  const { data: subs, error } = await db.rpc("push_due", {p_kind: kind});
  if (error) return new Response(error.message, {status: 500});
  for (const s of subs || []) await send(s, (kind === "arm" ? armMsg : eveningMsg)(s.missing || []));
  return new Response(JSON.stringify({kind, sent, gone}), {headers: {"Content-Type": "application/json"}});
});
