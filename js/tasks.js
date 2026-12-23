// The task screens. Each runner shows one question and calls end({ pct, ans, review }).
// pct is null for open answers: those are scored in review(), by the coach or by a self check.
import { el, shuffle, mmss } from "./util.js";
import { S, P, save, missWord } from "./store.js";
import { play, stop, record, cancelRecording, beep, hasAzure } from "./speech.js";
import { hasCoach, reviewSummary, reviewSpoken, reviewEssay, reviewTalk } from "./coach.js";
import { wordCount, formSWT, formEssay, formTalk, scoreOrder, scoreDictation, scoreHIW, repeatContent, flow, parseDropdown, parseBank, parseHIW, pct } from "./score.js";
import { chart } from "./chart.js";
import { skeleton, linkers, talkLinks, planST, paper, sheet } from "./strategy.js";
import { essayPlan } from "./writing.js";
import { chain } from "./puzzles.js";
import { react } from "./fun.js";
import { aloud, flowDrill } from "./aloud.js";
import { choice, typed, shortAnswer } from "./short.js";
import { voiceBox } from "./voice.js";
import { tr, lang } from "./i18n.js";

export const TYPES = {
  swt: { name: "Summarize Written Text", w: { r: 23, w: 28 }, secs: 600, sk: "Reading 23% · Writing 28%", group: "read", how: tr("Lee el texto y resúmelo en una sola oración de 5 a 75 palabras.") },
  di: { name: "Describe Image", w: { s: 31 }, secs: 40, prep: 25, sk: "Speaking 31%", group: "speak", how: tr("Mira la imagen 25 segundos y descríbela en 40.") },
  fibd: { name: "Fill in the Blanks (Dropdown)", w: { r: 25 }, secs: 120, sk: "Reading 25%", group: "read", how: tr("Elige la palabra correcta para cada hueco.") },
  fibw: { name: "Fill in the Blanks (Drag and Drop)", w: { r: 20 }, secs: 75, sk: "Reading 20%", group: "read", how: tr("Arrastra o toca una palabra para ponerla en el hueco. Sobran palabras.") },
  wfd: { name: "Write from Dictation", w: { l: 13, w: 23 }, secs: 45, sk: "Listening 13% · Writing 23%", group: "listen", how: tr("Escucha la oración y escríbela completa.") },
  hiw: { name: "Highlight Incorrect Words", w: { l: 8, r: 13 }, secs: 0, sk: "Listening 8% · Reading 13%", group: "listen", how: tr("Marca las palabras del texto que no coinciden con el audio. Cada error resta 1.") },
  rl: { name: "Retell Lecture", w: { l: 13, s: 13 }, secs: 40, prep: 10, sk: "Listening 13% · Speaking 13%", group: "speak", how: tr("Escucha, toma notas en papel y cuenta la conferencia en 40 segundos.") },
  sgd: { name: "Summarize Group Discussion", w: { l: 20, s: 19 }, secs: 120, prep: 10, sk: "Listening 20% · Speaking 19%", group: "speak", how: tr("Escucha la discusión, toma notas en papel y resúmela en máximo 2 minutos.") },
  es: { name: "Write Essay", w: { w: 31 }, secs: 1200, sk: "Writing 31%", group: "read", how: tr("Escribe un ensayo de 200 a 300 palabras en 20 minutos.") },
  ro: { name: "Reorder Paragraph", w: { r: 9 }, secs: 100, sk: "Reading 9%", group: "read", how: tr("Toca las frases en el orden correcto. Cada par seguido vale 1 punto.") },
  sst: { name: "Summarize Spoken Text", w: { l: 10, w: 18 }, secs: 600, sk: "Listening 10% · Writing 18%", group: "listen", how: tr("Escucha una vez, toma notas en papel y escribe un resumen de 50 a 70 palabras.") },
  st: { name: "Respond to a Situation", w: { s: 13 }, secs: 40, prep: 10, sk: "Speaking 13%", group: "speak", how: tr("Lee y escucha la situación, prepárate 10 segundos y responde en 40, como si hablaras con esa persona.") },
  rs: { name: "Repeat Sentence", w: { l: 17, s: 16 }, secs: 15, sk: "Listening 17% · Speaking 16%", group: "speak", how: tr("Escucha una oración una sola vez y repítela de corrido.") },
  ra: { name: "Read Aloud", w: { s: 9 }, secs: 40, prep: 35, sk: "Speaking 9%", group: "speak", how: tr("Prepárate 35 segundos y lee el texto en voz alta, de corrido, en 40.") },
  // Short tasks: our source does not give their weights, so they carry none and stay out of the priority list.
  as: { name: "Answer Short Question", w: {}, secs: 10, sk: tr("Speaking y Listening · peso bajo"), group: "speak", how: tr("Escucha la pregunta y responde con una o pocas palabras.") },
  mr: { name: "Multiple Choice, Single Answer (Reading)", w: {}, secs: 75, sk: tr("Reading · peso bajo"), group: "read", how: tr("Lee y marca una respuesta. No resta: nunca la dejes vacía.") },
  mm: { name: "Multiple Choice, Multiple Answers (Reading)", w: {}, secs: 90, sk: tr("Reading · peso bajo"), group: "read", how: tr("Lee y marca todas las correctas. Cada error resta 1.") },
  ls: { name: "Multiple Choice, Single Answer (Listening)", w: {}, secs: 0, sk: tr("Listening · peso bajo"), group: "listen", how: tr("Lee las opciones mientras oyes y marca una. No resta.") },
  lm: { name: "Multiple Choice, Multiple Answers (Listening)", w: {}, secs: 0, sk: tr("Listening · peso bajo"), group: "listen", how: tr("Escucha y marca todas las correctas. Cada error resta 1.") },
  hc: { name: "Highlight Correct Summary", w: {}, secs: 0, sk: tr("Listening y Reading · peso bajo"), group: "listen", how: tr("Escucha y elige el resumen que dice lo mismo. No resta.") },
  sm: { name: "Select Missing Word", w: {}, secs: 0, sk: tr("Listening · peso bajo"), group: "listen", how: tr("El audio se corta al final. Elige la palabra que falta. No resta.") },
  lf: { name: "Fill in the Blanks (Type In)", w: {}, secs: 0, sk: tr("Listening y Writing · peso bajo"), group: "listen", how: tr("Escribe las palabras que faltan mientras escuchas.") }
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
  const b = btn(tr("Guardar mi revisión"), () => { save(pct(boxes.filter(([i]) => i.checked).length, boxes.length), { src: "self" }); b.disabled = true; b.textContent = tr("Guardado"); boxes.forEach(([i]) => { i.disabled = true; }); }, "primary");
  return el("div", { class: "box" }, el("h3", null, tr("Revisa tú mismo")), el("p", { class: "muted small" }, tr("Marca solo las ideas que sí incluiste.")), boxes.map(x => x[1]), b);
}
const model = t => el("details", { class: "box" }, el("summary", null, tr("Ver una respuesta posible")), el("p", { class: "en" }, t), el("p", { class: "muted small" }, tr("Úsala para comparar ideas, no para memorizar.")));
function fixes(r) {
  return [r.good ? el("p", { class: "goodt" }, el("b", null, tr("Lo que hiciste bien: ")), r.good) : null,
    r.missing.length ? el("div", null, el("b", null, tr("Te faltó: ")), el("ul", null, r.missing.map(x => el("li", null, x)))) : null,
    r.fixes.map(f => el("div", { class: "fix" }, el("s", null, f.said), el("b", { class: "en" }, " " + f.better), el("div", { class: "muted small" }, f.why))),
    r.better ? el("div", null, el("b", null, tr("Tu idea, fácil y correcta: ")), el("span", { class: "en" }, r.better)) : null, r.tip ? el("p", null, el("b", null, tr("Para la próxima: ")), r.tip) : null];
}
function coachBox(run, fallback, ok) {
  const box = el("div", { class: "box coach" }, el("p", { class: "muted" }, tr("Revisando tu respuesta…")));
  run().then(r => box.replaceChildren(...ok(r).flat(3).filter(Boolean))).catch(e => box.replaceChildren(el("p", null, tr`No pude revisar con el coach: ${e.message}.`), fallback()));
  return box;
}
const chips = list => el("div", { class: "chips" }, list.filter(Boolean).map(([a, b, c]) => el("span", { class: "chip " + (c || "") }, el("b", null, b), " ", a)));

/* ---- Summarize Written Text ---- */
function swt(stage, it, { exam }, end) {
  const go = () => { c.off(); end({ pct: null, ans: ta.value, secs: c.used(), review: rev(ta.value) }); };
  const c = clock(600, go, { up: !exam }), cnt = el("span", null, tr("0 palabras"));
  const ta = el("textarea", { class: "txt", rows: 5, spellcheck: "false", autocorrect: "off", placeholder: "Write one sentence…", "aria-label": tr("Tu resumen"), oninput: () => { const n = wordCount(ta.value); cnt.textContent = tr`${n} palabras`; cnt.className = n > 75 ? "bad" : ""; } });
  top(stage, "swt", c, it.title);
  stage.append(el("div", { class: "passage en" }, it.text.split("\n\n").map(p => el("p", null, p))), ta, el("div", { class: "row between" }, cnt, btn(tr("Enviar"), go, "primary")));
  const rev = a => sv => {
    const f = formSWT(a), out = [el("div", { class: "box" }, el("p", { class: "en" }, a || tr("(sin respuesta)")), chips([[tr("Forma"), (f.ok ? 1 : 0) + "/1", f.ok ? "good" : "bad"], [tr("palabras"), f.n]]), f.issues.map(x => el("p", { class: "small" }, x)))];
    if (!f.ok) { sv(0, { src: "rules" }); out.push(el("p", { class: "box badb" }, tr("Con la forma en 0, el examen da 0 a toda la respuesta. Corrige eso primero."))); if (hasCoach() && a.trim()) out.push(coachBox(() => reviewSummary(it, a), () => el("span"), r => [el("h3", null, tr("Ideas para corregirla")), fixes(r)])); }
    else out.push(hasCoach() ? coachBox(() => reviewSummary(it, a), () => selfCheck(it.points, sv), r => { const p = r.content ? r.content + 1 + r.grammar + r.vocab : 0; sv(pct(p, 9), { src: "ai" }); return [el("h3", null, tr`Guía del coach: ${p} de 9`), chips([[tr("Contenido"), r.content + "/4"], [tr("Gramática"), r.grammar + "/2"], [tr("Vocabulario"), r.vocab + "/2"]]), fixes(r)]; }) : selfCheck(it.points, sv));
    out.push(model(it.model)); return out;
  };
}

/* ---- Write Essay ---- */
const essayMarks = (r, f) => { const p = r.content ? r.content + r.structure + r.range + r.grammar + r.vocab + r.spelling + f.pts : 0; return [el("h3", null, tr`Guía del coach: ${p} de 26`), chips([[tr("Contenido"), r.content + "/6"], [tr("Estructura"), r.structure + "/6"], [tr("Variedad"), r.range + "/6"], [tr("Gramática"), r.grammar + "/2"], [tr("Vocabulario"), r.vocab + "/2"], [tr("Ortografía"), r.spelling + "/2"], [tr("Forma"), f.pts + "/2"]]), fixes(r)]; };
function es(stage, it, { exam }, end) {
  const go = () => { c.off(); end({ pct: null, ans: ta.value, secs: c.used(), review: rev(ta.value) }); }, c = clock(1200, go, { up: !exam }), cnt = el("span", null, tr("0 palabras"));
  const ta = el("textarea", { class: "txt", rows: 14, spellcheck: "false", autocorrect: "off", placeholder: "Write your essay…", "aria-label": tr("Tu ensayo"), oninput: () => { const n = wordCount(ta.value); cnt.textContent = tr`${n} palabras`; cnt.className = n >= 200 && n <= 300 ? "good" : n > 300 ? "bad" : ""; } });
  top(stage, "es", c, it.title);
  stage.append(el("p", { class: "passage en" }, it.t)); if (!exam) stage.append(el("details", { class: "box" }, el("summary", null, tr("Ver la estructura")), essayPlan(it.kind)));
  stage.append(ta, el("div", { class: "row between" }, cnt, btn(tr("Enviar"), go, "primary")));
  const rev = a => sv => {
    const f = formEssay(a), out = [el("div", { class: "box" }, el("div", { class: "en" }, a.trim() ? a.split(/\n+/).map(p => el("p", null, p)) : tr("(sin respuesta)")), chips([[tr("Forma"), f.pts + "/2", f.pts === 2 ? "good" : "bad"], [tr("palabras"), f.n]]), f.issues.map(x => el("p", { class: "small" }, x)))];
    if (!f.pts) { sv(0, { src: "rules" }); out.push(el("p", { class: "box badb" }, tr("Con la forma en 0, el examen da 0 a toda la respuesta. Corrige eso primero."))); }
    else out.push(hasCoach() ? coachBox(() => reviewEssay(it, a), () => selfCheck(it.points, sv), r => { sv(pct(r.content ? r.content + r.structure + r.range + r.grammar + r.vocab + r.spelling + f.pts : 0, 26), { src: "ai" }); return essayMarks(r, f); }) : selfCheck(it.points, sv));
    out.push(model(it.model)); return out;
  };
}

/* ---- Reorder Paragraph ---- */
function ro(stage, it, { exam, until }, end) {
  const pool = shuffle(it.s.map((_, i) => i)); if (pool.every((x, i) => x === i)) pool.reverse(); const got = [], src = el("div", { class: "opts" }), dst = el("ol", { class: "opts ordered" });
  const go = () => { c.off(); const n = scoreOrder(got); end({ pct: pct(n, it.s.length - 1), secs: c.used(), ans: got.join("|"), review: () => [chips([[tr("pares correctos"), n + "/" + (it.s.length - 1), n === it.s.length - 1 ? "good" : "bad"]]), el("p", { class: "small" }, tr`Tu orden: ${got.map(x => x + 1).join(", ") || "—"}`), el("h3", null, tr("El orden y sus conexiones")), chain(it)] }); };
  const c = clock(100, go, { up: !exam, until: exam ? until : 0 }), send = btn(tr("Enviar"), go, "primary"); top(stage, "ro", c, exam ? "" : it.title);
  const draw = () => { src.replaceChildren(...pool.filter(x => !got.includes(x)).map(x => btn(it.s[x], () => { got.push(x); draw(); }, "opt en"))); dst.replaceChildren(...got.map((x, i) => el("li", null, btn(it.s[x], () => { got.splice(i, 1); draw(); }, "opt en")))); };
  stage.append(src, el("h3", null, tr("Tu orden")), dst, el("div", { class: "row between" }, el("span", { class: "muted small" }, tr("Toca una frase de tu orden para sacarla.")), send)); draw();
}

/* ---- Summarize Spoken Text ---- */
const talkMarks = (r, f) => { const p = r.content ? r.content + r.grammar + r.vocab + r.spelling + f.pts : 0; return [el("h3", null, tr`Guía del coach: ${p} de 12`), chips([[tr("Contenido"), r.content + "/4"], [tr("Forma"), f.pts + "/2"], [tr("Gramática"), r.grammar + "/2"], [tr("Vocabulario"), r.vocab + "/2"], [tr("Ortografía"), r.spelling + "/2"]]), fixes(r)]; };
function sst(stage, it, { exam }, end) {
  const ok = alive(), body = el("div"), segs = it.parts.map(t => ({ v: it.v, t })); top(stage, "sst", null, exam ? "" : it.title); stage.append(body);
  let began = 0; // in the exam, the 10 minutes include listening
  const write = () => {
    const go = () => { c.off(); end({ pct: null, ans: ta.value, secs: c.used(), review: rev(ta.value) }); }, c = clock(exam ? 600 - (Date.now() - began) / 1000 : 600, go, { up: !exam }), cnt = el("span", null, tr("0 palabras"));
    const ta = el("textarea", { class: "txt", rows: 7, spellcheck: "false", autocorrect: "off", placeholder: "Write your summary…", "aria-label": tr("Tu resumen"), oninput: () => { const n = wordCount(ta.value); cnt.textContent = tr`${n} palabras`; cnt.className = n >= 50 && n <= 70 ? "good" : n > 70 ? "bad" : ""; } });
    body.replaceChildren(el("p", { class: "row between" }, el("span", null, tr("Usa las notas de tu papel.")), c.node), ta, el("div", { class: "row between" }, cnt, btn(tr("Enviar"), go, "primary"))); ta.focus({ preventScroll: true });
  };
  const hear = async () => { began = Date.now(); body.replaceChildren(el("p", { class: "big" }, tr("Escuchando…")), paper("sst"), exam ? "" : btn(tr("Pasar a escribir"), () => stop())); try { await play(segs); } catch (e) { body.replaceChildren(el("p", null, tr`No hay audio disponible: ${e.message}`)); return; } if (ok()) write(); };
  const rev = a => sv => {
    const f = formTalk(a), out = [el("div", { class: "box" }, el("p", { class: "en" }, a || tr("(sin respuesta)")), chips([[tr("Forma"), f.pts + "/2", f.pts === 2 ? "good" : "bad"], [tr("palabras"), f.n]]), f.issues.map(x => el("p", { class: "small" }, x)))];
    if (!f.pts) { sv(0, { src: "rules" }); out.push(el("p", { class: "box badb" }, tr("Con la forma en 0, el examen da 0 a toda la respuesta. Corrige eso primero."))); }
    else out.push(hasCoach() ? coachBox(() => reviewTalk(it, a), () => selfCheck(it.points, sv), r => { sv(pct(r.content ? r.content + r.grammar + r.vocab + r.spelling + f.pts : 0, 12), { src: "ai" }); return talkMarks(r, f); }) : selfCheck(it.points, sv));
    out.push(model(it.model), el("details", { class: "box" }, el("summary", null, tr("Ver el texto del audio")), el("p", { class: "en" }, it.parts.join(" ")), btn(tr("▶ Oír otra vez"), () => play(segs)))); return out;
  };
  if (exam) hear(); else body.append(paper("sst"), btn(tr("▶ Escuchar"), hear, "primary"));
}

/* ---- speaking tasks ---- */
// Microphone panel: records up to max seconds, then calls done(result). ref is the text when the learner reads aloud.
// In exam mode it closes after 3 seconds of silence, and Answer Short Question opens without a tone (Pearson's test format page).
async function recorder(body, max, ok, done, skip, ref = "", against = "", { exam = false, tone = true } = {}) {
  const barI = el("i"), t = el("span", { class: "clock" }, "0:00"); let h;
  body.replaceChildren(el("p", { class: "big" }, tr("Preparando el micrófono…")));
  try { h = await record({ max, ref, against, closing: exam, onTick: s => { barI.style.width = Math.min(100, s / max * 100) + "%"; t.textContent = mmss(s) + " / " + mmss(max); } }); }
  catch (e) { body.replaceChildren(el("div", { class: "box badb" }, el("p", null, tr("No pude usar el micrófono. Revisa el permiso del navegador y prueba otra vez.")), btn(tr("Intentar de nuevo"), () => recorder(body, max, ok, done, skip, ref, against, { exam, tone }), "primary"), btn(tr("Saltar esta pregunta"), skip))); return; }
  if (!ok()) return h.stop();
  if (tone) beep(); let sent = false;
  body.replaceChildren(el("div", { class: "recbox" }, el("p", { class: "big" }, el("span", { class: "dot" }), tr("Habla ahora "), t), el("div", { class: "bar" }, barI), btn(tr("Terminé"), e => { e.currentTarget.disabled = true; e.currentTarget.textContent = tr("Analizando…"); h.stop(); }, "primary")));
  h.done.then(r => { if (sent) return; sent = true; if (!r || !ok()) return; body.replaceChildren(); r.empty ? skip(r) : done(r); });
}
// No recording: skipped by choice, or closed by silence, which the exam would leave empty.
const nothing = r => r?.empty ? { pct: 0, ans: "", secs: 0, review: () => [el("p", { class: "box badb" }, tr("El micrófono se cerró: pasaron 3 segundos sin que hablaras. En el examen también pasa y la respuesta queda vacía. Arranca apenas se abra."))] } : { pct: null, skip: true, review: () => [el("p", null, tr("Sin grabación."))] };

// One overall mark for a spoken answer: content, fluency and pronunciation added up as in the public rubric. Content 0 cancels the rest.
const five = x => Math.max(0, Math.min(5, Math.round((x || 0) / 20)));
const trio = parts => el("div", { class: "trio" }, parts.map(([l, v, m]) => el("div", { class: "stat" }, el("b", null, v ?? "…"), el("span", null, " / " + m), el("div", { class: "small" }, l), el("div", { class: "bar" }, el("i", { style: "width:" + (v || 0) / m * 100 + "%" })))));
function overall(content, max, flu, pro) {
  const top = max + 10, sum = content ? content + flu + pro : 0;
  return { pct: pct(sum, top), node: el("div", { class: "global" }, el("p", { class: "gl" }, tr("Nota global")), content == null ? el("p", { class: "muted" }, tr("Falta calificar el contenido.")) : el("p", { class: "gn" }, el("b", null, sum), tr` de ${top}`), trio([[tr("Contenido"), content, max], [tr("Fluidez"), flu, 5], [tr("Pronunciación"), pro, 5]]), content === 0 ? el("p", { class: "badt small" }, tr("Con contenido 0 no cuentan ni la fluidez ni la pronunciación. Habla de lo que ves u oyes.")) : null) };
}

async function speak(type, stage, it, { exam }, end) {
  const T = TYPES[type], ok = alive(), body = el("div");
  top(stage, type, null, exam && type !== "di" ? "" : it.title);
  if (type === "st") stage.append(el("p", { class: "passage en" }, it.t));
  if (type === "di") stage.append(chart(it.chart, it.title), el("p", { class: "muted small" }, tr("Datos inventados para practicar.")));
  stage.append(body); if (type === "rl" || type === "sgd") stage.append(paper(type));
  if (!exam) stage.append(el("details", { class: "box" }, el("summary", null, { di: tr("Ver la plantilla"), rl: tr("Frases para unir tus palabras"), sgd: tr("Frases para unir tus notas"), st: tr("Ver los cuatro pasos") }[type]), { di: skeleton, rl: linkers, sgd: talkLinks, st: planST }[type]()));
  const segs = type === "sgd" ? it.turns.map(u => ({ v: u.v, t: u.t })) : [{ v: it.v, t: it.t }];
  const listen = async () => {
    body.replaceChildren(el("p", { class: "big" }, tr("Escuchando…")), exam ? "" : btn(tr("Pasar a responder"), () => { stop(); }));
    try { await play(segs); } catch (e) { body.replaceChildren(el("p", null, tr`No hay audio disponible: ${e.message}`)); return; }
    if (ok()) prep();
  };
  const prep = () => {
    const c = clock(T.prep, start); let gone = false;
    function start() { if (gone) return; gone = true; c.off(); if (ok()) rec(); }
    body.replaceChildren(el("p", { class: "big" }, tr("Prepárate: "), c.node), exam ? "" : el("div", { class: "row" }, btn(tr("Empezar ya"), start, "primary"), type === "di" ? null : btn(tr("Oír de nuevo"), () => { gone = true; c.off(); listen(); })));
  };
  const rec = () => recorder(body, T.secs, ok, r => end({ pct: null, ans: r.text, secs: Math.round(r.secs), onset: r.onset, review: rev(r) }), x => end(nothing(x)), "", "", { exam });
  const rev = r => sv => {
    const min = type === "sgd" ? 60 : 25, out = [];
    if (r.cloud) { P.voice.push({ at: Date.now(), id: it.id, type, on: r.onset, acc: r.acc, flu: r.flu, wpm: r.wpm, pauses: r.pauses, low: lowOf(r.words) }); P.voice = P.voice.slice(-200); save(); }
    const low = [...new Set(r.words.filter(w => w.acc < 65 && w.w.length > 2).map(w => w.w))].slice(0, 8);
    // The overall mark appears when the coach, or the learner's own check, gives the content.
    const graded = r.cloud && !!r.text, sum = el("div", { class: "box", "aria-live": "polite" }), total = c => { const o = overall(c, 6, five(r.flu), five(r.acc)); sum.replaceChildren(o.node, el("p", { class: "muted small" }, tr("Suma de la rúbrica pública de Pearson: contenido 6, fluidez 5 y pronunciación 5. Es una guía de práctica, no un puntaje PTE."))); return o.pct; };
    if (graded) { total(null); out.push(sum); }
    out.push(el("div", { class: "box" }, r.url ? el("audio", { controls: true, src: r.url }) : null, r.problem ? el("p", { class: "badt" }, r.problem) : null,
      chips([[tr("segundos"), Math.round(r.secs), r.secs < min ? "bad" : "good"], r.cloud && [tr("pronunciación*"), r.acc], r.cloud && [tr("fluidez*"), r.flu], r.cloud && [tr("palabras por minuto"), r.wpm], r.cloud && [tr("pausas largas"), r.pauses, r.pauses > 2 ? "bad" : ""]]),
      r.secs < min ? el("p", { class: "small" }, tr("Hablaste poco. Intenta usar casi todo el tiempo.")) : null,
      r.cloud ? [el("p", { class: "en" }, r.text), el("p", { class: "muted small" }, tr("*Guía de Azure de 0 a 100. No es un puntaje PTE."))] : el("p", { class: "muted small" }, hasAzure() ? tr("No se detectó voz para analizar.") : tr("Con la clave de Azure en Ajustes verás también transcripción y pronunciación.")),
      low.length ? el("div", null, el("b", null, tr("Practica estas palabras: ")), el("div", { class: "row" }, low.map(w => btn("▶ " + w, () => play({ v: "au", t: w }))))) : null), voiceBox(r));
    const self = () => selfCheck(it.points, (p, x) => sv(graded ? total(Math.round(p / 100 * 6)) : p, x));
    out.push(hasCoach() && r.text ? coachBox(() => reviewSpoken(type, { ...it, source: it.chart ? it.title + ". " + JSON.stringify(it.chart) : "" }, r.text), self, x => { sv(graded ? total(x.content) : pct(x.content, 6), { src: "ai" }); return [el("h3", null, tr`Contenido, guía del coach: ${x.content} de 6`), fixes(x)]; }) : self());
    out.push(model(it.model));
    if (type === "sgd") out.push(el("details", { class: "box" }, el("summary", null, tr("Ver cómo podría quedar tu hoja")), sheet(it)));
    if (type === "rl" || type === "sgd") out.push(el("details", { class: "box" }, el("summary", null, tr("Ver el texto del audio")), el("div", { class: "en" }, it.turns ? it.turns.map(u => el("p", null, el("b", null, u.name + ": "), u.t)) : el("p", null, it.t)), btn(tr("▶ Oír otra vez"), () => play(segs))));
    return out;
  };
  if (type === "di") prep(); else if (exam) listen(); else body.replaceChildren(btn(tr("▶ Escuchar"), listen, "primary"));
}

/* ---- Repeat Sentence ---- */
// The plan depends on the length: a short sentence whole, a long one with a complete first half. Fluency weighs most in the app's mark.
function rs(stage, it, { exam }, end) {
  const ok = alive(), body = el("div"), toks = it.t.split(/\s+/).map(w => ({ w })), n = toks.length, half = Math.ceil(n / 2); let secs = 0;
  top(stage, "rs"); stage.append(body);
  const plan = d => d > 5 || (!d && n > 10) ? tr("Es larga: asegura la primera mitad completa y sigue de corrido.") : tr("Es corta: puedes repetirla completa.");
  const hear = async () => {
    const bar = el("i"), info = el("p", { class: "big" }, tr("Escuchando…")); body.replaceChildren(info, el("div", { class: "bar" }, bar));
    const len = d => { secs = d; info.textContent = tr`Dura ${d.toFixed(1)} segundos. ` + (exam ? "" : plan(d)); bar.style.transition = "width " + d + "s linear"; bar.style.width = "100%"; };
    try { await play({ v: it.v, t: it.t }, { onLength: len }); } catch (e) { body.replaceChildren(el("p", null, tr`No hay audio disponible: ${e.message}`)); return; }
    if (ok()) recorder(body, 15, ok, r => end({ pct: null, ans: r.text, secs: Math.round(r.secs), onset: r.onset, review: rev(r) }), x => end(nothing(x)), "", it.t, { exam });
  };
  const rev = r => sv => {
    const long = secs > 5 || (!secs && n > 10), head = [r.url ? el("audio", { controls: true, src: r.url }) : null, r.problem ? el("p", { class: "badt" }, r.problem) : null], model = el("div", { class: "row" }, btn(tr("▶ Oír otra vez"), () => play({ v: it.v, t: it.t })));
    if (!r.cloud) return [el("div", { class: "box" }, head, el("p", { class: "en big2" }, it.t), model), voiceBox(r), selfCheck([tr("Empecé enseguida"), tr("Hablé de corrido, sin repetir ni corregirme"), tr("Dije al menos la primera mitad en orden")], sv)];
    const f = flow(toks, r.line, r.extra), right = r.line.filter(w => w.acc != null).length, first = r.line.slice(0, half).filter(w => w.acc != null).length, c = repeatContent(right, n, f.extra), flu = five(r.flu), pro = five(r.acc);
    P.voice.push({ at: Date.now(), id: it.id, type: "rs", on: r.onset, acc: r.acc, flu: r.flu, wpm: r.wpm, pauses: r.pauses, low: lowOf(r.words) }); P.voice = P.voice.slice(-200); save();
    const mark = Math.min(c ? 100 : 20, Math.round((f.stalls.length ? Math.min(r.flu, 65) : r.flu) * .5 + (c / 3 * 100) * .35 + r.acc * .15)), late = (r.onset ?? r.words[0]?.start ?? 0) > 2; sv(c >= 2 && !f.stalls.length && r.flu >= 70 ? Math.max(mark, 90) : mark, { src: "voice" });
    const goals = [[right / n >= .5, tr`Dijiste ${right} de ${n} palabras en orden`, tr("Con la mitad en orden, el contenido ya sube a 2 de 3.")], [!f.stalls.length, f.stalls.length ? tr`Te frenaste ${f.stalls.length} veces` : tr("No te frenaste"), tr("Si se te va una palabra, sigue con la siguiente que recuerdes.")], [!late, late ? tr("Tardaste en empezar") : tr("Empezaste enseguida"), tr("Arranca apenas se abra el micrófono, antes de que se te olvide.")], long && [first === half, tr`Primera mitad: ${first} de ${half}`, tr("En las largas, esa es la parte que hay que asegurar.")], f.extra ? [false, tr`${f.extra} palabras que no estaban`, tr("Rellenar suma errores. Úsalo solo para no quedarte callado.")] : null].filter(Boolean);
    return [el("div", { class: "box" }, head, overall(c, 3, flu, pro).node,
      el("ul", { class: "tips" }, goals.map(([g, t, w]) => el("li", { class: g ? "good" : "bad" }, el("b", null, t), g ? null : el("div", { class: "small" }, w)))),
      el("p", { class: "en diff" }, r.line.map((w, i) => el("span", { class: w.acc == null ? "bad" : "good" }, toks[i].w + " "))), el("p", { class: "muted small" }, tr`Oímos: ${r.text || "—"}`), model,
      el("p", { class: "muted small" }, tr("El contenido sigue la regla pública de Pearson. Fluidez y pronunciación son la guía de Azure llevada a 5. No es un puntaje PTE."))), voiceBox(r)];
  };
  if (exam) hear(); else body.append(el("p", { class: "small" }, tr("Meta: arrancar rápido, no frenarte y asegurar la primera mitad.")), btn(tr("▶ Escuchar"), hear, "primary"));
}

/* ---- Fill in the Blanks ---- */
function gapsReview(it, parts, got, right) {
  let g = 0;
  const why = lang === "en" && it.whyEn?.length ? it.whyEn : it.why;
  return () => { g = 0; return [el("div", { class: "passage en" }, parts.map(p => { if (typeof p === "string") return p; const i = g++, ok = got[i] === right[i]; return el("span", { class: "gapr " + (ok ? "good" : "bad") }, ok ? right[i] : [el("s", null, got[i] || tr("vacío")), " ", el("u", null, right[i])]); })), why?.length ? el("ul", { class: "box why" }, why.map((w, i) => el("li", { class: got[i] === right[i] ? "muted" : "" }, el("b", { class: "en" }, right[i] || ""), " — " + w))) : null, it.gen ? el("p", { class: "muted small" }, tr("Pregunta creada por IA: puede tener errores.")) : null]; };
}
function fibd(stage, it, { exam, until }, end) {
  const parts = parseDropdown(it.text), right = parts.filter(p => p.opts).map(p => p.opts[0]), sel = [];
  const go = () => { c.off(); const got = sel.map(s => s.value); end({ pct: pct(got.filter((g, i) => g === right[i]).length, right.length), secs: c.used(), ans: got.join("|"), review: gapsReview(it, parts, got, right) }); };
  const c = clock(120, go, { up: !exam, until: exam ? until : 0 }); top(stage, "fibd", c, it.title);
  stage.append(el("div", { class: "passage en" }, parts.map(p => { if (typeof p === "string") return p; const s = el("select", { class: "gap", "aria-label": tr`Hueco ${sel.length + 1}` }, el("option", { value: "" }, "—"), shuffle(p.opts).map(o => el("option", { value: o }, o))); sel.push(s); return s; })), el("div", { class: "row end" }, btn(tr("Enviar"), go, "primary")));
}
function fibw(stage, it, { exam, until }, end) {
  const parts = parseBank(it.text), right = parts.filter(p => p.a).map(p => p.a), got = right.map(() => ""), bank = shuffle([...right, ...it.extra]); let pick = "";
  const go = () => { c.off(); end({ pct: pct(got.filter((g, i) => g === right[i]).length, right.length), secs: c.used(), ans: got.join("|"), review: gapsReview(it, parts, got, right) }); };
  const c = clock(75, go, { up: !exam, until: exam ? until : 0 }); top(stage, "fibw", c, it.title);
  const put = (i, w) => { const from = got.indexOf(w); if (from >= 0) got[from] = ""; got[i] = w; pick = ""; draw(); };
  const gaps = right.map((_, i) => el("button", { type: "button", class: "drop", ondragover: e => e.preventDefault(), ondrop: e => { e.preventDefault(); const w = e.dataTransfer.getData("text/plain"); if (bank.includes(w)) put(i, w); }, onclick: () => { if (pick) put(i, pick); else { got[i] = ""; draw(); } } }));
  const tray = el("div", { class: "bank en" }); let g = 0;
  function draw() {
    gaps.forEach((n, i) => { n.textContent = got[i] || "\u00a0"; n.classList.toggle("full", !!got[i]); n.setAttribute("aria-label", tr`Hueco ${i + 1}: ${got[i] || tr("vacío")}`); });
    tray.replaceChildren(...bank.filter(w => !got.includes(w)).map(w => el("button", { type: "button", class: "tile" + (w === pick ? " on" : ""), draggable: "true", ondragstart: e => e.dataTransfer.setData("text/plain", w), onclick: () => { pick = pick === w ? "" : w; draw(); } }, w)));
  }
  stage.append(el("div", { class: "passage en" }, parts.map(p => typeof p === "string" ? p : gaps[g++])), tray, el("div", { class: "row between" }, el("span", { class: "muted small" }, tr("Toca la palabra y luego el hueco.")), btn(tr("Enviar"), go, "primary"))); draw();
}

/* ---- Write from Dictation ---- */
function wfd(stage, it, { exam }, end) {
  const ok = alive(), seg = { v: it.v, t: it.t }; let sent = false, c = null;
  const inp = el("textarea", { class: "txt", rows: 2, spellcheck: "false", autocorrect: "off", autocapitalize: "sentences", autocomplete: "off", placeholder: "Type the sentence…", "aria-label": tr("Escribe la oración"), onkeydown: e => { if (e.key === "Enter") { e.preventDefault(); go(); } } });
  const go = () => {
    if (sent) return; sent = true; c && c.off(); stop(); const secs = c ? c.used() : 0, r = scoreDictation(it.t, inp.value);
    r.words.filter(w => !w.ok && w.w.length > 2).forEach(w => missWord(w.w, it.t));
    end({ pct: pct(r.pts, r.max), secs, ans: inp.value, review: () => [el("div", { class: "box" }, el("p", { class: "en diff" }, r.words.map(w => el("span", { class: w.ok ? "good" : "bad" }, w.w + " "))), el("p", { class: "muted small" }, tr`Escribiste: ${inp.value || tr("(nada)")}`), chips([[tr("palabras correctas"), r.pts + "/" + r.max]]), btn(tr("▶ Oír otra vez"), () => play(seg)))] });
  };
  top(stage, "wfd"); const slot = el("div", { class: "row" });
  const hear = async () => { slot.replaceChildren(el("span", null, tr("Escuchando…"))); inp.focus({ preventScroll: true }); try { await play(seg); } catch (e) { slot.replaceChildren(tr("No hay audio disponible.")); return; } if (!ok() || sent) return; if (exam) { c = clock(45, go); slot.replaceChildren(c.node); } else slot.replaceChildren(btn(tr("▶ Oír otra vez"), hear)); };
  if (!exam) stage.append(el("p", { class: "small muted" }, tr("Si dudas de una palabra, escribe sus variantes juntas: talk talks talked.")));
  stage.append(slot, inp, el("div", { class: "row end" }, btn(tr("Enviar"), go, "primary")));
  if (exam) hear(); else slot.append(btn(tr("▶ Escuchar"), hear, "primary"));
}

/* ---- Highlight Incorrect Words ---- */
function hiw(stage, it, { exam }, end) {
  const h = parseHIW(it.text), on = new Set(), ok = alive(), seg = { v: it.v, t: h.spoken }; let sent = false;
  const go = () => {
    if (sent) return; sent = true; stop(); const r = scoreHIW(h.wrong, on);
    end({ pct: pct(r.pts, r.max), review: () => [chips([[tr("aciertos"), r.hit + "/" + r.max, "good"], [tr("marcadas por error"), r.bad, r.bad ? "bad" : ""], [tr("puntos"), r.pts]]), el("div", { class: "passage en" }, h.toks.map((w, i) => h.pairs[i] ? el("span", { class: "gapr " + (on.has(i) ? "good" : "bad") }, el("s", null, h.pairs[i][0]), " ", el("u", null, h.pairs[i][1]), " ") : el("span", { class: on.has(i) ? "falsep" : "" }, w + " "))), btn(tr("▶ Oír otra vez"), () => play(seg))] });
  };
  top(stage, "hiw", null, it.title); const slot = el("div", { class: "row" });
  const hear = async () => { slot.replaceChildren(el("span", null, tr("Escuchando…"))); try { await play(seg); } catch (e) { slot.replaceChildren(tr("No hay audio disponible.")); return; } if (!ok() || sent) return; if (exam) { const c = clock(10, go); slot.replaceChildren(c.node); } else slot.replaceChildren(btn(tr("▶ Oír otra vez"), hear)); };
  stage.append(slot, el("div", { class: "passage en hw" }, h.toks.map((w, i) => [el("button", { type: "button", class: "tok", "aria-pressed": "false", onclick: e => { on.has(i) ? on.delete(i) : on.add(i); e.currentTarget.classList.toggle("on", on.has(i)); e.currentTarget.setAttribute("aria-pressed", on.has(i)); } }, w), " "])), el("div", { class: "row end" }, btn(tr("Enviar"), go, "primary")));
  if (exam) { const c = clock(10, () => { slot.replaceChildren(); hear(); }); slot.append(tr("El audio empieza en "), c.node); } else slot.append(btn(tr("▶ Escuchar"), hear, "primary"));
}

export const kit = { top, clock, alive, btn, chips, recorder, coachBox, nothing, fixes, model, essayMarks, talkMarks };
export function flowTraining(stage, items, done) {
  const run = (it, box, mode, end) => { leave(); aloud(box, it, { mini: true, mode }, r => { leave(); end(r); }, kit); };
  run.btn = btn; run.score = p => react(p); flowDrill(stage, items, run, done);
}
const short = t => (st, it, o, end) => choice(t, st, it, o, end, kit);
const RUN = { rs, mr: short("mr"), mm: short("mm"), ls: short("ls"), lm: short("lm"), hc: short("hc"), sm: short("sm"), lf: (st, it, o, end) => typed(st, it, o, end, kit), as: (st, it, o, end) => shortAnswer(st, it, o, end, kit), es, ro, sst, st: (...a) => speak("st", ...a), ra: (st, it, o, end) => aloud(st, it, o, end, kit), swt, fibd, fibw, wfd, hiw, di: (...a) => speak("di", ...a), rl: (...a) => speak("rl", ...a), sgd: (...a) => speak("sgd", ...a) };
export function runTask(type, item, stage, opts, end) { leave(); stage.replaceChildren(); let done = false; RUN[type](stage, item, opts, r => { if (done) return; done = true; leave(); end(r); }); }

/* ---- pronunciation drills ---- */
export const lowOf = ws => (ws || []).filter(w => w.acc != null && w.acc < 65 && w.w.length > 2).slice(0, 8).map(w => [w.w.toLowerCase(), w.acc]);
// One line to hear, record and compare. Used by the drills, the Pronunciation Lab and the sentence frames.
export function sayCard(t, { id, max = 12, hide }) {
  const out = el("div", { "aria-live": "polite" }), b = btn(tr("● Grabar"), async () => {
    if (b.h) { b.h.stop(); return; }
    b.disabled = true; out.replaceChildren();
    try { b.h = await record({ max, ref: t, onTick: () => {} }); } catch (e) { out.replaceChildren(el("p", { class: "badt" }, tr("No pude usar el micrófono."))); b.disabled = false; return; }
    b.disabled = false; b.textContent = tr("■ Terminar"); b.classList.add("live"); const r = await b.h.done; b.h = null; b.textContent = tr("● Grabar"); b.classList.remove("live"); if (!r) return;
    if (r.cloud) { P.voice.push({ at: Date.now(), id, type: "drill", acc: r.acc, flu: r.flu, wpm: r.wpm, pauses: r.pauses, low: lowOf(r.words) }); P.voice = P.voice.slice(-200); save(); const miss = r.line.some(w => w.acc == null); react(miss ? Math.min(r.acc, 70) : r.acc >= 85 ? 100 : r.acc); }
    out.replaceChildren(...[r.url ? el("audio", { controls: true, src: r.url }) : null, r.problem ? el("p", { class: "badt" }, r.problem) : null, r.cloud ? el("div", { class: "says" }, r.line.map(w => el("button", { type: "button", class: "say " + (w.acc == null || w.acc < 60 ? "bad" : w.acc >= 80 ? "good" : "mid"), onclick: () => play({ v: "au", t: w.w }) }, w.w, el("small", null, w.acc == null ? tr("no se oyó") : w.acc)))) : null, r.cloud ? el("p", { class: "muted small" }, tr`Guía de Azure: ${r.acc} de 100. No es un puntaje PTE.`, " ", tr("Toca una palabra para oírla.")) : null].filter(Boolean));
  }, "rec");
  return el("div", { class: "box" }, hide ? null : el("p", { class: "en big2" }, t), el("div", { class: "row" }, btn(tr("▶ Oír"), () => play({ v: "au", t })), btn(tr("▶ Lento"), () => play({ v: "au", t }, { rate: .75 })), b), out);
}
export function drill(stage, d, done) {
  leave();
  stage.replaceChildren(el("h1", null, d.title), el("p", null, d.tip), el("h3", null, tr("Oye la diferencia")), el("div", { class: "pairs" }, d.pairs.map(p => el("div", { class: "pair en" }, p.map(w => btn("▶ " + w, () => play({ v: "au", t: w })))))), el("h3", null, tr("Repite y compárate")), ...d.lines.map(t => sayCard(t, { id: d.id })), btn(tr("Terminar"), () => { leave(); done(); }, "primary"));
}
