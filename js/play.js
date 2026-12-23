// Games that train the same points as the exam: a 60 second sprint against your own record, and an echo for rhythm.
import { el, shuffle, todayKey } from "./util.js";
import { P, save, grade, due } from "./store.js";
import { play, voiced } from "./speech.js";
import { kit } from "./tasks.js";
import { react, icon, party } from "./fun.js";
import { rhythm } from "./score.js";
import { tr } from "./i18n.js";

export const record = () => Math.max(0, ...Object.values(P.games));
const gap = "_____", blank = c => [...c.ex.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]).join(" … ");

// Expressions he has already studied, tricks and word endings, mixed. Pure except for the shuffle.
export function deck(CARDS, BOOST, srs) {
  const met = CARDS.filter(c => srs[c.id]), cards = met.length >= 12 ? met : CARDS.slice(0, 40), all = [...new Set(CARDS.map(blank))];
  const a = cards.map(c => ({ id: srs[c.id] ? c.id : "", hint: c.es, s: c.ex.replace(/\[[^\]]+\]/g, gap), right: blank(c), wrong: shuffle(all.filter(x => x !== blank(c) && x.split(" ").length === blank(c).split(" ").length)).slice(0, 2) })).filter(q => q.wrong.length === 2);
  const b = [...BOOST.ends.map(([s, right, wrong]) => ({ s: s.replace("___", gap), right, wrong: [wrong] })), ...BOOST.tricks.flatMap(t => t.q.map(q => ({ s: q.s.replace("___", gap), right: q.o[0], wrong: shuffle(q.o.slice(1)).slice(0, 2) })))];
  const x = shuffle(a), y = shuffle(b), out = []; while (x.length || y.length) out.push(...x.splice(0, 1), ...y.splice(0, 1)); return out;
}

export function sprint({ CARDS, BOOST, show, go }) {
  const back = el("p", null, el("a", { href: "#hoy" }, tr("← Hoy"))), box = el("div", { class: "stage" }), best = record();
  const start = () => {
    show(back, box); const q = deck(CARDS, BOOST, P.srs), missed = []; let i = 0, good = 0, over = false;
    const c = kit.clock(60, end), pts = el("b", { class: "big" }, "0"), ask = el("div"), ok = kit.alive();
    function end() {
      if (over) return; over = true; c.off(); const k = todayKey(), old = record(); P.games[k] = Math.max(P.games[k] || 0, good); save();
      if (good > old && old) party(tr`Nuevo récord: ${good}`); else react(good >= Math.max(8, old * .8) ? 100 : good >= 5 ? 70 : 40);
      box.replaceChildren(el("h1", null, good === 1 ? tr("1 acierto") : tr`${good} aciertos`), el("p", null, good > old ? tr("Es tu mejor marca.") : tr`Tu récord es ${old}.`), missed.length ? el("div", { class: "box" }, el("h3", null, tr("Para la próxima")), el("ul", { class: "en" }, missed.slice(0, 6).map(x => el("li", null, x.s.replace(gap, "[" + x.right + "]").replaceAll(gap, "").replace(/\[|\]/g, ""))))) : null, el("div", { class: "row" }, kit.btn(tr("Otra vez"), start, "primary"), kit.btn(tr("Volver a hoy"), () => go("#hoy"))));
    }
    const next = () => {
      if (over || !ok()) return; const x = q[i++ % q.length]; let done = false;
      ask.replaceChildren(el("p", { class: "muted small" }, x.hint || " "), el("p", { class: "passage en" }, x.s), el("div", { class: "opts" }, shuffle([x.right, ...x.wrong]).map(t => { const b = kit.btn(t, () => {
        if (done || over) return; done = true; const right = t === x.right; b.classList.add(right ? "goodb" : "badb");
        if (right) { good++; pts.textContent = good; if (x.id && due(x.id)) grade(x.id, true); } else { missed.push(x); if (x.id) grade(x.id, false); [...b.parentNode.children].find(n => n.textContent === x.right).classList.add("goodb"); }
        setTimeout(next, right ? 220 : 1800);
      }, "opt en"); return b; })));
    };
    box.append(el("div", { class: "row between" }, el("span", null, pts, " ", tr("aciertos")), c.node), ask); next();
  };
  show(back, el("h1", null, tr("Contrarreloj")), el("p", null, tr("60 segundos. Escoge la palabra que falta y sigue. Entrena parejas de palabras y finales como la -s y la -ed.")), el("div", { class: "box" }, el("b", null, best ? tr`Tu récord: ${best}` : tr("Todavía no tienes récord.")), el("p", { class: "muted small" }, tr("Una expresión que falles vuelve en tu repaso."))), kit.btn(tr("Empezar"), start, "primary"));
}

/* ---- echo: copy the rhythm of a sentence ---- */
const SMALL = new Set("a an the of to in on at for from by with and or but as if that this is are was were be been has have had will would can could may do does did it its their his her they he she we you i not than there".split(" "));
export function echo(items, { show, go }) {
  const box = el("div", { class: "stage" }), list = shuffle(items).slice(0, 5); let i = 0, kept = 0;
  const next = () => {
    if (i >= list.length) { if (kept >= 4) party(tr("Llevas buen ritmo.")); return box.replaceChildren(el("h2", null, tr`${kept} de ${list.length} al ritmo del modelo`), el("div", { class: "row" }, kit.btn(tr("Otras 5"), () => echo(items, { show, go }), "primary"), kit.btn(tr("Practicar Repeat Sentence"), () => go("#tarea/rs")))); }
    const it = list[i++], seg = { v: it.v, t: it.t }, ok = kit.alive(), foot = el("div", { "aria-live": "polite" }); let frame = 0, model = null;
    const ws = it.t.split(/\s+/).map(w => el("span", { class: "ew" + (SMALL.has(w.toLowerCase().replace(/[^a-z']/g, "")) ? "" : " strong") }, w)), size = ws.map(n => n.textContent.length + (n.classList.contains("strong") ? 3 : 0)), all = size.reduce((a, b) => a + b, 0);
    const span = voiced(seg).then(x => { model = x; return x; }).catch(() => null);
    const light = async () => {
      const m = await span; let t0 = 0; cancelAnimationFrame(frame);
      const step = () => { if (!ok()) return; const p = Math.max(0, ((performance.now() - t0) / 1000 - m.from) / (m.to - m.from)) * all; let sum = 0; ws.forEach((n, k) => { n.classList.toggle("on", p >= sum && p < sum + size[k]); sum += size[k]; }); if (p < all) frame = requestAnimationFrame(step); };
      try { await play(seg, { onStart: () => { if (m) { t0 = performance.now(); step(); } } }); } catch (e) { foot.replaceChildren(tr("No hay audio disponible.")); }
      cancelAnimationFrame(frame); ws.forEach(n => n.classList.remove("on"));
    };
    const say = () => kit.recorder(foot, 12, ok, r => {
      const mine = r.span || 0, len = model ? model.to - model.from : 0, v = rhythm(mine, len), top = Math.max(mine, len) || 1, row = (l, s) => el("div", { class: "brow" }, el("span", null, l), el("div", { class: "bar" }, el("i", { style: "width:" + s / top * 100 + "%" })), el("b", null, s.toFixed(1) + " s"));
      if (v === "good") kept++; if (v) react(v === "good" ? 100 : 65);
      foot.replaceChildren(el("div", { class: "box" }, r.url ? el("audio", { controls: true, src: r.url }) : null, v ? [row(tr("Modelo"), len), row(tr("Tú"), mine), el("p", null, { good: tr("Mismo ritmo. Ahora fíjate en que la voz baje al final."), slow: tr("Vas más lento: junta las palabras pequeñas con la que sigue."), fast: tr("Vas más rápido: alarga las palabras marcadas y di sus finales.") }[v])] : el("p", null, tr("No alcancé a medir tu voz. Escúchate y compara con el modelo.")), el("p", { class: "muted small" }, tr("Compara la duración, no la pronunciación. No es un puntaje PTE."))), el("div", { class: "row end" }, kit.btn(tr("Repetir"), say), kit.btn(i < list.length ? tr("Siguiente →") : tr("Terminar"), next, "primary")));
    }, () => next(), it.t);
    box.replaceChildren(el("p", { class: "muted" }, i + " / " + list.length), el("p", { class: "passage en echo" }, ws.map(n => [n, " "])), el("div", { class: "row" }, kit.btn(tr("▶ Oír el ritmo"), light, "primary"), kit.btn(tr("Decirla igual"), say)), foot);
  };
  show(el("p", null, el("a", { href: "#lab" }, "← " + tr("Laboratorio"))), el("h1", null, tr("Eco")), el("p", null, tr("Oye la frase mientras se iluminan las palabras. Alarga las que están en negrita, pasa suave por las pequeñas y dila con el mismo ritmo.")), box); next();
}

/* ---- medals and sharing ---- */
export const medalName = id => ({ d1: tr("Primer día"), s3: tr("3 días seguidos"), s7: tr("7 días seguidos"), s21: tr("21 días seguidos"), e50: tr("50 ejercicios"), e200: tr("200 ejercicios"), e640: tr("Todos los ejercicios"), x100: tr("100 expresiones"), t12: tr("Los 12 trucos"), f20: tr("20 respuestas fluidas"), g25: tr("25 en contrarreloj"), m2: tr("Simulacro completo") }[id]);
export const medalGrid = list => el("div", { class: "medals" }, list.map(m => el("div", { class: "medal" + (m.got ? " got" : "") }, icon(m.icon), el("b", null, medalName(m.id)), el("span", { class: "small" }, m.got ? tr("Lograda") : m.n + " / " + m.goal))));
// WhatsApp opens with the text ready; he chooses who gets it and presses send. No scores go in.
export function shareLink({ pct, streak, week }, on = true) {
  const best = record(), t = [!week ? tr`Estoy preparando mi PTE: ${pct}% del curso completado.` : tr`Voy en la semana ${week} de mi curso de PTE: ${pct}% completado.`, streak > 1 ? tr`Llevo ${streak} días seguidos.` : "", best ? tr`Mi récord en el contrarreloj es ${best}.` : ""].filter(Boolean).join(" ");
  return el(on ? "a" : "div", !on ? { class: "wshare off", "aria-disabled": "true" } : { class: "wshare", href: "https://wa.me/?text=" + encodeURIComponent(t), target: "_blank", rel: "noopener" }, icon("whatsapp", "ic wa"), el("span", null, el("b", null, tr("Compartir mi progreso por WhatsApp")), el("span", { class: "small" }, on ? tr`Mensaje: "${t}"` : tr("Se activa con tu primer ejercicio."))));
}
