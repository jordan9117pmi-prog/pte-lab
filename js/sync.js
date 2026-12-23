// Progress sync through a secret Gist in the learner's own GitHub account. The token stays on this device.
import { P, S, merge, replaceP, saveSettings, onSave } from "./store.js";
import { debounce } from "./util.js";
import { tr } from "./i18n.js";
const FILE = "pte-lab-progress.json", API = "https://api.github.com";
export const sync = { state: "off", msg: tr("Sin configurar") };
let cb = () => {}; export const onSync = f => { cb = f; };
const set = (s, m) => { sync.state = s; sync.msg = m; cb(); };
async function gh(path, opts = {}) {
  const r = await fetch(API + path, { cache: "no-store", ...opts, headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + S.ghToken, ...(opts.body ? { "Content-Type": "application/json" } : {}) } });
  if (r.status === 401) throw new Error(tr("El token de GitHub no es válido o venció."));
  if (!r.ok) { const e = new Error(tr`GitHub respondió ${r.status}`); e.code = r.status; throw e; }
  return r.json();
}
const body = () => JSON.stringify({ files: { [FILE]: { content: JSON.stringify(P) } } });
async function find() {
  if (S.gistId) { try { return await gh("/gists/" + S.gistId); } catch (e) { if (e.code !== 404) throw e; S.gistId = ""; } }
  for (let p = 1; p <= 5; p++) { const l = await gh("/gists?per_page=100&page=" + p); const g = l.find(x => x.files && x.files[FILE]); if (g) { S.gistId = g.id; saveSettings(); return gh("/gists/" + g.id); } if (l.length < 100) break; }
  const g = await gh("/gists", { method: "POST", body: JSON.stringify({ description: "PTE Lab progress", public: false, files: { [FILE]: { content: JSON.stringify(P) } } }) });
  S.gistId = g.id; saveSettings(); return g;
}
async function remote() {
  const f = (await find()).files[FILE]; if (!f) return null;
  const t = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
  try { return JSON.parse(t); } catch (e) { throw new Error(tr("El progreso guardado no se puede leer; no lo sobrescribí.")); }
}
let busy = false, again = false;
// Always read and merge before writing, so a second device never loses work.
export async function pull() {
  if (!S.ghToken) return set("off", tr("Sin configurar"));
  if (busy) { again = true; return; }
  busy = true; set("busy", tr("Sincronizando…"));
  try { const r = await remote(); if (r) replaceP(merge(P, r)); await gh("/gists/" + S.gistId, { method: "PATCH", body: body() }); set("ok", tr("Sincronizado")); }
  catch (e) { set("err", e.message || tr("Falló la sincronización")); }
  busy = false; if (again) { again = false; later(); }
}
const later = debounce(pull, 20000);
export function initSync() {
  onSave(() => S.ghToken && later());
  document.addEventListener("visibilitychange", () => { if (S.ghToken) pull(); });
  addEventListener("online", () => { if (S.ghToken) pull(); });
  pull();
}
