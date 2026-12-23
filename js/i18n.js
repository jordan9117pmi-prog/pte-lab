// App language. Spanish is the source text; js/en.js holds the English for each string and content/en.json the lessons.
// tr("Hoy") translates a string and tr`Semana ${n}` one with values, listed there as "Semana {}".
import { S, saveSettings } from "./store.js";
import EN from "./en.js";
export const lang = S.lang === "en" ? "en" : "es";
export function tr(s, ...v) {
  const key = Array.isArray(s) ? s.join("{}") : s, out = lang === "en" ? EN[key] ?? key : key;
  let i = 0; return Array.isArray(s) ? out.replace(/\{\}/g, () => v[i++]) : out;
}
// Picks one side of a [Spanish, English] pair from content/boost.json and content/lab.json.
export const two = p => Array.isArray(p) ? p[lang === "en" ? 1 : 0] : p;
export function setLang(l) { S.lang = l; saveSettings(); location.reload(); }

// English versions of our own Spanish content. Ids match the content files.
export function localize({ tasks, cards, drills, lessons }, en) {
  for (const l of lessons) Object.assign(l, en.lessons[l.id]);
  for (const d of drills) Object.assign(d, en.drills[d.id]);
  for (const c of cards) c.es = en.cards[c.id] ?? c.es;
  for (const x of tasks.fibd) x.why = en.why[x.id] ?? x.why;
}
