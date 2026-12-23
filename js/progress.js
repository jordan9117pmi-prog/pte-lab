// Course progress and the app's own estimate. Pure functions, covered by tools/test.mjs.

// Every exercise, card, lesson, sound and trainer counts once. Repeating never adds.
export function courseItems({ T, CARDS, LESSONS, DRILLS, TRAINERS }) {
  return [...Object.entries(T).flatMap(([type, a]) => a.map(x => ({ id: x.id, w: x.w, kind: "task", type }))), ...CARDS.map(x => ({ id: x.id, w: x.w, kind: "card" })), ...LESSONS.map(x => ({ id: x.id, w: x.w, kind: "lesson" })), ...DRILLS.map(x => ({ id: x.id, w: x.w, kind: "sound" })), ...TRAINERS.map((id, i) => ({ id: "t-" + id, w: Math.min(12, i + 1), kind: "trainer" }))];
}
export function course(items, P) {
  const tried = new Set(Object.values(P.hist).flatMap(a => a.map(h => h.id)));
  const has = x => !!P.seen[x.id] || (x.kind === "card" ? !!P.srs[x.id] : x.kind === "lesson" ? !!P.lessons[x.id] : x.kind === "task" && tried.has(x.id));
  const weeks = Array.from({ length: 12 }, () => ({ done: 0, total: 0 })), kinds = {}; let done = 0;
  for (const x of items) { const k = kinds[x.kind] || (kinds[x.kind] = { done: 0, total: 0 }), w = weeks[x.w - 1], y = has(x) ? 1 : 0; k.total++; w.total++; k.done += y; w.done += y; done += y; }
  return { done, total: items.length, pct: items.length ? Math.floor(done / items.length * 1000) / 10 : 0, weeks, kinds };
}

const mean = a => a.reduce((x, y) => x + y, 0) / a.length, NEED = 4;
export const day = k => new Date(k + "T00:00:00").getTime();
// How much the first tries of new questions improved between two moments, by skill. Repeated questions and self checks are left out.
function gain(TYPES, P, skill, from, to = Infinity) {
  let sum = 0, cover = 0, all = 0, n = 0; const miss = [];
  for (const [type, t] of Object.entries(TYPES)) {
    const w = t.w[skill]; if (!w) continue; all += w;
    const seen = new Set(), first = (P.hist[type] || []).filter(h => { if (h.pct == null || seen.has(h.id)) return false; seen.add(h.id); return h.src !== "self" && h.at >= from && h.at < to; });
    if (first.length < NEED) { miss.push({ type, left: NEED - first.length, w }); continue; }
    const k = Math.min(4, Math.ceil(first.length / 2)); sum += w * (mean(first.slice(-k).map(h => h.pct)) - mean(first.slice(0, k).map(h => h.pct))); cover += w; n += first.length;
  }
  return { gain: cover ? sum / cover : 0, cover: all ? cover / all : 0, n, miss: miss.sort((a, b) => b.w - a.w) };
}
// Starts at the last official score and moves with practice. rate: exam points for each point gained in the app. It is an assumption
// (0.3) until there are two official results; from then on it is learned from them, always between 0.1 and 0.8.
export function estimate(TYPES, P) {
  const off = Object.values(P.official).filter(x => !x.gone).sort((a, b) => a.d < b.d ? -1 : 1), last = off[off.length - 1]; if (!last) return null;
  const out = {};
  for (const s of ["l", "r", "w", "s"]) {
    let rate = .3, tuned = false;
    if (off.length > 1) { const prev = off[off.length - 2], g = gain(TYPES, P, s, day(prev.d), day(last.d)); if (g.cover >= .5 && g.gain >= 5) { rate = Math.max(.1, Math.min(.8, (last[s] - prev[s]) / g.gain)); tuned = true; } }
    const g = gain(TYPES, P, s, day(last.d)), mid = last[s] + Math.max(-6, Math.min(15, g.gain * rate)), half = Math.max(3, Math.round(4 + (1 - g.cover) * 5 - Math.min(2, g.n / 60) + (tuned ? -1 : 1))), lim = x => Math.max(10, Math.min(90, Math.round(x)));
    out[s] = { from: last[s], ready: g.cover >= .5, cover: g.cover, lo: lim(mid - half), hi: lim(mid + half), mid: lim(mid), miss: g.miss, tuned };
  }
  return { last, skills: out };
}

// Medals for real work. Everything comes from the progress itself, so they sync and nothing is lost.
export function medals(P, kinds, minutes) {
  const days = Object.keys(P.time).filter(k => minutes(k) >= 10).sort(); let run = 0, best = 0, prev = 0;
  for (const k of days) { const d = Math.round(day(k) / 864e5); run = d - prev === 1 ? run + 1 : 1; prev = d; best = Math.max(best, run); }
  const ex = kinds.task?.done || 0, fluent = P.voice.filter(v => v.type !== "drill" && v.flu >= 70).length, all = Object.values(P.done), mock = ["mockA", "mockB"].filter(k => all.some(d => d[k])).length;
  return [["d1", "hoy", days.length, 1], ["s3", "fire", best, 3], ["s7", "fire", best, 7], ["s21", "fire", best, 21], ["e50", "tareas", ex, 50], ["e200", "tareas", ex, 200], ["e640", "tareas", ex, kinds.task?.total || 640], ["x100", "repaso", kinds.card?.done || 0, 100], ["t12", "rapido", kinds.trainer?.done || 0, kinds.trainer?.total || 12], ["f20", "speak", fluent, 20], ["g25", "rapido", Math.max(0, ...Object.values(P.games)), 25], ["m2", "avance", mock, 2]].map(([id, icon, n, goal]) => ({ id, icon, n: Math.min(n, goal), goal, got: n >= goal }));
}
