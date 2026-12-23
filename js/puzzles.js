// Reading and listening trainers: order of sentences, word combinations, grammar around a gap, talk summary and dictation variants.
import { el, shuffle } from "./util.js";
import { P, grade, due } from "./store.js";
import { play, stop } from "./speech.js";
import { react, party } from "./fun.js";
import { kit } from "./tasks.js";
import { paper, they, joinWords, input } from "./strategy.js";
import { hasCoach, reviewTalk } from "./coach.js";
import { formTalk, scoreDictation } from "./score.js";
import { tr, two } from "./i18n.js";

const back = (h = "#rapido", t = tr("Mejora rápido")) => el("p", null, el("a", { href: h }, "← " + t));
const steps = a => el("ol", { class: "steps" }, a.map(t => el("li", null, t)));
// Repeating a word on the same day does not count as knowing it better: only a due word moves up. A mistake always sends it back.
const seen = (id, ok) => { if (!ok || !P.srs[id] || due(id)) grade(id, ok); };
export const known = cards => cards.filter(c => (P.srs[c.id]?.box || 0) >= 4).length;
function quiz(box, list, ask, end) {
  let i = 0, good = 0;
  const next = () => { if (i >= list.length) return end(good); const q = list[i++], foot = el("div", { "aria-live": "polite" }); let done = false;
    const opts = o => el("div", { class: "opts" }, shuffle(o.all).map(t => kit.btn(t, e => { if (done) return; done = true; const ok = t === o.right; if (ok) good++; react(ok ? 100 : 0); e.currentTarget.classList.add(ok ? "goodb" : "badb"); o.done && o.done(ok); const nb = kit.btn(tr("Siguiente →"), next, "primary"); foot.replaceChildren(el("div", { class: "box " + (ok ? "goodb" : "badb") }, o.after()), nb); nb.focus({ preventScroll: true }); }, "opt en")));
    box.replaceChildren(el("p", { class: "muted" }, i + " / " + list.length), ...ask(q, opts), foot); };
  next();
}

/* ---- Reorder Paragraph ---- */
const mark = (t, c) => { const i = t.indexOf(c); return [t.slice(0, i), el("mark", null, c), t.slice(i + c.length)]; };
export const chain = it => el("div", { class: "chain en" }, it.s.map((t, i) => el("p", null, el("b", null, i + 1 + ". "), i ? mark(t, it.c[i - 1][0]) : t, i ? el("span", { class: "why2" }, two(it.c[i - 1].slice(1))) : null)));
export function order(items, { show, go }) {
  const box = el("div", { class: "stage" });
  const first = () => { show(back("#rapido/orden", tr("Sigue las conexiones")), box); quiz(box, shuffle(items).slice(0, 6), (x, opts) => [el("h2", null, tr("¿Cuál va primero?")), opts({ all: x.s, right: x.s[0], after: () => [el("p", null, tr("Presenta el tema y se entiende sola. Las otras dependen de algo anterior:")), el("ul", { class: "en" }, x.s.slice(1).map((t, i) => el("li", null, mark(t, x.c[i][0]))))] })], over); };
  const link = () => { show(back("#rapido/orden", tr("Sigue las conexiones")), box); quiz(box, shuffle(items.flatMap(x => x.c.map((c, i) => ({ x, i })))).slice(0, 8), ({ x, i }, opts) => [el("h2", null, tr("¿Cuál sigue?")), el("p", { class: "passage en" }, x.s[i]), opts({ all: x.s.slice(i + 1).slice(0, 3).concat(i ? x.s[0] : []), right: x.s[i + 1], after: () => [el("p", { class: "en" }, mark(x.s[i + 1], x.c[i][0])), el("p", null, two(x.c[i].slice(1)))] })], over); };
  const over = n => box.replaceChildren(el("h2", null, tr`${n} bien`), el("div", { class: "row" }, kit.btn(tr("Volver a los ejercicios"), () => go("#rapido/orden")), kit.btn(tr("Ordenar un párrafo"), () => go("#tarea/ro"), "primary")));
  show(back(), el("h1", null, tr("Sigue las conexiones")), steps([tr("La primera presenta el tema y no empieza con this, they, however ni also."), tr("Busca la palabra que apunta hacia atrás: this problem, these walls, they."), tr("Mira cómo termina una frase y cómo empieza la siguiente."), tr("La última suele cerrar: today, for these reasons, therefore.")]),
    el("p", { class: "small muted" }, tr("La mayúscula no sirve de pista: cuenta con que todas las frases la tengan. Cada par seguido correcto vale 1 punto.")), el("div", { class: "row" }, kit.btn(tr("¿Cuál va primero?"), first, "primary"), kit.btn(tr("¿Cuál sigue?"), link, "primary"), kit.btn(tr("Ordenar un párrafo"), () => go("#tarea/ro"))), el("h2", null, tr("Un ejemplo resuelto")), chain(items[0]));
}

/* ---- word combinations ---- */
const PREP = ["on", "of", "in", "to", "for", "with", "at", "from", "about"], LOOSE = ["be concerned about", "result in", "express concern about", "be involved in", "spend time on", "contribute to"];
const blank = c => [...c.ex.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]).join(" … ");
function wrongs(c, cards) {
  const r = blank(c), w = r.split(" "), last = w[w.length - 1];
  if (!r.includes("…") && w.length > 1 && PREP.includes(last) && !LOOSE.includes(c.t)) return shuffle(PREP.filter(x => x !== last)).slice(0, 3).map(x => [...w.slice(0, -1), x].join(" "));
  return shuffle([...new Set(cards.filter(x => x.id !== c.id).map(blank))].filter(x => x !== r && x.split(" ").length === w.length || x !== r && w.length > 3)).slice(0, 3);
}
export function combos(cards, { show, go }) {
  const box = el("div", { class: "stage" }), n = known(cards), rank = c => !P.srs[c.id] ? 1 : due(c.id) ? 0 : 2 + P.srs[c.id].box;
  const start = () => { const list = shuffle(cards).sort((a, b) => rank(a) - rank(b)).slice(0, 10); show(back("#rapido/combinaciones", tr("Combinaciones de palabras")), box);
    quiz(box, list, (c, opts) => [el("h2", null, c.es), el("p", { class: "passage en" }, c.ex.split(/(\[[^\]]+\])/).map(t => t.startsWith("[") ? el("span", { class: "gapr" }, "_____") : t)), opts({ all: [blank(c), ...wrongs(c, cards)], right: blank(c), done: ok => seen(c.id, ok), after: () => [el("b", { class: "en" }, c.t), el("p", { class: "en" }, c.ex.replace(/[\[\]]/g, "")), kit.btn(tr("▶ Oír"), () => play({ v: "au", t: c.ex.replace(/[\[\]]/g, "") }))] })],
      g => { if (g >= 9) party(tr("Combinaciones dominadas.")); box.replaceChildren(el("h2", null, tr`${g} de ${list.length}`), el("p", null, tr`Dominas ${known(cards)} de ${cards.length}. Las que fallaste salen otra vez.`), kit.btn(tr("Otras 10"), start, "primary")); }); };
  show(back(), el("h1", null, tr("Combinaciones de palabras")), el("p", null, tr("En Fill in the Blanks, muchas respuestas son parejas fijas: depend on, make a decision. Se aprenden repitiendo.")), el("div", { class: "box" }, el("b", null, tr`Dominas ${n} de ${cards.length}`), el("div", { class: "bar" }, el("i", { style: "width:" + n / cards.length * 100 + "%" })), el("p", { class: "small muted" }, tr("Una combinación cuenta como dominada cuando la aciertas en cuatro días distintos."))), el("div", { class: "row" }, kit.btn(tr("Hacer 10 seguidas"), start, "primary"), kit.btn(tr("Trucos de gramática"), () => go("#rapido/trucos"))),
    el("details", { class: "box" }, el("summary", null, tr("Ver la lista completa")), el("ul", { class: "cols" }, cards.map(c => el("li", null, el("b", { class: "en" }, c.t), " · ", c.es)))));
}
export function tricks(list, { show, go }) {
  const box = el("div", { class: "stage" });
  const run = qs => { show(back("#rapido/trucos", tr("Trucos para descartar")), box); quiz(box, qs, ({ t, q }, opts) => [el("p", { class: "passage en" }, q.s.split("___")[0], el("span", { class: "gapr" }, "_____"), q.s.split("___")[1]), opts({ all: q.o, right: q.o[0], done: ok => seen("tk-" + t.id, ok), after: () => [el("b", null, two(t.t)), el("p", null, two(t.do))] })], g => box.replaceChildren(el("h2", null, tr`${g} de ${qs.length}`), el("div", { class: "row" }, kit.btn(tr("Volver a los trucos"), () => go("#rapido/trucos")), kit.btn(tr("Usarlos en un texto"), () => go("#tarea/fibd"), "primary")))); };
  const all = list.flatMap(t => t.q.map(q => ({ t, q })));
  show(back(), el("h1", null, tr("Trucos para descartar")), el("p", null, tr("Mira la palabra antes y la de después del hueco. Casi siempre eliminan dos opciones sin entender todo el texto.")), kit.btn(tr("Mezclar 10"), () => run(shuffle(all).slice(0, 10)), "primary"), el("div", { class: "wins" }, list.map(t => el("section", { class: "box" }, el("h3", null, two(t.t)), el("p", null, two(t.do)), el("div", { class: "row" }, kit.btn(tr`Hacer ${t.q.length} preguntas`, () => run(shuffle(t.q.map(q => ({ t, q }))))))))));
}

/* ---- Summarize Spoken Text ---- */
export function talk(items, { show, go }) {
  const x = shuffle(items)[0], step = el("div"), long = i => i % 2 === 0, when = [tr("Al principio"), "", tr("A la mitad"), "", tr("Al final")];
  const begin = async () => {
    const ok = kit.alive(), cue = el("div", { class: "cue", "aria-live": "polite" }); let out = false; step.replaceChildren(cue, paper("sst"), kit.btn(tr("Pasar a mis notas"), () => { out = true; stop(); }));
    for (let i = 0; i < x.parts.length && !out && ok(); i++) { cue.className = "cue " + (long(i) ? "long" : "loose"); cue.replaceChildren(el("b", null, long(i) ? tr("Una oración corta") + ": " + when[i].toLowerCase() : tr("1 o 2 palabras sueltas")), el("span", null, long(i) ? tr("Termínala, aunque siga hablando.") : tr("Respira y anota lo que caiga."))); try { await play({ v: x.v, t: x.parts[i] }); } catch (e) { step.replaceChildren(el("p", null, tr`No hay audio disponible: ${e.message}`)); return; } }
    if (ok()) copy();
  };
  const copy = () => {
    const f = x.parts.map((_, i) => input(long(i) ? "birds sing higher notes" : "energy, food", long(i) ? when[i] : tr("Palabras sueltas")));
    const make = () => { const v = f.map(n => n.value.trim()), w = i => v[i].split(/[,;/·]+/).map(s => s.trim()).filter(Boolean), out = []; if (!v.some(Boolean)) return; if (v[0]) out.push(`The speaker explained that ${they(v[0])}.`); if (w(1).length) out.push(`The talk also mentions the importance of ${joinWords(w(1))}.`); if (v[2]) out.push(`After that, the speaker said that ${they(v[2])}.`); if (w(3).length) out.push(`There was also some information about ${joinWords(w(3))}.`); if (v[4]) out.push(`In conclusion, ${they(v[4])}.`); write(out.join(" ")); };
    step.replaceChildren(el("h3", null, tr("Pasa aquí lo que tienes en el papel")), el("div", { class: "form1" }, f.map((n, i) => el("label", null, long(i) ? when[i] : tr("Palabras sueltas"), n))), kit.btn(tr("Unirlas en un texto"), make, "primary"), el("details", { class: "box" }, el("summary", null, tr("Ver cómo podría quedar tu hoja")), el("div", { class: "sheet en" }, x.sheet.map(l => el("p", { class: Array.isArray(l) ? "loose" : "" }, Array.isArray(l) ? l.join("  ·  ") : l)))));
  };
  const write = t => {
    const ta = el("textarea", { class: "txt en", rows: 7, spellcheck: "false", "aria-label": tr("Tu resumen") }, t), info = el("div"), out = el("div"), look = () => { const f = formTalk(ta.value); info.replaceChildren(kit.chips([[tr("palabras, de 50 a 70"), f.n, f.pts === 2 ? "good" : "bad"]]), f.n < 50 ? el("p", { class: "small" }, tr("Te faltan palabras. Agrega un porqué: because, which, so.")) : null); };
    ta.addEventListener("input", look);
    step.replaceChildren(el("h3", null, tr("Complétalo hasta 50 a 70 palabras")), el("p", { class: "small muted" }, tr("Estas frases le dan uso a cualquier palabra suelta. Revisa también la ortografía: con más de un error vale 0 de 2.")), ta, info, kit.btn(tr("Revisar"), () => { const f = formTalk(ta.value); react(f.pts === 2 ? 100 : f.pts ? 65 : 30); out.replaceChildren(...[f.issues.length ? el("div", { class: "box badb" }, f.issues.map(i => el("p", null, i))) : null, hasCoach() && f.pts ? kit.coachBox(() => reviewTalk(x, ta.value), () => el("span"), r => kit.talkMarks(r, f)) : null, kit.model(x.model), el("details", { class: "box" }, el("summary", null, tr("Ver el texto del audio")), el("p", { class: "en" }, x.parts.join(" "))), el("div", { class: "row" }, kit.btn(tr("Otro audio"), () => talk(items, { show, go })), kit.btn(tr("Practicar sin ayuda"), () => go("#tarea/sst"), "primary"))].filter(Boolean)); }, "primary"), out); look();
  };
  step.append(paper("sst"), kit.btn(tr("▶ Escuchar con guía"), begin, "primary"));
  show(back(), el("h1", null, tr("Inicio, mitad y final")), steps([tr("Captura una oración al principio, otra a la mitad y otra al final."), tr("Entre ellas, 1 o 2 palabras sueltas."), tr("Une todo en un texto de 50 a 70 palabras.")]), step);
}

/* ---- Write from Dictation: when in doubt, write every form ---- */
export function variants(list, { show, go }) {
  const box = el("div", { class: "stage" });
  const run = () => { const q = shuffle(list); let i = 0; show(back("#rapido/variantes", tr("¿Dudas? Escribe las variantes")), box);
    const next = () => { if (i >= q.length) return box.replaceChildren(el("h2", null, tr("Ahora con audio")), kit.btn(tr("Practicar dictado"), () => go("#tarea/wfd"), "primary")); const x = q[i++], on = new Set(), out = el("div", { "aria-live": "polite" });
      box.replaceChildren(el("p", { class: "muted" }, i + " / " + q.length), el("h2", null, tr("No oíste bien una palabra. ¿Qué escribes?")), el("p", { class: "passage en" }, x.s.split("___")[0], el("span", { class: "gapr" }, "_____"), x.s.split("___")[1]), el("p", { class: "small muted" }, tr("Toca todas las que podrían ser.")), el("div", { class: "bank en" }, shuffle(x.o).map(w => kit.btn(w, e => { on.has(w) ? on.delete(w) : on.add(w); e.currentTarget.classList.toggle("on", on.has(w)); }, "tile"))),
        kit.btn(tr("Revisar"), () => { if (!on.size) return; const line = x.s.replace("___", [...on].join(" ")), r = scoreDictation(x.s.replace("___", x.o[0]), line); react(r.pts === r.max ? 100 : 40); out.replaceChildren(el("div", { class: "box " + (r.pts === r.max ? "goodb" : "badb") }, el("p", { class: "en big2" }, line), el("b", null, tr`${r.pts} de ${r.max} palabras correctas`), el("p", null, tr("Era: "), el("span", { class: "en" }, x.o[0]), ". ", on.size > 1 ? tr("Las de más no restaron.") : tr("Con una sola te la juegas; con las variantes la aseguras."))), kit.btn(tr("Siguiente →"), next, "primary")); }, "primary"), out); }; next(); };
  show(back(), el("h1", null, tr("¿Dudas? Escribe las variantes")), steps([tr("Escribe todas las palabras que oíste, en el mismo orden."), tr("Si dudas del final, escribe todas las formas juntas: talk talks talked."), tr("Si dudas de cómo se escribe, pon las dos formas: receive recieve."), tr("No borres nada por pasarte: importa que la correcta esté.")]), el("p", { class: "box warn" }, el("b", null, tr("Es un truco, no una regla. ")), tr("La guía de Pearson suma 1 por palabra correcta y no menciona resta por palabras de más, pero tampoco lo confirma. Sí pide escribir en el orden correcto.")), el("div", { class: "row" }, kit.btn(tr("Practicar el truco"), run, "primary"), kit.btn(tr("Practicar dictado"), () => go("#tarea/wfd"))));
}
