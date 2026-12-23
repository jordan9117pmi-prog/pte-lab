// The 12-week plan: what each day holds, the trick of the day and the reminder for each task. schedule() is pure and tested.
import { tr } from "./i18n.js";
export const LAST = 12;

// Trainers in "Mejora rápido": [page, task]. The trick of the day walks through all of them.
export const TRAINERS = [["imagenes", "di"], ["combinaciones", "fibd"], ["resumen", "swt"], ["flow", "ra"], ["variantes", "wfd"], ["ensayo", "es"], ["trucos", "fibd"], ["situacion", "st"], ["orden", "ro"], ["discusion", "sgd"], ["conferencia", "rl"], ["audio", "sst"]];
export const trainerName = id => ({ imagenes: tr("Una plantilla para toda imagen"), combinaciones: tr("Combinaciones de palabras"), resumen: tr("Dos ideas, una oración"), flow: tr("Salta y sigue"), variantes: tr("¿Dudas? Escribe las variantes"), ensayo: tr("Una estructura para todo ensayo"), trucos: tr("Trucos para descartar"), situacion: tr("Usa el texto y cumple"), orden: tr("Sigue las conexiones"), discusion: tr("Una oración, tres palabras"), conferencia: tr("De palabras sueltas a frases"), audio: tr("Inicio, mitad y final") }[id]);
// These end with one full answer; the others are quizzes and need three.
export const enough = (id, n, pct) => ["imagenes", "resumen", "ensayo", "situacion", "discusion", "conferencia", "audio"].includes(id) ? pct >= 60 : n >= 3;
// Trainers not done yet come first; then they rotate.
export function trickOf(P, today, days) { const done = P.done[today]?.trick; if (typeof done === "string") return done; const left = TRAINERS.find(([id]) => !P.seen["t-" + id]); return (left || TRAINERS[days % TRAINERS.length])[0]; }

// One reminder before each question, and the same one to check afterwards.
export const tip = type => ({
  swt: tr("Dos ideas del texto unidas con although, because o so. Una sola oración, con punto final."),
  di: tr("Los seis pasos de siempre: tipo, partes, lo más alto, lo más bajo, un detalle y Overall."),
  fibd: tr("Mira la palabra de antes y la de después: casi siempre van en pareja."),
  fibw: tr("Primero decide qué falta: ¿nombre, verbo o adjetivo? Luego elige."),
  wfd: tr("Escribe todo lo que recuerdes y revisa la -s y la -ed. Si dudas, pon las variantes."),
  hiw: tr("Sigue el texto con el dedo o el cursor y marca solo lo que oíste distinto."),
  rl: tr("Palabras sueltas en el papel; al hablar, una frase corta para cada una."),
  sgd: tr("Una idea completa, tres palabras sueltas. Une con One speaker, Another speaker, In the end."),
  es: tr("Cuatro párrafos: opinión, razón con ejemplo, otra razón con ejemplo y cierre."),
  ro: tr("Busca la frase que no depende de otra. Después sigue this, they, however."),
  sst: tr("Inicio, mitad y final: una frase para cada parte, entre 50 y 70 palabras."),
  st: tr("Saluda, usa las palabras del texto cambiando you por I, da una razón y cierra."),
  rs: tr("Arranca enseguida y no te frenes. Si es larga, asegura la primera mitad."),
  ra: tr("Elige máximo 2 palabras difíciles, pronuncia los finales y no vuelvas atrás."),
  as: tr("Una o dos palabras bastan. Si no sabes, di algo y sigue."),
  mr: tr("Lee la pregunta antes que el texto. No resta: marca siempre una."),
  mm: tr("Marca solo la que tengas clara. Una marcada mal resta."),
  ls: tr("Lee las opciones antes de que empiece el audio. No resta: marca siempre una."),
  lm: tr("Marca solo la que tengas clara. Una marcada mal resta."),
  hc: tr("Descarta el resumen que cambia un dato. No resta: marca siempre uno."),
  sm: tr("Piensa en el tema y en la última palabra que oíste. Marca siempre una."),
  lf: tr("Mira los huecos antes del audio y piensa qué tipo de palabra falta.")
})[type];

// Exam times. official: from Pearson's test format pages (checked 23 Dec 2026); the others are this app's suggestion, because Pearson publishes no limit per question.
export const TIMES = {
  ra: { official: true, prep: 35, secs: 40 }, rs: { official: true, secs: 15 }, di: { official: true, prep: 25, secs: 40 }, rl: { official: true, prep: 10, secs: 40 }, as: { official: true, secs: 10 }, sgd: { official: true, prep: 10, secs: 120 }, st: { official: true, prep: 10, secs: 40 },
  swt: { official: true, secs: 600 }, es: { official: true, secs: 1200 }, sst: { official: true, secs: 600 },
  fibd: { secs: 120 }, fibw: { secs: 75 }, ro: { secs: 100 }, mr: { secs: 75 }, mm: { secs: 90 }, wfd: { secs: 45 }, hiw: { secs: 10 }, ls: { secs: 25 }, lm: { secs: 25 }, hc: { secs: 25 }, sm: { secs: 25 }, lf: { secs: 20 }
};
const span = s => s < 60 ? tr`${s} s` : s % 60 ? tr`${Math.floor(s / 60)} min ${s % 60} s` : tr`${s / 60} min`;
export function timeText(type) {
  const t = TIMES[type], base = t.official ? (t.prep ? tr`Límite del examen: ${span(t.prep)} para prepararte y ${span(t.secs)} para responder.` : tr`Límite del examen: ${span(t.secs)}.`) : tr`Tiempo sugerido por esta app: ${span(t.secs)}. Pearson no publica un límite por pregunta.`;
  return base + (type === "ra" ? tr(" Pearson da de 30 a 40 según el texto.") : type === "sst" ? tr(" Incluye el audio.") : "");
}
export const voiceTask = type => ["ra", "rs", "di", "rl", "as", "sgd", "st"].includes(type);
// How a finished exam question used its time.
export function timeUsed(type, r) {
  const t = TIMES[type], out = []; if (voiceTask(type)) { if (r.onset != null) out.push(tr`empezó a los ${r.onset} s`); if (r.secs) out.push(tr`habló ${span(r.secs)} de ${span(t.secs)}`); }
  else if (r.secs) out.push(tr`usó ${span(r.secs)} de ${span(t.secs)}` + (t.official ? "" : tr(" sugeridos")), r.secs >= t.secs ? (t.official ? tr("se acabó el tiempo") : tr("pasó el sugerido")) : "");
  return out.filter(Boolean).join(" · ");
}

const SHORT = [["as", 5], ["mr", 1], ["mm", 1], ["ls", 1], ["lm", 1], ["hc", 1], ["sm", 1], ["lf", 1]];
const FOCUS = { swt: 1, es: 1, sst: 1, sgd: 1, rl: 2, di: 2, st: 2, ra: 2, rs: 5, fibd: 3, fibw: 3, ro: 2, wfd: 6, hiw: 2 };
// Question counts from Pearson's Score Guide (lower end), split over the two weekend days.
export const MOCK_A = [["ra", 6], ["rs", 10], ["di", 5], ["rl", 2], ["as", 5], ["sgd", 2], ["st", 2], ["swt", 1], ["es", 1]];
export const MOCK_B = [["fibd", 5], ["mm", 2], ["ro", 2], ["fibw", 4], ["mr", 2], ["sst", 1], ["lm", 2], ["lf", 2], ["hc", 2], ["ls", 2], ["sm", 1], ["hiw", 2], ["wfd", 3]];
export const MOCK_SHORT = [["swt", 1], ["ra", 3], ["rs", 4], ["di", 3], ["rl", 2], ["sgd", 1], ["st", 2], ["fibd", 3], ["ro", 2], ["fibw", 3], ["sst", 1], ["hiw", 2], ["wfd", 3]];

// w: course week; wd: weekday, Monday 0; first: first day ever; lesson/drill: may be empty; lowRead: Reading is far below; worst: weakest tasks.
export function schedule({ w, wd, first = false, lesson = null, drill = null, lowRead = false, worst = [] }) {
  const we = wd > 4, even = wd % 2 === 0, out = [{ id: "rev", kind: "rev", min: 10 }], set = (id, min, t, mix, x = {}) => ({ id, kind: "set", min, t, mix, ...x });
  const read = (min, mix, x) => set("read", min, tr("Reading y escritura"), mix, x), speak = (min, mix, x) => set("speak", min, "Speaking", mix, x), listen = (min, mix, x) => set("listen", min, tr("Listening y dictado"), mix, x);
  const trick = { id: "trick", kind: "trick", min: 5 }, les = lesson ? [{ id: "les-" + lesson.id, kind: "lesson", min: lesson.min, lesson }] : [], less = lesson ? lesson.min : 0;
  if (w <= 4) {
    if (w === 3 && wd === 6) return [...out, trick, set("timed", 20, tr("Reading cronometrado"), [["fibd", 4], ["fibw", 4]], { exam: true, note: tr("Un solo reloj para todo el bloque") }), speak(25, [["di", 3]], { drill }), listen(20, [["wfd", 10], ["hiw", 2]])];
    if (w === 4 && wd === 5) return [...out, set("mock", 70, tr("Simulacro corto"), MOCK_SHORT, { exam: true, note: tr("Trece tareas en modo examen, sin el ensayo. Mejor en el computador.") }), listen(10, [["wfd", 8]])];
    if (first) out.push({ id: "base", kind: "base", min: 10 });
    const r = we ? [[even ? "es" : "swt", 1], ["fibd", 2], ["fibw", 2]] : even ? [["swt", 1], ["fibd", 1]] : [["fibd", 2], ["fibw", 2], ["ro", 2]];
    const s = w === 4 ? (we ? [["di", 1], ["sgd", 1], ["rl", 1]] : even ? [["sgd", 1]] : [["rl", 1], ["st", 2]]) : we ? [["di", 2], ["ra", 2], ["rs", 6]] : even ? [["di", 1], ["rs", 6]] : [["di", 1], ["st", 1], ["ra", 2]];
    return [...out, ...les, trick, read((we ? 35 : 20) - less, r), speak(we ? 25 : 15, s, { drill: !we && w === 4 && even ? null : drill }), listen(we ? 15 : 10, we && wd === 5 ? [["sst", 1], ["wfd", 5], ["hiw", 1]] : w >= 3 ? [["wfd", we ? 8 : 5], ["hiw", we ? 2 : 1]] : [["wfd", we ? 10 : 6]])];
  }
  if (w === 12) { // light week: keep the habit, arrive rested
    if (we) return [...out, trick, speak(15, [["ra", 1], ["di", 1], ["rs", 5]]), listen(10, [["wfd", 5]])];
    return [...out, ...les, trick, read(15, even ? [["fibd", 2], ["fibw", 1]] : [["swt", 1]]), speak(15, even ? [["di", 1], ["rs", 5], ["ra", 1]] : [["rl", 1], ["sgd", 1], ["st", 1]]), listen(10, [["wfd", 5], ["hiw", 1]])];
  }
  // checkpoints
  if ((w === 6 && wd === 5) || (w === 10 && wd === 6)) return [...out, { id: "sim", kind: "sim", min: 90, n: w === 6 ? 1 : 2 }, listen(10, [["wfd", 8]])];
  if ((w === 9 || w === 11) && wd === 5) return [...out, set("mockA", 70, tr("Simulacro completo: Speaking y Writing"), MOCK_A, { exam: true, note: tr("Mañana haces Reading y Listening. Computador, audífonos y sin pausas.") }), listen(10, [["wfd", 8]])];
  if ((w === 9 || w === 11) && wd === 6) return [...out, set("mockB", 65, tr("Simulacro completo: Reading y Listening"), MOCK_B, { exam: true, note: tr("La segunda mitad del examen, con reloj.") }), speak(15, [["di", 2]], { drill })];
  if (w === 8 && wd === 6) return [...out, trick, set("timed", 25, tr("Reading cronometrado"), [["fibd", 5], ["ro", 2], ["fibw", 4]], { exam: true, note: tr("Un solo reloj para todo el bloque") }), speak(25, [["rl", 1], ["di", 2], ["rs", 5]], { drill }), listen(20, [["sst", 1], ["wfd", 6]])];
  const more = lowRead ? [["fibd", 1], ["fibw", 1]] : [];
  const R = [[["swt", 1], ["fibd", 2], ["ro", 1]], [["fibd", 3], ["fibw", 2], ["ro", 1]], [["swt", 1], ["fibd", 2], ["fibw", 1]], [["fibd", 2], ["fibw", 2], ["ro", 2]], [["swt", 1], ["fibd", 2], ["fibw", 1]], [["es", 1], ["fibd", 3], ["fibw", 2]], [["swt", 1], ["fibd", 3], ["fibw", 2], ["ro", 2]]][wd];
  const V = [[["di", 1], ["rs", 5]], [["rl", 1], ["ra", 2]], [["sgd", 1], ["di", 1]], [["st", 2], ["rs", 5]], [["rl", 1], ["di", 1], ["ra", 1]], [["di", 2], ["sgd", 1], ["st", 1], ["rs", 5]], [["rl", 1], ["ra", 2], ["di", 1], ["rs", 6]]][wd];
  const H = [[["wfd", 6], ["hiw", 1]], [["sst", 1]], [["wfd", 6], ["hiw", 1]], [["wfd", 6], ["hiw", 1]], [["wfd", 5], ["hiw", 1]], [["sst", 1], ["wfd", 4]], [["wfd", 10], ["hiw", 2]]][wd];
  let a = read((we ? 35 : 20) - less, [...R, ...more]), b = speak(we ? 25 : 15, V, { drill }), c = listen(we ? 15 : 10, H);
  if ((w === 5 || w === 11) && wd === 3) b = speak(15, [["ra", 1], ["rs", 4], ["di", 2], ["rl", 1], ["st", 1]], { exam: true, t: tr("Speaking cronometrado"), note: tr("Como en el examen: sin repetir y sin parar") });
  if (w === 7 && (wd === 2 || wd === 5)) a = read(we ? 35 : 25, we ? [["es", 1], ["fibd", 3], ["fibw", 2]] : [["es", 1]], { exam: true, t: tr("Ensayo cronometrado"), note: tr("Veinte minutos por reloj, con tu estructura") });
  if (wd === 2 && [5, 6, 8, 9, 10].includes(w)) a = read(25, [["es", 1], ["fibd", 1]]);
  if (w === 11 && wd === 1) a = read(25, [["fibd", 5], ["ro", 2], ["fibw", 4]], { exam: true, t: tr("Reading cronometrado"), note: tr("Un solo reloj para todo el bloque") });
  if (w >= 9 && w <= 11 && wd === 1) c = set("short", 12, tr("Las ocho tareas cortas"), SHORT);
  if (w >= 9 && w <= 11 && wd === 3) c = listen(12, [["sst", 1]]);
  if (w === 10 && worst.length && [1, 3, 5].includes(wd)) a = set("read", we ? 35 : 25, tr("Tus tres tareas más bajas"), worst.slice(0, 3).map(k => [k, FOCUS[k] || 1]));
  return [...out, ...les, trick, a, b, c];
}
