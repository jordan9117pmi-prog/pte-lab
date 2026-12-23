// Scoring that follows the public PTE Academic Score Guide rules. Pure functions, covered by tools/test.mjs.
import { tr } from "./i18n.js";
export const words = s => String(s || "").trim().split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w));
export const wordCount = s => words(s).length;
export const norm = s => String(s || "").toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9'\s-]/g, " ").split(/\s+/).map(w => w.replace(/^['-]+|['-]+$/g, "")).filter(Boolean);

// Longest common subsequence between target and typed/said words.
export function align(target, said) {
  const T = norm(target), S = norm(said), L = Array.from({ length: T.length + 1 }, () => Array(S.length + 1).fill(0));
  for (let i = T.length - 1; i >= 0; i--) for (let j = S.length - 1; j >= 0; j--) L[i][j] = T[i] === S[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < T.length) {
    if (j < S.length && T[i] === S[j]) { out.push({ w: T[i], ok: true }); i++; j++; }
    else if (j < S.length && L[i][j + 1] >= L[i + 1][j]) j++;
    else { out.push({ w: T[i], ok: false }); i++; }
  }
  return out;
}
// Write from Dictation: 1 per correct word spelled correctly.
export function scoreDictation(target, typed) { const w = align(target, typed); return { pts: w.filter(x => x.ok).length, max: w.length, words: w }; }

// Sentence count that ignores decimals and common abbreviations.
export function sentences(s) {
  const t = String(s || "").trim().replace(/\b(e\.g|i\.e|etc|dr|mr|mrs|ms|vs)\./gi, "$1").replace(/(\d)\.(\d)/g, "$1$2");
  return t.split(/[.!?]+(?=\s|$)/).filter(x => /[A-Za-z]/.test(x)).length;
}
// Summarize Written Text form: one complete sentence, 5 to 75 words, not in capitals.
export function formSWT(s) {
  const n = wordCount(s), k = sentences(s), caps = /[A-Z]/.test(s) && !/[a-z]/.test(s), issues = [];
  if (n < 5) issues.push(tr("Menos de 5 palabras.")); if (n > 75) issues.push(tr("Más de 75 palabras."));
  if (k > 1) issues.push(tr("Hay más de una oración.")); if (caps) issues.push(tr("Está todo en mayúsculas."));
  if (!/[.!?]["')]*\s*$/.test(String(s))) issues.push(tr("Falta el punto final (no anula la forma, pero corrígelo)."));
  return { ok: n >= 5 && n <= 75 && k === 1 && !caps, n, k, issues };
}
// Write Essay form: 200 to 300 words is worth 2, 120 to 199 or 301 to 380 is worth 1, anything else 0.
export function formEssay(s) {
  const n = wordCount(s), caps = /[A-Z]/.test(s) && !/[a-z]/.test(s), none = n > 0 && !/[.!?]/.test(s), issues = [];
  const pts = caps || none ? 0 : n >= 200 && n <= 300 ? 2 : n >= 120 && n <= 380 ? 1 : 0;
  if (n < 200) issues.push(n < 120 ? tr("Menos de 120 palabras: la forma vale 0.") : tr("Menos de 200 palabras: la forma vale 1 de 2.")); if (n > 300) issues.push(n > 380 ? tr("Más de 380 palabras: la forma vale 0.") : tr("Más de 300 palabras: la forma vale 1 de 2."));
  if (caps) issues.push(tr("Está todo en mayúsculas.")); if (none) issues.push(tr("No tiene puntuación."));
  return { pts, n, issues };
}
// Summarize Spoken Text form: 50 to 70 words is worth 2, 40 to 49 or 71 to 100 is worth 1, anything else 0.
export function formTalk(s) {
  const n = wordCount(s), caps = /[A-Z]/.test(s) && !/[a-z]/.test(s), none = n > 0 && !/[.!?]/.test(s), issues = [];
  const pts = caps || none ? 0 : n >= 50 && n <= 70 ? 2 : n >= 40 && n <= 100 ? 1 : 0;
  if (n < 50) issues.push(n < 40 ? tr("Menos de 40 palabras: la forma vale 0.") : tr("Menos de 50 palabras: la forma vale 1 de 2.")); if (n > 70) issues.push(n > 100 ? tr("Más de 100 palabras: la forma vale 0.") : tr("Más de 70 palabras: la forma vale 1 de 2."));
  if (caps) issues.push(tr("Está todo en mayúsculas.")); if (none) issues.push(tr("No tiene puntuación."));
  return { pts, n, issues };
}
// Reorder Paragraph: 1 for each pair of neighbours in the right order. order holds the original positions.
export const scoreOrder = order => order.filter((x, i) => i && x === order[i - 1] + 1).length;
// Share of the answer, in %, that repeats five or more words in a row from the source.
export function copied(answer, source) {
  const a = norm(answer), src = " " + norm(source).join(" ") + " ", hit = new Set();
  for (let i = 0; i + 5 <= a.length; i++) if (src.includes(" " + a.slice(i, i + 5).join(" ") + " ")) for (let k = i; k < i + 5; k++) hit.add(k);
  return a.length ? Math.round(hit.size / a.length * 100) : 0;
}
// Highlight Incorrect Words: +1 right, -1 wrong, never below 0.
export function scoreHIW(wrongIdx, chosen) {
  const W = new Set(wrongIdx); let hit = 0, bad = 0;
  for (const c of chosen) W.has(c) ? hit++ : bad++;
  return { hit, bad, missed: W.size - hit, pts: Math.max(0, hit - bad), max: W.size };
}
// "text {{right|wrong|wrong|wrong}} text" and "text [[word]] text"
export function parseDropdown(t) { return t.split(/(\{\{[^}]+\}\})/).map(p => p.startsWith("{{") ? { opts: p.slice(2, -2).split("|").map(x => x.trim()) } : p); }
export function parseBank(t) { return t.split(/(\[\[[^\]]+\]\])/).map(p => p.startsWith("[[") ? { a: p.slice(2, -2).trim() } : p); }
// "the [[shown|spoken]] word": tokens for the screen, and what the voice says.
export function parseHIW(t) {
  const toks = [], wrong = [], pairs = {};
  for (const m of t.matchAll(/\[\[([^|\]]+)\|([^\]]+)\]\](\S*)|(\S+)/g)) {
    if (m[1]) { wrong.push(toks.length); pairs[toks.length] = [m[1], m[2]]; toks.push(m[1] + (m[3] || "")); } else toks.push(m[4]);
  }
  return { toks, wrong, pairs, spoken: t.replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, "$1") };
}
// Speed and long pauses from recognised word timings (seconds).
export function delivery(ws) {
  if (!ws.length) return { wpm: 0, pauses: 0 };
  const span = ws[ws.length - 1].end - ws[0].start; let pauses = 0;
  for (let i = 1; i < ws.length; i++) if (ws[i].start - ws[i - 1].end > 0.8) pauses++;
  return { wpm: span > 1 ? Math.round(ws.length / span * 60) : 0, pauses };
}
// Read Aloud text: "*hard* reduc{ed} cost{s}." to tokens for the screen.
export function parseAloud(t) {
  return t.trim().split(/\s+/).map(x => { const hard = x.includes("*"), y = x.replace(/\*/g, ""), m = /\{([^}]+)\}/.exec(y); return { w: y.replace(/[{}]/g, ""), hard, end: m ? m[1] : "", at: m ? m.index : 0 }; });
}
// Compares a reading with the text. line: one entry per word (acc null when it was not heard); extra[i]: words added before word i.
// A changed word is one error, not two. A stall is a gap over 0.6 s that is not at punctuation.
export function flow(toks, line, extra = []) {
  let errors = 0, om = 0, ins = 0, prev = -1; const omitted = [], stalls = [];
  for (let i = 0; i <= toks.length; i++) {
    ins += extra[i] || 0; const w = line[i];
    if (i < toks.length && (!w || w.acc == null)) { om++; omitted.push(i); continue; }
    errors += Math.max(om, ins); om = ins = 0; if (i === toks.length) break;
    if (prev >= 0) { const gap = w.start - line[prev].end, soft = toks.slice(prev, i).some(k => /[.,;:]$/.test(k.w)); if (gap > (soft ? 1.2 : .6)) stalls.push({ i: i - prev > 1 ? prev + 1 : i, gap }); }
    prev = i;
  }
  return { errors, omitted, stalls, extra: extra.reduce((a, b) => a + (b || 0), 0) };
}
const COMMON = new Set("about after again also although because been before being could every from have having here into just like many more most much only other over same should some such than that their them then there these they thing things this those through today very want were what when where which while will with would your".split(" "));
// Content words of a talk, without repeats.
export const keyWords = t => [...new Set(norm(t).filter(w => w.length > 3 && !COMMON.has(w) && !w.includes("'")))];
// Repeat Sentence content, following the public rubric: 3 all words in order, 2 at least half, 1 less than half, 0 almost nothing.
export function repeatContent(right, total, extra) { return !total || right < 2 && total > 3 ? 0 : right === total && !extra ? 3 : right / total >= .5 ? 2 : 1; }
// Multiple choice: several answers lose 1 for each wrong option, never below 0.
export function scoreChoice(n, picked) { const hit = picked.filter(Boolean).length, bad = picked.length - hit; return { hit, bad, pts: n > 1 ? Math.max(0, hit - bad) : hit }; }
// Answer Short Question: any accepted answer, said as whole words.
export const heardAnswer = (text, accepted) => { const s = " " + norm(text).join(" ") + " "; return accepted.some(a => s.includes(" " + norm(a).join(" ") + " ")); };
// Endings in -s and -ed, and pace. fin is Azure's mark for the last sound of a word, when it sends one.
const ENDS = /(?:[^su]s|es|[^e]ed)$/, NOT = new Set("this his is was has does goes less its yes gas bus plus always perhaps besides need speed seed feed indeed bed red led".split(" "));
export function voiceNotes({ words: ws, wpm }) {
  const e = ws.map(x => ({ ...x, k: norm(x.w)[0] || "" })).filter(x => x.k.length > 3 && ENDS.test(x.k) && !NOT.has(x.k) && x.fin != null);
  return { ends: e.length, weak: [...new Set(e.filter(x => x.fin < 50).map(x => x.k))].slice(0, 5), pace: ws.length < 12 || !wpm ? "" : wpm < 95 ? "slow" : wpm > 175 ? "fast" : "good" };
}
// Length of a spoken sentence against the model, in seconds. The limits are this app's.
export const rhythm = (mine, model) => !mine || !model ? "" : mine > model * 1.25 ? "slow" : mine < model * .75 ? "fast" : "good";
export const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
