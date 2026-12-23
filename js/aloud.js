// Read Aloud with flow training: decide in the preparation time which words to skip, finish the endings, and never stop.
// Content markup: *hard word*, reduc{ed}, cost{s}. Each hard word has its guide in item.hard.
import { el } from "./util.js";
import { P, save } from "./store.js";
import { play } from "./speech.js";
import { norm, pct, parseAloud, flow } from "./score.js";
import { voiceBox } from "./voice.js";
import { tr } from "./i18n.js";

const MAX_SKIP = 2;
const words = (toks, cls) => toks.map((k, i) => [cls(k, i), " "]);
const shape = k => k.end ? [k.w.slice(0, k.at), el("u", { class: "endg" }, k.end), k.w.slice(k.at + k.end.length)] : k.w;

// mode: "skip" and "near" come with the word already marked (short drill); otherwise the learner chooses.
export function aloud(stage, it, { exam, mini, mode }, end, { top, clock, alive, btn, chips, recorder, nothing }) {
  const toks = parseAloud(it.t), text = toks.map(k => k.w).join(" "), ok = alive(), skip = new Set(), body = el("div"), fixed = mode === "skip" || mode === "near";
  if (fixed) toks.forEach((k, i) => { if (k.hard) skip.add(i); });
  if (!mini) top(stage, "ra", null, exam ? "" : it.title);
  const note = el("p", { class: "small" }), draw = () => { note.textContent = exam ? "" : mode === "near" ? tr("Di la palabra amarilla como te salga, en un solo intento, y sigue.") : mode === "skip" ? tr("Hoy sáltate la palabra amarilla. No pares: pasa directo a la siguiente.") : skip.size ? tr`Vas a saltar ${skip.size}. Máximo ${MAX_SKIP} por texto.` : tr("Toca hasta 2 palabras que te frenarían. Las demás, dilas todas."); };
  const pass = el("div", { class: "passage en ra" }, words(toks, (k, i) => exam || fixed ? el("span", { class: skip.has(i) ? "tok skip" : "" }, exam ? k.w : shape(k)) : el("button", { type: "button", class: "tok", "aria-pressed": "false", onclick: e => { if (skip.has(i)) skip.delete(i); else if (skip.size < MAX_SKIP) skip.add(i); e.currentTarget.classList.toggle("skip", skip.has(i)); e.currentTarget.setAttribute("aria-pressed", skip.has(i)); draw(); } }, shape(k))));
  draw(); stage.append(body, pass, note);
  if (!exam && !mini) stage.append(el("p", { class: "muted small" }, tr("Subrayado: terminaciones que se tienen que oír.")));
  const rec = () => { pass.querySelectorAll("button").forEach(b => { b.disabled = true; }); recorder(body, mini ? 12 : 40, ok, r => end({ pct: null, ans: r.text, secs: Math.round(r.secs), onset: r.onset, review: rev(r) }), x => end(nothing(x)), text, "", { exam }); };
  const c = clock(mini ? 7 : 35, () => { if (ok()) rec(); });
  body.append(el("p", { class: "big" }, tr("Prepárate: "), c.node)); if (!exam) body.append(el("div", { class: "row" }, btn(tr("Empezar ya"), () => { c.off(); rec(); }, "primary")));

  const rev = r => sv => {
    const out = [], head = [r.url ? el("audio", { controls: true, src: r.url }) : null, r.problem ? el("p", { class: "badt" }, r.problem) : null];
    if (!r.cloud) {
      const box = [tr("Leí sin parar de principio a fin"), tr("No volví atrás ni me corregí"), tr("Se oyen las terminaciones subrayadas"), tr("Salté 2 palabras o menos")].map(q => { const i = el("input", { type: "checkbox" }); return [i, el("label", { class: "chk" }, i, el("span", null, q))]; }), b = btn(tr("Guardar mi revisión"), () => { b.disabled = true; sv(pct(box.filter(x => x[0].checked).length, 4), { src: "self" }); }, "primary");
      out.push(el("div", { class: "box" }, head, el("h3", null, tr("Escúchate y revisa")), box.map(x => x[1]), b)); if (!mini) out.splice(0, 0, voiceBox(r));
    } else {
      const f = flow(toks, r.line, r.extra), content = Math.max(0, pct(toks.length - f.errors, toks.length)), total = Math.min(f.stalls.length ? 85 : 100, Math.round((content + r.flu + r.acc) / 3)), many = f.omitted.length > MAX_SKIP;
      P.voice.push({ at: Date.now(), id: it.id, type: "ra", on: r.onset, acc: r.acc, flu: r.flu, wpm: r.wpm, pauses: r.pauses, low: r.words.filter(w => w.acc < 65 && w.w.length > 2).slice(0, 8).map(w => [w.w.toLowerCase(), w.acc]) }); P.voice = P.voice.slice(-200);
      if (mini) sv(f.stalls.length ? 40 : f.errors <= 1 ? 100 : 70); else sv(total, { src: "voice" }); save();
      const tips = [];
      for (const i of skip) { const st = f.stalls.find(s => s.i === i || s.i === i + 1), said = r.line[i]?.acc != null, w = toks[i].w.replace(/[.,;:]/g, "");
        tips.push(said ? ["good", mode === "near" ? tr`Dijiste «${w}» en un intento. Eso es lo que buscamos.` : tr`Al final sí dijiste «${w}». Mejor todavía.`] : st ? ["bad", tr`Paraste ${st.gap.toFixed(1)} s en «${w}». Si la saltas, pasa directo a la que sigue.`] : ["good", tr`Pasaste por «${w}» sin parar: como mucho 1 error de contenido, y la fluidez siguió.`]); }
      f.stalls.filter(s => !skip.has(s.i) && !skip.has(s.i - 1)).slice(0, 3).forEach(s => tips.push(["bad", tr`Te frenaste ${s.gap.toFixed(1)} s antes de «${toks[s.i].w.replace(/[.,;:]/g, "")}». Practícala, o tenla en la mira para la próxima.`]));
      if (f.extra) tips.push(["bad", tr`Dijiste ${f.extra} palabras de más. Repetir o corregirte suma errores y corta el flow.`]);
      if (many) tips.push(["bad", tr`Faltaron ${f.omitted.length} palabras. Cada una es un error: salta solo las que de verdad te frenan.`]);
      if (!tips.length) tips.push(["good", tr("Lectura de corrido, sin frenos.")]);
      out.push(el("div", { class: "box" }, head, chips([[tr("palabras bien"), toks.length - f.errors + "/" + toks.length, many ? "bad" : "good"], [tr("fluidez*"), r.flu], [tr("pronunciación*"), r.acc], [tr("frenos"), f.stalls.length, f.stalls.length ? "bad" : "good"]]),
        el("ul", { class: "tips" }, tips.map(([c, t]) => el("li", { class: c }, t))),
        el("p", { class: "passage en ra" }, words(toks, (k, i) => { const a = r.line[i]?.acc; return el("button", { type: "button", class: "tok " + (a == null ? "gone" : a >= 80 ? "good" : a >= 60 ? "mid" : "bad"), onclick: () => play({ v: "au", t: k.w.replace(/[.,;:]/g, "") }) }, shape(k)); })),
        el("p", { class: "muted small" }, tr("Tachado: no se oyó. Toca una palabra para oírla. *Guía de Azure de 0 a 100. No es un puntaje PTE."))));
      if (!mini) out.push(voiceBox(r));
    }
    const hard = toks.filter(k => k.hard); if (hard.length) out.push(el("div", { class: "box" }, el("h3", null, tr("Las palabras difíciles, por partes")), hard.map(k => { const w = k.w.replace(/[.,;:]/g, ""); return el("div", { class: "row" }, btn("▶ " + w, () => play({ v: "au", t: w })), el("span", { class: "en" }, it.hard[norm(w)[0]] || "")); })));
    const ends = toks.filter(k => k.end); if (ends.length && !mini) out.push(el("div", { class: "box" }, el("h3", null, tr("Terminaciones")), el("p", { class: "small" }, tr("Azure califica la palabra entera, no la terminación sola. Escúchate y compara.")), el("div", { class: "row" }, ends.map(k => { const w = k.w.replace(/[.,;:]/g, ""); return btn(["▶ ", shape({ ...k, w })], () => play({ v: "au", t: w }, { rate: .75 })); })), el("p", { class: "small" }, el("a", { href: "#lab/ed" }, tr("Practicar -ed")), " · ", el("a", { href: "#lab/s" }, tr("Practicar -s")))));
    out.push(el("div", { class: "row" }, btn(tr("▶ Oír el modelo"), () => play({ v: "au", t: text })))); return out;
  };
}

// Six short sentences: skip the marked word, say it close enough, then choose alone.
export function flowDrill(stage, items, run, done) {
  const list = items.slice(0, 6), modes = ["skip", "skip", "near", "near", "", ""]; let i = 0;
  const names = { skip: tr("Sáltala y sigue"), near: tr("Dila parecido y sigue"), "": tr("Ahora decides tú") };
  const next = () => { if (i >= list.length) return done(); const m = modes[i], box = el("div", { class: "stage" }), after = el("div", { "aria-live": "polite" }); stage.replaceChildren(el("p", { class: "muted sethead" }, i + 1 + " / " + list.length), el("h2", null, names[m]), box, after); run(list[i++], box, m, r => { box.hidden = true; after.replaceChildren(...[r.review(run.score)].flat(4).filter(Boolean), el("div", { class: "row end" }, run.btn(tr("Repetir"), () => { i--; next(); }), run.btn(i < list.length ? tr("Siguiente →") : tr("Terminar"), next, "primary"))); }); };
  next();
}
