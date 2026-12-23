// Creates one MP3 per spoken line with Azure and writes audio/manifest.json. Runs in the GitHub Action.
// Local check without a key: node tools/gen-audio.mjs --dry
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { voiceName, plain, audioId } from "../js/util.js";
import { parseHIW, parseAloud, parseBank } from "../js/score.js";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), adir = join(ROOT, "audio"), DRY = process.argv.includes("--dry");
const get = f => JSON.parse(readFileSync(join(ROOT, "content", f), "utf8"));
const lines = new Map(), add = (t, v = "au") => lines.set(audioId(t, v), { t: plain(t), v });
const T = get("tasks.json");
[...T.wfd, ...T.rs].forEach(x => add(x.t, x.v)); T.di.filter(x => x.guide).forEach(x => { add(x.guide.lines[0]); add(x.guide.lines.join(" ")); }); T.rl.forEach(x => add(x.t, x.v)); T.hiw.forEach(x => add(parseHIW(x.text).spoken, x.v));
for (const k of ["as", "ls", "lm", "hc", "sm"]) T[k].forEach(x => add(x.t, x.v)); T.lf.forEach(x => add(parseBank(x.text).map(p => p.a || p).join(""), x.v));
T.sgd.forEach(x => x.turns.forEach(u => add(u.t, u.v)));
T.sst.forEach(x => x.parts.forEach(t => add(t, x.v))); T.st.forEach(x => { add(x.t, x.v); add(x.guide.lines.join(" ")); });
get("cards.json").forEach(c => add(c.ex.replace(/[\[\]]/g, "")));
get("drills.json").forEach(d => { d.pairs.forEach(p => p.forEach(w => add(w))); d.lines.forEach(l => add(l)); });
get("lab.json").forEach(s => s.items.forEach(x => { add(x.t); if (x.ex) add(x.ex); }));
const B = get("boost.json"); B.frames.forEach(f => add(f.ex.replace(/\s*\|\s*/g, " "))); B.spell.forEach(w => add(w));
const said = t => parseAloud(t).map(k => k.w); [...T.ra, ...B.flow].forEach(x => { add(said(x.t).join(" ")); parseAloud(x.t).filter(k => k.hard || k.end).forEach(k => add(k.w.replace(/[.,;:]/g, ""))); });
if (!existsSync(adir)) mkdirSync(adir);
const todo = [...lines].filter(([id]) => !existsSync(join(adir, id + ".mp3")));
console.log(`Lines ${lines.size}, to generate ${todo.length}, characters ${todo.reduce((a, [, x]) => a + x.t.length, 0)}`);
const KEY = process.env.AZURE_SPEECH_KEY, REGION = process.env.AZURE_SPEECH_REGION || "australiaeast";
let failed = 0;
if (!DRY && todo.length && !KEY) console.log("::warning::AZURE_SPEECH_KEY is not set, so no audio was generated.");
else if (!DRY) {
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), q = todo.slice();
  const one = async (id, { t, v }) => {
    const vn = voiceName(v);
    for (let n = 1; n <= 5; n++) {
      const r = await fetch(`https://${REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, { method: "POST", headers: { "Ocp-Apim-Subscription-Key": KEY, "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3", "User-Agent": "pte-lab" }, body: `<speak version='1.0' xml:lang='${vn.slice(0, 5)}'><voice name='${vn}'>${esc(t)}</voice></speak>` });
      if (r.ok) return writeFileSync(join(adir, id + ".mp3"), Buffer.from(await r.arrayBuffer()));
      if (r.status !== 429 && r.status < 500) throw new Error(`${r.status} with ${vn}`);
      await new Promise(z => setTimeout(z, 1500 * n));
    }
    throw new Error("Azure kept failing");
  };
  await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) { const [id, x] = q.shift(); try { await one(id, x); } catch (e) { failed++; console.error("::error::" + e.message + ": " + x.t.slice(0, 50)); } } }));
}
const files = readdirSync(adir).filter(f => f.endsWith(".mp3")).map(f => f.slice(0, -4)).filter(id => lines.has(id)).sort();
writeFileSync(join(adir, "manifest.json"), JSON.stringify({ files }) + "\n");
console.log(`Audio ready: ${files.length} of ${lines.size}. Failed: ${failed}`);
