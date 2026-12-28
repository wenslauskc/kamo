import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { commit, getS, put, setProfile } from './data';
import { steps } from './lesson';

/** The same kamo-backup.json the website saves and loads. */
export function backupText() {
  const S = getS();
  const items = Object.fromEntries(Object.entries(S.items).map(([k, v]) => [k, v.kind === 'lesson' && v.md && !v.steps ? { ...v, steps: steps(v.t, v.md) } : v]));
  return JSON.stringify({ kamo: 1, at: Date.now(), profile: S.profile, days: S.days, items });
}
export async function exportBackup() {
  const f = new File(Paths.cache, 'kamo-backup.json');
  if (f.exists) f.delete();
  f.create();
  await f.write(backupText());
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', dialogTitle: 'Save your Kamo backup' });
}
/** Adds what is in the file. Where both have the same thing, the newer one stays. */
export function mergeBackup(text: string) {
  const O = (x: any) => x && typeof x === 'object' && !Array.isArray(x), S = getS();
  let b: any; try { b = JSON.parse(text); } catch {}
  if (b?.kamo !== 1 || !O(b.items) || !O(b.profile)) throw Error('not kamo');
  let n = 0;
  for (const [id, v] of Object.entries<any>(b.items)) if (/^[\w-]{1,60}$/.test(id) && O(v) && typeof v.kind === 'string' && (!S.items[id] || (v.u || 0) > (S.items[id].u || 0))) { const u = v.u; put(id, v); S.items[id].u = u; if (!v.del) n++; }
  if ((b.profile.u || 0) > (S.profile.u || 0)) setProfile({ ...b.profile, cal: { ...b.profile.cal, on: S.profile.cal?.on } });
  if (O(b.days)) for (const k in b.days) if (/^\d{4}-\d\d-\d\d$/.test(k)) S.days[k] = Object.fromEntries(['m', 'q', 'r', 'c'].map((x) => [x, Math.max(+S.days[k]?.[x] || 0, +b.days[k]?.[x] || 0)]));
  commit();
  return n;
}
export async function importBackup() {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  return r.canceled || !r.assets?.[0] ? null : mergeBackup(await new File(r.assets[0].uri).text());
}
