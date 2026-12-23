// The playful side: mascot, reactions, sounds, confetti and small icons. Everything here can be turned off in Settings.
import { el, svg, shuffle } from "./util.js";
import { S } from "./store.js";
import { tr } from "./i18n.js";

const p = (d, a = {}) => svg("path", { d, ...a });
const ICON = {
  hoy: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", rapido: "M13 2L4 14h6l-1 8 9-12h-6z", tareas: "M5 4h14v4H5zm0 6h14v4H5zm0 6h9v4H5z", lab: "M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM6 11h2a4 4 0 008 0h2a6 6 0 01-5 5.9V21h-2v-4.1A6 6 0 016 11z",
  repaso: "M12 4a8 8 0 107.7 10h-2.2A6 6 0 1112 6c1.6 0 3 .6 4.100 1.700L13 11h8V3l-3.300 3.300A8 8 0 0012 4z", avance: "M4 20V11h4v9zm6 0V4h4v16zm6 0v-6h4v6z", ajustes: "M10 2h4l.6 3 2.200 1.300 2.900-1 2 3.400-2.300 2v2.600l2.300 2-2 3.400-2.900-1-2.200 1.300-.6 3h-4l-.6-3-2.200-1.300-2.900 1-2-3.400 2.300-2v-2.600l-2.300-2 2-3.400 2.900 1L9.400 5zM12 9a3 3 0 100 6 3 3 0 000-6z",
  lock: "M7 10V7a5 5 0 0110 0v3h2v11H5V10zm3 0h4V7a2 2 0 00-4 0z", whatsapp: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z",
  read: "M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z", listen: "M4 13a8 8 0 0116 0v6h-5v-7h2.800a6 6 0 00-11.600 0H9v7H4z", fire: "M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z"
};
ICON.speak = ICON.lab;
export const icon = (k, cls = "ic") => svg("svg", { viewBox: "0 0 24 24", class: cls, "aria-hidden": "true" }, p(ICON[k], { fill: "currentColor", "fill-rule": "evenodd" }));

// A toucan: happy, oops or calm.
export function toucan(mood = "calm") {
  const dark = "#16203A", eye = mood === "happy" ? p("M80 62q7-9 14 0", { stroke: dark, "stroke-width": 4, fill: "none", "stroke-linecap": "round" })
    : mood === "oops" ? p("M81 54l12 12m0-12l-12 12", { stroke: dark, "stroke-width": 4, "stroke-linecap": "round" }) : svg("circle", { cx: 87, cy: 60, r: 5.5, fill: dark });
  return svg("svg", { viewBox: "0 0 200 170", class: "toucan " + mood, "aria-hidden": "true" },
    svg("circle", { cx: 86, cy: 88, r: 74, fill: "#FFC933" }),
    p("M52 122L26 162h24l22-26z", { fill: dark }), p("M46 74c0-28 18-46 44-46 24 0 38 16 38 40 0 44-22 74-52 74-22 0-34-22-30-68z", { fill: dark }),
    p("M70 72c0-18 12-28 28-28 14 0 22 8 22 24 0 26-12 42-28 42-14 0-22-14-22-38z", { fill: "#fff" }), svg("circle", { cx: 87, cy: 60, r: 13, fill: "#7CD4F5" }), eye,
    p("M112 50c34-14 70-4 78 26 2 8-2 14-8 10-14-10-40-10-66-4-8-8-10-22-4-32z", { fill: "#FF8A1F" }), p(mood === "oops" ? "M116 82c22-5 42-5 56 2-10 14-38 22-54 12z" : mood === "happy" ? "M116 82c24-5 48-5 62 2-8 20-46 30-64 12z" : "M116 82c24-5 48-5 62 2-14 8-44 14-62 6z", { fill: "#F0483E" }), p("M178 60c8 6 12 12 12 20 0 6-4 10-8 6l-8-5c4-8 6-14 4-21z", { fill: dark }),
    p("M74 140v14m14-14v14", { stroke: "#FF8A1F", "stroke-width": 6, "stroke-linecap": "round" }), p("M50 82c-2 26 6 44 24 46-2-20-8-36-24-46z", { fill: "#2B3A66" }));
}

let ctx = null;
function notes(list, type) { if (S.sound === false) return; try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); let t = ctx.currentTime; for (const [f, d] of list) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d); t += d * .7; } } catch (e) {} }

export function confetti(n = 36) {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const C = ["#FFC933", "#2647D9", "#F0483E", "#13A66A", "#FF8A1F"], box = el("div", { class: "confetti", "aria-hidden": "true" });
  for (let i = 0; i < n; i++) box.append(el("i", { style: `left:${Math.random() * 100}%;background:${C[i % 5]};animation-delay:${Math.random() * .25}s;--x:${Math.random() * 160 - 80}px;--r:${Math.random() * 900 - 450}deg` }));
  document.body.append(box); setTimeout(() => box.remove(), 2200);
}

// Phrases of the house. They stay the same in both languages.
const GOOD = ["Perfect!", "¡Obvio!", "¡Eso sí es verdad!", "¡Monstruo!", "¡Una máquina!", "¡Eche, qué nivel!", "¡Ese es mi gallo!", "¡Se creció el hombre!", "¡Hasta el examinador aplaudió!"];
const MISS = ["Brutico", "¡Jaaaaa!", "¡Pero para tomar, llámenlo!", "¡Lo llaman pa' bobo y está ocupado!", "¡Mucho chucho!", "¡Mucho troglodita!", "¡Eche, no joda!", "¡Ajá, ¿y entonces?!", "¡Se le fue la paloma!", "¡Ni el martillo pega tan mal!", "¡Midió mal y cortó peor!", "¡El cerebro salió a almorzar!"];
const MISS3 = ["¡Mucha pedepla!", "¡Apague y vámonos!", "¡Suelte eso y tómese un tinto!", "¡Bruto el HP!"];
let combo = 0, misses = 0, last = null, said = "";
const say = list => said = shuffle(list.filter(x => x !== said))[0];
export const comboNow = () => combo;
// Shown after each answer. It never blocks the screen and disappears by itself.
const watch = new Set(); export const onReact = f => watch.add(f);
export function react(pct) {
  watch.forEach(f => f(pct));
  if (S.fun === false || pct == null) return;
  const lvl = pct >= 90 ? "happy" : pct >= 60 ? "calm" : "oops"; combo = lvl === "happy" ? combo + 1 : lvl === "oops" ? 0 : combo; misses = lvl === "oops" ? misses + 1 : 0;
  const three = lvl === "happy" && combo % 3 === 0, head = three ? "¡Ácido!" : lvl === "happy" ? say(GOOD) : lvl === "calm" ? tr("¡Casi!") : misses && misses % 3 === 0 ? say(MISS3) : say(MISS);
  const sub = lvl === "happy" ? (combo > 1 ? tr`${combo} seguidas` : tr("Así se hace.")) : shuffle(lvl === "calm" ? [tr("Te faltó un detalle."), tr("Ya casi la tienes.")] : [tr("Mira la corrección y la recuperas."), tr("Tranquilo, para eso es la práctica."), tr("Esa no se te vuelve a pasar.")])[0];
  last && last.remove(); const n = last = el("div", { class: "react " + lvl + (three ? " acid" : ""), role: "status" }, toucan(lvl), el("div", null, el("b", { class: head.length > 12 ? "long" : "" }, head), el("span", null, sub)));
  document.body.append(n); setTimeout(() => n.remove(), 2300);
  if (three) { notes([[523, .1], [659, .1], [784, .1], [1047, .12], [1319, .35]], "triangle"); confetti(90); } else if (lvl === "happy") { notes([[523, .14], [659, .14], [784, .28]], "triangle"); confetti(28); } else if (lvl === "calm") notes([[523, .14], [587, .22]], "triangle"); else notes([[311, .2], [233, .35]], "triangle");
}
export function party(text) { if (S.fun === false) return; confetti(80); notes([[523, .12], [659, .12], [784, .12], [1047, .35]], "triangle"); last && last.remove(); const n = last = el("div", { class: "react happy", role: "status" }, toucan("happy"), el("div", null, el("b", null, "Perfect!"), el("span", null, text))); document.body.append(n); setTimeout(() => n.remove(), 3500); }
