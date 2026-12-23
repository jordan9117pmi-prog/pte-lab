// Checks the scoring rules and every content file. Runs before each publish: node tools/test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as Q from "../js/score.js";
import { valid } from "../js/coach.js";
import EN from "../js/en.js";
const J = f => JSON.parse(readFileSync(new URL("../content/" + f + ".json", import.meta.url), "utf8")), T = J("tasks"), C = J("cards"), D = J("drills"), L = J("lessons");
const eq = assert.deepEqual;
eq(Q.scoreDictation("The results were published.", "the result were published").pts, 3); eq(Q.scoreDictation("The results were published.", "").pts, 0); eq(Q.scoreDictation("Don't stop.", "don’t stop").pts, 2);
assert(Q.formSWT("Trees cool the city, although they need water.").ok); assert(!Q.formSWT("Trees cool the city. They need water.").ok); assert(!Q.formSWT("Trees cool cities.").ok); assert(!Q.formSWT("TREES COOL THE CITY AND HELP PEOPLE.").ok); assert(!Q.formSWT(Array(76).fill("word").join(" ") + ".").ok); assert(Q.formSWT(Array(75).fill("word").join(" ") + ".").ok); assert(Q.formSWT("Costs rose by 2.5 percent in the city.").ok);
eq(Q.scoreHIW([1, 4, 7], [1, 4, 9]).pts, 1); eq(Q.scoreHIW([1], [2, 3]).pts, 0);
const h = Q.parseHIW("A [[big|small]], dog"); eq(h.toks, ["A", "big,", "dog"]); eq(h.wrong, [1]); eq(h.spoken, "A small, dog");
eq(Q.delivery([{ start: 0, end: 1 }, { start: 2.5, end: 3 }]).pauses, 1);
const ids = new Set(), one = (t, x) => { assert(x.id && !ids.has(x.id), "id repetido " + x.id); ids.add(x.id); assert(x.w >= 1 && x.w <= 12, x.id + " semana"); };
for (const [t, a] of Object.entries(T)) a.forEach(x => one(t, x));
T.swt.forEach(x => { const f = Q.formSWT(x.model); assert(f.ok, x.id + " modelo"); const n = Q.wordCount(x.text); assert(n >= 100 && n <= 300, x.id + " largo " + n); assert(x.points.length >= 3); });
T.rs.forEach(x => assert(Q.wordCount(x.t) >= 6 && Q.wordCount(x.t) <= 15, x.id)); T.di.filter(x => x.guide).forEach(x => { eq(x.guide.lines.length, 6, x.id); assert(!x.guide.wrong.some(w => x.guide.lines.includes(w)), x.id); });
eq([Q.repeatContent(8, 8, 0), Q.repeatContent(8, 8, 1), Q.repeatContent(4, 8, 0), Q.repeatContent(3, 8, 0), Q.repeatContent(1, 8, 0)], [3, 2, 2, 1, 0]);
T.ra.forEach(x => { const k = Q.parseAloud(x.t); assert(k.length >= 30 && k.length <= 60, x.id + " " + k.length); k.filter(y => y.hard).forEach(y => assert(x.hard[Q.norm(y.w)[0]], x.id + " " + y.w)); assert(!/[{}*]/.test(k.map(y => y.w).join(" ")), x.id); });
T.ro.forEach(x => { eq(x.c.length, x.s.length - 1); assert(!/^(This|These|They|It|However|But|Also)\b/.test(x.s[0]), x.id); x.c.forEach((c, i) => assert(x.s[i + 1].includes(c[0]) && c.length === 3, x.id)); assert(Q.wordCount(x.s.join(" ")) <= 110, x.id); }); T.sst.forEach(x => { eq([x.parts.length, x.sheet.length], [5, 5]); eq(Q.formTalk(x.model).pts, 2, x.id); });
eq([Q.scoreOrder([0, 1, 2, 3]), Q.scoreOrder([1, 0, 2, 3]), Q.scoreOrder([2, 3, 0, 1]), Q.scoreOrder([])], [3, 1, 2, 0]); eq([39, 40, 49, 50, 70, 71, 100, 101].map(n => Q.formTalk("word ".repeat(n) + ".").pts), [0, 1, 1, 2, 2, 1, 1, 0]);
J("boost").tricks.forEach(t => t.q.forEach(q => { eq(new Set(q.o).size, 4, q.s); assert(q.s.includes("___")); })); eq(Q.scoreDictation("They talked about it.", "They talk talks talked about it").pts, 4);
T.st.forEach(x => { eq(x.guide.lines.length, 4); assert(Q.wordCount(x.t) <= 60 && Q.wordCount(x.model) >= 45, x.id); }); T.es.forEach(x => { eq(Q.formEssay(x.model).pts, 2, x.id); eq(x.model.split("\n\n").length, 4); assert(["opinion", "proscons", "problem"].includes(x.kind)); ["because", "although", "if", "which"].forEach(j => assert(new RegExp("\\b" + j + "\\b", "i").test(x.model), x.id + " sin " + j)); });
eq([119, 120, 199, 200, 300, 301, 380, 381].map(n => Q.formEssay("word ".repeat(n) + ".").pts), [0, 1, 1, 2, 2, 1, 1, 0]); eq(Q.copied("one two three four five", "one two three four five six"), 100); eq(Q.copied("trees help our cities a lot", "trees cool the street"), 0);
T.swt.forEach(x => { eq(x.key.length, 2); x.key.flat().forEach(k => assert(x.text.split(/(?<=[.!?])\s+/).some(s => s.startsWith(k)), x.id + " " + k)); assert(["although", "because", "so"].includes(x.join[1])); }); T.sgd.forEach(x => x.sheet.forEach((l, i) => eq(Array.isArray(l), i % 2 === 1, x.id)));
J("boost").frames.forEach(f => assert(T[f.type] && f.ex.includes("|"), f.id));
{ const k = Q.parseAloud("The *very* small cat, sat"), w = (s, e) => ({ acc: 90, start: s, end: e }), no = { acc: null };
  eq(Q.flow(k, [w(0, .2), no, w(.3, .6), w(.6, 1), w(1.8, 2)]), { errors: 1, omitted: [1], stalls: [], extra: 0 });
  eq(Q.flow(k, [w(0, .2), no, w(1.5, 1.8), w(1.8, 2), w(2.1, 2.3)]).stalls[0].i, 1);
  eq(Q.flow(k, [w(0, .2), no, w(.6, .8), w(.8, 1), w(1, 1.2)], [0, 0, 1]).errors, 1); eq(Q.flow(k, [w(0, .2), w(.2, .3), w(.6, .8), w(.8, 1), w(1, 1.2)], [0, 0, 2]).errors, 2); }
["fibd", "fibw", "hiw"].forEach(t => T[t].forEach(x => assert(valid(t, { extra: [], ...x }), t + " " + x.id)));
T.fibd.forEach(x => eq(x.why.length, Q.parseDropdown(x.text).filter(p => p.opts).length, x.id));
T.wfd.forEach(x => assert(valid("wfd", x), x.id));
T.di.forEach(x => { const n = Q.wordCount(x.model); assert(n >= 45 && n <= 85, x.id + " modelo " + n); if (x.chart.series) x.chart.series.forEach(s => eq(s.d.length, x.chart.labels.length, x.id)); if (x.chart.type === "pie") eq(x.chart.series[0].d.reduce((a, b) => a + b), 100, x.id); });
T.rl.forEach(x => { const n = Q.wordCount(x.t); assert(n >= 120 && n <= 230, x.id + " largo " + n); assert(Q.wordCount(x.model) <= 95, x.id + " modelo"); });
T.sgd.forEach(x => { const n = Q.wordCount(x.turns.map(u => u.t).join(" ")); assert(n >= 130 && n <= 450, x.id + " " + n); eq(new Set(x.turns.map(u => u.name)).size, 3); assert(Q.wordCount(x.model) <= 250); });
C.forEach(c => { one("c", c); assert(/\[[^\]]+\]/.test(c.ex) && c.t && c.es, c.id); }); eq(new Set(C.map(c => c.t)).size, C.length);
D.forEach(d => { one("d", d); assert(d.pairs.length && d.lines.length); }); L.forEach(l => { one("l", l); assert(T[l.type], l.id); });
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { merge, P: P0, replaceP } = await import("../js/store.js"), KEY = "2026-12-21-examen";
eq(P0.official[KEY].d, "2026-12-21"); replaceP({ v: 1, official: { [KEY]: { gone: true, at: 5 } } }); eq((await import("../js/store.js")).P.official[KEY].gone, true); replaceP({ v: 1 });
const a = { v: 1, updated: 2, hist: { di: [{ at: 1, id: "x", pct: 50 }] }, time: { d: { A: 30 } }, srs: { c1: { box: 2, at: 5 } }, use: { m: { A: 10 } } }, b = { v: 1, updated: 1, hist: { di: [{ at: 1, id: "x", pct: 50 }, { at: 2, id: "y", pct: 70 }] }, time: { d: { B: 60 } }, srs: { c1: { box: 1, at: 9 } }, use: { m: { B: 5 } } }, m = merge(a, b);
eq(m.hist.di.length, 2); eq(m.time.d, { A: 30, B: 60 }); eq(m.srs.c1.box, 1); eq(m.use.m, { A: 10, B: 5 }); eq(merge(m, m).hist.di.length, 2);
const z = merge(a, { v: 1, epoch: 9, use: { m: { C: 1 } }, official: {} }); eq([z.epoch, z.hist, z.srs, z.time], [9, {}, {}, {}]); eq(z.use.m, { A: 10, C: 1 }); eq(merge({ v: 1, epoch: 9, hist: {} }, a).hist, {}); eq(merge(z, z).epoch, 9);
// Short tasks
const { TRAINERS, trainerName, tip, schedule, trickOf, enough, MOCK_A, MOCK_B, MOCK_SHORT } = await import("../js/course.js"), PR = await import("../js/progress.js");
eq([Q.scoreChoice(3, [true, true, false]).pts, Q.scoreChoice(3, [true, false, false]).pts, Q.scoreChoice(1, [false]).pts, Q.scoreChoice(1, [true]).pts], [1, 0, 0, 1]); assert(Q.heardAnswer("It is a pilot.", ["pilot"]) && !Q.heardAnswer("copilots", ["pilot"]));
for (const k of ["mr", "mm", "ls", "lm", "hc", "sm"]) T[k].forEach(x => { eq(new Set(x.o).size, x.o.length, x.id); assert(x.n < x.o.length && (k === "mm" || k === "lm" ? x.n > 1 : x.n === 1) && (x.t || x.text), x.id); }); T.lf.forEach(x => assert(Q.parseBank(x.text).filter(p => p.a).length >= 3, x.id)); T.as.forEach(x => assert(x.a.length, x.id));
eq(Q.voiceNotes({ words: ["The", "costs", "worked", "need", "houses", "this"].map((w, i) => ({ w, fin: i === 1 ? 20 : 90 })), wpm: 100 }), { ends: 3, weak: ["costs"], pace: "" });
// The plan: 84 days reach every exercise, card and lesson
{ const tries = {}, srs = new Set(), les = new Set(), kinds = new Set(Object.keys(T)), P0 = { done: {}, seen: {} }, big = [];
  for (let d = 0; d < 84; d++) {
    const w = Math.floor(d / 7) + 1, wd = d % 7, lesson = L.filter(l => l.w <= w && !les.has(l.id)).sort((a, b) => a.w - b.w)[0], plan = schedule({ w, wd, first: !d, lesson, drill: D[0], worst: ["di", "swt", "wfd"] }), min = plan.reduce((a, b) => a + b.min, 0);
    eq(new Set(plan.map(b => b.id)).size, plan.length); assert(min <= (wd > 4 ? 110 : 75) && min >= 40, `semana ${w} día ${wd}: ${min} min`); big.push(min);
    for (const b of plan) { if (b.kind === "lesson") les.add(b.lesson.id); if (b.kind === "rev") C.filter(c => c.w <= w && !srs.has(c.id)).slice(0, 5).forEach(c => srs.add(c.id)); if (b.kind === "trick") P0.seen["t-" + trickOf(P0, "x", d)] = 1; for (const [k, n] of b.mix || (b.kind === "sim" ? MOCK_SHORT : [])) { assert(kinds.has(k), k); T[k].filter(x => x.w <= w).sort((a, z) => (tries[a.id] || 0) - (tries[z.id] || 0)).slice(0, n).forEach(x => { tries[x.id] = (tries[x.id] || 0) + 1; }); } }
  }
  const left = Object.entries(T).map(([k, a]) => [k, a.filter(x => !tries[x.id]).length]).filter(x => x[1]); eq(left, [], "sin salir"); eq(srs.size, C.length, "tarjetas"); eq(les.size, L.length, "lecciones"); eq(Object.keys(P0.seen).length, TRAINERS.length); }
Object.keys(T).forEach(k => assert(tip(k), k)); TRAINERS.forEach(([id, k]) => assert(trainerName(id) && T[k], id)); [...MOCK_A, ...MOCK_B].forEach(([k, n]) => assert(T[k].length >= n, k)); assert(enough("orden", 3, 0) && !enough("orden", 2, 100) && enough("ensayo", 1, 100));
J("boost").ends.forEach(([s, a, b]) => assert(s.includes("___") && a && b && a !== b, s)); eq(["2", "4", "1.2", "0"].map(x => Q.rhythm(+x, 2)), ["good", "slow", "fast", ""]);
{ const tm = { "2026-01-30": 1, "2026-01-31": 1, "2026-02-01": 1, "2026-02-03": 1 }, m = PR.medals({ time: tm, voice: [], done: { a: { mockA: 1 }, b: { mockB: 1 } }, games: { a: 9 } }, { task: { done: 50, total: 640 } }, () => 12), g = id => m.find(x => x.id === id); assert(g("s3").got && !g("s7").got && g("s7").n === 3 && g("e50").got && g("m2").got && !g("g25").got); } eq(merge({ v: 1, games: { d: 3 } }, { v: 1, games: { d: 7, e: 1 } }).games, { d: 7, e: 1 });
// Course percentage and estimate
{ const items = PR.courseItems({ T, CARDS: C, LESSONS: L, DRILLS: D, TRAINERS: TRAINERS.map(x => x[0]) }), none = { hist: {}, srs: {}, lessons: {}, seen: {} }; eq(new Set(items.map(x => x.id)).size, items.length); eq(PR.course(items, none).pct, 0);
  eq(PR.course(items, { ...none, seen: { di1: 1 }, hist: { di: [{ id: "di1" }, { id: "di1" }, { id: "di2" }] }, srs: { c1: {}, "sp-x": {} } }).done, 3); eq(PR.course(items, { ...none, seen: Object.fromEntries(items.map(x => [x.id, 1])) }).pct, 100);
  const TY = { a: { w: { l: 60 } }, b: { w: { l: 40, r: 100 } } }, at = Date.parse("2026-02-01"), h = (f, n = 8, t0 = at) => Array.from({ length: n }, (_, i) => ({ id: "q" + t0 + i, at: t0 + i * 1000, pct: f(i) })), of = { x: { d: "2026-01-01", l: 49, r: 40, w: 50, s: 49 } };
  eq(PR.estimate(TY, { official: {}, hist: {} }), null); let e = PR.estimate(TY, { official: of, hist: {} }).skills; eq([e.l.ready, e.l.miss[0].type, e.l.miss[0].left], [false, "a", 4]);
  e = PR.estimate(TY, { official: of, hist: { a: h(i => i < 4 ? 40 : 70) } }).skills; assert(e.l.ready && e.l.mid === 58 && e.l.lo < 58 && e.l.hi > 58, JSON.stringify(e.l)); assert(!e.r.ready);
  eq(PR.estimate(TY, { official: of, hist: { a: h(() => 60) } }).skills.l.mid, 49); eq(PR.estimate(TY, { official: of, hist: { a: h(i => i < 4 ? 40 : 70).map(x => ({ ...x, id: "same" })) } }).skills.l.ready, false); eq(PR.estimate(TY, { official: of, hist: { a: h(() => 60).map(x => ({ ...x, src: "self" })) } }).skills.l.ready, false);
  e = PR.estimate(TY, { official: { ...of, y: { d: "2026-03-01", l: 55, r: 45, w: 50, s: 49 } }, hist: { a: [...h(i => i < 4 ? 40 : 70), ...h(i => i < 4 ? 50 : 80, 8, Date.parse("2026-03-10"))] } }).skills; assert(e.l.tuned && e.l.mid === 61, JSON.stringify(e.l)); }
eq(merge({ v: 1, seen: { a: 1 }, tips: { "di:y": { A: 2 } } }, { v: 1, seen: { b: 1 }, tips: { "di:y": { B: 1 } } }).seen, { a: 1, b: 1 }); eq(merge({ v: 1, tips: { "di:y": { A: 2 } } }, { v: 1, tips: { "di:y": { A: 1, B: 1 } } }).tips, { "di:y": { A: 2, B: 1 } });
// English: every tr("...") in the code has a translation, and every lesson, sound, card and reason too
const E = J("en"), keys = new Set();
for (const f of ["app", "tasks", "speech", "coach", "sync", "score", "fun", "lab", "boost", "aloud", "strategy", "writing", "scene", "tabs", "buddy", "puzzles", "short", "voice", "progress", "course", "play"]) { const s = readFileSync(new URL("../js/" + f + ".js", import.meta.url), "utf8"); for (const m of s.matchAll(/\btr\("([^"]+)"\)/g)) keys.add(m[1]); }
keys.forEach(k => assert(k in EN, "sin inglés: " + k)); for (const [k, v] of Object.entries(EN)) { eq(v.split("{}").length, k.split("{}").length, k); assert(!/[áéíóúñ¿¡]/.test(v), v); }
L.forEach(l => { const e = E.lessons[l.id]; assert(e?.title, l.id); eq(e.body.map(x => /^[#*]?/.exec(x)[0]), l.body.map(x => /^[#*]?/.exec(x)[0]), l.id); }); D.forEach(d => assert(E.drills[d.id]?.tip && E.drills[d.id].title, d.id)); T.fibd.forEach(x => eq(E.why[x.id]?.length, x.why.length, x.id));
C.forEach(c => assert(E.cards[c.id] && !E.cards[c.id].includes(c.t), c.id)); eq(new Set(C.map(c => E.cards[c.id])).size, C.length);
console.log("Pruebas correctas:", Object.entries(T).map(([k, v]) => k + " " + v.length).join(", ") + `, tarjetas ${C.length}, sonidos ${D.length}, lecciones ${L.length}`);
