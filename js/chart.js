// Draws the Describe Image charts from data, so every image is original and readable on a phone.
import { svg, el } from "./util.js";
const CO = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)", "var(--c6)"];
const t = (x, y, s, a = {}) => svg("text", { x, y, class: "ct", ...a }, s);
export function chart(c, title) {
  if (c.type === "table") return el("div", { class: "tw" }, el("table", { class: "tbl" }, el("caption", null, title), el("thead", null, el("tr", null, c.head.map(h => el("th", null, h)))), el("tbody", null, c.rows.map(r => el("tr", null, r.map(x => el("td", null, x)))))));
  if (c.type === "process") return el("figure", { class: "proc" }, el("figcaption", null, title), el("ol", null, c.labels.map(l => el("li", null, l))));
  if (c.type === "combo") return el("figure", { class: "combo" }, el("figcaption", null, title), c.parts.map(p => chart(p, p.title)));
  const W = 600, H = 340, s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": title });
  s.append(t(W / 2, 22, title, { "text-anchor": "middle", class: "ct th" }));
  if (c.type === "map") { // areas: [x, y, width, height, label, colour]
    s.append(svg("rect", { x: 20, y: 40, width: 560, height: 285, rx: 8, fill: "var(--bg)", stroke: "var(--line)", "stroke-width": 2 }));
    c.areas.forEach(([x, y, w, h, l, k]) => { s.append(svg("rect", { x, y, width: w, height: h, rx: 6, fill: CO[k] })); l.split("|").forEach((q, i, a) => s.append(t(x + w / 2, y + h / 2 + 5 + (i - (a.length - 1) / 2) * 18, q, { "text-anchor": "middle", class: "ct inv" }))); });
    s.append(t(556, 66, "N ↑", { "text-anchor": "middle", class: "ct th" })); return el("figure", { class: "chart" }, s);
  }
  if (c.type === "cycle") {
    const n = c.labels.length, at = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [300 + 195 * Math.cos(a), 186 + 112 * Math.sin(a)]; };
    s.append(svg("ellipse", { cx: 300, cy: 186, rx: 195, ry: 112, fill: "none", stroke: "var(--mut)", "stroke-width": 3, "stroke-dasharray": "7 6" }));
    c.labels.forEach((l, i) => { const [x, y] = at(i), [ax, ay] = at(i + .5), d = (i + .5) * 360 / n; s.append(svg("path", { d: "M-8 -8L8 0L-8 8Z", fill: "var(--ink)", transform: `translate(${ax} ${ay}) rotate(${d})` }), svg("rect", { x: x - 82, y: y - 22, width: 164, height: 44, rx: 12, fill: CO[i % 6] }), t(x, y + 5, i + 1 + ". " + l, { "text-anchor": "middle", class: "ct inv" })); });
    return el("figure", { class: "chart" }, s);
  }
  if (c.type === "layers") { // a cut-away drawing: [label, thickness]
    const tot = c.layers.reduce((a, b) => a + b[1], 0); let y = 44; c.layers.forEach(([l, d], i) => { const h = d / tot * 275; s.append(svg("rect", { x: 40, y, width: 250, height: h - 3, fill: CO[i], rx: 4 }), svg("line", { x1: 292, x2: 340, y1: y + h / 2, y2: y + h / 2, stroke: "var(--mut)", "stroke-width": 2 }), t(348, y + h / 2 + 5, l)); y += h; });
    return el("figure", { class: "chart" }, s);
  }
  if (c.type === "pie") {
    let a = -Math.PI / 2; const d = c.series[0].d, tot = d.reduce((x, y) => x + y, 0), cx = 175, cy = 185, r = 130;
    d.forEach((v, i) => { const b = a + v / tot * 2 * Math.PI, m = (a + b) / 2, p = (q, k = r) => (cx + k * Math.cos(q)) + " " + (cy + k * Math.sin(q));
      s.append(svg("path", { d: `M${cx} ${cy}L${p(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}Z`, fill: CO[i], stroke: "var(--card)", "stroke-width": 2 }));
      if (v / tot > .06) { const [x, y] = p(m, r * .68).split(" "); s.append(t(x, +y + 5, v + "%", { "text-anchor": "middle", class: "ct inv" })); }
      s.append(svg("rect", { x: 345, y: 80 + i * 36, width: 16, height: 16, rx: 3, fill: CO[i] }), t(370, 93 + i * 36, c.labels[i] + (v / tot > .06 ? "" : " (" + v + "%)"))); a = b; });
    return el("figure", { class: "chart" }, s);
  }
  const L = 52, R = W - 14, T = 66, B = H - 38, all = c.series.flatMap(x => x.d), raw = Math.max(...all) * 1.08, p10 = 10 ** Math.floor(Math.log10(raw / 5)), step = [1, 2, 2.5, 5, 10].map(k => k * p10).find(k => k * 5 >= raw), rows = Math.ceil(raw / step), max = step * rows;
  const y = v => B - v / max * (B - T), n = c.labels.length, cw = (R - L) / n;
  for (let i = 0; i <= rows; i++) s.append(svg("line", { x1: L, x2: R, y1: y(step * i), y2: y(step * i), class: "grid" }), t(L - 8, y(step * i) + 5, +(step * i).toFixed(1), { "text-anchor": "end" }));
  c.labels.forEach((l, i) => s.append(t(L + cw * (i + .5), H - 14, l, { "text-anchor": "middle" })));
  c.series.forEach((q, k) => {
    if (c.type === "bar") { const bw = Math.min(54, cw * .76 / c.series.length); q.d.forEach((v, i) => { const x = L + cw * (i + .5) + (k - c.series.length / 2) * bw; s.append(svg("rect", { x: x + 1, y: y(v), width: bw - 2, height: B - y(v), fill: CO[k], rx: 2 }), t(x + bw / 2, y(v) - 5, v, { "text-anchor": "middle" })); }); }
    else { s.append(svg("polyline", { points: q.d.map((v, i) => (L + cw * (i + .5)) + "," + y(v)).join(" "), fill: "none", stroke: CO[k], "stroke-width": 3 })); q.d.forEach((v, i) => { const o = c.series[1 - k], up = !o || v >= o.d[i]; s.append(svg("circle", { cx: L + cw * (i + .5), cy: y(v), r: 4.5, fill: CO[k] }), t(L + cw * (i + .5), y(v) + (up ? -10 : 20), v, { "text-anchor": "middle" })); }); }
    if (c.series.length > 1) s.append(svg("rect", { x: L + k * 170, y: 36, width: 14, height: 14, rx: 3, fill: CO[k] }), t(L + 20 + k * 170, 48, q.n));
  });
  s.append(t(R, 48, c.unit, { "text-anchor": "end" }));
  return el("figure", { class: "chart" }, s);
}
