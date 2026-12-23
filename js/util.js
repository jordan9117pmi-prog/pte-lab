// Shared helpers. voiceName(), plain() and audioId() are used by tools/gen-audio.mjs too.
export const VOICES = { au: "en-AU-NatashaNeural", uk: "en-GB-RyanNeural", ukf: "en-GB-SoniaNeural", us: "en-US-GuyNeural", usf: "en-US-JennyNeural" };
export const voiceName = v => VOICES[v] || VOICES.au;
export const plain = s => String(s ?? "").replace(/\s+/g, " ").trim();
export function fnv(str) {
  const b = new TextEncoder().encode(str); let h = 0x811c9dc5;
  for (let i = 0; i < b.length; i++) { h ^= b[i]; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, "0");
}
export const audioId = (text, v) => fnv(voiceName(v) + "|" + plain(text));

export const $ = (s, r = document) => r.querySelector(s);
// Children are always added as text, so model answers or AI replies can never inject markup.
export function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) n.append(k.nodeType ? k : String(k));
  return n;
}
export function svg(tag, attrs, ...kids) {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
  for (const k of kids.flat(Infinity)) if (k != null) n.append(k.nodeType ? k : String(k));
  return n;
}
export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function todayKey(d = new Date()) { const p = n => String(n).padStart(2, "0"); return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()); }
export const keyDate = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (k, n) => { const d = keyDate(k); d.setDate(d.getDate() + n); return todayKey(d); };
export const daysBetween = (a, b) => Math.round((keyDate(b) - keyDate(a)) / 864e5);
export const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
export function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
export function toast(msg) {
  let t = $("#toast"); if (!t) { t = el("div", { id: "toast", role: "status" }); document.body.append(t); }
  t.textContent = msg; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 2800);
}
