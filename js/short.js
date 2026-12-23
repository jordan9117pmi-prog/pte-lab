// The eight short tasks. They count little, so each has one compact screen: answer, never leave it empty, and go on.
import { el, shuffle } from "./util.js";
import { play, stop } from "./speech.js";
import { norm, pct, parseBank, scoreChoice, heardAnswer } from "./score.js";
import { voiceBox } from "./voice.js";
import { tr } from "./i18n.js";

const again = (kit, seg) => kit.btn(tr("▶ Oír otra vez"), () => play(seg));
// Plays the audio once in exam mode; with a button in practice.
function sound(slot, seg, { exam }, kit, ok, after) {
  const hear = async () => { slot.replaceChildren(el("span", null, tr("Escuchando…"))); try { await play(seg); } catch (e) { slot.replaceChildren(tr("No hay audio disponible.")); return; } if (!ok()) return; if (exam) after && after(); else slot.replaceChildren(kit.btn(tr("▶ Oír otra vez"), hear)); };
  if (!exam) return slot.append(kit.btn(tr("▶ Escuchar"), hear, "primary"));
  const c = kit.clock(5, () => { if (ok()) hear(); }); slot.append(tr("El audio empieza en "), c.node);
}

// Multiple choice, with a text or an audio. In the data the right options come first: item.n of them.
export function choice(type, stage, it, o, end, kit) {
  const many = type === "mm" || type === "lm", seg = it.t ? { v: it.v, t: it.t } : null, opts = shuffle(it.o.map((t, i) => ({ t, ok: i < it.n }))), on = new Set(), ok = kit.alive(); let sent = false, c = null;
  const go = () => {
    if (sent) return; sent = true; c && c.off(); stop();
    const got = [...on], r = scoreChoice(it.n, got.map(x => x.ok));
    end({ pct: pct(r.pts, it.n), secs: c ? c.used() : 0, ans: got.map(x => x.t).join("|"), review: () => [
      kit.chips([[tr("aciertos"), r.hit + "/" + it.n, r.hit === it.n ? "good" : ""], many && [tr("marcadas por error"), r.bad, r.bad ? "bad" : ""], many && [tr("puntos"), r.pts]]),
      el("ul", { class: "answers en" }, opts.map(x => el("li", { class: x.ok ? "good" : on.has(x) ? "bad" : "muted" }, (x.ok ? "✓ " : on.has(x) ? "✗ " : "") + x.t))),
      seg ? el("details", { class: "box" }, el("summary", null, tr("Ver el texto del audio")), el("p", { class: "en" }, it.t + (type === "sm" ? " " + it.o[0] + "." : "")), again(kit, seg)) : el("details", { class: "box" }, el("summary", null, tr("Ver el texto")), el("p", { class: "en" }, it.text))] });
  };
  if (!seg) c = kit.clock(90, go, { up: !o.exam, until: o.exam ? o.until : 0 });
  kit.top(stage, type, c, it.title); const slot = el("div", { class: "row" });
  if (seg) stage.append(slot); else stage.append(el("p", { class: "passage en" }, it.text));
  stage.append(it.q ? el("p", { class: "en big2" }, it.q) : "", many ? el("p", { class: "small muted" }, tr("Cada opción mal marcada resta 1. Marca solo las que tengas claras.")) : "",
    el("div", { class: "opts" }, opts.map(x => kit.btn(x.t, e => { if (many) on.has(x) ? on.delete(x) : on.add(x); else { on.clear(); on.add(x); } e.currentTarget.parentNode.querySelectorAll("button").forEach((b, i) => { b.classList.toggle("on", on.has(opts[i])); b.setAttribute("aria-pressed", on.has(opts[i])); }); }, "opt en"))),
    el("div", { class: "row end" }, kit.btn(tr("Enviar"), go, "primary")));
  if (seg) sound(slot, seg, o, kit, () => ok() && !sent, () => { c = kit.clock(25, go); slot.replaceChildren(c.node); });
}

// Fill in the Blanks (Type In): type the missing words while the audio plays.
export function typed(stage, it, o, end, kit) {
  const parts = parseBank(it.text), right = parts.filter(p => p.a).map(p => p.a), seg = { v: it.v, t: parts.map(p => p.a || p).join("") }, ok = kit.alive(), inps = []; let sent = false, c = null;
  const go = () => {
    if (sent) return; sent = true; c && c.off(); stop(); const got = inps.map(i => i.value.trim()), good = right.map((w, i) => norm(got[i]).join(" ") === norm(w).join(" ")); let g = 0;
    end({ pct: pct(good.filter(Boolean).length, right.length), ans: got.join(""), review: () => { g = 0; return [el("div", { class: "passage en" }, parts.map(p => { if (!p.a) return p; const i = g++; return el("span", { class: "gapr " + (good[i] ? "good" : "bad") }, good[i] ? p.a : [el("s", null, got[i] || tr("vacío")), " ", el("u", null, p.a)]); })), again(kit, seg)]; } });
  };
  kit.top(stage, "lf", null, it.title); const slot = el("div", { class: "row" });
  stage.append(slot, el("div", { class: "passage en" }, parts.map(p => { if (!p.a) return p; const i = el("input", { class: "gap typed", type: "text", spellcheck: "false", autocomplete: "off", autocapitalize: "off", autocorrect: "off", "aria-label": tr`Hueco ${inps.length + 1}`, onkeydown: e => { if (e.key === "Enter") { e.preventDefault(); (inps[inps.indexOf(e.currentTarget) + 1] || e.currentTarget).focus(); } } }); inps.push(i); return i; })), el("div", { class: "row end" }, kit.btn(tr("Enviar"), go, "primary")));
  sound(slot, seg, o, kit, () => ok() && !sent, () => { c = kit.clock(20, go); slot.replaceChildren(c.node); });
}

// Answer Short Question: one or a few words, out loud.
export function shortAnswer(stage, it, o, end, kit) {
  const ok = kit.alive(), body = el("div"), seg = { v: it.v, t: it.t }; kit.top(stage, "as"); stage.append(body);
  const shown = extra => [el("div", { class: "box" }, extra, el("p", { class: "en" }, it.t), el("p", { class: "en big2" }, el("b", null, it.a[0])), again(kit, seg))];
  const hear = async () => {
    body.replaceChildren(el("p", { class: "big" }, tr("Escuchando…"))); try { await play(seg); } catch (e) { body.replaceChildren(tr("No hay audio disponible.")); return; }
    if (ok()) kit.recorder(body, 10, ok, r => { const good = heardAnswer(r.text, it.a), head = r.url ? el("audio", { controls: true, src: r.url }) : null;
      if (r.cloud) return end({ pct: good ? 100 : 0, ans: r.text, secs: Math.round(r.secs), onset: r.onset, review: () => shown([head, voiceBox(r), el("p", { class: good ? "goodt" : "badt" }, good ? tr("Correcto. ") : "", tr`Oímos: ${r.text || "—"}`)]) });
      end({ pct: null, ans: "", secs: Math.round(r.secs), onset: r.onset, review: sv => { const row = el("div", { class: "row" }, [[tr("Sí, la dije"), 100], [tr("No la dije"), 0]].map(([l, p]) => kit.btn(l, () => { sv(p, { src: "self" }); row.replaceChildren(tr("Guardado")); }))); return [...shown([head, voiceBox(r), r.problem ? el("p", { class: "badt" }, r.problem) : null]), row]; } });
    }, x => x?.empty ? end({ ...kit.nothing(x), review: () => [kit.nothing(x).review(), shown(null)] }) : end({ pct: null, skip: true, review: () => shown(null) }), "", "", { exam: o.exam, tone: false });
  };
  if (o.exam) hear(); else body.append(kit.btn(tr("▶ Escuchar"), hear, "primary"));
}
