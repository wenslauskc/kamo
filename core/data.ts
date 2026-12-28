import { create } from 'zustand';
import { disk } from './storage';
import { HOR, SC, addD, awake, busy, daysTo, dstr, dur, hm, low, makePlan, mark0, pday, slotParts, strongT, uid, urgency, weak } from './plan';
import type { Exam, Fixed, Lesson, Level, Life, Part, Plan, Session, Slot, Subject, Topic, Wall } from './types';

const LIFE0: Life = { wake: 390, sleep: 1350, best: 'evening', len: 45, max: 120, off: 0, light: {}, ready: false };

/** The saved record. Same shape as the website's, so one backup file works in both. */
export interface Saved { profile: any; days: Record<string, any>; items: Record<string, any> }
let S: Saved = { profile: { level: 'uni', subject: 'any', wall: 'mist', u: 0 }, days: {}, items: {} };
let P: Plan = { life: LIFE0, fixed: [], subs: [], days: {}, exams: [] };

export const useStore = create<{ v: number }>(() => ({ v: 0 }));
const watchers: (() => void)[] = [];
export const onChange = (f: () => void) => { watchers.push(f); };

export function hydrate() {
  try {
    const s = JSON.parse(disk.get('kamo-data') || 'null');
    if (s?.items) S = { ...S, ...s };
  } catch {}
  derive();
}
/** Save, then redraw every screen that is looking. */
export function commit() {
  derive();
  disk.set('kamo-data', JSON.stringify(S));
  useStore.setState((s) => ({ v: s.v + 1 }));
  watchers.forEach((f) => f());
}
/** Forget everything, as if Kamo was just installed. */
export function wipe() {
  S = { profile: { level: 'uni', subject: 'any', wall: 'mist', u: 0 }, days: {}, items: {} };
  commit();
}
/** Read the current data in a component; it redraws when something changes. */
export function useKamo() {
  useStore((s) => s.v);
  return { S, P };
}
export const getS = () => S;
export const getP = () => P;

export const items = (kind: string): any[] =>
  Object.entries(S.items).filter(([, v]) => v.kind === kind && !v.del).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.made || 0) - (a.made || 0));
const live = (id: string) => (S.items[id] && !S.items[id].del ? S.items[id] : null);
export function put(id: string, v: any) {
  const { id: _, ...x } = v;
  S.items[id] = { ...x, u: Date.now() };
}
export const remove = (id: string) => put(id, { ...S.items[id], del: true });
export const myName = () => String(S.profile.name || '').trim();
/** Good morning, with their name when Kamo knows it. */
export const greeting = (m = now()) => `${m < 240 ? 'Still up' : m < 720 ? 'Good morning' : m < 1080 ? 'Good afternoon' : 'Good evening'}${myName() ? `, ${myName()}` : ''}`;
export const setProfile = (x: any) => { S.profile = { ...S.profile, ...x, u: Date.now() }; };
/** Kamo is for college and university students; anything else in an old backup counts as university. */
export const level = (): Level => (S.profile.level === 'diploma' ? 'diploma' : 'uni');
export const wall = () => (S.profile.wall || 'mist') as Wall;

function derive() {
  const T = dstr(), days: Record<string, Session[]> = { ...live('ahead')?.days };
  for (const d in days) if (d < T) delete days[d];
  for (const [k, v] of Object.entries(S.items)) if (v.kind === 'day' && !v.del) days[k.slice(2)] = v.list;
  const subs = items('subj').sort((a, b) => (a.made || 0) - (b.made || 0)) as Subject[];
  subs.forEach((s: any, i) => (s.color = SC[(s.ci ?? i) % SC.length]));
  const exams = items('exam').sort((a, b) => (a.date || '9').localeCompare(b.date || '9')) as Exam[];
  const fixed = items('fixed').sort((a, b) => a.start - b.start) as Fixed[];
  for (const s of subs) {
    const m = exams.filter((e) => e.sub === s.id), n = m.find((e) => e.date >= T);
    if (n) s.exam = n.date;
    s.parts = (n || m[0])?.parts || [];
    const t = m.flatMap((e) => e.topics || []).sort((a, b) => (b.marks || 0) - (a.marks || 0)).map((t) => t.t);
    const shaky = (s.sc || []).filter((q) => q.n >= 1.5 && q.r / q.n < 0.6).map((q) => q.t);
    s.topics = [...new Map([...t, ...(s.topics || []), ...shaky].map((t) => [low(t), t])).values()];
  }
  for (const e of exams)
    if (e.date) fixed.push({ id: 'ex-' + e.id, t: `${subs.find((s) => s.id === e.sub)?.name || ''} exam`.trim(), date: e.date, start: e.start, end: Math.min(1440, e.start + e.dur), ex: e.id });
  P = { life: { ...LIFE0, ...live('life') }, fixed, subs, days, exams };
}

export const now = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
export const sub = (id: string): Subject => P.subs.find((s) => s.id === id) || { id: '', name: 'Study', color: '#6b7183', conf: 3, topics: [] };
export const setLife = (x: Partial<Life>) => { put('life', { kind: 'life', ...P.life, ...x }); derive(); };
/** Keep one study time. From then on the student decides when they study. */
export const saveTime = (w: Slot) => setLife({ own: true, times: [...(P.life.times || []).filter((x) => x.id !== w.id), w].sort((a, b) => a.start - b.start) });
/** How a study time is shared out, and what in the week gets in its way. */
export function preview(w: Slot) {
  const d = w.date || Array.from({ length: 7 }, (_, i) => addD(dstr(), i + 1)).find((d) => w.days?.includes(pday(d).getDay()));
  const hit = P.fixed.filter((f) => (w.date ? (f.date ? f.date === w.date : f.days?.includes(pday(w.date).getDay())) : !f.date && f.days?.some((x) => w.days?.includes(x))) && f.start < w.end && (f.end <= f.start ? 1440 : f.end) > w.start).map((f) => f.t);
  const rows = !d || w.end <= w.start ? [] : (slotParts({ fixed: P.fixed }, w, d, pday(d).getDay()) as number[][]).map(([a, b, i]) => ({ a, b, i, name: w.subs[i] ? sub(w.subs[i]).name : 'Kamo picks' }));
  const out: typeof rows = [];
  for (const r of rows) { const l = out[out.length - 1]; if (l && l.name === r.name && l.b === r.a && l.i === r.i) l.b = r.b; else out.push({ ...r }); }
  return { hit: [...new Set(hit)], rows: out };
}
export const saveDay = (d: string, list: Session[]) => { list = [...list].sort((a, b) => a.start - b.start); put('d-' + d, { kind: 'day', list }); P.days[d] = list; };
export const horizon = () => Math.min(180, Math.max(HOR, ...P.subs.map((s) => (s.exam ? daysTo(dstr(), s.exam) + 1 : 0))));

/** Two weeks are kept day by day; everything after that, up to the last exam, in one record. */
export function replan() {
  derive();
  if (!P.life.ready) return;
  const T = dstr(), n: Record<string, Session[]> = makePlan(P, T, now(), horizon()), far: Record<string, Session[]> = {}, edge = addD(T, HOR);
  const same = (l: Session[]) => JSON.stringify(l.map(({ id, ...x }) => x));
  for (const d in n) {
    if (d < edge || live('d-' + d)) { if (same(n[d]) !== same(P.days[d] || []) || !S.items['d-' + d]) saveDay(d, n[d]); }
    else if (n[d].length) far[d] = n[d];
  }
  if (Object.keys(far).length || S.items.ahead) put('ahead', { kind: 'ahead', days: far });
  derive();
}
/** Clear what was planned but keep what is done or placed by hand, then plan again. */
export function fresh() {
  const T = dstr();
  for (const d in P.days) if (d >= T && S.items['d-' + d]) saveDay(d, P.days[d].filter((x) => x.done || x.lock));
  replan();
}
/** New days are added as the calendar moves on. */
export function extend() {
  if (P.life.ready && P.subs.length && !S.items['d-' + addD(dstr(), HOR - 3)]) { replan(); commit(); } else derive();
}
export const missed = () => {
  const T = dstr(), o: { d: string; x: Session }[] = [];
  for (const d of [addD(T, -1), T]) for (const x of P.days[d] || []) if (!x.done && !x.gone && (d < T || x.end < now())) o.push({ d, x });
  return o;
};
export const dayOf = (d: string) => (P.days[d] || []).filter((x) => !x.gone);

/** Study sessions and commitments of one day, in time order. */
export function blocks(date: string) {
  const o: { id: string; start: number; end: number; t: string; color?: string; x?: Session; f?: Fixed }[] = [];
  for (const [a, b, f] of busy(P, date, pday(date).getDay()) as [number, number, Fixed][]) o.push({ id: f.id + a, start: a, end: b, t: f.t, f, color: f.ex ? sub(P.exams.find((e) => e.id === f.ex)?.sub || '').color : undefined });
  for (const x of dayOf(date)) o.push({ id: x.id, start: x.start, end: x.end, t: sub(x.sub).name, color: sub(x.sub).color, x });
  return o.sort((a, b) => a.start - b.start);
}

/* ---- undo ---- */
const PLAN = ['life', 'fixed', 'subj', 'day', 'exam', 'ahead', 'lesson'];
export const snap = () => JSON.stringify(Object.fromEntries(Object.entries(S.items).filter(([, v]) => PLAN.includes(v.kind))));
export function restore(s: string) {
  const o = JSON.parse(s);
  for (const [k, v] of Object.entries(S.items)) if (PLAN.includes(v.kind) && !o[k]) put(k, { ...v, del: true });
  for (const k in o) put(k, o[k]);
  commit();
}
export const useToast = create<{ text: string; undo?: () => void; n: number }>(() => ({ text: '', n: 0 }));
export const toast = (text: string, undo?: () => void) => useToast.setState((s) => ({ text, undo, n: s.n + 1 }));
/** Make a change, save it, and offer to take it back. */
export function change(text: string, f: () => void) {
  const b = snap();
  f();
  commit();
  if (text) toast(text, () => restore(b));
}

/* ---- things a student does ---- */
export function addSub(name: string, x: any = {}) {
  name = name.trim().slice(0, 40);
  const old = P.subs.find((s) => low(s.name) === low(name));
  if (!name || old) return old?.id;
  const used = new Set(P.subs.map((s: any, i) => s.ci ?? i));
  let ci = 0;
  while (used.has(ci)) ci++;
  const id = uid();
  put(id, { kind: 'subj', name, conf: 3, exam: '', topics: [], n: 0, ci, made: Date.now(), ...x });
  derive();
  return id;
}
export function light(d: string) {
  setLife({ light: { ...P.life.light, [d]: true } });
  saveDay(d, (P.days[d] || []).filter((x) => x.done));
}
export const refit = () => change('Back in your plan', () => {
  for (const { d, x } of missed()) saveDay(d, P.days[d].map((y) => (y.id === x.id ? { ...y, gone: true, done: true } : y)));
  fresh();
});
/** How a session felt changes how much time the subject gets. */
export function finish(d: string, id: string, feel: number) {
  const x = P.days[d]?.find((y) => y.id === id);
  if (!x) return;
  change(feel < 0 ? 'More of it is on the way' : feel > 0 ? 'Time moved to weaker subjects' : 'Done', () => {
    saveDay(d, P.days[d].map((y) => (y.id === id ? { ...y, done: true, at: Date.now() } : y)));
    const s = S.items[x.sub];
    if (s) put(x.sub, { ...s, n: (s.n || 0) + 1, conf: Math.min(5, Math.max(1, (s.conf || 3) + feel * 0.5)) });
    replan();
  });
}
/** A short session right now, on whatever needs it most. */
export function spare() {
  const m = Math.ceil((now() + 1) / 5) * 5, T = dstr();
  const s = P.subs.filter((s) => urgency(s, T) > 0).sort((a, b) => (6 - b.conf) * urgency(b, T) - (6 - a.conf) * urgency(a, T))[0];
  if (!s || m > 1405) { toast(s ? 'It’s late. Sleep is the better choice.' : 'Add a subject first.'); return null; }
  const x: Session = { id: uid(), sub: s.id, start: m, end: m + 30, kind: 'Learn', topic: s.topics.length ? s.topics[Math.floor((s.n || 0) / 3) % s.topics.length] : '', lock: true, done: false };
  saveDay(T, [...(P.days[T] || []), x]);
  commit();
  return x;
}
export function today(add: { m?: number; q?: number; r?: number; c?: number }) {
  const k = dstr(), d = { m: 0, q: 0, r: 0, c: 0, ...S.days[k] } as any;
  for (const x in add) d[x] += (add as any)[x];
  S.days[k] = d;
}

/** Write quiz answers into the subject, then see what that does to the plan. */
export function record(sid: string | undefined, answers: { topic?: string; ok: boolean }[]) {
  const s = P.subs.find((s) => s.id === sid);
  today({ q: answers.length, r: answers.filter((a) => a.ok).length });
  if (!s || !answers.length) { commit(); return ''; }
  const by = new Map<string, { t: string; r: number; n: number }>();
  for (const a of answers) { const t = a.topic || s.name, o = by.get(low(t)) || { t, r: 0, n: 0 }; o.n++; o.r += a.ok ? 1 : 0; by.set(low(t), o); }
  const raw = S.items[s.id], sc = [...(raw.sc || [])], at = Date.now(), rows = [...by.values()];
  for (const x of rows) {
    if (low(x.t) === low(s.name)) continue;
    const i = sc.findIndex((q: any) => low(q.t) === low(x.t)), o = sc[i], q = { t: x.t, r: (o?.r || 0) * 0.5 + x.r, n: (o?.n || 0) * 0.5 + x.n, lr: x.r, ln: x.n, at };
    if (i < 0) sc.push(q); else sc[i] = q;
  }
  const n = answers.length, r = answers.filter((a) => a.ok).length, goal = Math.min(5, Math.max(1, 1 + ((r / n - 0.2) / 0.7) * 4)), c0 = raw.conf || 3;
  put(s.id, { ...raw, sc: sc.slice(-150), conf: Math.round((c0 + (goal - c0) * Math.min(0.6, n / 15)) * 10) / 10 });
  replan();
  commit();
  if (!P.life.ready) return '';
  const s1 = sub(s.id), T = dstr(), up = (weak(s1) as string[]).filter((t) => by.has(low(t)));
  const nx = Object.keys(P.days).filter((d) => d >= T).sort().flatMap((d) => P.days[d].map((x) => ({ d, x }))).find(({ d, x }) => x.sub === s.id && !x.done && !x.gone && (d > T || x.start > now()) && (x.ts || [x.topic]).some((t) => up.some((u) => low(u) === low(t || ''))));
  if (up.length) return `${up.length > 1 ? `${up[0]} and ${up.length - 1} more come` : `${up[0]} comes`} back first${nx ? `, ${when(nx.d, true)} at ${hm(nx.x.start)}` : ''}.`;
  return s1.topics.some((t) => strongT(s1, t) && by.has(low(t))) ? 'That is solid now, so it moves to review only.' : 'Your plan stays about the same.';
}

/** Add or replace an exam from what was typed and what Claude read. */
export function saveExam(id: string | undefined, name: string, x: Partial<Exam>) {
  const s = addSub(name)!, k = id || P.exams.find((e) => e.sub === s && e.auto)?.id || uid(), old = S.items[k] || {};
  put(k, { kind: 'exam', name: 'Exam', date: '', start: 540, dur: 120, marks: 0, parts: [], topics: [], tips: [], src: '', made: Date.now(), ...old, ...x, sub: s, auto: false });
  replan();
  return k;
}
/** Share the exam's minutes out by marks, after some to read and some to check. */
export function tackle(e: Exam) {
  const parts: Part[] = e.parts?.length ? e.parts : [{ n: 'The whole paper', marks: e.marks || 100 }];
  const read = e.dur >= 60 ? 10 : 5, chk = e.dur >= 90 ? 10 : 5, left = Math.max(5, e.dur - read - chk), sum = parts.reduce((a, p) => a + p.marks, 0) || 1;
  let used = 0, at = e.start + read;
  const o = [{ n: 'Read the whole paper', m: read, s: e.start, why: 'Pick your questions before you write.', c: '' }];
  parts.forEach((p, i) => {
    const m = i === parts.length - 1 ? left - used : Math.max(1, Math.round((left * p.marks) / sum));
    used += m;
    o.push({ n: p.n, m, s: at, why: [p.marks ? `${p.marks} marks` : '', p.note, p.why].filter(Boolean).join('. '), c: SC[i % SC.length] });
    at += m;
  });
  o.push({ n: 'Check your work', m: chk, s: at, why: 'Numbers, units, and anything you left out.', c: '' });
  return { rows: o, rate: Math.round((left / sum) * 10) / 10 };
}

/* ---- words ---- */
export const when = (d: string, small = false) => {
  const T = dstr(), t = d === T ? 'Today' : d === addD(T, 1) ? 'Tomorrow' : pday(d).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  return small ? (d <= addD(T, 1) ? t.toLowerCase() : 'on ' + t) : t;
};
export const left = (d: string) => { const n = daysTo(dstr(), d); return n < 0 ? 'Finished' : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `${n} days`; };
export const what = (x: Session) => x.topic || (x.kind === 'Review' ? 'Review' : x.kind === 'Practise' ? 'Practice' : 'Study');
export { SC, addD, awake, daysTo, dstr, dur, hm, low, mark0, pday, uid };
export type { Topic, Lesson };
