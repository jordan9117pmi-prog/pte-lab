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

export function images(items, { show, go }) {
  const kinds = items.filter(x => x.guide), names = kinds.map(x => x.guide.type);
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
  const build = x => {
    const lines = x.guide.lines, out = el("div"), said = el("div", { class: "passage en", "aria-live": "polite" }), choose = el("div"); let i = 0;
    const next = () => {
      if (i >= lines.length) { react(100); choose.replaceChildren(el("p", { class: "big" }, tr("Ahora dila completa, de corrido.")), kit.btn(tr("Ocultar o ver el texto"), () => { said.hidden = !said.hidden; }), sayCard(lines.join(" "), { id: "tpl", max: 40, hide: true }), el("div", { class: "row" }, kit.btn(tr("Otra imagen"), () => go("#rapido/imagenes")), kit.btn(tr("Practicar sin ayuda"), () => go("#tarea/di"), "primary"))); return; }
      const others = shuffle(lines.filter((_, k) => k > i)).slice(0, 2), wrong = shuffle([...others, ...(x.guide.wrong || [])]).slice(0, 2);
      choose.replaceChildren(el("h3", null, i + 1 + ". " + tr(STEPS[i][0])), el("div", { class: "opts" }, shuffle([lines[i], ...wrong]).map(l => kit.btn(l, e => { if (l === lines[i]) { said.append(l + " "); i++; next(); } else { e.currentTarget.classList.add("badb"); react(0); } }, "opt en"))));
    };
    show(back(), el("h1", null, x.title), chart(x.chart, x.title), said, choose, out); next();
  };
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

export function lecture(items, { show, go }) {
  const x = shuffle(items)[0], ta = el("textarea", { class: "txt notes", rows: 5, spellcheck: "false", autocorrect: "off", autocapitalize: "off", placeholder: "cities, green belt, houses, price up…", "aria-label": tr("Notas") }), step = el("div"), seg = { v: x.v, t: x.t };
  const begin = async () => {
    step.replaceChildren(el("p", { class: "big" }, tr("Escuchando…")), kit.btn(tr("Pasar a mis palabras"), () => stop())); ta.focus({ preventScroll: true }); const ok = kit.alive();
    try { await play(seg); } catch (e) { step.replaceChildren(el("p", null, tr`No hay audio disponible: ${e.message}`)); return; } if (ok()) join();
  };
  const join = () => {
    const key = keyWords(x.t), mine = new Set(norm(ta.value)), hit = key.filter(w => mine.has(w)), lines = weave(ta.value), txt = el("textarea", { class: "txt en", rows: 7, spellcheck: "false", "aria-label": tr("Tus palabras, ya en frases") }, lines.join("\n"));
    if (!lines.length) { step.replaceChildren(el("p", { class: "box warn" }, tr("No anotaste nada. Escucha otra vez y escribe palabras sueltas, aunque no entiendas todo.")), kit.btn(tr("Escuchar otra vez"), begin, "primary")); return; }
    react(hit.length >= 8 ? 100 : hit.length >= 4 ? 70 : 30);
    step.replaceChildren(el("p", null, el("b", null, tr`Pescaste ${hit.length} palabras de la conferencia. `), hit.length < 8 ? tr("La meta es 8 o más.") : tr("Con eso alcanza para hablar.")), el("h3", null, tr("Tus palabras, ya en frases")), el("p", { class: "muted small" }, tr("Cambia lo que quieras. Si te sobra tiempo, repite la primera idea con otras palabras.")), txt, el("div", { class: "row" }, kit.btn(tr("Escuchar otra vez"), begin), kit.btn(tr("Decirla en 40 segundos"), () => talk(txt), "primary")));
  };
  const talk = txt => { const body = el("div"), ok = kit.alive(); step.replaceChildren(body, el("div", { class: "passage en" }, txt.value.split("\n").map(l => el("p", null, l)))); kit.recorder(body, 40, ok, r => result(r, txt), () => join()); };
  const result = (r, txt) => {
    const key = new Set(keyWords(x.t)), used = [...new Set(norm(r.text))].filter(w => key.has(w)); if (r.cloud) { P.voice.push({ at: Date.now(), id: x.id, type: "rl", acc: r.acc, flu: r.flu, wpm: r.wpm, pauses: r.pauses, low: lowOf(r.words) }); P.voice = P.voice.slice(-200); save(); react(Math.round((Math.min(100, pct(used.length, 8)) + r.flu) / 2)); }
    step.replaceChildren(el("div", { class: "box" }, r.url ? el("audio", { controls: true, src: r.url }) : null, r.problem ? el("p", { class: "badt" }, r.problem) : null, kit.chips([[tr("segundos"), Math.round(r.secs), r.secs < 25 ? "bad" : "good"], r.cloud && [tr("palabras clave"), used.length, used.length >= 8 ? "good" : ""], r.cloud && [tr("fluidez*"), r.flu], r.cloud && [tr("pausas largas"), r.pauses, r.pauses > 2 ? "bad" : ""]]), r.cloud ? [el("p", { class: "en" }, r.text), el("p", { class: "muted small" }, tr("*Guía de Azure de 0 a 100. No es un puntaje PTE."))] : null),
      el("details", { class: "box" }, el("summary", null, tr("Ver el texto del audio")), el("p", { class: "en" }, x.t)), el("div", { class: "row" }, kit.btn(tr("Decirla otra vez"), () => talk(txt)), kit.btn(tr("Otra conferencia"), () => lecture(items, { show, go })), kit.btn(tr("Practicar sin ayuda"), () => go("#tarea/rl"), "primary")));
  };
  step.append(kit.btn(tr("▶ Escuchar"), begin, "primary"));
  show(back(), el("h1", null, tr("De palabras sueltas a frases")), el("ol", { class: "steps" }, [tr("Anota todas las palabras sueltas que puedas. No escribas oraciones."), tr("Al hablar, mete cada palabra en una frase corta."), tr("Si queda tiempo, repite la primera idea con otras palabras.")].map(t => el("li", null, t))), el("p", { class: "small muted" }, tr("Por qué en frases: Pearson da 1 de 6 en contenido a una lista de palabras aisladas. Las mismas palabras dentro de frases conectadas valen más.")), step, ta);
}
