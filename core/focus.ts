import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { commit, sub, today, what } from './data';
import { disk } from './storage';
import { timerNote } from './remind';
import type { Session } from './types';

/** One study session on the clock. It survives closing the app, because it keeps the finishing time, not a count. */
export interface Focus { sub: string; topic: string; total: number; left: number; end: number | null; d?: string; sid?: string; over?: boolean }
const read = (): Focus | null => { try { return JSON.parse(disk.get('kamo-focus') || 'null'); } catch { return null; } };
export const useFocus = create<{ f: Focus | null }>(() => ({ f: null }));
const set = (f: Focus | null) => { disk.set('kamo-focus', JSON.stringify(f)); useFocus.setState({ f }); };
export const loadFocus = () => useFocus.setState({ f: read() });
export const leftOf = (f: Focus) => Math.max(0, f.end ? (f.end - Date.now()) / 1000 : f.left);

const say = (f: Focus) => `${sub(f.sub).name} is done. Take a short break.`;
export function begin(x: { sub: string; topic: string; min: number; d?: string; sid?: string }) {
  const t = x.min * 60, f = { sub: x.sub, topic: x.topic, total: t, left: t, end: Date.now() + t * 1000, d: x.d, sid: x.sid };
  set(f); timerNote(f.end, say(f));
}
export const beginSession = (d: string, x: Session) => begin({ sub: x.sub, topic: what(x), min: x.end - x.start, d, sid: x.id });
export const pause = () => { const f = useFocus.getState().f; if (f?.end) { set({ ...f, left: leftOf(f), end: null }); timerNote(null); } };
export const resume = () => { const f = useFocus.getState().f; if (f && !f.end && f.left > 0) { const n = { ...f, end: Date.now() + f.left * 1000 }; set(n); timerNote(n.end, say(n)); } };
export const more = (min: number) => { const f = useFocus.getState().f; if (f) { const l = leftOf(f) + min * 60, n = { ...f, total: f.total + min * 60, left: l, end: Date.now() + l * 1000, over: false }; set(n); timerNote(n.end, say(n)); } };
/** Ends the clock and counts the minutes really studied. */
export function stop() {
  const f = useFocus.getState().f;
  if (!f) return 0;
  const m = Math.round((f.total - leftOf(f)) / 60);
  if (m > 0) { today({ m }); commit(); }
  set(null); timerNote(null);
  return m;
}
export function useLeft() {
  const f = useFocus((s) => s.f), [, tick] = useState(0);
  useEffect(() => { if (!f?.end) return; const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t); }, [f?.end]);
  return { f, left: f ? leftOf(f) : 0 };
}
