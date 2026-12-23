// Progress (P, synced) and settings (S, this device only). Neither is ever written to the repository.
import { todayKey, addDays, daysBetween } from "./util.js";
const PK = "ptelab.progress.v1", SK = "ptelab.settings.v1"; // own names: English Lab lives on the same web origin
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const rid = () => Math.random().toString(36).slice(2, 9);

export const S = Object.assign({ azureKey: "", region: "australiaeast", ghToken: "", gistId: "", aoaiEndpoint: "", aoaiKey: "", aoaiDeploy: "", micCap: 6, aiCap: 600, exam: false, fun: true, sound: true, theme: "auto", dev: "" }, read(SK, {}));
if (!S.dev) { S.dev = rid(); }
export function saveSettings() { try { localStorage.setItem(SK, JSON.stringify(S)); } catch (e) {} }
saveSettings();

export const MIN = { l: 47, r: 48, w: 51, s: 54 };
const blank = () => ({ v: 1, epoch: 0, updated: 0, start: "", startAt: 0, time: {}, srs: {}, weak: {}, hist: {}, voice: [], done: {}, lessons: {}, seen: {}, tips: {}, games: {}, official: {}, gen: {}, use: {}, me: { name: "", at: 0 } });
// The last exam, the starting point of the course. Kept here with permission. at: 1, so any later edit or deletion wins.
const FIRST = { "2026-12-21-examen": { d: "2026-12-21", kind: "examen", l: 49, r: 40, w: 50, s: 49, o: 48, at: 1 } };
const fill = p => { const n = Object.assign(blank(), p); n.official = { ...FIRST, ...n.official }; return n; };
export let P = fill(read(PK, {}));
const subs = new Set(); export const onSave = f => subs.add(f);
export function save(silent) { P.updated = Date.now(); try { localStorage.setItem(PK, JSON.stringify(P)); } catch (e) {} if (!silent) subs.forEach(f => f()); }
export function replaceP(n) { P = fill(n); save(true); }

// Start again from zero. Monthly paid use and official scores stay. The new epoch makes this copy win over older ones on other devices.
export function resetProgress() { const { use, official, me, epoch } = P; replaceP({ use, official, me, epoch: Math.max(Date.now(), (epoch || 0) + 1) }); save(); }

const union = (a = [], b = [], cap = 250) => { const m = new Map(); for (const x of [...a, ...b]) m.set(x.at + "|" + (x.id || ""), x); return [...m.values()].sort((x, y) => x.at - y.at).slice(-cap); };
export function merge(a, b) {
  const o = blank(); a = Object.assign(blank(), a); b = Object.assign(blank(), b);
  if (a.epoch !== b.epoch) { const [n, old] = a.epoch > b.epoch ? [a, b] : [b, a]; return merge(n, { epoch: n.epoch, use: old.use, official: old.official, me: old.me }); }
  o.epoch = a.epoch; o.me = (b.me.at || 0) > (a.me.at || 0) ? b.me : a.me;
  const keys = f => new Set([...Object.keys(a[f]), ...Object.keys(b[f])]);
  for (const f of ["srs", "weak", "official"]) for (const k of keys(f)) { const x = a[f][k], y = b[f][k]; o[f][k] = !x ? y : !y ? x : (y.at || 0) > (x.at || 0) ? y : x; }
  for (const k of keys("hist")) o.hist[k] = union(a.hist[k], b.hist[k]);
  for (const k of keys("gen")) o.gen[k] = union(a.gen[k], b.gen[k], 30);
  o.voice = union(a.voice, b.voice, 200);
  o.seen = { ...a.seen, ...b.seen };
  for (const k of keys("games")) o.games[k] = Math.max(a.games[k] || 0, b.games[k] || 0);
  for (const f of ["done", "lessons"]) for (const k of keys(f)) o[f][k] = Object.assign({}, a[f][k], b[f][k]);
  // time and paid use are kept per device, so two devices add up instead of overwriting each other
  for (const f of ["time", "use", "tips"]) for (const k of keys(f)) { o[f][k] = {}; const x = a[f][k] || {}, y = b[f][k] || {}; for (const d of new Set([...Object.keys(x), ...Object.keys(y)])) o[f][k][d] = Math.max(x[d] || 0, y[d] || 0); }
  const s = (b.startAt || 0) > (a.startAt || 0) ? b : a; o.start = s.start; o.startAt = s.startAt; o.updated = Math.max(a.updated, b.updated);
  return o;
}

/* time in use */
const sum = o => Object.values(o || {}).reduce((x, y) => x + y, 0);
let act = Date.now(); export const touch = () => { act = Date.now(); };
export function startClock(cb) {
  ["pointerdown", "keydown", "scroll"].forEach(e => addEventListener(e, touch, { passive: true }));
  let n = 0;
  setInterval(() => { if (document.visibilityState !== "visible" || Date.now() - act > 180000) return; const t = P.time[todayKey()] || (P.time[todayKey()] = {}); t[S.dev] = (t[S.dev] || 0) + 15; save(++n % 8 !== 0); cb && cb(); }, 15000);
}
export const secOn = k => sum(P.time[k]);

// Days in a row with at least 10 minutes. Today only adds; it never breaks the count.
export function streak() { let n = secOn(todayKey()) >= 600 ? 1 : 0; for (let i = 1; secOn(addDays(todayKey(), -i)) >= 600; i++) n++; return n; }

/* paid use this month, all devices */
const ym = () => todayKey().slice(0, 7);
export function addUse(kind, n) { const k = ym() + ":" + kind, u = P.use[k] || (P.use[k] = {}); u[S.dev] = (u[S.dev] || 0) + n; save(); }
export const used = kind => sum(P.use[ym() + ":" + kind]);
export const micLeft = () => S.micCap * 3600 - used("mic");
export const aiLeft = () => S.aiCap - used("ai");

/* course week */
export function week() { return P.start ? Math.max(1, Math.floor(daysBetween(P.start, todayKey()) / 7) + 1) : 0; }
export function startCourse(k) { P.start = k; P.startAt = Date.now(); save(); }

/* attempts */
export function logHist(type, id, pct, extra = {}) { (P.hist[type] || (P.hist[type] = [])).push({ at: Date.now(), id, pct, ...extra }); P.hist[type] = P.hist[type].slice(-250); save(); }
export const tries = (type, id) => (P.hist[type] || []).filter(h => h.id === id);
export const lastAvg = (type, n = 6) => { const h = (P.hist[type] || []).filter(x => x.pct != null).slice(-n); return h.length ? Math.round(h.reduce((a, x) => a + x.pct, 0) / h.length) : null; };

// Unique things done, for the course percentage.
export function see(id) { if (!P.seen[id]) { P.seen[id] = 1; save(); } }
// Did he use the trick? Kept per device, like the time.
export function tipUsed(type, yes) { const u = P.tips[type + (yes ? ":y" : ":n")] || (P.tips[type + (yes ? ":y" : ":n")] = {}); u[S.dev] = (u[S.dev] || 0) + 1; save(); }
export const tipShare = type => { const get = k => Object.entries(P.tips).filter(([t]) => type ? t === type + k : t.endsWith(k)).reduce((a, [, v]) => a + sum(v), 0), y = get(":y"), n = get(":n"); return y + n ? { y, n, pct: Math.round(y / (y + n) * 100) } : null; };

/* spaced repetition */
const GAP = [0, 1, 3, 7, 14, 30];
export function grade(k, ok) { const c = P.srs[k] || (P.srs[k] = { box: 0 }); c.box = ok ? Math.min(5, c.box + 1) : 1; c.due = addDays(todayKey(), GAP[c.box]); c.at = Date.now(); save(); }
export const due = k => P.srs[k] && P.srs[k].due <= todayKey();
export function missWord(w, ctx) { const x = P.weak[w] || (P.weak[w] = { n: 0 }); x.n++; x.ok = 0; x.ctx = ctx; x.at = Date.now(); }
export function gradeWord(w, ok) { const x = P.weak[w]; if (!x) return; x.ok = ok ? (x.ok || 0) + 1 : 0; x.at = Date.now(); save(); }
export const weakWords = () => Object.entries(P.weak).filter(([, v]) => (v.ok || 0) < 3).sort((a, b) => b[1].n - a[1].n).map(([w, v]) => ({ w, ...v }));
