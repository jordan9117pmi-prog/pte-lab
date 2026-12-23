// Quick wins: what to do first, given the learner's own scores, the published weights and the scoring rules.
import { el, shuffle } from "./util.js";
import { P, MIN, save, grade } from "./store.js";
import { play } from "./speech.js";
import { TYPES, sayCard, flowTraining } from "./tasks.js";
import { images, lecture, discussion, situation } from "./strategy.js";
import { order as ordering, combos, tricks, talk, variants, known as mastered } from "./puzzles.js";
import { summary, essay } from "./writing.js";
import { react, icon, party } from "./fun.js";
import { norm } from "./score.js";
import { tr, two } from "./i18n.js";

const btn = (label, fn, cls = "") => el("button", { type: "button", class: "btn " + cls, onclick: fn }, label);
const N = { l: "Listening", r: "Reading", w: "Writing", s: "Speaking" };
export const lastScore = () => Object.values(P.official).filter(x => !x.gone).sort((a, b) => a.d < b.d ? 1 : -1)[0];
// Our own ordering, not Pearson's: weight of the task in each skill x points still missing (plus 2 of margin).
export function ranked() {
  const o = lastScore(), need = k => o ? Math.max(1, MIN[k] + 2 - o[k]) : 5;
  const a = Object.entries(TYPES).filter(([, t]) => Object.keys(t.w).length).map(([k, t]) => ({ k, t, v: Object.entries(t.w).reduce((x, [s, p]) => x + p * need(s), 0) })).sort((x, y) => y.v - x.v);
  return a.map(x => ({ ...x, rel: Math.round(x.v / a[0].v * 100) }));
}
const known = id => !!P.lessons["win-" + id];
const know = (id, on) => { P.lessons["win-" + id] = on ? { at: Date.now() } : 0; save(); };

/* put the pieces of a sentence in order */
function builder(f) {
  const parts = f.ex.split("|").map(x => x.trim()), box = el("div"); let got = [], pool;
  const draw = () => { box.replaceChildren(el("div", { class: "bank en slotline", "aria-live": "polite" }, got.map((x, i) => btn(x.t, () => { got.splice(i, 1); draw(); }, "tile on"))), el("div", { class: "bank en" }, pool.filter(x => !got.includes(x)).map(x => btn(x.t, () => { got.push(x); draw(); if (got.length === parts.length) { const ok = got.every((y, i) => y.t === parts[i]); react(ok ? 100 : 0); if (ok) { grade("fr-" + f.id, true); play({ v: "au", t: parts.join(" ") }).catch(() => {}); } else setTimeout(start, 1200); } }, "tile")))); };
  const start = () => { got = []; pool = shuffle(parts.map((t, i) => ({ t, i }))); if (pool.every((x, i) => x.i === i)) pool.reverse(); draw(); };
  start(); return box;
}
const slots = s => s.split(/(\[[^\]]+\])/).map(p => p.startsWith("[") ? el("span", { class: "slot" }, p.slice(1, -1)) : p);

function frames(BOOST, type, { show, go }) {
  const list = BOOST.frames.filter(f => f.type === type);
  show(el("p", null, el("a", { href: "#rapido" }, "← " + tr("Mejora rápido"))), el("h1", null, tr`Estructuras: ${TYPES[type].name}`), el("p", null, tr("Memoriza la estructura. Lo que va en color cambia siempre con el tema.")),
    list.map(f => { const ex = f.ex.replace(/\s*\|\s*/g, " "), slot = el("div"); return el("section", { class: "box frame" }, el("p", { class: "muted small" }, two(f.use)), el("p", { class: "en big2" }, slots(f.f)), f.alt ? el("p", { class: "small" }, tr("Para variar: "), el("span", { class: "en" }, f.alt.join(" / "))) : null, el("p", { class: "small muted" }, tr("Ejemplo: "), el("span", { class: "en" }, ex)), el("div", { class: "row" }, btn(tr("▶ Oír"), () => play({ v: "au", t: ex })), btn(tr("Armar la frase"), () => slot.replaceChildren(builder(f))), btn(tr("Decirla"), () => slot.replaceChildren(sayCard(ex, { id: "fr-" + f.id })))), slot); }),
    el("div", { class: "row" }, btn(tr("Usarlas en una pregunta"), () => go("#tarea/" + type), "primary")));
}
function spelling(BOOST, { show }) {
  const q = shuffle(BOOST.spell).sort((a, b) => (P.srs["sp-" + a]?.box || 0) - (P.srs["sp-" + b]?.box || 0)).slice(0, 8), box = el("div", { class: "stage" }); let i = 0, good = 0;
  const next = () => {
    if (i >= q.length) return box.replaceChildren(el("h2", null, tr`${good} de ${q.length}`), el("div", { class: "row" }, btn(tr("Otra ronda"), () => spelling(BOOST, { show }), "primary")));
    const w = q[i++], say = () => play({ v: "au", t: w }), inp = el("input", { class: "txt en", type: "text", spellcheck: "false", autocomplete: "off", autocapitalize: "off", autocorrect: "off", "aria-label": tr("Escribe la palabra") }), foot = el("div", { "aria-live": "polite" }); let sent = false;
    const check = () => { if (sent || !inp.value.trim()) return; sent = true; inp.disabled = true; const ok = norm(inp.value).join(" ") === w; if (ok) good++; grade("sp-" + w, ok); react(ok ? 100 : 0); const nb = btn(tr("Siguiente →"), next, "primary"); foot.replaceChildren(el("p", { class: "box en big2 " + (ok ? "goodb" : "badb") }, w), nb); nb.focus({ preventScroll: true }); };
    inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); check(); } });
    box.replaceChildren(el("p", { class: "muted" }, i + " / " + q.length), el("div", { class: "row" }, btn(tr("▶ Escuchar"), say, "primary")), el("div", { class: "row" }, inp, btn(tr("Revisar"), check)), foot); inp.focus({ preventScroll: true }); say();
  };
  show(el("p", null, el("a", { href: "#rapido" }, "← " + tr("Mejora rápido"))), el("h1", null, tr("Ortografía que da puntos")), el("p", { class: "muted" }, tr("En Write from Dictation, una letra mal escrita pierde el punto de esa palabra.")), box); next();
}

function flowPage(BOOST, { show, go }) {
  const box = el("div"), back = el("p", null, el("a", { href: "#rapido" }, "← " + tr("Mejora rápido")));
  const start = () => { show(back, box); flowTraining(box, shuffle(BOOST.flow), () => { party(tr("Entrenaste el flow.")); go("#rapido"); }); };
  show(back, el("h1", null, tr("Salta y sigue")), el("p", null, tr("En Read Aloud, frenarte por una palabra puede costar más que perderla. Entrena la decisión hasta que salga sola.")),
    el("div", { class: "box tw" }, el("table", { class: "tbl" }, el("thead", null, el("tr", null, [tr("Si la palabra te enreda"), tr("Qué cuesta")].map(x => el("th", null, x)))), el("tbody", null, [[tr("La dices como te salga, en un intento"), tr("A veces nada: es la mejor opción")], [tr("La saltas sin parar"), tr("1 error de contenido")], [tr("La cambias por otra parecida"), tr("1 error de contenido, igual que saltarla")], [tr("Paras, repites o te corriges"), tr("Baja la fluidez, y cada palabra repetida es otro error")]].map(x => el("tr", null, x.map(y => el("td", null, y))))))),
    el("ul", null, [tr("Decide en los segundos de preparación: busca 1 o 2 palabras, no más."), tr("Salta solo palabras largas que nunca has dicho. Las cortas y conocidas, siempre."), tr("Marca las terminaciones: -ed y -s se tienen que oír.")].map(x => el("li", null, x))),
    el("p", { class: "muted small" }, tr("Pearson cuenta cada palabra omitida, cambiada o agregada como un error, y califica la fluidez aparte, de 0 a 5. Cuándo compensa saltar es una estrategia nuestra, no una regla de Pearson.")),
    el("div", { class: "row" }, btn(tr("Empezar: 6 frases"), start, "primary"), btn(tr("Practicar un texto completo"), () => go("#tarea/ra"))));
}

export function boost(a, ctx) {
  const { BOOST, show, challenge } = ctx;
  if (a === "palabras") return spelling(BOOST, ctx); if (TYPES[a] && BOOST.frames.some(f => f.type === a)) return frames(BOOST, a, ctx);
  if (a === "flow") return flowPage(BOOST, ctx); if (a === "imagenes") return images(ctx.T.di, ctx); if (a === "conferencia") return lecture(ctx.T.rl, ctx);
  if (a === "discusion") return discussion(ctx.T.sgd, ctx); if (a === "situacion") return situation(ctx.T.st, ctx); if (a === "orden") return ordering(ctx.T.ro, ctx); if (a === "audio") return talk(ctx.T.sst, ctx); if (a === "combinaciones") return combos(ctx.CARDS, ctx); if (a === "trucos") return tricks(BOOST.tricks, ctx); if (a === "variantes") return variants(BOOST.variants, ctx); if (a === "resumen") return summary(ctx.T.swt, ctx); if (a === "ensayo") return essay(ctx.T.es, ctx);
  const o = lastScore(), r = ranked(), order = Object.fromEntries(r.map((x, i) => [x.k, i])), wins = BOOST.wins.slice().sort((x, y) => (order[x.type] ?? 99) - (order[y.type] ?? 99)), cnt = el("b"), count = () => { cnt.textContent = wins.filter(w => known(w.id)).length + " / " + wins.length; }; count();
  const gap = o && Object.keys(N).map(k => [k, MIN[k] - o[k]]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]);
  show(el("div", { class: "hero small" }, el("div", null, el("h1", null, tr("Mejora rápido")), el("p", null, tr("No necesitas un puntaje perfecto. Necesitas los puntos más fáciles de las tareas que más pesan."))), btn(tr("Reto de 10 minutos"), challenge, "sun")),
    o ? el("p", { class: "gaps" }, gap.length ? [tr("Te falta: "), gap.map(([k, v]) => el("span", { class: "chip gapchip" }, el("b", null, N[k] + " +" + v)))] : tr("Tu último resultado ya cumple los cuatro mínimos. Ahora toca asegurar el margen.")) : el("p", { class: "box warn" }, tr("Agrega tu último resultado oficial y este orden se ajusta a lo que te falta. "), el("a", { href: "#avance" }, tr("Ir a Avance"))),
    el("h2", null, tr("Dónde poner el esfuerzo")), el("ol", { class: "rank" }, r.map((x, i) => el("li", null, el("a", { href: "#tarea/" + x.k, class: "g-" + x.t.group }, el("span", { class: "num" }, i + 1), el("span", { class: "rt" }, el("b", null, x.t.name), el("span", { class: "muted small" }, x.t.sk)), el("span", { class: "meter" }, el("i", { style: "width:" + x.rel + "%" })))))),
    el("p", { class: "muted small" }, tr("Es un cálculo de esta app: el peso publicado por Pearson para cada tarea por los puntos que te faltan. No es una predicción.")),
    el("h2", null, tr("Qué memorizar y qué no")), el("div", { class: "grid duo" },
      el("div", { class: "box yes" }, el("h3", null, tr("Sí, apréndelo de memoria")), el("ul", null, [tr("Estructuras con espacios para el tema."), tr("Combinaciones de palabras: depend on, rich in."), tr("Ortografía de palabras frecuentes."), tr("Los pasos y tiempos de cada tarea.")].map(x => el("li", null, x)))),
      el("div", { class: "box no" }, el("h3", null, tr("No, te puede costar la pregunta")), el("ul", null, [tr("Respuestas completas que sirven para cualquier tema."), tr("Frases que no dicen nada de la imagen o del audio.")].map(x => el("li", null, x))), el("p", { class: "small" }, tr("La guía de Pearson dice que una respuesta con mucho material memorizado puede recibir 0 en contenido, y entonces no se califica nada más.")))),
    el("div", { class: "grid" }, [["combinaciones", "fibd", tr("Combinaciones de palabras"), tr`Dominas ${mastered(ctx.CARDS)} de ${ctx.CARDS.length}`], ["trucos", "fibd", tr("Trucos para descartar"), tr("Fill in the Blanks sin entenderlo todo")], ["variantes", "wfd", tr("¿Dudas? Escribe las variantes"), tr("Write from Dictation")], ["orden", "ro", tr("Sigue las conexiones"), tr("Reorder Paragraph")], ["audio", "sst", tr("Inicio, mitad y final"), tr("Summarize Spoken Text")], ["resumen", "swt", tr("Dos ideas, una oración"), tr("Summarize Written Text paso a paso")], ["ensayo", "es", tr("Una estructura para todo ensayo"), tr("Write Essay en cuatro párrafos")], ["discusion", "sgd", tr("Una oración, tres palabras"), tr("Summarize Group Discussion con papel")], ["situacion", "st", tr("Usa el texto y cumple"), tr("Respond to a Situation en cuatro pasos")], ["imagenes", "di", tr("Una plantilla para toda imagen"), tr("Describe Image en seis pasos")], ["repetir", "rs", tr("Repite sin frenarte"), tr("Repeat Sentence: primera mitad y fluidez")], ["conferencia", "rl", tr("De palabras sueltas a frases"), tr("Retell Lecture con tus notas")]].sort((x, y) => order[x[1]] - order[y[1]]).map(([h, k, t, s]) => el("a", { class: "tcard star g-" + TYPES[k].group, href: h === "repetir" ? "#tarea/rs" : "#rapido/" + h }, el("span", { class: "tic" }, icon(TYPES[k].group)), el("b", null, t), el("span", { class: "muted small" }, s))), el("a", { class: "tcard g-speak star", href: "#rapido/flow" }, el("span", { class: "tic" }, icon("speak")), el("b", null, tr("Salta y sigue")), el("span", { class: "muted small" }, tr("Read Aloud sin perder el flow"))), [...new Set(BOOST.frames.map(f => f.type))].sort((x, y) => order[x] - order[y]).map(k => el("a", { class: "tcard g-" + TYPES[k].group, href: "#rapido/" + k }, el("span", { class: "tic" }, icon(TYPES[k].group)), el("b", null, tr`Estructuras: ${TYPES[k].name}`), el("span", { class: "muted small" }, tr`${BOOST.frames.filter(f => f.type === k).length} para oír, armar y decir`))),
      el("a", { class: "tcard g-listen", href: "#rapido/palabras" }, el("span", { class: "tic" }, icon("listen")), el("b", null, tr("Ortografía que da puntos")), el("span", { class: "muted small" }, tr`${BOOST.spell.length} palabras`))),
    el("h2", null, tr("Marca rápido y sigue")), el("p", null, tr("Pesan muy poco. No las estudies: guarda la energía, pero no las dejes vacías.")), el("div", { class: "tw" }, el("table", { class: "tbl" }, el("tbody", null, BOOST.skip.map(x => el("tr", null, el("td", null, x.go ? el("a", { href: "#tarea/" + x.go }, x.n) : el("b", null, x.n)), el("td", null, two(x.do)), el("td", { class: "small" }, two(x.why))))))),
    el("h2", null, tr("Puntos fáciles "), cnt), el("div", { class: "wins" }, wins.map(w => { const c = el("input", { type: "checkbox", checked: known(w.id), onchange: () => { know(w.id, c.checked); card.classList.toggle("got", c.checked); count(); if (c.checked) react(100); } }); const card = el("section", { class: "box win" + (known(w.id) ? " got" : "") }, el("p", { class: "muted small" }, w.type && TYPES[w.type] ? TYPES[w.type].name : w.name), el("h3", null, two(w.t)), el("p", null, two(w.do)), el("p", { class: "small muted" }, tr("Por qué: "), two(w.why)), el("div", { class: "row between" }, el("label", { class: "chk" }, c, el("span", null, tr("Ya lo hago siempre"))), TYPES[w.type] ? el("a", { class: "btn", href: "#tarea/" + w.type }, tr("Practicar")) : null)); return card; })),
    el("h2", null, tr("Práctica oficial gratuita")), el("p", null, tr("Las preguntas de esta app son originales. Para ver preguntas de Pearson, usa su práctica gratuita: "), el("a", { href: "https://mypte.pearsonpte.com/learn/free/pte-academic", target: "_blank", rel: "noopener" }, "Pearson AI Practice"), "."));
}
