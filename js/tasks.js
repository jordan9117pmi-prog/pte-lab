// The task screens. Each runner shows one question and calls end({ pct, ans, review }).
// pct is null for open answers: those are scored in review(), by the coach or by a self check.
import { el, shuffle, mmss } from "./util.js";
import { S, P, save, missWord } from "./store.js";
import { play, stop, record, cancelRecording, beep, hasAzure } from "./speech.js";
import { hasCoach, reviewSummary, reviewSpoken } from "./coach.js";
import { wordCount, formSWT, scoreDictation, scoreHIW, parseDropdown, parseBank, parseHIW, pct } from "./score.js";
import { chart } from "./chart.js";

export const TYPES = {
  swt: { name: "Summarize Written Text", secs: 600, sk: "Reading 23% · Writing 28%", group: "read", how: "Lee el texto y resúmelo en una sola oración de 5 a 75 palabras." },
  di: { name: "Describe Image", secs: 40, prep: 25, sk: "Speaking 31%", group: "speak", how: "Mira la imagen 25 segundos y descríbela en 40." },
  fibd: { name: "Fill in the Blanks (Dropdown)", secs: 120, sk: "Reading 25%", group: "read", how: "Elige la palabra correcta para cada hueco." },
  fibw: { name: "Fill in the Blanks (Drag and Drop)", secs: 75, sk: "Reading 20%", group: "read", how: "Arrastra o toca una palabra para ponerla en el hueco. Sobran palabras." },
  wfd: { name: "Write from Dictation", secs: 45, sk: "Listening 13% · Writing 23%", group: "listen", how: "Escucha la oración y escríbela completa." },
  hiw: { name: "Highlight Incorrect Words", secs: 0, sk: "Listening 8% · Reading 13%", group: "listen", how: "Marca las palabras del texto que no coinciden con el audio. Cada error resta 1." },
  rl: { name: "Retell Lecture", secs: 40, prep: 10, sk: "Listening 13% · Speaking 13%", group: "speak", how: "Escucha, toma notas y cuenta la conferencia en 40 segundos." },
  sgd: { name: "Summarize Group Discussion", secs: 120, prep: 10, sk: "Listening 20% · Speaking 19%", group: "speak", how: "Escucha la discusión, toma notas y resúmela en máximo 2 minutos." }
};

/* everything that must stop when the learner leaves the screen */
let bag = [];
export function leave() { bag.forEach(f => f()); bag = []; cancelRecording(); stop(); }
const keep = f => { bag.push(f); return f; };
export function clock(secs, onEnd, { up = false, until = 0 } = {}) {
  const n = el("span", { class: "clock", role: "timer" }), t0 = Date.now(), end = until || t0 + secs * 1000; let dead = false;
  const tick = () => { if (dead) return; const left = (end - Date.now()) / 1000; n.textContent = up ? mmss((Date.now() - t0) / 1000) + (secs ? " / " + mmss(secs) : "") : mmss(left); n.classList.toggle("low", up ? secs && Date.now() > end : left < 15); if (!up && left <= 0) { off(); onEnd && onEnd(); } };
  const iv = setInterval(tick, 250), off = keep(() => { dead = true; clearInterval(iv); }); tick();
  return { node: n, off, used: () => Math.round((Date.now() - t0) / 1000) };
}
const btn = (label, fn, cls = "") => el("button", { type: "button", class: "btn " + cls, onclick: fn }, label);
const alive = () => { let ok = true; keep(() => { ok = false; }); return () => ok; };

function top(stage, type, c, title) { stage.append(el("div", { class: "qh" }, el("div", null, el("b", null, TYPES[type].name), title ? el("span", { class: "muted" }, " · " + title) : null), c ? c.node : null), el("p", { class: "muted small" }, TYPES[type].how)); }

/* ---- shared feedback pieces ---- */
function selfCheck(points, save) {
  const boxes = points.map(p => { const i = el("input", { type: "checkbox" }); return [i, el("label", { class: "chk" }, i, el("span", null, p))]; });
  const b = btn("Guardar mi revisión", () => { save(pct(boxes.filter(([i]) => i.checked).length, boxes.length), { src: "self" }); b.disabled = true; b.textContent = "Guardado"; boxes.forEach(([i]) => { i.disabled = true; }); }, "primary");
  return el("div", { class: "box" }, el("h3", null, "Revisa tú mismo"), el("p", { class: "muted small" }, "Marca solo las ideas que sí incluiste."), boxes.map(x => x[1]), b);
}
const model = t => el("details", { class: "box" }, el("summary", null, "Ver una respuesta posible"), el("p", { class: "en" }, t), el("p", { class: "muted small" }, "Úsala para comparar ideas, no para memorizar."));
function fixes(r) {
  return [r.missing.length ? el("div", null, el("b", null, "Te faltó: "), el("ul", null, r.missing.map(x => el("li", null, x)))) : null,
    r.fixes.map(f => el("div", { class: "fix" }, el("s", null, f.said), el("b", { class: "en" }, " " + f.better), el("div", { class: "muted small" }, f.why))),
    r.better ? el("div", null, el("b", null, "Tu idea, mejor escrita: "), el("span", { class: "en" }, r.better)) : null, r.tip ? el("p", null, r.tip) : null];
}
function coachBox(run, fallback, ok) {
  const box = el("div", { class: "box coach" }, el("p", { class: "muted" }, "Revisando tu respuesta…"));
  run().then(r => box.replaceChildren(...ok(r).flat(3).filter(Boolean))).catch(e => box.replaceChildren(el("p", null, "No pude revisar con el coach: " + e.message + "."), fallback()));
  return box;
}
const chips = list => el("div", { class: "chips" }, list.filter(Boolean).map(([a, b, c]) => el("span", { class: "chip " + (c || "") }, el("b", null, b), " ", a)));

/* ---- Summarize Written Text ---- */
function swt(stage, it, { exam }, end) {
  const go = () => { c.off(); end({ pct: null, ans: ta.value, secs: c.used(), review: rev(ta.value) }); };
  const c = clock(600, go, { up: !exam }), cnt = el("span", null, "0 palabras");
  const ta = el("textarea", { class: "txt", rows: 5, spellcheck: "false", autocorrect: "off", placeholder: "Write one sentence…", "aria-label": "Tu resumen", oninput: () => { const n = wordCount(ta.value); cnt.textContent = n + " palabras"; cnt.className = n > 75 ? "bad" : ""; } });
  top(stage, "swt", c, it.title);
  stage.append(el("div", { class: "passage en" }, it.text.split("\n\n").map(p => el("p", null, p))), ta, el("div", { class: "row between" }, cnt, btn("Enviar", go, "primary")));
  const rev = a => sv => {
    const f = formSWT(a), out = [el("div", { class: "box" }, el("p", { class: "en" }, a || "(sin respuesta)"), chips([["Forma", (f.ok ? 1 : 0) + "/1", f.ok ? "good" : "bad"], ["palabras", f.n]]), f.issues.map(x => el("p", { class: "small" }, x)))];
    if (!f.ok) { sv(0, { src: "rules" }); out.push(el("p", { class: "box badb" }, "Con la forma en 0, el examen da 0 a toda la respuesta. Corrige eso primero.")); if (hasCoach() && a.trim()) out.push(coachBox(() => reviewSummary(it, a), () => el("span"), r => [el("h3", null, "Ideas para corregirla"), fixes(r)])); }
    else out.push(hasCoach() ? coachBox(() => reviewSummary(it, a), () => selfCheck(it.points, sv), r => { const p = r.content ? r.content + 1 + r.grammar + r.vocab : 0; sv(pct(p, 9), { src: "ai" }); return [el("h3", null, "Guía del coach: " + p + " de 9"), chips([["Contenido", r.content + "/4"], ["Gramática", r.grammar + "/2"], ["Vocabulario", r.vocab + "/2"]]), fixes(r)]; }) : selfCheck(it.points, sv));
    out.push(model(it.model)); return out;
  };
}

/* ---- speaking tasks ---- */
async function speak(type, stage, it, { exam }, end) {
  const T = TYPES[type], ok = alive(), body = el("div"), notes = type === "di" ? null : el("textarea", { class: "txt notes", rows: 4, placeholder: "Notas: palabras clave, flechas…", "aria-label": "Notas" });
  top(stage, type, null, exam && type !== "di" ? "" : it.title);
  if (type === "di") stage.append(chart(it.chart, it.title), el("p", { class: "muted small" }, "Datos inventados para practicar."));
  stage.append(body); if (notes) stage.append(notes);
  const segs = type === "sgd" ? it.turns.map(u => ({ v: u.v, t: u.t })) : [{ v: it.v, t: it.t }];
  const listen = async () => {
    body.replaceChildren(el("p", { class: "big" }, "Escuchando…"), exam ? "" : btn("Pasar a responder", () => { stop(); })); notes.focus({ preventScroll: true });
    try { await play(segs); } catch (e) { body.replaceChildren(el("p", null, "No hay audio disponible: " + e.message)); return; }
    if (ok()) prep();
  };
  const prep = () => {
    const c = clock(T.prep, start); let gone = false;
    function start() { if (gone) return; gone = true; c.off(); if (ok()) rec(); }
    body.replaceChildren(el("p", { class: "big" }, "Prepárate: ", c.node), exam ? "" : el("div", { class: "row" }, btn("Empezar ya", start, "primary"), type === "di" ? null : btn("Oír de nuevo", () => { gone = true; c.off(); listen(); })));
  };
  const rec = async () => {
    const barI = el("i"), t = el("span", { class: "clock" }, "0:00"); let h;
    body.replaceChildren(el("p", { class: "big" }, "Preparando el micrófono…"));
    try { h = await record({ max: T.secs, onTick: s => { barI.style.width = Math.min(100, s / T.secs * 100) + "%"; t.textContent = mmss(s) + " / " + mmss(T.secs); } }); }
    catch (e) { body.replaceChildren(el("div", { class: "box badb" }, el("p", null, "No pude usar el micrófono. Revisa el permiso del navegador y prueba otra vez."), btn("Intentar de nuevo", rec, "primary"), btn("Saltar esta pregunta", () => end({ pct: null, skip: true, review: () => [el("p", null, "Sin grabación.")] })))); return; }
    if (!ok()) return h.stop();
    beep(); let sent = false;
    body.replaceChildren(el("div", { class: "recbox" }, el("p", { class: "big" }, el("span", { class: "dot" }), "Habla ahora ", t), el("div", { class: "bar" }, barI), btn("Terminé", e => { e.currentTarget.disabled = true; e.currentTarget.textContent = "Analizando…"; h.stop(); }, "primary")));
    h.done.then(r => { if (sent) return; sent = true; if (!r || !ok()) return; body.replaceChildren(); end({ pct: null, ans: r.text, secs: Math.round(r.secs), review: rev(r) }); });
  };
  const rev = r => sv => {
    const min = type === "sgd" ? 60 : 25, out = [];
    if (r.cloud) { P.voice.push({ at: Date.now(), id: it.id, type, acc: r.acc, flu: r.flu, wpm: r.wpm, pauses: r.pauses }); P.voice = P.voice.slice(-200); save(); }
    const low = [...new Set(r.words.filter(w => w.acc < 65 && w.w.length > 2).map(w => w.w))].slice(0, 8);
    out.push(el("div", { class: "box" }, r.url ? el("audio", { controls: true, src: r.url }) : null, r.problem ? el("p", { class: "badt" }, r.problem) : null,
      chips([["segundos", Math.round(r.secs), r.secs < min ? "bad" : "good"], r.cloud && ["pronunciación*", r.acc], r.cloud && ["fluidez*", r.flu], r.cloud && ["palabras por minuto", r.wpm], r.cloud && ["pausas largas", r.pauses, r.pauses > 2 ? "bad" : ""]]),
      r.secs < min ? el("p", { class: "small" }, "Hablaste poco. Intenta usar casi todo el tiempo.") : null,
      r.cloud ? [el("p", { class: "en" }, r.text), el("p", { class: "muted small" }, "*Guía de Azure de 0 a 100. No es un puntaje PTE.")] : el("p", { class: "muted small" }, hasAzure() ? "No se detectó voz para analizar." : "Con la clave de Azure en Ajustes verás también transcripción y pronunciación."),
      low.length ? el("div", null, el("b", null, "Practica estas palabras: "), el("div", { class: "row" }, low.map(w => btn("▶ " + w, () => play({ v: "au", t: w }))))) : null));
    const self = () => selfCheck(it.points, sv);
    out.push(hasCoach() && r.text ? coachBox(() => reviewSpoken(type, { ...it, source: it.chart ? it.title + ". " + JSON.stringify(it.chart) : "" }, r.text), self, x => { sv(pct(x.content, 6), { src: "ai" }); return [el("h3", null, "Contenido, guía del coach: " + x.content + " de 6"), fixes(x)]; }) : self());
    out.push(model(it.model));
    if (type !== "di") out.push(el("details", { class: "box" }, el("summary", null, "Ver el texto del audio"), el("div", { class: "en" }, it.turns ? it.turns.map(u => el("p", null, el("b", null, u.name + ": "), u.t)) : el("p", null, it.t)), btn("▶ Oír otra vez", () => play(segs))));
    return out;
  };
  if (type === "di") prep(); else if (exam) listen(); else body.replaceChildren(btn("▶ Escuchar", listen, "primary"));
}

/* ---- Fill in the Blanks ---- */
function gapsReview(it, parts, got, right) {
  let g = 0;
  return () => { g = 0; return [el("div", { class: "passage en" }, parts.map(p => { if (typeof p === "string") return p; const i = g++, ok = got[i] === right[i]; return el("span", { class: "gapr " + (ok ? "good" : "bad") }, ok ? right[i] : [el("s", null, got[i] || "vacío"), " ", el("u", null, right[i])]); })), it.why?.length ? el("ul", { class: "box why" }, it.why.map((w, i) => el("li", { class: got[i] === right[i] ? "muted" : "" }, el("b", { class: "en" }, right[i] || ""), " — " + w))) : null, it.gen ? el("p", { class: "muted small" }, "Pregunta creada por IA: puede tener errores.") : null]; };
}
function fibd(stage, it, { exam, until }, end) {
  const parts = parseDropdown(it.text), right = parts.filter(p => p.opts).map(p => p.opts[0]), sel = [];
  const go = () => { c.off(); const got = sel.map(s => s.value); end({ pct: pct(got.filter((g, i) => g === right[i]).length, right.length), secs: c.used(), ans: got.join("|"), review: gapsReview(it, parts, got, right) }); };
  const c = clock(120, go, { up: !exam, until: exam ? until : 0 }); top(stage, "fibd", c, it.title);
  stage.append(el("div", { class: "passage en" }, parts.map(p => { if (typeof p === "string") return p; const s = el("select", { class: "gap", "aria-label": "Hueco " + (sel.length + 1) }, el("option", { value: "" }, "—"), shuffle(p.opts).map(o => el("option", { value: o }, o))); sel.push(s); return s; })), el("div", { class: "row end" }, btn("Enviar", go, "primary")));
}
function fibw(stage, it, { exam, until }, end) {
  const parts = parseBank(it.text), right = parts.filter(p => p.a).map(p => p.a), got = right.map(() => ""), bank = shuffle([...right, ...it.extra]); let pick = "";
  const go = () => { c.off(); end({ pct: pct(got.filter((g, i) => g === right[i]).length, right.length), secs: c.used(), ans: got.join("|"), review: gapsReview(it, parts, got, right) }); };
  const c = clock(75, go, { up: !exam, until: exam ? until : 0 }); top(stage, "fibw", c, it.title);
  const put = (i, w) => { const from = got.indexOf(w); if (from >= 0) got[from] = ""; got[i] = w; pick = ""; draw(); };
  const gaps = right.map((_, i) => el("button", { type: "button", class: "drop", ondragover: e => e.preventDefault(), ondrop: e => { e.preventDefault(); const w = e.dataTransfer.getData("text/plain"); if (bank.includes(w)) put(i, w); }, onclick: () => { if (pick) put(i, pick); else { got[i] = ""; draw(); } } }));
  const tray = el("div", { class: "bank en" }); let g = 0;
  function draw() {
    gaps.forEach((n, i) => { n.textContent = got[i] || "\u00a0"; n.classList.toggle("full", !!got[i]); n.setAttribute("aria-label", "Hueco " + (i + 1) + ": " + (got[i] || "vacío")); });
    tray.replaceChildren(...bank.filter(w => !got.includes(w)).map(w => el("button", { type: "button", class: "tile" + (w === pick ? " on" : ""), draggable: "true", ondragstart: e => e.dataTransfer.setData("text/plain", w), onclick: () => { pick = pick === w ? "" : w; draw(); } }, w)));
  }
  stage.append(el("div", { class: "passage en" }, parts.map(p => typeof p === "string" ? p : gaps[g++])), tray, el("div", { class: "row between" }, el("span", { class: "muted small" }, "Toca la palabra y luego el hueco."), btn("Enviar", go, "primary"))); draw();
}

/* ---- Write from Dictation ---- */
function wfd(stage, it, { exam }, end) {
  const ok = alive(), seg = { v: it.v, t: it.t }; let sent = false, c = null;
  const inp = el("textarea", { class: "txt", rows: 2, spellcheck: "false", autocorrect: "off", autocapitalize: "sentences", autocomplete: "off", placeholder: "Type the sentence…", "aria-label": "Escribe la oración", onkeydown: e => { if (e.key === "Enter") { e.preventDefault(); go(); } } });
  const go = () => {
    if (sent) return; sent = true; c && c.off(); stop(); const r = scoreDictation(it.t, inp.value);
    r.words.filter(w => !w.ok && w.w.length > 2).forEach(w => missWord(w.w, it.t));
    end({ pct: pct(r.pts, r.max), ans: inp.value, review: () => [el("div", { class: "box" }, el("p", { class: "en diff" }, r.words.map(w => el("span", { class: w.ok ? "good" : "bad" }, w.w + " "))), el("p", { class: "muted small" }, "Escribiste: " + (inp.value || "(nada)")), chips([["palabras correctas", r.pts + "/" + r.max]]), btn("▶ Oír otra vez", () => play(seg)))] });
  };
  top(stage, "wfd"); const slot = el("div", { class: "row" });
  const hear = async () => { slot.replaceChildren(el("span", null, "Escuchando…")); inp.focus({ preventScroll: true }); try { await play(seg); } catch (e) { slot.replaceChildren("No hay audio disponible."); return; } if (!ok() || sent) return; if (exam) { c = clock(45, go); slot.replaceChildren(c.node); } else slot.replaceChildren(btn("▶ Oír otra vez", hear)); };
  stage.append(slot, inp, el("div", { class: "row end" }, btn("Enviar", go, "primary")));
  if (exam) hear(); else slot.append(btn("▶ Escuchar", hear, "primary"));
}

/* ---- Highlight Incorrect Words ---- */
function hiw(stage, it, { exam }, end) {
  const h = parseHIW(it.text), on = new Set(), ok = alive(), seg = { v: it.v, t: h.spoken }; let sent = false;
  const go = () => {
    if (sent) return; sent = true; stop(); const r = scoreHIW(h.wrong, on);
    end({ pct: pct(r.pts, r.max), review: () => [chips([["aciertos", r.hit + "/" + r.max, "good"], ["marcadas por error", r.bad, r.bad ? "bad" : ""], ["puntos", r.pts]]), el("div", { class: "passage en" }, h.toks.map((w, i) => h.pairs[i] ? el("span", { class: "gapr " + (on.has(i) ? "good" : "bad") }, el("s", null, h.pairs[i][0]), " ", el("u", null, h.pairs[i][1]), " ") : el("span", { class: on.has(i) ? "falsep" : "" }, w + " "))), btn("▶ Oír otra vez", () => play(seg))] });
  };
  top(stage, "hiw", null, it.title); const slot = el("div", { class: "row" });
  const hear = async () => { slot.replaceChildren(el("span", null, "Escuchando…")); try { await play(seg); } catch (e) { slot.replaceChildren("No hay audio disponible."); return; } if (!ok() || sent) return; if (exam) { const c = clock(10, go); slot.replaceChildren(c.node); } else slot.replaceChildren(btn("▶ Oír otra vez", hear)); };
  stage.append(slot, el("div", { class: "passage en hw" }, h.toks.map((w, i) => [el("button", { type: "button", class: "tok", "aria-pressed": "false", onclick: e => { on.has(i) ? on.delete(i) : on.add(i); e.currentTarget.classList.toggle("on", on.has(i)); e.currentTarget.setAttribute("aria-pressed", on.has(i)); } }, w), " "])), el("div", { class: "row end" }, btn("Enviar", go, "primary")));
  if (exam) { const c = clock(10, () => { slot.replaceChildren(); hear(); }); slot.append("El audio empieza en ", c.node); } else slot.append(btn("▶ Escuchar", hear, "primary"));
}

const RUN = { swt, fibd, fibw, wfd, hiw, di: (...a) => speak("di", ...a), rl: (...a) => speak("rl", ...a), sgd: (...a) => speak("sgd", ...a) };
export function runTask(type, item, stage, opts, end) { leave(); stage.replaceChildren(); let done = false; RUN[type](stage, item, opts, r => { if (done) return; done = true; leave(); end(r); }); }

/* ---- pronunciation drills ---- */
export function drill(stage, d, done) {
  leave(); const lines = d.lines.map(t => {
    const out = el("div"), b = btn("● Grabar", async () => {
      if (b.h) { b.h.stop(); return; }
      b.disabled = true; out.replaceChildren();
      try { b.h = await record({ max: 12, ref: t, onTick: () => {} }); } catch (e) { out.replaceChildren(el("p", { class: "badt" }, "No pude usar el micrófono.")); b.disabled = false; return; }
      b.disabled = false; b.textContent = "■ Terminar"; const r = await b.h.done; b.h = null; b.textContent = "● Grabar"; if (!r) return;
      if (r.cloud) { P.voice.push({ at: Date.now(), id: d.id, type: "drill", acc: r.acc, flu: r.flu, wpm: r.wpm, pauses: r.pauses }); save(); }
      out.replaceChildren(...[r.url ? el("audio", { controls: true, src: r.url }) : null, r.problem ? el("p", { class: "badt" }, r.problem) : null, r.cloud ? el("p", { class: "en diff" }, r.line.map(w => el("span", { class: w.acc == null ? "bad" : w.acc >= 80 ? "good" : w.acc >= 60 ? "mid" : "bad", title: w.acc == null ? "no se oyó" : w.acc }, w.w + " "))) : null, r.cloud ? el("p", { class: "muted small" }, "Guía de Azure: " + r.acc + " de 100. No es un puntaje PTE.") : null].filter(Boolean));
    }, "rec");
    return el("div", { class: "box" }, el("p", { class: "en big2" }, t), el("div", { class: "row" }, btn("▶ Oír", () => play({ v: "au", t })), btn("▶ Lento", () => play({ v: "au", t }, { rate: .75 })), b), out);
  });
  stage.replaceChildren(el("h2", null, d.title), el("p", null, d.tip), el("h3", null, "Oye la diferencia"), el("div", { class: "pairs" }, d.pairs.map(p => el("div", { class: "pair en" }, p.map(w => btn("▶ " + w, () => play({ v: "au", t: w })))))), el("h3", null, "Repite y compárate"), ...lines, btn("Terminar", () => { leave(); done(); }, "primary"));
}
