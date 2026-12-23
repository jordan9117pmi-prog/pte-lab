// Pronunciation Lab: ear training, sounds, exam words, numbers, linked speech, your own sentence and your weak spots.
import { el, shuffle } from "./util.js";
import { P, save } from "./store.js";
import { play, hasAzure } from "./speech.js";
import { sayCard } from "./tasks.js";
import { echo } from "./play.js";
import { react, icon } from "./fun.js";
import { tr, two } from "./i18n.js";

const btn = (label, fn, cls = "") => el("button", { type: "button", class: "btn " + cls, onclick: fn }, label);
// Averages by set and by word come from the recordings themselves, so they sync with the rest of the progress.
export const setAvg = id => { const a = P.voice.filter(v => v.id === id && v.type === "drill" && v.acc != null).slice(-10); return a.length ? Math.round(a.reduce((x, v) => x + v.acc, 0) / a.length) : null; };
export function lowWords() {
  const m = new Map(); for (const v of P.voice) for (const [w, a] of v.low || []) { const x = m.get(w) || { w, n: 0, sum: 0 }; x.n++; x.sum += a; m.set(w, x); }
  return [...m.values()].map(x => ({ ...x, avg: Math.round(x.sum / x.n) })).sort((a, b) => b.n - a.n || a.avg - b.avg).slice(0, 12);
}
function tile(href, ic, title, sub, avg) { return el("a", { class: "tcard g-speak", href }, el("span", { class: "tic" }, icon(ic)), el("b", null, title), el("span", { class: "muted small" }, sub), avg == null ? null : el("span", { class: "meter" }, el("i", { style: "width:" + avg + "%" }), el("em", null, avg + "%"))); }

function ear(DRILLS) {
  const all = DRILLS.flatMap(d => d.pairs.map(p => ({ p, d }))), qs = shuffle(all).slice(0, 10), box = el("div", { class: "stage" }); let i = 0, good = 0;
  const next = () => {
    if (i >= qs.length) { react(good * 10); return box.replaceChildren(el("h2", null, tr`${good} de ${qs.length}`), el("p", null, tr("Las que fallaste son los sonidos que más te conviene grabar.")), el("div", { class: "row" }, btn(tr("Otra ronda"), () => box.replaceWith(ear(DRILLS)), "primary"))); }
    const { p, d } = qs[i++], ans = Math.random() < .5 ? 0 : 1, say = () => play({ v: "au", t: p[ans] }), foot = el("div", { "aria-live": "polite" }); let done = false;
    const opts = p.map((w, k) => btn(w, e => { if (done) return; done = true; const ok = k === ans; if (ok) good++; e.currentTarget.classList.add(ok ? "goodb" : "badb"); if (!ok) opts[ans].classList.add("goodb"); if (i < qs.length) react(ok ? 100 : 0); const nb = btn(tr("Siguiente →"), next, "primary"); foot.replaceChildren(el("p", { class: "muted" }, d.title), el("div", { class: "row" }, p.map(x => btn("▶ " + x, () => play({ v: "au", t: x }))), nb)); }, "opt en big2"));
    box.replaceChildren(el("p", { class: "muted" }, i + " / " + qs.length), el("h2", null, tr("¿Qué palabra oyes?")), el("div", { class: "row" }, btn(tr("▶ Escuchar"), say, "primary")), el("div", { class: "pair" }, opts), foot); say();
  };
  next(); return box;
}

export function lab(id, { DRILLS, LAB, RS, show, drill, go }) {
  const back = el("p", null, el("a", { href: "#lab" }, "← " + tr("Laboratorio"))), d = DRILLS.find(x => x.id === id), set = LAB.find(x => x.id === id);
  if (d) { const box = el("div"); show(back, box); return drill(box, d, () => go("#lab")); }
  if (id === "oido") return show(back, el("h1", null, tr("Entrena el oído")), el("p", { class: "muted" }, tr("Oye una palabra y elige cuál fue. Si no oyes la diferencia, es muy difícil decirla.")), ear(DRILLS));
  if (set) return show(back, el("h1", null, two(set.title)), el("p", null, two(set.tip)), set.items.map(x => el("div", { class: "labitem" }, el("p", { class: "guide" }, el("b", { class: "en" }, x.g), x.n ? el("span", { class: "muted" }, " · " + two(x.n)) : null), sayCard(x.t, { id }), x.ex ? el("details", null, el("summary", null, tr("Úsala en una frase")), sayCard(x.ex, { id })) : null)));
  if (id === "eco") return echo(RS, { show, go });
  if (id === "mia") {
    const ta = el("textarea", { class: "txt", rows: 2, maxlength: 200, placeholder: "Type any sentence in English…", "aria-label": tr("Tu frase") }), out = el("div");
    return show(back, el("h1", null, tr("Tu propia frase")), el("p", { class: "muted" }, tr("Escribe algo que quieras decir bien: una frase del trabajo o una parte de tu respuesta.")), ta, el("div", { class: "row" }, btn(tr("Practicar esta frase"), () => { const t = ta.value.replace(/\s+/g, " ").trim(); if (t) out.replaceChildren(sayCard(t, { id: "mia" })); }, "primary")), out);
  }
  if (id === "flojas") { const w = lowWords(); return show(back, el("h1", null, tr("Mis palabras flojas")), el("p", { class: "muted" }, tr("Salen de tus grabaciones: son las que Azure entendió peor.")), w.length ? w.map(x => el("div", { class: "labitem" }, el("p", { class: "guide muted" }, tr`promedio ${x.avg}%, ${x.n} veces`), sayCard(x.w, { id: "flojas" }))) : el("p", { class: "box" }, tr("Todavía no hay ninguna. Graba algunas frases y vuelve."))); }
  const n = lowWords().length;
  show(el("h1", null, tr("Laboratorio de pronunciación")), el("p", null, tr("En las respuestas habladas, pronunciación y fluidez valen hasta 10 puntos de 16. Oye, graba y repite solo las palabras en rojo.")),
    hasAzure() ? null : el("p", { class: "box warn" }, tr("Sin la clave de voz de Azure puedes oír y grabarte, pero no verás la calificación. "), el("a", { href: "#ajustes" }, tr("Ir a Ajustes"))),
    el("div", { class: "grid" }, tile("#lab/oido", "listen", tr("Entrena el oído"), tr("10 preguntas rápidas")), tile("#lab/flojas", "rapido", tr("Mis palabras flojas"), n ? tr`${n} para repetir` : tr("Se llena con tus grabaciones")), tile("#lab/eco", "listen", tr("Eco"), tr("Copia el ritmo y la entonación")), tile("#lab/mia", "speak", tr("Tu propia frase"), tr("Escribe lo que quieras decir"))),
    el("h2", null, tr("Para el examen")), el("div", { class: "grid" }, LAB.map(s => tile("#lab/" + s.id, "speak", two(s.title), two(s.sub), setAvg(s.id)))),
    el("h2", null, tr("Sonidos difíciles para quien habla español")), el("div", { class: "grid" }, DRILLS.map(x => tile("#lab/" + x.id, "speak", x.title, x.pairs.slice(0, 2).map(q => q.join(" / ")).join(" · "), setAvg(x.id)))),
    el("p", { class: "muted small" }, tr("El porcentaje es la guía de Azure de tus últimas 10 grabaciones. No es un puntaje PTE.")));
}
