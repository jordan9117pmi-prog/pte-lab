// Writing trainers: two ideas joined in one sentence, and one structure for every essay.
import { el, shuffle } from "./util.js";
import { kit } from "./tasks.js";
import { react } from "./fun.js";
import { hasCoach, reviewSummary, reviewEssay } from "./coach.js";
import { wordCount, formSWT, formEssay, copied } from "./score.js";
import { tr } from "./i18n.js";

const back = (h = "#rapido", t = tr("Mejora rápido")) => el("p", null, el("a", { href: h }, "← " + t));
const steps = a => el("ol", { class: "steps" }, a.map(t => el("li", null, t)));
const list = (items, open, sub) => el("div", { class: "grid" }, items.map(x => el("button", { type: "button", class: "tcard g-read", onclick: () => open(x) }, el("b", null, x.title), sub ? el("span", { class: "muted small" }, sub(x)) : null)));
const area = (rows, value, label) => el("textarea", { class: "txt en", rows, spellcheck: "false", autocorrect: "off", "aria-label": label }, value);

/* ---- Summarize Written Text ---- */
const LINKS = { although: tr("La segunda idea va en contra de la primera."), because: tr("La segunda idea es la causa."), so: tr("La segunda idea es el resultado.") };
const bare = s => s.replace(/^((However|Yet|Nevertheless|Even so|Recently|First|Second|For these reasons|In response),?\s+)+/i, "").replace(/[.!?]\s*$/, "");
const low = s => /^(I|[A-Z]{2,})\b/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
export function summary(items, { show, go }) {
  const one = x => {
    const step = el("div"), groups = x.key, hit = s => groups.findIndex(g => g.some(k => s.startsWith(k)));
    const choose = () => {
      const on = [], msg = el("div", { "aria-live": "polite" });
      const sents = x.text.split("\n\n").map(p => el("p", null, p.split(/(?<=[.!?])\s+/).map(s => [el("button", { type: "button", class: "sent", "aria-pressed": "false", onclick: e => { const i = on.findIndex(o => o.s === s), b = e.currentTarget; if (i >= 0) { on.splice(i, 1); b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); } else if (on.length < 2) { on.push({ s, b }); b.classList.add("on"); b.setAttribute("aria-pressed", "true"); } check.disabled = on.length < 2; } }, s), " "])));
      const check = kit.btn(tr("Revisar mis dos oraciones"), () => {
        const g = on.map(o => hit(o.s)), good = g[0] >= 0 && g[1] >= 0 && g[0] !== g[1], order = [...x.text.split(/(?<=[.!?])\s+/)], pair = on.map(o => o.s).sort((a, b) => order.indexOf(a) - order.indexOf(b)); react(good ? 100 : g.some(v => v >= 0) ? 65 : 30);
        msg.replaceChildren(el("div", { class: "box " + (good ? "goodb" : "badb") }, el("b", null, good ? tr("Esas dos representan el texto.") : g.every(v => v < 0) ? tr("Las dos son detalles.") : g[0] === g[1] ? tr("Las dos dicen la misma parte. Falta la otra mitad del texto.") : tr("Una sirve; la otra es un detalle.")), good ? null : el("p", { class: "small" }, tr("Busca una que diga de qué trata y otra con el problema, el resultado o la conclusión."))), el("div", { class: "row" }, good ? null : kit.btn(tr("Ver dos que sirven"), () => { step.querySelectorAll(".sent").forEach(b => b.classList.toggle("key", hit(b.textContent) >= 0)); }), kit.btn(tr("Unirlas"), () => link(pair), "primary")));
      }, "primary"); check.disabled = true;
      step.replaceChildren(el("h2", null, tr("1. Toca dos oraciones que resuman el texto")), el("div", { class: "passage en" }, sents), el("div", { class: "row" }, check), msg);
    };
    const link = pair => {
      const [a, right, b] = x.join, out = el("div", { "aria-live": "polite" }); let done = false;
      step.replaceChildren(el("h2", null, tr("2. ¿Qué conector va aquí?")), el("p", { class: "passage en" }, a + ", ", el("span", { class: "slot" }, "?"), " " + b + "."), el("div", { class: "opts" }, Object.keys(LINKS).map(c => kit.btn(c, e => { if (done) return; done = true; react(c === right ? 100 : 0); e.currentTarget.classList.add(c === right ? "goodb" : "badb"); out.replaceChildren(el("div", { class: "box" }, el("p", { class: "en big2" }, `${a}, ${right} ${b}.`), el("p", { class: "small" }, LINKS[right])), kit.btn(tr("Ahora con las tuyas"), () => write(pair), "primary")); }, "opt en"))), out);
    };
    const write = pair => {
      const sel = el("select", { class: "gap en", "aria-label": tr("Conector") }, ["although", "because", "so", "and therefore", "and"].map(c => el("option", null, c))), ta = area(5, "", tr("Tu resumen")), info = el("div"), out = el("div");
      const fill = () => { ta.value = `${bare(pair[0])}, ${sel.value} ${low(bare(pair[1]))}.`; ta.value = ta.value[0].toUpperCase() + ta.value.slice(1); look(); };
      const look = () => { const f = formSWT(ta.value), c = copied(ta.value, x.text); info.replaceChildren(kit.chips([[tr("palabras, de 5 a 75"), f.n, f.n >= 5 && f.n <= 75 ? "good" : "bad"], [f.k === 1 ? tr("oración") : tr("oraciones: tiene que ser una"), f.k, f.k === 1 ? "good" : "bad"], [tr("copiado del texto"), c + "%", c < 60 ? "good" : "bad"]]), c >= 60 ? el("p", { class: "small" }, tr("Cambia algunas palabras o quita detalles para que no sea una copia.")) : null); };
      sel.addEventListener("change", fill); ta.addEventListener("input", look);
      const done = kit.btn(tr("Revisar"), () => { const f = formSWT(ta.value), c = copied(ta.value, x.text); react(!f.ok ? 20 : c < 60 ? 100 : 70); out.replaceChildren(...[f.ok ? null : el("div", { class: "box badb" }, f.issues.map(i => el("p", null, i))), hasCoach() ? kit.coachBox(() => reviewSummary(x, ta.value), () => el("span"), r => [el("h3", null, tr`Guía del coach: contenido ${r.content} de 4`), kit.fixes(r)]) : null, kit.model(x.model), el("div", { class: "row" }, kit.btn(tr("Otro texto"), () => go("#rapido/resumen")), kit.btn(tr("Practicar sin ayuda"), () => go("#tarea/swt"), "primary"))].filter(Boolean)); }, "primary");
      step.replaceChildren(el("h2", null, tr("3. Únelas y cambia algunas palabras")), el("label", { class: "row" }, tr("Conector"), sel), ta, info, el("div", { class: "row" }, done), out, el("details", { class: "box" }, el("summary", null, tr("Ver el texto")), el("div", { class: "en" }, x.text.split("\n\n").map(p => el("p", null, p))))); fill();
    };
    show(back("#rapido/resumen", tr("Dos ideas, una oración")), el("h1", null, x.title), step); choose();
  };
  show(back(), el("h1", null, tr("Dos ideas, una oración")), steps([tr("Elige dos oraciones que representen el texto."), tr("Únelas con una coma y un conector. Sin puntos en el medio."), tr("Cambia algunas palabras por otras tuyas.")]),
    el("p", { class: "box warn" }, el("b", null, tr("La regla: ")), tr("una sola oración de 5 a 75 palabras. Si te pasas o pones un punto en el medio, toda la respuesta vale 0. Apunta a 30 a 60.")), el("h2", null, tr("Escoge un texto")), list(items, one));
}

/* ---- Write Essay ---- */
const KIND = { opinion: tr("Opinión: estar de acuerdo o no"), proscons: tr("Ventajas y desventajas"), problem: tr("Problema y solución") };
const TOPIC = [tr("El tema, con tus palabras"), "Nowadays, "], EX = [tr("Un ejemplo"), "For example, "], EX2 = [tr("Otro ejemplo"), "For instance, "], END = [tr("Cierre, si te queda tiempo"), "As a result, "];
const PLAN = {
  opinion: [[TOPIC, [tr("Tu opinión y dos razones"), "In my opinion, "]], [[tr("Primera razón"), "The first reason is that "], [tr("Explícala un poco"), "This is important because "], EX, END], [[tr("Segunda razón"), "Another reason is that "], [tr("Explícala un poco"), "This means that "], EX2, END], [[tr("Tu opinión, con otras palabras"), "In conclusion, I believe that "], [tr("Una idea final"), "If "]]],
  proscons: [[TOPIC, [tr("Qué va a explicar el ensayo"), "This essay will discuss the main advantage and the main disadvantage of "]], [[tr("La ventaja"), "The main advantage is that "], [tr("Explícala un poco"), "This is useful because "], EX, END], [[tr("La desventaja"), "On the other hand, the main disadvantage is that "], [tr("Explícala un poco"), "This is a problem because "], EX2, END], [[tr("Las dos partes en una oración"), "In conclusion, "], [tr("Tu opinión"), "In my view, "]]],
  problem: [[TOPIC, [tr("Qué va a explicar el ensayo"), "This essay will explain the main cause of this problem and suggest one solution."]], [[tr("La causa"), "The main cause is that "], [tr("Explícala un poco"), "This happens because "], EX, END], [[tr("La solución"), "The best solution is to "], [tr("Cómo ayuda"), "If "], EX2, END], [[tr("Causa y solución en una oración"), "In conclusion, "], [tr("Una idea final"), "Although "]]]
};
const PARTS = [tr("Introducción"), tr("Párrafo 1"), tr("Párrafo 2"), tr("Conclusión")];
export const essayPlan = kind => el("div", { class: "eplan" }, PLAN[kind].map((p, i) => el("section", null, el("b", null, PARTS[i]), el("ul", null, p.map(([h, s]) => el("li", null, h + ": ", el("span", { class: "en" }, s.trim() + (/\.$/.test(s) ? "" : " …"))))))));
const JOIN = ["because", "although", "if", "which"];

export function essay(items, { show, go }) {
  const quiz = () => {
    const q = shuffle(items), box = el("div", { class: "stage" }); let i = 0, good = 0;
    const next = () => {
      if (i >= q.length) return box.replaceChildren(el("h2", null, tr`${good} de ${q.length}`), kit.btn(tr("Seguir con la estructura"), () => go("#rapido/ensayo"), "primary"));
      const x = q[i++], foot = el("div", { "aria-live": "polite" }); let done = false;
      box.replaceChildren(el("p", { class: "muted" }, i + " / " + q.length), el("h2", null, tr("¿Qué te piden?")), el("p", { class: "passage en" }, x.t), el("div", { class: "opts" }, Object.entries(KIND).map(([k, n]) => kit.btn(n, e => { if (done) return; done = true; const ok = k === x.kind; if (ok) good++; react(ok ? 100 : 0); e.currentTarget.classList.add(ok ? "goodb" : "badb"); foot.replaceChildren(el("div", { class: "box" }, el("b", null, KIND[x.kind]), el("p", null, tr("Así empieza cada párrafo: ")), el("ul", { class: "en" }, PLAN[x.kind].slice(1).map(p => el("li", null, p[0][1].trim() + " …")))), kit.btn(tr("Siguiente →"), next, "primary")); }, "opt"))), foot);
    };
    show(back("#rapido/ensayo", tr("Una estructura para todo ensayo")), box); next();
  };
  const write = x => {
    const plan = PLAN[x.kind], boxes = plan.map(p => p.map(([h, s]) => [area(2, s, h), h, s])), info = el("div", { class: "sticky" }), out = el("div");
    const text = () => boxes.map(p => p.filter(([a, , s]) => a.value.trim() && (a.value.trim() !== s.trim() || /\.$/.test(s))).map(([a]) => { const v = a.value.trim(); return /[.!?]$/.test(v) ? v : v + "."; }).join(" ")).filter(Boolean).join("\n\n");
    const look = () => { const t = text(), n = wordCount(t); info.replaceChildren(kit.chips([[tr("palabras, de 200 a 300"), n, n >= 200 && n <= 300 ? "good" : ""], ...JOIN.map(j => [new RegExp("\\b" + j + "\\b", "i").test(t) ? "✓" : "", j, new RegExp("\\b" + j + "\\b", "i").test(t) ? "good" : ""])])); };
    const done = kit.btn(tr("Revisar mi ensayo"), () => { const t = text(), f = formEssay(t); react(f.pts === 2 ? 100 : f.pts ? 65 : 30); out.replaceChildren(...[el("div", { class: "box en" }, t.split("\n\n").map(p => el("p", null, p))), f.issues.length ? el("div", { class: "box badb" }, f.issues.map(i => el("p", null, i))) : null, hasCoach() && f.pts ? kit.coachBox(() => reviewEssay(x, t), () => el("span"), r => kit.essayMarks(r, f)) : null, kit.model(x.model), el("div", { class: "row" }, kit.btn(tr("Otro tema"), () => go("#rapido/ensayo")), kit.btn(tr("Practicar sin ayuda"), () => go("#tarea/es"), "primary"))].filter(Boolean)); out.scrollIntoView({ block: "start" }); }, "primary");
    show(back("#rapido/ensayo", tr("Una estructura para todo ensayo")), el("h1", null, x.title), el("p", { class: "passage en" }, x.t), el("p", null, tr("Termina cada oración. No necesitas llenarlas todas.")), info, boxes.map((p, i) => el("section", { class: "box" }, el("h3", null, PARTS[i]), p.map(([a, h]) => { a.addEventListener("input", look); return el("label", { class: "eline" }, h, a); }))), el("div", { class: "row" }, done), out); look();
  };
  show(back(), el("h1", null, tr("Una estructura para todo ensayo")), el("p", null, tr("Cuatro párrafos, siempre en el mismo orden. Primero mira qué te piden; el resto casi no cambia.")), Object.entries(KIND).map(([k, n], i) => el("details", { class: "box", open: !i }, el("summary", null, n), essayPlan(k))),
    el("div", { class: "box warn" }, el("b", null, tr("Gramática sencilla, pero no solo oraciones simples. ")), tr("Un ensayo de solo oraciones simples puede recibir 0 de 2 en gramática. Usa una vez cada una: because, although, if y which.")),
    el("p", { class: "muted small" }, tr("Memoriza el orden y los inicios, no párrafos completos. Si el contenido no responde al tema, todo el ensayo vale 0.")),
    el("div", { class: "row" }, kit.btn(tr("Reconocer qué te piden"), quiz, "primary")), el("h2", null, tr("Escribe con ayuda")), list(items, write, x => KIND[x.kind]));
}
