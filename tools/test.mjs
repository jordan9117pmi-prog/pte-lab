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
T.rs.forEach(x => assert(Q.wordCount(x.t) >= 6 && Q.wordCount(x.t) <= 15, x.id)); eq(T.di.filter(x => x.guide).length, 9); T.di.filter(x => x.guide).forEach(x => { eq(x.guide.lines.length, 6, x.id); assert(!x.guide.wrong.some(w => x.guide.lines.includes(w)), x.id); });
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
T.di.forEach(x => { const n = Q.wordCount(x.model); assert(n >= 50 && n <= 100, x.id + " modelo " + n); if (x.chart.series) x.chart.series.forEach(s => eq(s.d.length, x.chart.labels.length, x.id)); if (x.chart.type === "pie") eq(x.chart.series[0].d.reduce((a, b) => a + b), 100, x.id); });
T.rl.forEach(x => { const n = Q.wordCount(x.t); assert(n >= 120 && n <= 230, x.id + " largo " + n); assert(Q.wordCount(x.model) <= 95, x.id + " modelo"); });
T.sgd.forEach(x => { const n = Q.wordCount(x.turns.map(u => u.t).join(" ")); assert(n >= 130 && n <= 450, x.id + " " + n); eq(new Set(x.turns.map(u => u.name)).size, 3); assert(Q.wordCount(x.model) <= 250); });
C.forEach(c => { one("c", c); assert(/\[[^\]]+\]/.test(c.ex) && c.t && c.es, c.id); }); eq(new Set(C.map(c => c.t)).size, C.length);
D.forEach(d => { one("d", d); assert(d.pairs.length && d.lines.length); }); L.forEach(l => { one("l", l); assert(T[l.type], l.id); });
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { merge } = await import("../js/store.js");
const a = { v: 1, updated: 2, hist: { di: [{ at: 1, id: "x", pct: 50 }] }, time: { d: { A: 30 } }, srs: { c1: { box: 2, at: 5 } }, use: { m: { A: 10 } } }, b = { v: 1, updated: 1, hist: { di: [{ at: 1, id: "x", pct: 50 }, { at: 2, id: "y", pct: 70 }] }, time: { d: { B: 60 } }, srs: { c1: { box: 1, at: 9 } }, use: { m: { B: 5 } } }, m = merge(a, b);
eq(m.hist.di.length, 2); eq(m.time.d, { A: 30, B: 60 }); eq(m.srs.c1.box, 1); eq(m.use.m, { A: 10, B: 5 }); eq(merge(m, m).hist.di.length, 2);
const z = merge(a, { v: 1, epoch: 9, use: { m: { C: 1 } }, official: {} }); eq([z.epoch, z.hist, z.srs, z.time], [9, {}, {}, {}]); eq(z.use.m, { A: 10, C: 1 }); eq(merge({ v: 1, epoch: 9, hist: {} }, a).hist, {}); eq(merge(z, z).epoch, 9);
// English: every tr("...") in the code has a translation, and every lesson, sound, card and reason too
const E = J("en"), keys = new Set();
for (const f of ["app", "tasks", "speech", "coach", "sync", "score", "fun", "lab", "boost", "aloud", "strategy", "writing", "buddy", "puzzles"]) { const s = readFileSync(new URL("../js/" + f + ".js", import.meta.url), "utf8"); for (const m of s.matchAll(/\btr\("([^"]+)"\)/g)) keys.add(m[1]); }
keys.forEach(k => assert(k in EN, "sin inglés: " + k)); for (const [k, v] of Object.entries(EN)) { eq(v.split("{}").length, k.split("{}").length, k); assert(!/[áéíóúñ¿¡]/.test(v), v); }
L.forEach(l => { const e = E.lessons[l.id]; assert(e?.title, l.id); eq(e.body.map(x => /^[#*]?/.exec(x)[0]), l.body.map(x => /^[#*]?/.exec(x)[0]), l.id); }); D.forEach(d => assert(E.drills[d.id]?.tip && E.drills[d.id].title, d.id)); T.fibd.forEach(x => eq(E.why[x.id]?.length, x.why.length, x.id));
C.forEach(c => assert(E.cards[c.id] && !E.cards[c.id].includes(c.t), c.id)); eq(new Set(C.map(c => E.cards[c.id])).size, C.length);
console.log("Pruebas correctas:", Object.entries(T).map(([k, v]) => k + " " + v.length).join(", ") + `, tarjetas ${C.length}, sonidos ${D.length}, lecciones ${L.length}`);
