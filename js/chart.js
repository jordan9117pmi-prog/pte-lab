// Draws the Describe Image charts from data, so every image is original and readable on a phone.
import { svg, el } from "./util.js";
const CO = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)", "var(--c6)"];
const t = (x, y, s, a = {}) => svg("text", { x, y, class: "ct", ...a }, s);
export function chart(c, title) {
  if (c.type === "table") return el("div", { class: "tw" }, el("table", { class: "tbl" }, el("caption", null, title), el("thead", null, el("tr", null, c.head.map(h => el("th", null, h)))), el("tbody", null, c.rows.map(r => el("tr", null, r.map(x => el("td", null, x)))))));
  if (c.type === "process") return el("figure", { class: "proc" }, el("figcaption", null, title), el("ol", null, c.labels.map(l => el("li", null, l))));
  const W = 600, H = 340, s = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": title });
  s.append(t(W / 2, 22, title, { "text-anchor": "middle", class: "ct th" }));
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
