// The banner of the home screen. Two things move it:
// - the day: with nothing done, a plane heads for Colombia and Australia drifts away, grey and sad. Practice turns the plane around and brings Australia closer.
// - the course: the map fills with colour and the PR bar charges with the share of the course done. It is a game, not a forecast of anything.
import { el, svg } from "./util.js";
import { tr } from "./i18n.js";
import { buddy, size, low } from "./buddy.js";

// Outline from Natural Earth, public domain.
const LAND = "M80.4 80.1L81.7 80.3L81.9 83.4L81.1 84.3L80.9 86.4L80.1 85.6L78.5 87.5L78 87.3L76.6 87.2L75.1 85L74.8 83.3L73.5 81L73.5 79.8L75.1 80.1L77.3 81L78.6 80.6ZM30.5 57.8L28 59.1L26 59.7L25.6 61.1L24.7 62.1L22.7 62.2L21.3 62.4L19.2 61.9L17.6 62.2L16 62.3L14.6 63.7L13.9 63.6L12.8 64.3L11.6 65.2L9.9 65.1L8.4 65.1L5.9 63.4L4.7 62.9L4.7 61.4L5.9 61.1L6.3 60.5L6.2 59.5L6.5 57.7L6.2 56.2L5 53.6L4.6 52.1L4.7 50.6L3.8 48.9L3.7 48.1L2.7 47.1L2.4 45.1L1.1 43L0.8 41.9L1.8 43L1 40.6L2.2 41.4L2.9 42.4L2.8 41L1.7 39L1.5 38.2L0.9 37.4L1.2 35.9L1.6 35.3L2 34L1.7 32.4L2.7 30.6L2.8 32.5L3.8 30.8L5.7 29.9L6.8 28.8L8.6 27.8L9.6 27.6L10.3 27.9L12.1 27L13.5 26.7L13.9 26.1L14.5 25.9L15.8 25.9L18.2 25.2L19.5 24L20 22.6L21.4 21.3L21.5 20.3L21.6 18.9L23.2 16.7L24.2 18.9L25.2 18.4L24.3 17.2L25.1 15.9L26.1 16.5L26.4 14.5L27.6 13.2L28.2 12.2L29.4 11.7L29.4 11L30.4 11.3L30.4 10.7L31.5 10.3L32.6 9.9L34.3 11.1L35.6 12.7L37 12.7L38.5 12.9L38 11.5L39.1 9.4L40.2 8.7L39.8 8.1L40.8 6.6L42.2 5.7L43.4 6L45.4 5.5L45.3 4.2L43.6 3.3L44.8 2.9L46.4 3.6L47.6 4.6L49.6 5.3L50.2 5L51.7 5.8L53 5.1L53.9 5.3L54.4 4.8L55.5 6.1L54.9 7.5L54 8.6L53.2 8.6L53.5 9.7L52.8 11L52 12.3L52.1 13L54 14.4L55.8 15.3L56.9 16.2L58.6 17.7L59.3 17.7L60.5 18.4L60.8 19.2L63 20L64.6 19.2L65 17.8L65.5 16.6L65.8 15.2L66.5 13.1L66.2 11.9L66.3 11.1L66.1 9.6L66.4 7.7L66.8 7.1L66.5 6.3L67 4.9L67.5 3.5L67.5 2.7L68.4 1.7L69 3L69.2 4.6L69.8 5L69.9 6L70.7 7.4L70.9 8.8L70.8 9.8L71.6 11.8L73.1 10.8L73.9 11.9L75 13L74.8 14.1L75.3 16.3L75.6 17.6L76.2 18L76.8 20.2L76.6 21.5L77.3 23.3L79.9 24.7L81.5 25.9L83 27L82.7 27.6L84.1 29.3L85 32.1L85.9 31.5L86.8 32.6L87.4 32.2L87.8 35L89.4 36.6L90.5 37.6L92.3 39.7L93 41.8L93 43.3L92.9 44.9L94 47.1L93.8 49.4L93.4 50.6L92.8 52.9L92.9 54.4L92.4 56.3L91.4 58.6L89.7 59.9L88.8 61.9L88.1 63.2L87.4 65.5L86.5 66.7L85.9 68.7L85.6 70.5L85.7 71.3L84.4 72.2L81.8 72.3L79.6 73.4L78.6 74.4L77.2 75.5L75.3 74.3L73.8 73.9L74.2 72.5L72.9 73L70.9 74.9L68.9 74.2L67.6 73.8L66.3 73.6L64 72.9L62.5 71.2L62.1 69.3L61.6 68L60.4 66.9L58.2 66.6L59 65.3L58.4 63.4L57.3 65.2L55.2 65.7L56.4 64.2L56.8 62.7L57.7 61.5L57.5 59.5L55.6 61.8L54.1 62.6L53.3 64.7L51.4 63.6L51.5 62.3L50.1 60.4L48.8 59.4L49.3 58.8L46.3 57.2L44.7 57.2L42.5 55.9L38.3 56.1L35.3 57.1L32.7 57.9Z";
const mix = (a, b, k) => a + (b - a) * k, p = (d, a) => svg("path", { d, ...a }), g = (a, ...c) => svg("g", a, ...c), INK = "#16203A";
const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
const grad = (id, a, b) => svg("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 }, svg("stop", { offset: 0, "stop-color": a }), svg("stop", { offset: 1, "stop-color": b }));
const cloud = (x, y, s, fill) => p("M10 30a14 14 0 012-28 20 20 0 0137-3 15 15 0 0121 12 11 11 0 01-2 19z", { transform: `translate(${x} ${y}) scale(${s})`, fill });

// Drawn flying to the left; home is true when it comes back to Australia.
function plane(home) {
  const word = home ? "AUSTRALIA" : "COLOMBIA", w = 88, body = g(home ? { transform: "scale(-1 1)" } : {},
    p("M-6-5L16-26h9L15-5z", { fill: "#C9D4EE", stroke: INK, "stroke-width": 1.5, "stroke-linejoin": "round" }),
    p("M-34 1C-32-8-20-9-8-9H26L36-24h8L42 2C40 8 30 9 20 9H-14C-26 9-35 7-34 1z", { fill: "#fff", stroke: INK, "stroke-width": 1.5, "stroke-linejoin": "round" }),
    ...(home ? [["#0B7A47", 0], ["#FFC933", 1]] : [["#FFC933", 0], ["#2647D9", 1], ["#D93A32", 2]]).map(([fill, i], _, all) => p(`M${36 + i * 8 / all.length} ${-24}h${8 / all.length}l-1 15h-${8 / all.length + 1}z`, { fill })),
    p("M-28-3q3-4 8-4v4z", { fill: "#7CC4F5" }), ...[-12, -4, 4, 12, 20].map(x => svg("circle", { cx: x, cy: -2, r: 1.900, fill: "#5B6C99" })),
    p("M-4 3L12 22h9L14 3z", { fill: "#DCE4F7", stroke: INK, "stroke-width": 1.5, "stroke-linejoin": "round" }));
  const x = home ? -58 - w : 58;
  return g({ class: "fly " + (home ? "in" : "out") }, g({ class: "bob" }, p(home ? `M-44 0L${x + w} 0` : `M44 0L${x} 0`, { stroke: "#fff", "stroke-width": 1.5 }), svg("rect", { x, y: -10, width: w, height: 20, rx: 4, fill: home ? "#FFC933" : "#fff", stroke: INK, "stroke-width": 1.5 }),
    svg("text", { x: x + w / 2, y: 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, "font-family": "Fredoka,system-ui,sans-serif", fill: INK }, word), body));
}
const roo = () => g({ class: "roo" }, p("M4 20C-4 24-14 27-22 24c8 0 14-5 18-13C0 3 8 0 14-2c3-4 3-9 5-13l-1-8 3 5 2-6 2 7c5 1 8 4 9 7-3 2-6 2-8 2-1 5-3 9-4 13l6 5-2 2-7-4c-1 5-4 8-8 10l8 4c2 1 1 3-1 3H6c-2-1-3-3-2-5z", { fill: "#A6572B", stroke: "#5C2D14", "stroke-width": 1.300, "stroke-linejoin": "round" }), svg("circle", { cx: 26, cy: -14, r: 1.200, fill: INK }));

let shown = 0;
// day: share of today's session, 0 to 1. pct: share of the course, 0 to 100.
export function scene(day, pct) {
  const level = f => f <= 0 ? 91 : mix(79, 1, f / 100), dusk = [], bright = [], keep = (list, n) => (list.push(n), n);
  const land = a => p(LAND, a), full = svg("rect", { x: -2, y: 0, width: 100, height: 100 }), tide = g({}, p("M0 0q8-4 16 0t16 0 16 0 16 0 16 0 16 0", { fill: "none", stroke: "#fff", "stroke-width": 1.500 })), pal = g({ transform: "translate(34 34) scale(.56)" }), air = g({ transform: "translate(0 42)" }), face = g(), au = g(), bag = keep(dusk, g({ transform: "translate(18 166)" }, p("M12 6V-4q0-4 4-4h8q4 0 4 4V6", { fill: "none", stroke: INK, "stroke-width": 3 }), svg("rect", { width: 40, height: 34, y: 5, rx: 5, fill: "#8C5A3A", stroke: INK, "stroke-width": 2 }), svg("rect", { x: 8, y: 6, width: 5, height: 32, fill: "#5E3A24" }), svg("rect", { x: 27, y: 6, width: 5, height: 32, fill: "#5E3A24" })));
  const hop = g({ transform: "translate(20 30) scale(.62)" }, roo()), sun = g({ class: "sunny" }, svg("circle", { r: 20, fill: "#FFD84D" }), p("M0-27v-10M0 27v10M-27 0h-10M27 0h10M-19-19l-7-7M19-19l7-7M-19 19l-7 7M19 19l7 7", { stroke: "#FFD84D", "stroke-width": 5, "stroke-linecap": "round" })), sky = g({}, sun);
  au.append(g({ class: "land" }, land({ fill: "#7E88A6", stroke: "#fff", "stroke-width": 2.500, "stroke-linejoin": "round" }),
    g({ "clip-path": "url(#sc-fill)" }, land({ fill: "url(#sc-map)" })), g({ "clip-path": "url(#sc-land)" }, tide), hop, face));
  const root = svg("svg", { viewBox: "0 0 420 210", preserveAspectRatio: "xMidYMax slice", "aria-hidden": "true" },
    svg("defs", {}, grad("sc-dusk", "#3A4263", "#8089A6"), grad("sc-day", "#3BA4F5", "#CDEEFF"), grad("sc-sea1", "#46506F", "#2C3450"), grad("sc-sea2", "#17A6B8", "#0B6F9C"), svg("linearGradient", { id: "sc-map", x1: 0, y1: 0, x2: 1, y2: 1 }, svg("stop", { offset: 0, "stop-color": "#FFB52E" }), svg("stop", { offset: .5, "stop-color": "#F0803C" }), svg("stop", { offset: 1, "stop-color": "#17A15C" })), svg("clipPath", { id: "sc-land" }, land({})), svg("clipPath", { id: "sc-fill" }, full)),
    svg("rect", { x: -400, y: -200, width: 1220, height: 420, fill: "url(#sc-dusk)" }), keep(bright, svg("rect", { x: -400, y: -200, width: 1220, height: 420, fill: "url(#sc-day)" })), sky,
    keep(bright, g({ class: "drift" }, cloud(200, 60, .7, "#fff"), cloud(20, 22, .55, "#fff"), cloud(340, 24, .6, "#fff"))),
    keep(dusk, g({}, cloud(52, 6, 1.350, "#59617F"), cloud(230, 18, 1.100, "#666F8E"), g({ class: "rain", stroke: "#A9C6EE", "stroke-width": 2.500, "stroke-linecap": "round" }, p("M66 52l-4 12M86 56l-4 12M108 52l-4 12M130 56l-4 12M250 56l-4 10M272 58l-4 10M294 54l-4 10", {})))),
    svg("rect", { x: -400, y: 158, width: 1220, height: 60, fill: "url(#sc-sea1)" }), keep(bright, svg("rect", { x: -400, y: 158, width: 1220, height: 60, fill: "url(#sc-sea2)" })),
    au, air, p("M-60 186" + "q15-9 30 0t30 0".repeat(10) + "V230H-60z", { class: "wave", fill: "rgba(255,255,255,.16)" }), p("M-60 197" + "q20-8 40 0t40 0".repeat(8) + "V230H-60z", { class: "wave two", fill: "rgba(255,255,255,.2)" }),
    svg("ellipse", { cx: 100, cy: 206, rx: 92, ry: 13, fill: "#E9C98A" }), bag, pal);
  let way = null;
  const draw = (v, sad, f = pct) => {
    full.setAttribute("y", level(f)); tide.setAttribute("transform", `translate(0 ${level(f)})`); tide.setAttribute("opacity", f > 0 && f < 100 ? 1 : 0);
    pal.replaceChildren(inner(buddy(v, sad)));
    if (way !== !sad) { way = !sad; air.replaceChildren(plane(way)); }
    dusk.forEach(n => n.setAttribute("opacity", Math.max(0, 1 - v * 2.500).toFixed(2))); bright.forEach(n => n.setAttribute("opacity", (sad ? 0 : Math.min(1, .35 + v)).toFixed(2)));
    const s = mix(.72, 1.720, v); au.setAttribute("transform", `translate(${mix(338, 218, v).toFixed(1)} ${mix(104, 30, v).toFixed(1)}) scale(${s.toFixed(3)})`);
    au.setAttribute("opacity", sad ? .8 : 1); au.setAttribute("class", sad ? "away" : "near");
    sky.setAttribute("transform", `translate(385 ${mix(190, 40, v).toFixed(1)})`); sky.setAttribute("opacity", sad ? 0 : 1); hop.setAttribute("opacity", v > .3 ? 1 : 0);
    face.replaceChildren(...(sad ? [p("M36 38q4 3 8 0M54 38q4 3 8 0M43 52q6-6 12 0", { fill: "none", stroke: INK, "stroke-width": 2.400, "stroke-linecap": "round" })] : [svg("circle", { cx: 41, cy: 37, r: 3.200, fill: INK }), svg("circle", { cx: 58, cy: 37, r: 3.200, fill: INK }), p("M41 46q8.500 9 17 0", { fill: v > .6 ? "#fff" : "none", stroke: INK, "stroke-width": 2.400, "stroke-linecap": "round", "stroke-linejoin": "round" })]));
  };
  const k = size(day), sad = low(day), end = () => { box.busy = false; draw(k, sad); };
  const run = (path, ms, f = () => pct) => { if (box.busy) return; if (still()) return end(); box.busy = true; const t0 = performance.now(), step = t => { const x = Math.max(0, (t - t0) / ms); if (x >= 1 || !box.isConnected) return end(); const v = path(x); draw(v, low(v), f(x)); requestAnimationFrame(step); }; requestAnimationFrame(step); };
  // A tap plays the whole trip, from an empty day to a full one with the whole map in colour, and comes back to today.
  const box = el("button", { type: "button", class: "scene", "aria-label": tr`Hoy llevas ${Math.round(k * 100)}% de la sesión. Toca para ver el viaje completo.`, onclick: () => run(x => x < .75 ? x / .75 : mix(1, k, (x - .75) / .25), 4200, x => x < .75 ? Math.max(pct, x / .75 * 100) : mix(100, pct, (x - .75) / .25)) }, root);
  draw(k, sad);
  if (k > shown + .02) { const from = shown; setTimeout(() => run(x => mix(from, k, x), 1400), 250); }
  shown = k; return box;
}
const inner = n => { n.setAttribute("width", 240); n.setAttribute("height", 310); n.removeAttribute("role"); n.removeAttribute("aria-label"); return n; };
export const prBar = pct => el("a", { class: "prbar", href: "#avance", "aria-label": tr`PR: ${pct}% del curso` }, el("b", null, "PR"), el("span", { class: "prt" }, el("i", { style: `width:${pct}%` })), el("span", null, tr`${pct}% del curso`));
