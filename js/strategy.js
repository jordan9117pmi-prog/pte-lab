// Strategy trainers: one structure for every image, and from loose notes to spoken sentences.
import { el, shuffle } from "./util.js";
import { play, stop } from "./speech.js";
import { P, save } from "./store.js";
import { chart } from "./chart.js";
import { react, party } from "./fun.js";
import { kit, sayCard, lowOf } from "./tasks.js";
import { norm, pct, keyWords } from "./score.js";
import { tr, two } from "./i18n.js";

const back = () => el("p", null, el("a", { href: "#rapido" }, "← " + tr("Mejora rápido")));
export const STEPS = [
  ["Tipo y título", "The image shown is a [type of image] about [title]."],
  ["Ejes o partes", "The horizontal axis shows [axis] and the vertical axis shows [axis]. / It has [number] parts."],
  ["Valor alto", "The highest value is [item], with about [number]. / It starts with [first step]."],
  ["Valor bajo", "In contrast, the lowest is [item], with about [number]. / It ends with [last step]."],
  ["Un detalle más", "It is also clear that [item] is higher than [item]."],
  ["Conclusión", "Overall, [the main thing you see]."]
];
const slots = s => s.split(/(\[[^\]]+\])/).map(p => p.startsWith("[") ? el("span", { class: "slot" }, p.slice(1, -1)) : p);
export const skeleton = () => el("ol", { class: "steps" }, STEPS.map(([n, f]) => el("li", null, el("b", null, tr(n)), el("span", { class: "en" }, slots(f)))));

// Choose the right line for each step, then say the whole answer.
function picker(x, { show, go }, { head, names, id, home, again, task }) {
  const lines = x.guide.lines, said = el("div", { class: "passage en", "aria-live": "polite" }), choose = el("div"); let i = 0;
  const next = () => {
    if (i >= lines.length) { react(100); choose.replaceChildren(el("p", { class: "big" }, tr("Ahora dila completa, de corrido.")), kit.btn(tr("Ocultar o ver el texto"), () => { said.hidden = !said.hidden; }), sayCard(lines.join(" "), { id, max: 40, hide: true }), el("div", { class: "row" }, kit.btn(again, () => go(home)), kit.btn(tr("Practicar sin ayuda"), () => go(task), "primary"))); return; }
    const others = shuffle(lines.filter((_, k) => k > i)).slice(0, 2), wrong = shuffle([...others, ...(x.guide.wrong || [])]).slice(0, 2);
    choose.replaceChildren(el("h3", null, i + 1 + ". " + tr(names[i])), el("div", { class: "opts" }, shuffle([lines[i], ...wrong]).map(l => kit.btn(l, e => { if (l === lines[i]) { said.append(l + " "); i++; next(); } else { e.currentTarget.classList.add("badb"); react(0); } }, "opt en"))));
  };
  show(back(), el("h1", null, x.title), head, said, choose); next();
}

export function images(items, { show, go }) {
  const by = {}; items.filter(x => x.guide).forEach(x => (by[x.guide.type] || (by[x.guide.type] = [])).push(x)); // one tile per type; each visit brings another image of it
  const names = Object.keys(by), kinds = names.map(n => shuffle(by[n])[0]);
  const quiz = () => {
    const q = shuffle(kinds); let i = 0, good = 0; const box = el("div", { class: "stage" });
    const next = () => {
      if (i >= q.length) return box.replaceChildren(el("h2", null, tr`${good} de ${q.length}`), kit.btn(tr("Seguir con la plantilla"), () => go("#rapido/imagenes"), "primary"));
      const x = q[i++], right = x.guide.type, foot = el("div", { "aria-live": "polite" }); let done = false;
      const opts = shuffle([right, ...shuffle(names.filter(n => n !== right)).slice(0, 3)]).map(n => kit.btn(n, e => { if (done) return; done = true; const ok = n === right; if (ok) good++; e.currentTarget.classList.add(ok ? "goodb" : "badb"); react(ok ? 100 : 0); foot.replaceChildren(sayCard(x.guide.lines[0], { id: "tpl" }), kit.btn(tr("Siguiente →"), next, "primary")); }, "opt en"));
      box.replaceChildren(el("p", { class: "muted" }, i + " / " + q.length), el("h2", null, tr("¿Qué tipo de imagen es?")), chart(x.chart, x.title), el("div", { class: "opts" }, opts), foot);
    };
    show(back(), box); next();
  };
  const build = x => picker(x, { show, go }, { head: chart(x.chart, x.title), names: STEPS.map(z => z[0]), id: "tpl", home: "#rapido/imagenes", again: tr("Otra imagen"), task: "#tarea/di" });
  show(back(), el("h1", null, tr("Una plantilla para toda imagen")), el("p", null, tr("Siempre los mismos seis pasos. Lo único que cambia es lo que ves.")), skeleton(),
    el("div", { class: "box warn" }, el("b", null, tr("Si no alcanzas a leer un valor, no te frenes. ")), tr("Di about y un número cercano, o solo quién es más alto. Pero que venga de la imagen: el contenido se califica por exactitud y, si vale 0, no cuentan ni fluidez ni pronunciación.")),
    el("div", { class: "row" }, kit.btn(tr("Reconocer el tipo de imagen"), quiz, "primary")), el("h2", null, tr("Arma la respuesta")), el("div", { class: "grid" }, kinds.map(x => el("button", { type: "button", class: "tcard g-speak", onclick: () => build(x) }, el("b", null, x.guide.type), el("span", { class: "muted small" }, x.title)))),
    el("p", { class: "muted small" }, tr("Son los nueve tipos que practica esta app. No está confirmado que el examen use exactamente estos.")));
}

/* notes -> sentences. Every loose word gets a short sentence around it, so it counts as an idea and not as a list. */
const LINK = [w => `The speaker talked about ${w[0]}.`, w => `The speaker also mentioned ${w.join(" and ")}.`, w => `Another important point was ${w.join(" and ")}.`, w => `This was connected with ${w.join(" and ")}.`, w => `There was also an example about ${w.join(" and ")}.`];
export function weave(notes) {
  const w = notes.split(/[\n,;→\/]+|\s{2,}|\s-\s/).flatMap(x => x.trim().split(/\s+/).length > 4 ? x.trim().split(/\s+/) : [x.trim()]).filter(Boolean).slice(0, 11); if (!w.length) return [];
  const out = [LINK[0]([w[0]])]; let i = 1, k = 1; while (i < w.length) { out.push(LINK[1 + (k++ - 1) % 4](w.slice(i, i + 2))); i += 2; }
  out.push(`In the end, the main idea was ${w[0]}${w.length > 1 ? " and " + w[w.length - 1] : ""}.`); return out;
}
export const linkers = () => ["The speaker talked about [tema].", "The speaker also mentioned [palabra] and [palabra].", "This was connected with [palabra].", "As a result, [idea].", "In the end, the main idea was [tema]."].map(s => el("p", { class: "en" }, slots(lang2(s))));
const lang2 = s => s.replace("[tema]", "[" + tr("tema") + "]").replaceAll("[palabra]", "[" + tr("palabra") + "]").replace("[idea]", "[" + tr("idea") + "]");

export const paper = type => el("div", { class: "box paper" }, el("b", null, tr("Usa papel y lápiz. ")), type === "sst" ? tr("Una oración al principio, otra a la mitad y otra al final. En medio, palabras sueltas. ") : type === "sgd" ? tr("Una oración corta, respira, 3 o 4 palabras sueltas, y otra vez. ") : tr("Anota palabras sueltas. "), el("span", { class: "muted small" }, tr("En el examen te dan un tablero borrable: no se escribe en el teclado.")));
// Marks shared by the two trainers that end with free speech.
function report(r, x, type, min, source) {
  const key = new Set(keyWords(source)), used = [...new Set(norm(r.text))].filter(w => key.has(w)); if (r.cloud) { P.voice.push({ at: Date.now(), id: x.id, type, acc: r.acc, flu: r.flu, wpm: r.wpm, pauses: r.pauses, low: lowOf(r.words) }); P.voice = P.voice.slice(-200); save(); react(Math.round((Math.min(100, pct(used.length, 8)) + r.flu) / 2)); }
  return el("div", { class: "box" }, r.url ? el("audio", { controls: true, src: r.url }) : null, r.problem ? el("p", { class: "badt" }, r.problem) : null, kit.chips([[tr("segundos"), Math.round(r.secs), r.secs < min ? "bad" : "good"], r.cloud && [tr("palabras clave"), used.length, used.length >= 8 ? "good" : ""], r.cloud && [tr("fluidez*"), r.flu], r.cloud && [tr("pausas largas"), r.pauses, r.pauses > 2 ? "bad" : ""]]), r.cloud ? [el("p", { class: "en" }, r.text), el("p", { class: "muted small" }, tr("*Guía de Azure de 0 a 100. No es un puntaje PTE."))] : null);
}
export const input = (ph, label) => el("input", { class: "txt en", type: "text", spellcheck: "false", autocomplete: "off", autocorrect: "off", autocapitalize: "off", placeholder: ph, "aria-label": label });

export function lecture(items, { show, go }) {
  const x = shuffle(items)[0], ta = el("textarea", { class: "txt notes", rows: 4, spellcheck: "false", autocorrect: "off", autocapitalize: "off", placeholder: "cities, green belt, houses, price up…", "aria-label": tr("Tus palabras del papel") }), step = el("div"), seg = { v: x.v, t: x.t };
  const begin = async () => {
    step.replaceChildren(el("p", { class: "big" }, tr("Escuchando…")), paper("rl"), kit.btn(tr("Pasar a mis palabras"), () => stop())); const ok = kit.alive();
    try { await play(seg); } catch (e) { step.replaceChildren(el("p", null, tr`No hay audio disponible: ${e.message}`)); return; } if (ok()) copy();
  };
  const copy = () => step.replaceChildren(el("h3", null, tr("Pasa aquí las palabras de tu papel")), el("p", { class: "muted small" }, tr("Solo para entrenar: en el examen hablas mirando tus notas.")), ta, el("div", { class: "row" }, kit.btn(tr("Convertirlas en frases"), join, "primary")));
  const join = () => {
    const key = keyWords(x.t), mine = new Set(norm(ta.value)), hit = key.filter(w => mine.has(w)), lines = weave(ta.value), txt = el("textarea", { class: "txt en", rows: 7, spellcheck: "false", "aria-label": tr("Tus palabras, ya en frases") }, lines.join("\n"));
    if (!lines.length) { step.replaceChildren(el("p", { class: "box warn" }, tr("No anotaste nada. Escucha otra vez y escribe palabras sueltas, aunque no entiendas todo.")), kit.btn(tr("Escuchar otra vez"), begin, "primary")); return; }
    react(hit.length >= 8 ? 100 : hit.length >= 4 ? 70 : 30);
    step.replaceChildren(el("p", null, el("b", null, tr`Pescaste ${hit.length} palabras de la conferencia. `), hit.length < 8 ? tr("La meta es 8 o más.") : tr("Con eso alcanza para hablar.")), el("h3", null, tr("Tus palabras, ya en frases")), el("p", { class: "muted small" }, tr("Cambia lo que quieras. Si te sobra tiempo, repite la primera idea con otras palabras.")), txt, el("div", { class: "row" }, kit.btn(tr("Escuchar otra vez"), begin), kit.btn(tr("Decirla en 40 segundos"), () => talk(txt), "primary")));
  };
  const talk = txt => { const body = el("div"), ok = kit.alive(); step.replaceChildren(body, el("div", { class: "passage en" }, txt.value.split("\n").map(l => el("p", null, l)))); kit.recorder(body, 40, ok, r => result(r, txt), () => join()); };
  const result = (r, txt) => {
    step.replaceChildren(report(r, x, "rl", 25, x.t),
      el("details", { class: "box" }, el("summary", null, tr("Ver el texto del audio")), el("p", { class: "en" }, x.t)), el("div", { class: "row" }, kit.btn(tr("Decirla otra vez"), () => talk(txt)), kit.btn(tr("Otra conferencia"), () => lecture(items, { show, go })), kit.btn(tr("Practicar sin ayuda"), () => go("#tarea/rl"), "primary")));
  };
  step.append(kit.btn(tr("▶ Escuchar"), begin, "primary"));
  show(back(), el("h1", null, tr("De palabras sueltas a frases")), el("ol", { class: "steps" }, [tr("Anota todas las palabras sueltas que puedas. No escribas oraciones."), tr("Al hablar, mete cada palabra en una frase corta."), tr("Si queda tiempo, repite la primera idea con otras palabras.")].map(t => el("li", null, t))), el("p", { class: "small muted" }, tr("Por qué en frases: Pearson da 1 de 6 en contenido a una lista de palabras aisladas. Las mismas palabras dentro de frases conectadas valen más.")), step);
}

/* ---- Summarize Group Discussion ---- */
const SENT = ["One speaker said that", "After that, another speaker said that", "Another important point was that", "In the end, one speaker said that"], LOOSE = ["Then they talked about", "They also mentioned", "There was also something about", "They mentioned"];
const ph = s => el("p", { class: "en" }, slots(s));
export const talkLinks = () => { const o = "[" + tr("tu oración") + "]", w = "[" + tr("palabra") + "]"; return el("div", null, ph("Three people were discussing [" + tr("tema") + "]."), ph(SENT[0] + " " + o + "."), ph(LOOSE[0] + " " + w + ", " + w + " and " + w + "."), ph(SENT[1] + " " + o + "."), ph(LOOSE[1] + " " + w + " and " + w + "."), ph("In the end, " + o + ".")); };
export const sheet = x => el("div", { class: "sheet en" }, x.sheet.map(l => el("p", { class: Array.isArray(l) ? "loose" : "" }, Array.isArray(l) ? l.join("  ·  ") : l)));
export const they = s => s.trim().replace(/[.!?]+$/, "").replace(/\b(I am|I'm|we are|we're)\b/gi, "they are").replace(/\b(I|we)\b/gi, "they").replace(/\b(my|our)\b/gi, "their").replace(/^[A-Z](?=[a-z]*\b)/, c => c.toLowerCase());
export const joinWords = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0];
// rows: [short sentence, loose words] in the order of the paper.
export function retell(topic, rows) {
  const out = [topic.trim() ? `Three people were discussing ${topic.trim()}.` : "Three people were having a discussion."], full = rows.filter(r => r[0].trim()).length; let s = 0, l = 0;
  rows.forEach(([a, b]) => {
    if (a.trim()) { s++; out.push(`${s === full && s > 1 ? SENT[3] : SENT[Math.min(s - 1, 2)]} ${they(a)}.`); }
    const w = b.split(/[,;/·]+|\s{2,}/).map(x => x.trim()).filter(Boolean); if (w.length) out.push(`${LOOSE[l++ % 4]} ${joinWords(w)}.`);
  });
  if (topic.trim()) out.push(`So, that was the discussion about ${topic.trim()}.`); return out;
}
export function discussion(items, { show, go }) {
  const x = shuffle(items)[0], step = el("div"), all = x.turns.map(u => u.t).join(" "); let kept = null;
  const begin = async () => {
    const ok = kit.alive(), cue = el("div", { class: "cue", "aria-live": "polite" }), dots = el("div", { class: "row small muted" }); let out = false;
    step.replaceChildren(cue, dots, paper("sgd"), kit.btn(tr("Pasar a mis notas"), () => { out = true; stop(); }));
    for (let i = 0; i < x.turns.length && !out && ok(); i++) {
      const long = i % 2 === 0; cue.className = "cue " + (long ? "long" : "loose"); cue.replaceChildren(el("b", null, long ? tr("Una oración de 5 o 6 palabras") : tr("3 o 4 palabras sueltas")), el("span", null, long ? tr("Termínala, aunque sigan hablando.") : tr("Respira y anota lo que caiga."))); dots.textContent = i + 1 + " / " + x.turns.length;
      try { await play({ v: x.turns[i].v, t: x.turns[i].t }); } catch (e) { step.replaceChildren(el("p", null, tr`No hay audio disponible: ${e.message}`)); return; }
    }
    if (ok()) copy();
  };
  const copy = () => {
    const topic = input("phones in the library", tr("Tema")), rows = [0, 1, 2, 3].map(() => [input("a ban is a good idea", tr("Oración")), input("noise, staff, rule", tr("Palabras"))]);
    if (kept) { topic.value = kept.t; rows.forEach((r, i) => r.forEach((n, k) => { n.value = kept.r[i][k]; })); }
    const make = () => { kept = { t: topic.value, r: rows.map(r => r.map(n => n.value)) }; if (!rows.some(r => r.some(n => n.value.trim()))) { step.prepend(el("p", { class: "box warn" }, tr("Pasa al menos una oración o unas palabras."))); return; } const n = kept.r.filter(r => r[0].trim()).length; react(n >= 3 ? 100 : n ? 70 : 40); read(retell(kept.t, kept.r), n); };
    step.replaceChildren(el("h3", null, tr("Pasa aquí lo que tienes en el papel")), el("p", { class: "muted small" }, tr("Solo para entrenar: en el examen hablas mirando tus notas.")), el("div", { class: "form1" }, el("label", null, tr("¿De qué hablaban? Una a cuatro palabras"), topic), rows.map((r, i) => el("div", { class: "nrow" }, el("label", null, tr`Oración ${i + 1}`, r[0]), el("label", null, tr("Palabras sueltas"), r[1])))),
      el("div", { class: "row" }, kit.btn(tr("Unirlas con frases"), make, "primary"), kit.btn(tr("Hablar mirando mi papel"), () => talk([]))), el("details", { class: "box" }, el("summary", null, tr("Ver cómo podría quedar tu hoja")), sheet(x)));
  };
  const read = (lines, n) => {
    const txt = el("textarea", { class: "txt en", rows: 9, spellcheck: "false", "aria-label": tr("Tu respuesta") }, lines.join("\n"));
    step.replaceChildren(el("p", null, el("b", null, tr`Tienes ${n} oraciones. `), n >= 3 ? tr("Con eso alcanza para hablar.") : tr("La meta es 3 o 4.")), el("h3", null, tr("Léela en voz alta")), el("p", { class: "muted small" }, tr("Di la frase de transición mientras miras la nota que sigue. Cambia lo que quieras.")), txt, el("div", { class: "row" }, kit.btn(tr("Cambiar mis notas"), copy), kit.btn(tr("Grabar"), () => talk(txt.value.split("\n").filter(Boolean)), "primary")));
  };
  const talk = lines => { const body = el("div"), ok = kit.alive(); step.replaceChildren(body, lines.length ? el("div", { class: "passage en" }, lines.map(l => el("p", null, l))) : el("div", { class: "box" }, talkLinks())); kit.recorder(body, 120, ok, r => step.replaceChildren(report(r, x, "sgd", lines.length ? 30 : 40, all), el("details", { class: "box" }, el("summary", null, tr("Ver el texto del audio")), x.turns.map(u => el("p", { class: "en" }, u.t))), kit.model(x.model), el("div", { class: "row" }, kit.btn(tr("Decirla otra vez"), () => talk(lines)), kit.btn(tr("Otra discusión"), () => discussion(items, { show, go })), kit.btn(tr("Practicar sin ayuda"), () => go("#tarea/sgd"), "primary"))), copy); };
  step.append(paper("sgd"), kit.btn(tr("▶ Escuchar con guía"), begin, "primary"));
  show(back(), el("h1", null, tr("Una oración, tres palabras")), el("p", null, tr("No importa cuántos hablan, cómo se llaman ni quién dijo qué.")), el("ol", { class: "steps" }, [tr("Captura una oración de 5 o 6 palabras. Mientras la escribes, olvida lo demás."), tr("Respira 1 o 2 segundos y anota 3 o 4 palabras sueltas."), tr("Repite hasta tener 3 o 4 oraciones."), tr("Al hablar, une cada nota con una frase de transición.")].map(t => el("li", null, t))), step, el("details", { class: "box" }, el("summary", null, tr("Frases para unir tus notas")), talkLinks()));
}

/* ---- Respond to a Situation ---- */
const FOUR = [["Saluda y di de qué se trata", "Hi, do you have a moment? It's about [topic]."], ["Cuenta el problema con I y my", "I'm sorry, but I can't [action], because [reason]."], ["Cumple lo que piden", "Could I [action] instead? / Maybe you could [action]."], ["Cierra", "Would that be okay? Thanks for understanding."]];
export const planST = () => el("ol", { class: "steps" }, FOUR.map(([n, f]) => el("li", null, el("b", null, tr(n)), el("span", { class: "en" }, slots(f)))));
export function situation(items, { show, go }) {
  const one = x => picker(x, { show, go }, { head: el("p", { class: "passage en" }, x.t), names: FOUR.map(f => f[0]), id: x.id, home: "#rapido/situacion", again: tr("Otra situación"), task: "#tarea/st" });
  show(back(), el("h1", null, tr("Usa el texto y cumple")), el("p", null, tr("Casi todo lo que vas a decir ya está escrito. Léelo cambiando you por I, y agrega lo que te piden.")), planST(),
    el("div", { class: "box tw" }, el("table", { class: "tbl en" }, el("tbody", null, [["Your bus has broken down.", "My bus has broken down."], ["You will be thirty minutes late.", "I'm going to be thirty minutes late."], ["Suggest what the group can do.", "You could start with the introduction."]].map(r => el("tr", null, r.map((c, i) => el("td", null, i ? el("b", null, c) : c))))))),
    el("div", { class: "box warn" }, el("b", null, tr("Leer el texto igual no basta. ")), tr("Deja el contenido en 2 o 3 de 6. Lo que lo sube es una razón, excusa o solución tuya, aunque sea inventada y sencilla.")), el("h2", null, tr("Arma la respuesta")), el("div", { class: "grid" }, items.map(x => el("button", { type: "button", class: "tcard g-speak", onclick: () => one(x) }, el("b", null, x.title)))));
}
