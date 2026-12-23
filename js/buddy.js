// The companion on the home screen. Its body and its brain grow with today's session and shrink after days without study.
import { el, svg, todayKey, addDays } from "./util.js";
import { P, secOn } from "./store.js";
import { tr } from "./i18n.js";

const mix = (a, b, k) => a + (b - a) * k, p = (d, a) => svg("path", { d, ...a }), SKIN = "#C98F69", SH = "#A97050", HAIR = "#17151A", LINE = "#2A1C18";
// Days since the last one with ten minutes of study, not counting today.
export function idle() { let n = 0; while (n < 30 && addDays(todayKey(), -n - 1) >= P.start && secOn(addDays(todayKey(), -n - 1)) < 600) n++; return P.start && P.start < todayKey() ? n : 0; }
// day: share of today's session, 0 to 1. A small part of the size comes from the days studied since the start.
export function size(day) { const days = Object.keys(P.time).filter(k => secOn(k) >= 600).length, base = Math.min(1, days / 60) * .2, off = Math.min(1, idle() / 3); return Math.max(0, Math.min(1, mix(.16 + base, 1, day) - (1 - day) * off * .2)); }

export function buddy(k, sad = false) {
  const sh = mix(33, 60, k), arm = mix(9, 23, k), neck = mix(12, 21, k), hip = mix(25, 35, k), b = mix(.72, 1.3, k), flex = k > .72, top = mix(222, 212, k), g = (a, ...c) => svg("g", a, ...c);
  const side = m => { const x = 120 + m * (sh - 4), e = x + m * (flex ? 30 : mix(5, 13, k)), limb = { fill: "none", stroke: SKIN, "stroke-width": arm, "stroke-linecap": "round", "stroke-linejoin": "round" };
    return flex ? g({ class: "arm" }, p(`M${x} ${top + 12}L${e} ${top + 8}L${e - m * 5} ${top - 30}`, limb), svg("ellipse", { cx: x + m * 15, cy: top - 1, rx: 17 * k, ry: 15 * k, fill: SKIN }), p(`M${x + m * 7} ${top - 4}q${m * 9} -13 ${m * 18} -1`, { fill: "none", stroke: SH, "stroke-width": 2, "stroke-linecap": "round" }), svg("circle", { cx: e - m * 5, cy: top - 34, r: arm * .62, fill: SKIN }), p(`M${x - m * 3} ${top + 13}L${x + m * 7} ${top + 12}`, { stroke: "#fff", "stroke-width": arm + 9, "stroke-linecap": "round" }))
      : g({}, p(`M${x} ${top + 14}L${e} ${top + 44}L${e - m * 2} ${top + 72}`, limb), p(`M${x - m * 1} ${top + 12}L${x + m * 3} ${top + 28}`, { stroke: "#fff", "stroke-width": arm + 7, "stroke-linecap": "round" })); };
  const eye = x => sad ? g({}, svg("ellipse", { cx: x, cy: 133, rx: 6.5, ry: 4.5, fill: "#fff" }), svg("circle", { cx: x, cy: 134.500, r: 3, fill: LINE }), p(`M${x - 8} 130.500h16`, { stroke: SH, "stroke-width": 4 })) : g({ class: "blink" }, svg("ellipse", { cx: x, cy: 132, rx: 7, ry: 6.500, fill: "#fff" }), svg("circle", { cx: x, cy: 132, r: 4, fill: LINE }), svg("circle", { cx: x + 1.500, cy: 130.500, r: 1.300, fill: "#fff" }));
  const mouth = sad ? p("M108 160q12-7 24 0", { fill: "none", stroke: LINE, "stroke-width": 3, "stroke-linecap": "round" }) : k > .6 ? p("M103 154q17 4 34 0q-3 15-17 15t-17-15z", { fill: "#fff", stroke: LINE, "stroke-width": 2.500, "stroke-linejoin": "round" }) : p("M107 156q13 9 26 0", { fill: "none", stroke: LINE, "stroke-width": 3, "stroke-linecap": "round" });
  const brain = g({ transform: `translate(120 ${mix(91, 95, k)}) scale(${b.toFixed(3)})` }, g({ class: "brain" }, p("M-38-2c-9-10-5-24 6-27 0-12 14-19 24-13 5-7 15-7 19-1 10-5 23 1 24 12 11 3 14 18 5 28-10 8-68 9-78 1z", { fill: "#FF9DB5", stroke: "#D95F84", "stroke-width": 3 }), p("M0-41c-3 10 3 14 0 24s2 12 0 18M-30-27c8-3 14 2 12 9M-21-9c4-7 12-6 14 0M30-28c-8-2-13 3-11 10M9-10c6-6 13-4 15 2M-16-38c-2 6 2 9 7 9M15-39c3 5-1 9-6 9", { fill: "none", stroke: "#D95F84", "stroke-width": 2.600, "stroke-linecap": "round" })));
  const rays = k > .85 ? g({ class: "rays", stroke: "#FFC933", "stroke-width": 5, "stroke-linecap": "round" }, p("M46 66l-14-8M54 38L44 26M194 66l14-8M186 38l10-12")) : null;
  return svg("svg", { viewBox: "0 0 240 310", class: "buddy" + (sad ? " sad" : k > .9 ? " full" : ""), role: "img", "aria-label": tr`Tu cerebro hoy: ${Math.round(k * 100)}%` }, ...[
    svg("ellipse", { cx: 120, cy: 301, rx: sh + 14, ry: 7, fill: "rgba(10,16,40,.28)" }), rays, side(-1), side(1),
    p(`M${120 - neck} 172L${120 - neck - 1} 214h${neck * 2 + 2}L${120 + neck} 172z`, { fill: SH }),
    p(`M${120 - neck - 3} 203Q${120 - sh} ${top - 5} ${120 - sh - 3} ${top + 12}Q${120 - sh + 3} 258 ${120 - hip} 299h${hip * 2}Q${120 + sh - 3} 258 ${120 + sh + 3} ${top + 12}Q${120 + sh} ${top - 5} ${120 + neck + 3} 203L120 222z`, { fill: "#fff", stroke: "#D5DDF2", "stroke-width": 2 }),
    p(`M${120 - neck - 4} 201L120 221L107 235L${120 - neck - 9} 211zM${120 + neck + 4} 201L120 221L133 235L${120 + neck + 9} 211z`, { fill: "#EDF1FC", stroke: "#C6D0EA", "stroke-width": 2, "stroke-linejoin": "round" }),
    k > .5 ? p(`M${120 - sh * .55} 246q${sh * .28} 9 ${sh * .5} 0M${120 + sh * .05} 246q${sh * .25} 9 ${sh * .5} 0`, { fill: "none", stroke: "#CBD5EE", "stroke-width": 2.500, "stroke-linecap": "round" }) : null,
    svg("ellipse", { cx: 76, cy: 138, rx: 8, ry: 12, fill: SH }), svg("ellipse", { cx: 164, cy: 138, rx: 8, ry: 12, fill: SH }), brain,
    p("M77 122C75 86 94 80 120 80s45 6 43 42c0 20-1 36-9 49-8 12-20 18-34 18s-26-6-34-18c-8-13-9-29-9-49z", { fill: SKIN }),
    p("M75 128C68 94 84 74 98 75l3-9 8 6 5-11 7 9 9-9 2 10 11-6-1 10c22 2 32 24 27 53-5-4-6-13-7-23-14-8-61-9-75 0-1 10-2 19-8 23z", { fill: HAIR }),
    p(sad ? "M91 121q10-7 21-1M128 120q11-6 21 1" : "M90 120q11-8 22-3M128 117q11-5 22 3", { fill: "none", stroke: HAIR, "stroke-width": 5, "stroke-linecap": "round" }), eye(102), eye(138),
    p("M117 136q-6 12 3 13q7 0 5-5", { fill: "none", stroke: SH, "stroke-width": 3, "stroke-linecap": "round" }), mouth, p("M107 175q13-5 26 0q1 14-13 16t-13-16z", { fill: HAIR })].filter(Boolean));
}
export function mood(day) { const n = idle(); return day >= 1 ? tr("¡Cerebro a tope! Hasta mañana.") : day > .5 ? tr("Más de la mitad. Ya se nota la fuerza.") : day > .02 ? tr("Tu cerebro está creciendo.") : n > 1 ? tr`${n} días sin estudiar: se está desinflando. Con 10 minutos revive.` : n ? tr("Ayer no estudiaste. Hoy lo recuperas.") : tr("Tu cerebro se está despertando."); }
// A tap plays the whole change, from empty to full, and returns to today's size.
export function buddyCard(day) {
  const k = size(day), sad = day <= .02 && idle() > 0, box = el("button", { type: "button", class: "buddybox", "aria-label": tr("Ver cómo crece"), onclick: () => { if (box.busy) return; box.busy = true; const t0 = performance.now(), quick = matchMedia("(prefers-reduced-motion:reduce)").matches; const step = t => { const x = (t - t0) / 2600; if (x >= 1 || quick || !box.isConnected) { box.busy = false; return box.replaceChildren(buddy(k, sad)); } const v = x < .75 ? x / .75 : mix(1, k, (x - .75) / .25); box.replaceChildren(buddy(v, v < .1)); requestAnimationFrame(step); }; requestAnimationFrame(step); } }, buddy(k, sad));
  return box;
}
