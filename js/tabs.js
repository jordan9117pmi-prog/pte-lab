// The animated heading of each tab. The companion is in the same state as on Hoy, doing something that fits the page.
import { el, svg } from "./util.js";
import { tr } from "./i18n.js";
import { buddy, size, low } from "./buddy.js";

const p = (d, a) => svg("path", { d, ...a }), g = (a, ...c) => svg("g", a, ...c), rect = (x, y, width, height, a) => svg("rect", { x, y, width, height, ...a }), INK = "#16203A", W = 420, H = 150, line = { stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" };
const range = n => Array.from({ length: n }, (_, i) => i);
// Each scene gets the companion ready to place and the share, 0 to 1, that the page wants to show. Everything sits to the right: the title goes on the left.
const SCENES = {
  // A rocket on its way: quick points.
  rapido: pal => [g({ class: "streaks", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", opacity: .55 }, p("M190 24h34M250 12h22M400 40h-30M205 66h20M395 92h-22M186 104h26M330 20h18")), g({ class: "rocket" },
    p("M246 108l-34 12 34 14z", { fill: "#FFC933", class: "flame" }), p("M246 113l-20 8 20 8z", { fill: "#fff", class: "flame" }), pal(262, -2, .4),
    p("M240 104H352c26 0 42 8 52 18-10 10-26 18-52 18H240c-6-10-6-26 0-36z", { fill: "#fff", ...line }), p("M362 105c20 2 33 9 42 17-9 8-22 15-42 17 5-10 5-24 0-34z", { fill: "#E5392F", ...line }), p("M244 104l-16-18h24l18 18zM244 140l-16 9h24l18-9z", { fill: "#E5392F", ...line }), p("M290 122h44", { stroke: "#2647D9", "stroke-width": 8, "stroke-linecap": "round" }))],
  // A building site: the wall grows with the exercises done.
  tareas: (pal, done) => { const all = range(3).flatMap(r => range(6).map(c => [c, r])), n = done > 0 ? Math.max(1, Math.round(done * all.length)) : 0; return [
    p("M206 150V20h176M206 44l26-24M206 20l-14 14M196 150h20M206 60l0 0", { fill: "none", stroke: "#FFC933", "stroke-width": 6, "stroke-linejoin": "round" }), g({ class: "hook" }, p("M352 22V54", { stroke: INK, "stroke-width": 2.500 }), rect(330, 54, 44, 14, { rx: 2, fill: "#C98A4B", ...line }), p("M352 40l-20 14M352 40l20 14", { stroke: INK, "stroke-width": 2 })),
    pal(248, 10, .4), g({ class: "hammer" }, p("M352 128L372 84", { stroke: "#8C5A3A", "stroke-width": 6, "stroke-linecap": "round" }), p("M358 74l30 13-5 11-30-13z", { fill: "#B9C3DA", ...line })),
    ...all.map(([c, r], i) => rect(228 + c * 30 - (r % 2 ? 8 : 0), 134 - r * 14, 28, 12, i < n ? { rx: 2, fill: ["#D9603B", "#C44F2D", "#E27A50"][(c + r) % 3], stroke: "#7A2C14", "stroke-width": 1 } : { rx: 2, fill: "rgba(255,255,255,.14)", stroke: "#fff", "stroke-width": 1, "stroke-dasharray": "4 3" }))]; },
  // A studio: a microphone and the voice as bars.
  lab: pal => [...range(17).map(i => g({ class: "eq", style: `animation-delay:-${(i * 7 % 10) / 7}s` }, rect(190 + i * 14, 40 + (i * 5 % 4) * 7, 7, 80 - (i * 5 % 4) * 14, { rx: 3.500, fill: "#fff", opacity: .3 }))), pal(236, 14, .44),
    p("M352 150V104", { stroke: INK, "stroke-width": 5 }), p("M332 150q20-12 40 0z", { fill: INK }), rect(338, 52, 28, 48, { rx: 14, fill: "#FFC933", ...line }), p("M338 72h28M338 82h28M352 52v14", { stroke: INK, "stroke-width": 2 }), p("M330 78c0 34 44 34 44 0", { fill: "none", stroke: INK, "stroke-width": 4, "stroke-linecap": "round" }),
    g({ fill: "none", stroke: "#fff", "stroke-width": 4, "stroke-linecap": "round" }, p("M322 62q-10 14 0 28", { class: "wv" }), p("M310 54q-16 22 0 44", { class: "wv b" }), p("M382 62q10 14 0 28", { class: "wv" }), p("M394 54q16 22 0 44", { class: "wv b" }))],
  // The gym: the brain lifts weights.
  repaso: pal => [rect(-900, 136, 1800, 40, { fill: "rgba(0,0,0,.22)" }), pal(210, 12, .42), g({ transform: "translate(362 104)" },
    g({ class: "lift" }, p("M-24-4L-30-44M24-4L30-44", { stroke: "#FF9DB5", "stroke-width": 8, "stroke-linecap": "round" }), p("M-46-46H46", { stroke: "#DCE4F7", "stroke-width": 5 }), ...[-50, -42, 36, 44].map((x, i) => rect(x, i % 3 ? -62 : -57, 7, i % 3 ? 32 : 22, { rx: 2, fill: INK, stroke: "#DCE4F7", "stroke-width": 1 }))),
    p("M-12 24v10h-8M12 24v10h8", { fill: "none", stroke: "#D95F84", "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" }), p("M-38 16c-9-10-5-26 6-29 0-12 14-19 24-13 5-7 15-7 19-1 10-5 23 1 24 12 11 3 14 20 5 30-10 14-68 15-78 1z", { fill: "#FF9DB5", stroke: "#D95F84", "stroke-width": 3 }), p("M0-24v14M-20-20q8 4 4 12M20-20q-8 4-4 12", { fill: "none", stroke: "#D95F84", "stroke-width": 2.600, "stroke-linecap": "round" }),
    svg("circle", { cx: -9, cy: 4, r: 3, fill: INK }), svg("circle", { cx: 9, cy: 4, r: 3, fill: INK }), p("M-7 12q7 7 14 0", { fill: "none", stroke: INK, "stroke-width": 2.500, "stroke-linecap": "round" }), p("M-30-6q-8 8-2 14", { class: "sweat", fill: "none", stroke: "#8FD6FF", "stroke-width": 3, "stroke-linecap": "round" }))],
  // Twelve steps to the flag: he stands where the course is.
  avance: (pal, done) => { const x = i => 176 + i * 17.500, y = i => 142 - i * 7, at = Math.min(11, Math.floor(done * 12)); return [g({ class: "drift", fill: "#fff", opacity: .5 }, p("M216 40a9 9 0 011-18 13 13 0 0124-2 10 10 0 0114 8 7 7 0 01-1 12z")),
    ...range(12).map(i => rect(x(i), y(i), 18, 90, { fill: i < at || done >= 1 ? "#1FBF6B" : i === at && done > 0 ? "#FFC933" : "#A9C0F5", stroke: "#fff", "stroke-width": 1 })), p(`M396 ${y(11)}V12`, { stroke: INK, "stroke-width": 4, "stroke-linecap": "round" }), g({ class: "flag" }, p("M394 12h-42l9 13-9 13h42z", { fill: "#FFC933", ...line }), svg("text", { x: 379, y: 30, "text-anchor": "middle", "font-size": 15, "font-weight": 800, "font-family": "Fredoka,system-ui,sans-serif", fill: INK }, "PR")), g({ class: "hop" }, pal(x(at) - 24, y(at) - 88, .29))]; }
};
export const tabNames = { rapido: () => tr("Mejora rápido"), tareas: () => tr("Tareas"), lab: () => tr("Laboratorio de pronunciación"), repaso: () => tr("Repaso"), avance: () => tr("Avance") };

export function tabHead(kind, title, day, done) {
  const k = size(day), holder = g({}), pal = (x, y, s) => { holder.setAttribute("transform", `translate(${x} ${y}) scale(${s})`); return holder; };
  const draw = (v, sad) => { const n = buddy(v, sad); n.setAttribute("width", 240); n.setAttribute("height", 310); holder.replaceChildren(n); };
  const art = svg("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMaxYMax meet", "aria-hidden": "true" }, ...SCENES[kind](pal, done)); draw(k, low(day));
  // A tap shows him growing and speeds the scene up for a moment.
  const box = el("button", { type: "button", class: "tabart", "aria-label": tr("Ver cómo crece"), onclick: () => { if (box.busy || matchMedia("(prefers-reduced-motion:reduce)").matches) return; box.busy = true; box.classList.add("go"); const t0 = performance.now(), step = t => { const x = Math.max(0, (t - t0) / 2600); if (x >= 1 || !box.isConnected) { box.busy = false; box.classList.remove("go"); return draw(k, low(day)); } const v = x < .75 ? x / .75 : 1 + (k - 1) * (x - .75) / .25; draw(v, v < .1); requestAnimationFrame(step); }; requestAnimationFrame(step); } }, art);
  return el("div", { class: "tabhead t-" + kind }, box, el("h1", { class: title.length > 18 ? "long" : "" }, title));
}
