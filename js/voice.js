// What to do next with the voice: endings, rhythm and pauses. Built from Azure's word data; the limits are this app's, not Pearson's.
import { el } from "./util.js";
import { play } from "./speech.js";
import { voiceNotes } from "./score.js";
import { tr } from "./i18n.js";

export function voiceBox(r) {
  const n = voiceNotes(r), out = [], on = r.onset;
  if (on != null) out.push(on <= 2 ? ["good", tr`Empezaste a los ${on} segundos. Meta: antes de 2, con el micrófono ya abierto.`] : ["bad", tr`Empezaste a los ${on} segundos. Meta: antes de 2, con el micrófono ya abierto. A los 3 el micrófono se cierra.`]);
  if (r.cut) out.push(["bad", tr("El micrófono se cerró porque paraste 3 segundos. Si no sabes qué decir, cierra con una frase corta.")]);
  if (n.weak.length) out.push(["bad", tr("Estos finales casi no se oyeron. Dilos pegados a la palabra que sigue:"), n.weak]);
  else if (n.ends >= 3) out.push(["good", tr`Se oyeron tus finales en -s y -ed: ${n.ends} palabras.`]);
  if (n.pace === "slow") out.push(["bad", tr`Vas a ${r.wpm} palabras por minuto: une las palabras cortas y di la frase como una sola pieza.`]);
  if (n.pace === "fast") out.push(["bad", tr`Vas a ${r.wpm} palabras por minuto. Baja un poco: ganas claridad y no pierdes fluidez.`]);
  if (n.pace === "good") out.push(["good", tr`Buen ritmo: ${r.wpm} palabras por minuto.`]);
  if (!r.cloud || !r.words.length) ; else if (r.pauses > 2) out.push(["bad", tr("Muchas pausas largas. Si no encuentras la palabra, usa una más fácil y sigue.")]);
  else if (r.words.length > 25) out.push(["good", tr("Hablaste de corrido. Eso es lo que más ayuda.")]);
  return out.length ? el("div", { class: "box" }, el("h3", null, tr("Tu voz")), el("ul", { class: "tips" }, out.map(([c, t, w]) => el("li", { class: c }, t, w ? el("div", { class: "row" }, w.map(x => el("button", { type: "button", class: "btn", onclick: () => play({ v: "au", t: x }, { rate: .75 }) }, "▶ " + x))) : null))),
    !r.cloud ? null : el("p", { class: "muted small" }, tr("La entonación no la mide esta app. Escúchate: la voz debe bajar al terminar cada frase."))) : null;
}
