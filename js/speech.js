// Audio out (saved MP3, live Azure voice, device voice) and audio in (recording + Azure speech assessment).
import { tr } from "./i18n.js";
import { S, addUse, micLeft } from "./store.js";
import { voiceName, plain, audioId, toast } from "./util.js";
import { norm, delivery } from "./score.js";

let have = new Set();
export async function loadManifest() { try { have = new Set((await (await fetch("audio/manifest.json", { cache: "no-cache" })).json()).files || []); } catch (e) {} }
export const hasAzure = () => !!(S.azureKey && S.region);
const host = () => S.region.trim().toLowerCase().replace(/[^a-z0-9]/g, "");

/* ---------- playback ---------- */
const player = new Audio(); player.preload = "auto";
let ended = null; // resolves the current playback, also when it is stopped
let unlocked = false;
function silent() { const n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, s) => [...s].forEach((c, i) => b[o + i] = c.charCodeAt(0));
  w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true); b.fill(128, 44); return URL.createObjectURL(new Blob([b], { type: "audio/wav" })); }
// iPhone only lets a page play sound later if it played something during a tap first.
// Safari counts the end of a tap, not its start, so this waits for touchend or click and retries until it works.
["touchend", "click", "keydown"].forEach(e => addEventListener(e, () => { if (unlocked) return; if (player.src && !player.paused) { unlocked = true; return; } if (!player.src) player.src = silent(); player.play().then(() => { unlocked = true; }, () => {}); }, { capture: true, passive: true }));
// iPhone: play through the speaker even in silent mode, and switch only while the microphone is open.
const audioMode = type => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} };
audioMode("playback");
// Keeps the screen on during a long audio or recording.
let lock = null; export async function awake(on) { try { if (on && !lock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } else if (!on && lock) { await lock.release(); lock = null; } } catch (e) {} }

const live = new Map();
async function liveTTS(text, v) {
  const id = audioId(text, v); if (live.has(id)) return live.get(id);
  const key = new Request(location.origin + "/__ptelab_tts/" + id + ".mp3");
  try { const hit = await (await caches.open("ptelab-tts")).match(key); if (hit) { const u = URL.createObjectURL(await hit.blob()); live.set(id, u); return u; } } catch (e) {}
  const esc = plain(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), vn = voiceName(v);
  const r = await fetch("https://" + host() + ".tts.speech.microsoft.com/cognitiveservices/v1", { method: "POST", headers: { "Ocp-Apim-Subscription-Key": S.azureKey.trim(), "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3" }, body: `<speak version='1.0' xml:lang='${vn.slice(0, 5)}'><voice name='${vn}'>${esc}</voice></speak>` });
  if (!r.ok) throw new Error(r.status === 401 ? tr("la clave no es válida") : tr`Azure respondió ${r.status}`);
  const blob = await r.blob(); addUse("tts", esc.length);
  try { await (await caches.open("ptelab-tts")).put(key, new Response(blob, { headers: { "Content-Type": "audio/mpeg" } })); } catch (e) {}
  const u = URL.createObjectURL(blob); live.set(id, u); return u;
}
export async function testAzure() { player.src = await liveTTS("Hello. Your voice service is working.", "au"); await player.play(); }

let turn = 0;
export function stop() { turn++; try { player.pause(); } catch (e) {} try { speechSynthesis.cancel(); } catch (e) {} if (ended) { ended(); ended = null; } }
function deviceVoice(v) { const vs = speechSynthesis.getVoices(), l = voiceName(v).slice(0, 5); return vs.find(x => x.lang.replace("_", "-") === l) || vs.find(x => /^en/i.test(x.lang)); }
// Plays one or more segments [{v, t}] in order. Resolves true when it reached the end, false if it was stopped.
// Where the voice really starts and ends inside a saved audio, without the silence around it.
export async function voiced({ v, t }) {
  const id = audioId(t, v); if (!have.has(id)) return null;
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, raw = await (await fetch("audio/" + id + ".mp3")).arrayBuffer(), b = await new Promise((ok, no) => { const p = new C(1, 24000, 24000).decodeAudioData(raw, ok, no); p && p.catch && p.catch(no); }), d = b.getChannelData(0);
  let a = 0, z = d.length - 1; while (a < z && Math.abs(d[a]) < .02) a++; while (z > a && Math.abs(d[z]) < .02) z--; return z > a ? { from: a / b.sampleRate, to: z / b.sampleRate } : null;
}
export async function play(segs, { rate = 1, onLength, onStart } = {}) {
  stop(); const me = turn; segs = Array.isArray(segs) ? segs : [segs];
  for (const s of segs) {
    if (me !== turn) return false;
    const id = audioId(s.t, s.v); let src = null;
    if (have.has(id)) src = "audio/" + id + ".mp3";
    else if (hasAzure()) { try { src = await liveTTS(s.t, s.v); } catch (e) { console.warn(e); } }
    if (me !== turn) return false;
    let ok = false;
    if (src) ok = await new Promise(res => { ended = () => res(true); player.src = src; player.playbackRate = rate; player.onloadedmetadata = () => onLength && onLength(player.duration); player.onplaying = () => onStart && onStart(); player.onended = () => { ended = null; res(true); }; player.onerror = () => { ended = null; res(false); }; player.play().catch(() => { ended = null; res(false); }); });
    if (me !== turn) return false;
    if (!ok) {
      if (!("speechSynthesis" in window)) throw new Error(tr("no hay audio disponible"));
      await new Promise(res => { ended = res; const u = new SpeechSynthesisUtterance(plain(s.t)), dv = deviceVoice(s.v); if (dv) u.voice = dv; u.lang = voiceName(s.v).slice(0, 5); u.rate = 0.95 * rate; u.onend = u.onerror = () => { ended = null; res(); }; speechSynthesis.speak(u); });
    }
    if (me !== turn) return false;
  }
  return true;
}
export function beep() { try { const c = beep.c || (beep.c = new (window.AudioContext || window.webkitAudioContext)()); c.resume(); const o = c.createOscillator(), g = c.createGain(); g.gain.value = .15; o.frequency.value = 660; o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + .25); } catch (e) {} }

/* ---------- recording ---------- */
let sdkP = null;
export function loadSDK() {
  if (window.SpeechSDK) return Promise.resolve(window.SpeechSDK);
  return sdkP || (sdkP = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "vendor/speech-sdk.js"; s.onload = () => res(window.SpeechSDK); s.onerror = () => { sdkP = null; rej(new Error(tr("no cargó el módulo de voz"))); }; document.head.append(s); }));
}
// Follows the microphone level to know when speech starts and how long the silence lasts. If the browser gives no level, it stays out of the way.
function listenFor(stream) {
  let ctx = null, an, buf, iv = 0, t0 = 0, first = null, last = 0, run = 0, live = false; const floor = [], now = () => (performance.now() - t0) / 1000;
  try { ctx = beep.c || (beep.c = new (window.AudioContext || window.webkitAudioContext)()); ctx.resume(); an = ctx.createAnalyser(); an.fftSize = 1024; buf = new Uint8Array(an.fftSize); ctx.createMediaStreamSource(stream).connect(an); } catch (e) { an = null; }
  const voice = t => { if (first == null) first = t; last = t; };
  const tick = () => {
    if (!an || ctx.state !== "running") { live = false; return; }
    an.getByteTimeDomainData(buf); let s = 0; for (const b of buf) s += (b - 128) ** 2; const v = Math.sqrt(s / buf.length) / 128, t = now(); if (v > 0) live = true;
    floor.push(v); if (floor.length > 80) floor.shift(); const f = floor.slice().sort((a, b) => a - b)[Math.floor(floor.length / 10)], loud = v > Math.max(.01, Math.min(.03, f * 3));
    run = loud && t > .35 ? run + 1 : 0; if (run >= 2) voice(t - .05); // the first moments are the tone itself
  };
  return { start: () => { t0 = performance.now(); iv = setInterval(tick, 50); }, stop: () => clearInterval(iv), heard: () => { if (!t0) return; if (first == null) first = Math.max(.3, now() - .6); last = now(); }, span: () => first == null ? 0 : Math.max(0, last - first), onset: () => first == null ? null : Math.round(first * 10) / 10, quiet: () => live ? now() - last : 0 };
}
let current = null;
export const cancelRecording = () => { if (current) current.abort(); };

// Records up to `max` seconds. With an Azure key it is also transcribed and assessed.
// ref: text the learner reads (drills). Without ref the answer is free speech; against: a sentence to compare it with afterwards.
// closing: like the exam, the microphone closes after 3 seconds without speech, at the start or in the middle.
export async function record({ max, ref = "", against = "", onTick, closing = false }) {
  cancelRecording(); stop();
  if (!navigator.mediaDevices?.getUserMedia) throw new Error(tr("este navegador no permite grabar"));
  audioMode("play-and-record"); let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch (e) { audioMode("playback"); throw e; }
  const chunks = []; let mr = null;
  if (window.MediaRecorder) { try { mr = new MediaRecorder(stream); mr.ondataavailable = e => e.data.size && chunks.push(e.data); mr.start(1000); } catch (e) { mr = null; } }
  const ear = listenFor(stream), segs = []; let rec = null, problem = "", over = false;
  const cloud = hasAzure() && micLeft() > max;
  if (hasAzure() && !cloud) problem = tr("Llegaste al límite mensual de voz que tiene la app: queda la grabación, sin análisis.");
  if (cloud) {
    try {
      const sdk = await loadSDK(), sc = sdk.SpeechConfig.fromSubscription(S.azureKey.trim(), host());
      sc.speechRecognitionLanguage = "en-AU"; sc.outputFormat = sdk.OutputFormat.Detailed; sc.requestWordLevelTimestamps();
      rec = new sdk.SpeechRecognizer(sc, sdk.AudioConfig.fromStreamInput(stream));
      new sdk.PronunciationAssessmentConfig(ref, sdk.PronunciationAssessmentGradingSystem.HundredMark, sdk.PronunciationAssessmentGranularity.Phoneme, false).applyTo(rec);
      rec.recognized = (_, e) => { if (e.result.reason === sdk.ResultReason.RecognizedSpeech) try { segs.push(JSON.parse(e.result.properties.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult))); } catch (x) {} };
      rec.canceled = (_, e) => { if (e.errorDetails) problem = /401|auth/i.test(e.errorDetails) ? tr("Azure rechazó la clave.") : tr("Azure interrumpió el análisis."); };
      rec.recognizing = () => ear && ear.heard();
      await new Promise((ok, no) => rec.startContinuousRecognitionAsync(ok, x => no(new Error(String(x)))));
    } catch (e) { problem = tr("No pude conectar con Azure: queda solo la grabación."); try { rec && rec.close(); } catch (x) {} rec = null; }
  }
  const t0 = performance.now(); let closed = false, resolve; ear.start(); const done = new Promise(r => resolve = r);
  const iv = setInterval(() => { const s = (performance.now() - t0) / 1000; onTick && onTick(s); if (s >= max) finish(); else if (closing && ear.quiet() >= 3) { closed = true; finish(); } }, 100);
  async function finish(aborted) {
    if (over) return; over = true; clearInterval(iv); current = null;
    const secs = Math.min(max, (performance.now() - t0) / 1000), onset = ear.onset(), heard = ear.span(); ear.stop();
    if (mr && mr.state !== "inactive") await new Promise(r => { mr.onstop = r; mr.stop(); });
    if (rec) {
      await Promise.race([new Promise(r => rec.stopContinuousRecognitionAsync(r, r)), new Promise(r => setTimeout(r, 6000))]);
      try { rec.close(); } catch (e) {} addUse("mic", Math.round(secs));
    }
    stream.getTracks().forEach(t => t.stop()); audioMode("playback");
    if (aborted) return resolve(null);
    const url = chunks.length ? URL.createObjectURL(new Blob(chunks, { type: chunks[0].type })) : null;
    const out = { secs, url, problem, ...read(segs, ref || against), cloud: !!rec && segs.length > 0, onset, closed }; out.span = out.words.length > 1 ? out.words[out.words.length - 1].end - out.words[0].start : heard; out.cut = closed && max >= 40 && secs < max * .6; out.empty = closed && onset == null && !out.words.length; resolve(out);
  }
  current = { abort: () => finish(true) };
  return { stop: () => finish(false), done };
}

export function read(segs, ref) {
  const ws = [], text = []; let flu = 0, n = 0;
  for (const j of segs) {
    const b = j.NBest?.[0] || {}, pa = b.PronunciationAssessment || b; text.push(j.DisplayText || b.Display || "");
    const W = (b.Words || []).filter(w => !/Omission/.test((w.PronunciationAssessment || w).ErrorType || ""));
    if (pa.FluencyScore != null) { flu += pa.FluencyScore * W.length; n += W.length; }
    for (const w of W) { const ph = w.Phonemes?.[w.Phonemes.length - 1], fin = ph && (ph.PronunciationAssessment || ph).AccuracyScore; ws.push({ w: w.Word, ...(fin == null ? {} : { fin: Math.round(fin) }), acc: Math.round((w.PronunciationAssessment || w).AccuracyScore ?? 0), start: (w.Offset || 0) / 1e7, end: ((w.Offset || 0) + (w.Duration || 0)) / 1e7 }); }
  }
  const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null;
  const out = { text: text.join(" ").trim(), words: ws, acc: avg(ws.map(w => w.acc)), flu: n ? Math.round(flu / n) : null, ...delivery(ws) };
  if (ref) { // line the reading up with the sentence, so skipped words are visible
    const R = norm(ref), A = ws.map(w => norm(w.w)[0] || ""), L = Array.from({ length: R.length + 1 }, () => Array(A.length + 1).fill(0));
    for (let i = R.length - 1; i >= 0; i--) for (let j = A.length - 1; j >= 0; j--) L[i][j] = R[i] === A[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    out.line = []; out.extra = Array(R.length + 1).fill(0); let i = 0, j = 0;
    while (i < R.length) { if (j < A.length && R[i] === A[j]) { out.line.push({ w: R[i], acc: ws[j].acc, start: ws[j].start, end: ws[j].end }); i++; j++; } else if (j < A.length && L[i][j + 1] >= L[i + 1][j]) { out.extra[i]++; j++; } else { out.line.push({ w: R[i], acc: null }); i++; } }
    out.extra[R.length] += A.length - j;
  }
  return out;
}
