import { $, el, shuffle, todayKey, keyDate, daysBetween, addDays, toast } from "./util.js";
import { S, P, MIN, saveSettings, save, replaceP, merge, resetProgress, startClock, touch, secOn, used, week, startCourse, logHist, tries, lastAvg, grade, due, gradeWord, weakWords, streak } from "./store.js";
import { loadManifest, play, hasAzure, testAzure } from "./speech.js";
import { initSync, pull, sync, onSync } from "./sync.js";
import { hasCoach, ask, generate } from "./coach.js";
import { TYPES, runTask, drill, leave, clock } from "./tasks.js";
import { wordCount, pct, align, norm } from "./score.js";
import { react, party, icon } from "./fun.js";
import { buddy, buddyCard, mood, size } from "./buddy.js";
import { lab } from "./lab.js";
import { boost, ranked } from "./boost.js";
import { tr, lang, setLang, localize } from "./i18n.js";

const app = $("#app"); let T, CARDS, DRILLS, LESSONS, LAB, BOOST, fresh = false;
const LAST = 4; // weeks with content in this version
const B = (label, fn, cls = "") => el("button", { type: "button", class: "btn " + cls, onclick: fn }, label);
const show = (...n) => { leave(); app.replaceChildren(...n.flat(3).filter(Boolean)); if (T) company(); scrollTo(0, 0); };
// The same companion, in the same state, on every page: inside the banner, or beside the title.
function company() {
  if (app.querySelector(".buddybox, .mini")) return;
  const pal = buddyCard(share()), hero = app.querySelector(".hero"); if (hero) return hero.firstElementChild.after(pal);
  const text = el("div"), kids = [...app.children], h = kids.findIndex(x => x.tagName === "H1"), plain = x => x?.tagName === "P" && !x.matches(".passage, .box");
  let end = h < 0 ? 1 : h + 1; while (end < kids.length && plain(kids[end])) end++;
  text.append(...kids.slice(0, end)); app.prepend(el("div", { class: "withpal" }, text, pal));
}
const wk = () => Math.min(LAST, Math.max(1, week()));
const dayIdx = () => P.start ? ((daysBetween(P.start, todayKey()) % 7) + 7) % 7 : 0;
const weekend = () => [0, 6].includes(new Date().getDay());

/* rich text used only by our own lesson files: **bold**, # heading, * bullet */
const rich = s => s.split(/(\*\*[^*]+\*\*)/).map(p => p.startsWith("**") ? el("b", null, p.slice(2, -2)) : p);
function lessonBody(b) { const out = []; let ul = null; for (const l of b) { if (l.startsWith("#")) { ul = null; out.push(el("h3", null, l.slice(1))); } else if (l.startsWith("*") && (!l.startsWith("**") || l.startsWith("***"))) { if (!ul) out.push(ul = el("ul")); ul.append(el("li", null, rich(l.slice(1)))); } else { ul = null; out.push(el("p", null, rich(l))); } } return out; }

/* ---------- choosing questions: least practised first, then lowest score ---------- */
const all = (t, w = wk()) => [...T[t].filter(x => x.w <= w), ...(P.gen[t] || [])];
export function pick(t, n, w = wk()) { return shuffle(all(t, w)).map(x => { const h = tries(t, x.id), l = h[h.length - 1]; return { x, n: h.length, p: l?.pct ?? 50, at: l?.at || 0 }; }).sort((a, b) => a.n - b.n || a.p - b.p || a.at - b.at).slice(0, n).map(o => ({ type: t, item: o.x })); }

/* ---------- running a set ---------- */
const READ = { fibd: 120, fibw: 75, ro: 100 };
function runSet(list, { title, exam = S.exam, back = "#hoy", onEnd, then } = {}) {
  let i = 0; const res = []; let until = 0; list = list.filter(q => q.item);
  if (!list.length) return toast(tr("No hay preguntas de este tipo todavía."));
  const log = q => (p, x = {}) => { logHist(q.type, q.item.id, p, { ...x, exam: exam ? 1 : 0 }); if (!exam) react(p); };
  const next = () => {
    if (i >= list.length) return finish();
    const q = list[i], stage = el("section", { class: "stage" }), after = el("div", { class: "after", "aria-live": "polite" });
    if (exam && READ[q.type] && !until) until = Date.now() + 1000 * list.slice(i).reduce((a, x) => a + (READ[x.type] || 0), 0); // Reading shares one clock, like the exam
    show(el("div", { class: "row between sethead" }, B(tr("← Salir"), () => { location.hash === back ? route() : location.hash = back; }), el("span", { class: "muted" }, tr`${title} · ${i + 1} de ${list.length}${exam ? tr(" · modo examen") : ""}`), el("span", { class: "mini" }, buddy(size(onEnd ? dayShare(i / list.length) : share())))), stage, after);
    runTask(q.type, q.item, stage, { exam, until }, r => {
      touch(); i++; res.push([q, r]); if (r.pct != null) log(q)(r.pct, { src: "rules", secs: r.secs });
      if (exam) return next();
      stage.classList.add("answered"); stage.querySelectorAll("textarea,select,button,input").forEach(n => { n.disabled = true; });
      if (["fibd", "fibw", "hiw", "wfd", "ro"].includes(q.type)) stage.hidden = true;
      after.replaceChildren(...flat(r.review(r.pct == null && !r.skip ? log(q) : () => {})), el("div", { class: "row end" }, B(tr("Repetir"), () => { i--; res.pop(); next(); }), B(i < list.length ? tr("Siguiente →") : tr("Terminar"), next, "primary")));
      after.scrollIntoView({ block: "start" });
    });
  };
  const finish = () => {
    onEnd && onEnd(res);
    const out = then || (() => { location.hash === back ? route() : location.hash = back; });
    if (!exam) return out();
    const pts = res.map(x => x[1].pct).filter(x => x != null); if (pts.length) react(Math.round(pts.reduce((a, b) => a + b, 0) / pts.length));
    show(el("h1", null, tr("Resultado del set")), el("p", { class: "muted" }, tr("Son aciertos en la app, no un puntaje PTE. Revisa cada respuesta.")), res.map(([q, r], k) => el("details", { class: "rev", open: k === 0 }, el("summary", null, TYPES[q.type].name + (q.item.title ? " · " + q.item.title : ""), el("b", null, r.pct == null ? "" : " " + r.pct + "%")), flat(r.review(r.pct == null && !r.skip ? log(q) : () => {})))), B(then ? tr("Continuar") : tr("Volver"), out, "primary"));
  };
  next();
}
const flat = a => [a].flat(4).filter(Boolean);

/* ---------- today ---------- */
function plan() {
  const w = wk(), d = dayIdx(), we = weekend(), even = d % 2 === 0, les = LESSONS.find(l => l.w <= w && !P.lessons[l.id]), dr = DRILLS.filter(x => x.w <= w);
  if (week() === 3 && d === 6) return [rev(10), { id: "timed", min: 20, t: tr("Reading cronometrado"), s: tr("Un solo reloj para todo el bloque"), go: () => set("timed", [...pick("fibd", 4), ...pick("fibw", 4)], true) }, B2("speak", 25, "Speaking", [["di", 3]], dr[d % dr.length]), B2("listen", 20, tr("Listening y dictado"), [["wfd", 10], ["hiw", 2]])];
  if (week() === 4 && d === 5) return [rev(10), { id: "mock", min: 70, t: tr("Simulacro corto"), s: tr("Trece tareas en modo examen, sin el ensayo. Mejor en el computador."), go: () => set("mock", mock(), true) }, B2("listen", 10, tr("Listening y dictado"), [["wfd", 8]])];
  const read = we ? [[even ? "es" : "swt", 1], ["fibd", 2], ["fibw", 2]] : even ? [["swt", 1], ["fibd", 1]] : [["fibd", 2], ["fibw", 2], ["ro", 2]];
  const speak = w >= 4 ? (we ? [["di", 1], ["sgd", 1], ["rl", 1]] : even ? [["sgd", 1]] : [["rl", 1], ["st", 2]]) : we ? [["di", 2], ["ra", 2], ["rs", 6]] : even ? [["di", 1], ["rs", 6]] : [["di", 1], ["st", 1], ["ra", 2]];
  const out = [rev(10)];
  if (week() === 1 && d === 0 && !P.hist.typing) out.push({ id: "base", min: 10, t: tr("Prueba inicial"), s: tr("Velocidad de escritura y Reading con y sin tiempo"), go: baseline });
  if (les) out.push({ id: "les-" + les.id, min: les.min, t: tr`Lección: ${les.title}`, s: tr("Estrategia, en español"), go: () => { location.hash = "#leccion/" + les.id; }, ok: !!P.lessons[les.id] });
  return [...out, B2("read", (we ? 35 : 25) - (les ? les.min : 0), tr("Reading y escritura"), read), B2("speak", we ? 25 : 15, "Speaking", speak, (!we && w >= 4 && even) ? null : dr[d % dr.length]), B2("listen", we ? 20 : 10, tr("Listening y dictado"), we && !even ? [["sst", 1], ["wfd", 5], ["hiw", 1]] : w >= 3 ? [["wfd", we ? 8 : 5], ["hiw", we ? 2 : 1]] : [["wfd", we ? 10 : 6]])];
}
const rev = min => ({ id: "rev", min, t: tr("Repaso"), s: tr`${queue().length} tarjetas para hoy`, go: () => { location.hash = "#repaso"; } });
const mock = () => [["swt", 1], ["ra", 3], ["rs", 4], ["di", 3], ["rl", 2], ["sgd", 1], ["st", 2], ["fibd", 3], ["ro", 2], ["fibw", 3], ["sst", 1], ["hiw", 2], ["wfd", 3]].flatMap(([t, n]) => pick(t, n));
const mark = id => { const k = todayKey(); (P.done[k] || (P.done[k] = {}))[id] = 1; save(); };
const set = (id, list, exam) => runSet(list, { title: tr("Sesión de hoy"), exam, onEnd: () => mark(id) });
function B2(id, min, t, mix, dr) {
  const names = mix.map(([k, n]) => n + " " + TYPES[k].name).join(" · ") + (dr ? tr` · sonido: ${dr.title}` : "");
  return { id, min: Math.max(5, min), t, s: names, go: () => { const list = mix.flatMap(([k, n]) => pick(k, n)); runSet(list, { title: t, onEnd: () => { if (!dr) mark(id); }, then: dr ? () => { show(); drill(app, dr, () => { mark(id); route(); }); } : null }); } };
}
const hello = () => el("h1", null, "Welcome Negro!");
// Share of today's session: finished blocks (plus the part done of the current one) or minutes, whichever is higher.
function dayShare(extra = 0) { if (!P.start || P.start > todayKey()) return 0; const p = plan(), dn = P.done[todayKey()] || {}, n = p.filter(b => dn[b.id]).length; return Math.min(1, Math.max((n + (n < p.length ? extra : 0)) / p.length, secOn(todayKey()) / 60 / (weekend() ? 90 : 60))); }
// What the companion shows today. Before the course starts it is only a preview.
function share() { if (!P.start) return .5; if (P.start > todayKey()) return .3; const dn = P.done[todayKey()] || {}; return plan().some(b => !dn[b.id] && !b.ok) ? Math.min(.98, dayShare()) : 1; }
function weekDots() { const d = (new Date().getDay() + 6) % 7, mon = addDays(todayKey(), -d); return el("div", { class: "dots", role: "img", "aria-label": tr("Días practicados esta semana") }, [0, 1, 2, 3, 4, 5, 6].map(i => el("span", { class: (secOn(addDays(mon, i)) >= 600 ? "on" : "") + (i === d ? " now" : "") }, (lang === "en" ? "MTWTFSS" : "LMMJVSD")[i]))); }
function viewHoy() {
  if (!P.start) {
    const mon = addDays(todayKey(), (8 - new Date().getDay()) % 7 || 7), inp = el("input", { type: "date", value: mon, "aria-label": tr("Fecha de inicio") });
    return show(el("div", { class: "hero" }, el("div", null, hello(), el("p", null, tr("Tu curso de PTE"))), buddyCard(share())), el("p", null, tr("Una hora de lunes a viernes y hora y media sábado y domingo. Esta versión trae las semanas 1 a 4.")), el("div", { class: "box" }, el("h3", null, tr("¿Cuándo empiezas?")), el("p", { class: "muted" }, tr("Conviene un lunes.")), el("div", { class: "row" }, inp, B(tr("Empezar ese día"), () => { if (inp.value) { startCourse(inp.value); route(); } }), B(tr("Empezar hoy"), () => { startCourse(todayKey()); route(); }, "primary"))), setupNote());
  }
  if (P.start > todayKey()) return show(el("div", { class: "hero" }, el("div", null, hello(), el("p", null, tr`Empiezas el ${fecha(P.start)}`)), buddyCard(share())), el("p", null, tr("Mientras tanto, deja listos los ajustes y prueba el micrófono.")), setupNote(), el("div", { class: "row" }, B(tr("Empezar hoy"), () => { startCourse(todayKey()); route(); }), B(tr("Explorar las tareas"), () => { location.hash = "#tareas"; }, "primary")));
  const dn = P.done[todayKey()] || {}, p = plan(), min = Math.round(secOn(todayKey()) / 60), goal = weekend() ? 90 : 60, isOk = b => dn[b.id] || b.ok, nxt = p.find(b => !isOk(b)), st = streak(), today = share();
  show(el("div", { class: "hero" }, el("div", null, hello(), el("p", null, tr`Semana ${week()}${week() > LAST ? tr(" · repaso") : ""} · día ${dayIdx() + 1}`), nxt ? B(tr`Empezar: ${nxt.t}`, nxt.go, "sun") : el("p", { class: "big" }, tr("Terminaste la sesión de hoy.")), el("p", { class: "bmood" }, mood(today))), buddyCard(today)),
    el("div", { class: "stats" }, el("div", { class: "stat" }, el("b", null, min), el("span", null, tr` / ${goal} min`), el("div", { class: "bar" }, el("i", { style: "width:" + Math.min(100, min / goal * 100) + "%" }))), el("div", { class: "stat streak" }, icon("fire"), el("b", null, st), el("span", null, st === 1 ? tr("día seguido") : tr("días seguidos"))), el("div", { class: "stat" }, weekDots())),
    week() > LAST ? el("p", { class: "box" }, tr("Ya terminaste el contenido nuevo de esta versión. La app sigue escogiendo lo que más te cuesta.")) : null,
    el("h2", null, tr("Sesión de hoy")), el("ol", { class: "plan" }, p.map(b => { const ok = isOk(b); return el("li", { class: (ok ? "ok" : "") + (b === nxt ? " next" : "") }, el("button", { type: "button", onclick: b.go }, el("span", { class: "tick", "aria-hidden": "true" }, ok ? "✓" : ""), el("span", { class: "pt" }, el("b", null, b.t), el("span", { class: "muted small" }, b.s)), el("span", { class: "pm" }, tr`${b.min} min`), ok ? el("span", { class: "sr" }, tr("hecho")) : null)); })),
    el("div", { class: "grid duo" }, el("a", { class: "tcard g-read", href: "#rapido" }, el("span", { class: "tic" }, icon("rapido")), el("b", null, tr("Mejora rápido")), el("span", { class: "muted small" }, tr("Los puntos más fáciles primero"))), el("a", { class: "tcard g-speak", href: "#lab" }, el("span", { class: "tic" }, icon("lab")), el("b", null, tr("Laboratorio de pronunciación")), el("span", { class: "muted small" }, tr("Oye, graba y repite")))),
    examToggle(), setupNote());
  if (!nxt && S.party !== todayKey()) { S.party = todayKey(); saveSettings(); party(tr("Terminaste la sesión de hoy.")); }
}
// Four short questions from the tasks that matter most now. The written summary is left out: it takes 10 minutes alone.
const challenge = () => runSet(ranked().filter(x => !["swt", "es", "sst"].includes(x.k)).slice(0, 4).flatMap(x => pick(x.k, 1, LAST)), { title: tr("Reto de 10 minutos"), exam: false, back: "#rapido" });
const go = h => { location.hash === h ? route() : location.hash = h; };
const fecha = k => keyDate(k).toLocaleDateString(lang === "en" ? "en-AU" : "es-CO", { weekday: "long", day: "numeric", month: "long" });
const examToggle = () => { const i = el("input", { type: "checkbox", checked: S.exam, onchange: () => { S.exam = i.checked; saveSettings(); } }); return el("label", { class: "chk box" }, i, el("span", null, el("b", null, tr("Modo examen")), el("br"), el("span", { class: "muted small" }, tr("El audio suena una vez, el tiempo se acaba solo y las respuestas se revisan al final.")))); };
const setupNote = () => hasAzure() && hasCoach() ? null : el("p", { class: "box warn" }, !hasAzure() ? tr("Falta la clave de voz de Azure: puedes practicar, pero sin transcripción ni guía de pronunciación. ") : tr("Falta el coach: los resúmenes se revisan con una lista. "), el("a", { href: "#ajustes" }, tr("Ir a Ajustes")));

/* ---------- first day check ---------- */
function baseline() {
  const text = "The library is open every day except Sunday. Students can borrow up to ten books at a time, and most of them can be renewed online. If another reader has reserved a book, it must be returned within a week.";
  const ta = el("textarea", { class: "txt", rows: 5, spellcheck: "false", autocorrect: "off", autocapitalize: "off", autocomplete: "off", "aria-label": tr("Copia el texto") }); let c = null;
  const end = () => { const typed = wordCount(ta.value), first = align(text.split(/\s+/).slice(0, typed).join(" "), ta.value), acc = pct(first.filter(x => x.ok).length, first.length); logHist("typing", "t1", acc, { wpm: typed, src: "rules" }); show(el("h1", null, tr`Escritura: ${typed} palabras por minuto`), el("p", null, tr`Precisión: ${acc}%. ${typed < 25 ? tr("Conviene practicar teclado unos minutos por semana.") : tr("Es suficiente para el ensayo si la precisión es buena.")}`), el("p", null, tr("Ahora harás dos textos sin límite de tiempo y luego dos con reloj.")), B(tr("Seguir con Reading"), () => { const q = pick("fibd", 2, 1), r = T.fibd.filter(x => x.w === 2).slice(0, 2).map(item => ({ type: "fibd", item })); runSet(q, { title: tr("Sin tiempo"), exam: false, then: () => runSet(r, { title: tr("Con tiempo"), exam: true, onEnd: () => mark("base") }) }); }, "primary")); };
  ta.addEventListener("input", () => { if (!c) { c = clock(60, end); slot.replaceChildren(c.node); } });
  const slot = el("span", { class: "muted" }, tr("El reloj empieza con la primera letra."));
  show(el("h1", null, tr("Copia este texto")), el("p", { class: "muted" }, tr("Tienes un minuto. Hazlo en el computador si puedes.")), slot, el("p", { class: "passage en nosel" }, text), ta);
}

/* ---------- lessons and tasks ---------- */
function viewTareas() {
  show(el("h1", null, tr("Tareas")), el("p", { class: "muted" }, tr("En orden de prioridad para este curso. Los pesos son promedios publicados por Pearson.")), examToggle(), el("div", { class: "grid" }, Object.entries(TYPES).map(([k, t]) => { const av = lastAvg(k); return el("a", { class: "tcard g-" + t.group, href: "#tarea/" + k }, el("span", { class: "tic" }, icon(t.group)), el("b", null, t.name), el("span", { class: "muted small" }, t.sk), el("span", { class: "small" }, av == null ? tr("Sin intentos") : tr`Últimos intentos: ${av}%`)); })),
    el("h2", null, tr("Lecciones")), [1, 2, 3, 4].map(w => [el("h3", null, tr`Semana ${w}`), el("ul", { class: "list" }, LESSONS.filter(l => l.w === w).map(l => el("li", null, el("a", { href: "#leccion/" + l.id }, (P.lessons[l.id] ? "✓ " : "") + l.title), el("span", { class: "muted small" }, tr`${l.min} min`))))]));
}
function viewTarea(k) {
  if (!TYPES[k]) return viewTareas(); const gen = ["fibd", "fibw", "hiw", "wfd"].includes(k), back = "#tarea/" + k, w = LAST;
  const g = B(tr("Crear una nueva con IA"), async () => { g.disabled = true; g.textContent = tr("Creando…"); try { const it = await generate(k, all(k).map(x => x.title || x.t)); P.gen[k] = [...(P.gen[k] || []), it].slice(-30); save(); runSet([{ type: k, item: it }], { title: tr("Práctica extra"), back }); } catch (e) { toast(tr`No se pudo crear: ${e.message}`); g.disabled = false; g.textContent = tr("Crear una nueva con IA"); } });
  show(el("p", null, el("a", { href: "#tareas" }, tr("← Tareas"))), el("h1", null, TYPES[k].name), el("p", null, TYPES[k].how), el("p", { class: "muted" }, TYPES[k].sk), el("div", { class: "row" }, B(tr("Practicar 3"), () => runSet(pick(k, 3, w), { title: TYPES[k].name, back }), "primary"), B(tr("Practicar 1"), () => runSet(pick(k, 1, w), { title: TYPES[k].name, back })), gen && hasCoach() ? g : null), examToggle(),
    LESSONS.filter(l => l.type === k).map(l => el("p", null, tr("Lección: "), el("a", { href: "#leccion/" + l.id }, l.title))),
    el("ul", { class: "list" }, [...T[k], ...(P.gen[k] || [])].map((x, i) => { const h = tries(k, x.id), l = h[h.length - 1]; return el("li", null, el("button", { type: "button", class: "lk", onclick: () => runSet([{ type: k, item: x }], { title: TYPES[k].name, back }) }, k === "wfd" || k === "rs" ? tr`Oración ${i + 1}` : x.title), el("span", { class: "muted small" }, x.gen ? tr("IA") : tr`semana ${x.w}`, l ? " · " + h.length + (h.length === 1 ? tr(" intento, ") : tr(" intentos, ")) + l.pct + "%" : "")); })));
}
function viewLeccion(id) { const l = LESSONS.find(x => x.id === id); if (!l) return viewTareas(); show(el("p", null, el("a", { href: "#tareas" }, tr("← Tareas"))), el("article", { class: "lesson" }, el("h1", null, l.title), lessonBody(l.body)), el("div", { class: "row" }, B(tr("Entendido"), () => { P.lessons[l.id] = { at: Date.now() }; save(); location.hash = "#hoy"; }, "primary"), all(l.type).length ? B(tr("Practicar una"), () => { P.lessons[l.id] = { at: Date.now() }; save(); runSet(pick(l.type, 1), { title: l.title }); }) : null)); }

/* ---------- spaced review ---------- */
const blanks = c => [...c.ex.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]);
function queue() {
  const today = todayKey(), fresh = CARDS.filter(c => c.w <= wk() && !P.srs[c.id]), newToday = CARDS.filter(c => P.srs[c.id]?.first === today).length;
  return [...CARDS.filter(c => due(c.id)).slice(0, 25), ...fresh.slice(0, Math.max(0, 5 - newToday)), ...weakWords().filter(w => todayKey(new Date(w.at)) !== today).slice(0, 5).map(w => ({ weak: true, ...w }))];
}
function viewRepaso() {
  const q = queue(), n = q.length; let i = 0, good = 0;
  const next = () => {
    if (i >= q.length) { mark("rev"); return show(el("h1", null, n ? tr("Repaso terminado") : tr("Nada pendiente")), el("p", null, n ? tr`${good} de ${n} correctas. Las demás vuelven mañana.` : tr("Vuelve mañana o practica una tarea.")), B(tr("Volver a hoy"), () => { location.hash = "#hoy"; }, "primary")); }
    const c = q[i++], out = el("div", { "aria-live": "polite" }), head = el("p", { class: "muted" }, tr`Repaso · ${i} de ${n}`);
    const answer = (ok, right) => { touch(); react(ok ? 100 : 0); if (ok) good++; if (c.weak) gradeWord(c.w, ok); else { const f = !P.srs[c.id]; grade(c.id, ok); if (f) { P.srs[c.id].first = todayKey(); save(); } } const nb = B(tr("Siguiente →"), next, "primary"); out.replaceChildren(el("div", { class: "box " + (ok ? "goodb" : "badb") }, el("b", null, ok ? tr("Correcto. ") : tr("Era: ")), el("span", { class: "en" }, right)), el("div", { class: "row end" }, c.weak ? null : B(tr("▶ Oír"), () => play({ v: "au", t: c.ex.replace(/[\[\]]/g, "") })), nb)); nb.focus({ preventScroll: true }); };
    const typed = (target, ph) => { const inp = el("input", { class: "txt", type: "text", spellcheck: "false", autocomplete: "off", autocapitalize: "off", autocorrect: "off", placeholder: ph, "aria-label": ph }); let sent = false; const go = () => { if (sent || !inp.value.trim()) return; sent = true; inp.disabled = true; answer(norm(inp.value).join(" ") === norm(target).join(" "), target); }; inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.stopPropagation(); e.preventDefault(); go(); } }); setTimeout(() => inp.focus({ preventScroll: true })); return el("div", { class: "row" }, inp, B(tr("Revisar"), go, "primary")); };
    if (c.weak) return show(head, el("h2", null, tr("Una palabra que fallaste en dictado")), el("p", { class: "passage en" }, c.ctx.split(/\s+/).map(w => norm(w)[0] === c.w ? "_____ " : w + " ")), el("div", { class: "row" }, B(tr("▶ Oír la palabra"), () => play({ v: "au", t: c.w }))), typed(c.w, tr("Escribe la palabra")), out);
    const bl = blanks(c), sent = c.ex.split(/(\[[^\]]+\])/).map(p => p.startsWith("[") ? el("span", { class: "gapr" }, "_____") : p), box = P.srs[c.id]?.box || 0, first = !P.srs[c.id];
    const right = bl.join(" … ");
    show(head, first ? el("span", { class: "chip" }, tr("Nueva")) : null, el("h2", null, c.es), el("p", { class: "passage en" }, sent), box >= 2 && bl.length === 1 ? typed(right, tr("Escribe la expresión")) : el("div", { class: "opts" }, shuffle([right, ...shuffle([...new Set(CARDS.filter(x => x.id !== c.id).map(x => blanks(x).join(" … ")))].filter(x => x !== right)).slice(0, 3)]).map(o => B(o, e => { if (out.firstChild) return; const ok = o === right; e.currentTarget.classList.add(ok ? "goodb" : "badb"); answer(ok, right); }, "opt en"))), out);
  };
  next();
}

/* ---------- progress ---------- */
function viewAvance() {
  const off = Object.entries(P.official).map(([k, v]) => ({ k, ...v })).filter(x => !x.gone).sort((a, b) => a.d < b.d ? 1 : -1), last = off[0], N = { l: "Listening", r: "Reading", w: "Writing", s: "Speaking" };
  const f = Object.fromEntries(Object.keys(N).map(k => [k, el("input", { type: "number", min: 10, max: 90, inputmode: "numeric", "aria-label": N[k] })])), d = el("input", { type: "date", value: todayKey(), max: todayKey(), "aria-label": tr("Fecha") }), kind = el("select", { "aria-label": tr("Tipo") }, el("option", { value: "examen" }, tr("Examen PTE")), el("option", { value: "simulacro" }, tr("Simulacro oficial de Pearson")));
  const voz = P.voice.filter(v => v.type !== "drill" && v.acc != null).slice(-10), av = k => Math.round(voz.reduce((a, x) => a + x[k], 0) / voz.length);
  show(el("h1", null, tr("Avance")), el("h2", null, tr("Puntajes oficiales contra los mínimos")),
    last ? el("div", { class: "grid four" }, Object.keys(N).map(k => { const g = last[k] - MIN[k]; return el("div", { class: "score " + (g >= 0 ? "goodb" : "badb") }, el("span", null, N[k]), el("b", null, last[k]), el("span", { class: "small" }, tr`mínimo ${MIN[k]}${g >= 0 ? tr(" · cumple") : tr` · faltan ${-g}`}`)); })) : el("p", { class: "box" }, tr("Agrega tu último resultado oficial. Se guarda solo en tus dispositivos y en tu Gist secreto.")),
    last ? el("p", { class: "muted small" }, tr`${tr(last.kind)} del ${fecha(last.d)}. Necesitas los cuatro a la vez.`) : null,
    el("details", { class: "box", open: !last }, el("summary", null, tr("Agregar un resultado oficial")), el("div", { class: "form" }, el("label", null, tr("Fecha"), d), el("label", null, tr("Tipo"), kind), Object.keys(N).map(k => el("label", null, N[k], f[k]))), B(tr("Guardar"), () => { const v = Object.fromEntries(Object.keys(N).map(k => [k, Number(f[k].value)])); if (!d.value || Object.values(v).some(x => !(x >= 10 && x <= 90))) return toast(tr("Escribe los cuatro puntajes, de 10 a 90.")); P.official[d.value + "-" + kind.value] = { d: d.value, kind: kind.value, ...v, at: Date.now() }; save(); viewAvance(); }, "primary"), off.length ? el("ul", { class: "list" }, off.map(o => el("li", null, el("span", null, o.d + " · " + tr(o.kind) + " · L" + o.l + " R" + o.r + " W" + o.w + " S" + o.s), B(tr("Borrar"), () => { P.official[o.k] = { d: o.d, gone: true, at: Date.now() }; save(); viewAvance(); })))) : null),
    el("h2", null, tr("Aciertos en la app")), el("p", { class: "muted small" }, tr("Promedio de los últimos 6 intentos. No equivale a un puntaje PTE.")), el("div", { class: "bars" }, Object.entries(TYPES).map(([k, t]) => { const a = lastAvg(k); return el("div", { class: "brow" }, el("span", null, t.name), el("div", { class: "bar" }, el("i", { style: "width:" + (a || 0) + "%" })), el("b", null, a == null ? "—" : a + "%")); })),
    el("h2", null, tr("Guía de voz de Azure")), voz.length ? el("p", null, tr`Últimas ${voz.length} respuestas: pronunciación ${av("acc")}, fluidez ${av("flu")}, ${av("wpm")} palabras por minuto. Es una guía de 0 a 100, no un puntaje PTE.`) : el("p", { class: "muted" }, tr("Aparece cuando grabes respuestas con la clave de Azure puesta.")),
    el("h2", null, tr("Tiempo")), el("p", null, tr`Últimos 7 días: ${Math.round([0, 1, 2, 3, 4, 5, 6].reduce((a, i) => a + secOn(addDays(todayKey(), -i)), 0) / 60)} de 480 minutos.`));
}

/* ---------- settings ---------- */
function viewAjustes() {
  const fld = (k, label, type = "text", hint) => { const i = el("input", { type, value: S[k], autocomplete: "off", autocapitalize: "off", spellcheck: "false", onchange: () => { S[k] = type === "number" ? Math.max(0, Number(i.value) || 0) : i.value.trim(); saveSettings(); } }); return el("label", null, label, i, hint ? el("span", { class: "muted small" }, hint) : null); };
  const test = (label, fn) => { const b = B(label, async () => { b.disabled = true; try { await fn(); toast(tr("Funciona.")); } catch (e) { toast(tr`No funcionó: ${e.message}`); } b.disabled = false; }); return b; };
  const st = el("span", { class: "muted" }, sync.msg); onSync(() => { st.textContent = sync.msg; dot(); });
  const sw = (k, label) => { const i = el("input", { type: "checkbox", checked: S[k] !== false, onchange: () => { S[k] = i.checked; saveSettings(); if (i.checked) react(100); } }); return el("div", null, el("span", { class: "chk" }, i, el("span", null, label))); };
  const start = el("input", { type: "date", value: P.start, onchange: () => { if (start.value) { startCourse(start.value); toast(tr("Fecha guardada.")); } } });
  const backup = () => el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(P)], { type: "application/json" })), download: "pte-lab-progreso-" + todayKey() + ".json" }).click();
  const zero = el("div"), ask0 = () => zero.replaceChildren(el("p", { class: "small" }, tr("Borra intentos, repaso, lecciones, tiempo y fecha de inicio en todos los dispositivos sincronizados.")), B(tr("Empezar de cero…"), () => zero.replaceChildren(el("div", { class: "box badb", role: "alert" }, el("p", null, el("b", null, tr("¿Borrar todo el progreso?"))), el("p", { class: "small" }, tr("Se quedan las claves, los ajustes, los puntajes oficiales y el gasto del mes. Solo podrás recuperarlo si antes descargas una copia.")), el("div", { class: "row" }, B(tr("Descargar una copia"), backup), B(tr("Cancelar"), ask0), B(tr("Sí, borrar"), () => { resetProgress(); pull(); toast(tr("Listo: el progreso está en cero.")); location.hash = "#hoy"; }, "primary"))))));
  ask0();
  const file = el("input", { type: "file", accept: "application/json", hidden: true, onchange: async () => { try { const j = JSON.parse(await file.files[0].text()); if (j.v !== 1 || !j.hist) throw 0; j.epoch = P.epoch; replaceP(merge(P, j)); save(); toast(tr("Progreso recuperado.")); } catch (e) { toast(tr("Ese archivo no es una copia válida.")); } } });
  show(el("h1", null, tr("Ajustes")), el("p", { class: "muted" }, tr("Las claves se guardan solo en este dispositivo. Nunca van al repositorio ni al Gist.")),
    el("section", { class: "box form1" }, el("h2", null, tr("Tú y la app")), sw("fun", tr("Reacciones y celebraciones")), sw("sound", tr("Sonidos de acierto y error"))),
    el("section", { class: "box form1" }, el("h2", null, tr("Voz de Azure")), fld("azureKey", tr("Clave"), "password"), fld("region", tr("Región")), test(tr("Probar la voz"), testAzure)),
    el("section", { class: "box form1" }, el("h2", null, "Coach (Azure OpenAI)"), fld("aoaiEndpoint", "Endpoint", "url"), fld("aoaiKey", tr("Clave"), "password"), fld("aoaiDeploy", tr("Nombre del deployment")), test(tr("Probar el coach"), async () => { if (!hasCoach()) throw new Error(tr("faltan datos")); await ask("Reply with OK.", "Test"); })),
    el("section", { class: "box form1" }, el("h2", null, tr("Sincronizar dispositivos")), el("p", { class: "small" }, tr("Usa un token de tu propia cuenta de GitHub con permiso solo de gist.")), fld("ghToken", "Token", "password"), el("div", { class: "row" }, B(tr("Sincronizar ahora"), pull, "primary"), st)),
    el("section", { class: "box form1" }, el("h2", null, tr("Límite de gasto")), el("p", { class: "small" }, tr`Este mes: ${Math.round(used("mic") / 60)} min de voz, ${used("ai")} revisiones del coach y ${used("tts")} caracteres de voz en vivo.`), fld("micCap", tr("Horas de voz al mes"), "number", tr("Al llegar al límite sigues grabando, pero sin análisis.")), fld("aiCap", tr("Revisiones del coach al mes"), "number")),
    el("section", { class: "box form1" }, el("h2", null, tr("Curso")), el("label", null, tr("Fecha de inicio"), start), el("div", { class: "row" }, B(tr("Descargar mi progreso"), backup), B(tr("Recuperar una copia"), () => file.click()), file), el("h3", null, tr("Empezar de cero")), zero));
}

/* ---------- shell ---------- */
const dot = () => { const d = $("#sync"); d.className = "dot " + sync.state; d.title = sync.msg; };
function route() {
  if (fresh) return location.reload();
  const [h, a] = (location.hash || "#hoy").slice(1).split("/");
  const V = { hoy: viewHoy, tareas: viewTareas, repaso: viewRepaso, avance: viewAvance, ajustes: viewAjustes, tarea: () => viewTarea(a), leccion: () => viewLeccion(a), sonido: () => go("#lab/" + a), rapido: () => boost(a, { T, CARDS, BOOST, show, challenge, go }), lab: () => lab(a, { DRILLS, LAB, show, drill, go }) };
  (V[h] || viewHoy)(); const tab = { tarea: "tareas", leccion: "tareas", sonido: "lab" }[h] || h;
  document.querySelectorAll("nav a, .gear").forEach(n => { n.getAttribute("href") === "#" + tab ? n.setAttribute("aria-current", "page") : n.removeAttribute("aria-current"); });
}
function chrome() {
  document.documentElement.lang = lang; document.querySelectorAll("nav a, .gear").forEach(n => { const l = tr(n.textContent.trim()); n.replaceChildren(icon(n.hash.slice(1)), el("span", null, l)); }); $("nav").setAttribute("aria-label", tr("Principal"));
  document.querySelectorAll(".lang button").forEach(b => { const on = b.value === lang; b.setAttribute("aria-pressed", on); b.addEventListener("click", () => { if (on) return; $(".sethead") ? toast(tr("Sal de la práctica para cambiar el idioma.")) : setLang(b.value); }); });
}
async function boot() {
  chrome();
  try { [T, CARDS, DRILLS, LESSONS, LAB, BOOST] = await Promise.all(["tasks", "cards", "drills", "lessons", "lab", "boost"].map(async f => { const r = await fetch("content/" + f + ".json", { cache: "no-cache" }); if (!r.ok) throw new Error(f); return r.json(); })); if (lang === "en") localize({ tasks: T, cards: CARDS, drills: DRILLS, lessons: LESSONS }, await (await fetch("content/en.json", { cache: "no-cache" })).json()); }
  catch (e) { app.replaceChildren(el("p", { class: "box badb" }, tr("No pude cargar el contenido. Revisa la conexión y vuelve a abrir la app."))); return; }
  await loadManifest(); addEventListener("hashchange", route); onSync(dot); route(); startClock(); initSync();
  if ("serviceWorker" in navigator) {
    // A new version takes over by itself: at once if nothing is in progress, or on the next screen.
    const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener("controllerchange", () => { if (!had) return; fresh = true; if (!$(".sethead, .stage, .rec.live, textarea, input:focus")) location.reload(); });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") r.update().catch(() => {}); })).catch(() => {});
  }
}
boot();
