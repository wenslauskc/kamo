import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import { dstr, dur, getP, getS, hm, now, onChange, pday, setProfile, sub, what } from './data';

const native = Platform.OS !== 'web';
if (native) Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

export const remindOn = () => !!getS().profile.cal?.on;
export const remindMin = (): number => getS().profile.cal?.al ?? 10;
export const setRemind = (x: { on?: boolean; al?: number }) => setProfile({ cal: { ...getS().profile.cal, on: remindOn(), al: remindMin(), ...x } });

/** Ask Android for permission; true when Kamo may notify. */
export async function allow() {
  if (!native) return true;
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('study', { name: 'Study reminders', importance: Notifications.AndroidImportance.HIGH });
  return (await Notifications.requestPermissionsAsync()).granted;
}
export function reminders(at0 = Date.now()) {
  const P = getP(), T = dstr(), m = now(), al = remindMin(), o: { id: string; at: number; title: string; body: string }[] = [];
  const at = (d: string, m: number) => { const t = pday(d); t.setMinutes(m); return +t; };
  if (!P.life.ready) return o;
  for (const d of Object.keys(P.days)) if (d >= T) for (const x of P.days[d]) if (!x.done && !x.gone && (d > T || x.start > m)) o.push({ id: 's-' + x.id, at: at(d, x.start - al), title: sub(x.sub).name, body: `${what(x)}. ${al ? 'Starts' : 'Time to start,'} ${al ? 'at ' : ''}${hm(x.start)}, ${dur(x.end - x.start)}.` });
  for (const e of P.exams) if (e.date >= T) {
    o.push({ id: 'e-' + e.id, at: at(e.date, e.start - 60), title: `${sub(e.sub).name} exam`, body: `Starts at ${hm(e.start)}. You’ve prepared for this.` });
    o.push({ id: 'd-' + e.id, at: at(e.date, 18 * 60) - 864e5, title: `${sub(e.sub).name} exam tomorrow`, body: `It starts at ${hm(e.start)}. Check what you need to bring, then rest.` });
  }
  return o.filter((x) => x.at > at0).sort((a, b) => a.at - b.at).slice(0, 60);
}
let busy = false, again = false;
/** The phone's reminders always match the plan: clear them, then set the next sixty. */
export async function syncReminders() {
  if (!native) return;
  if (busy) { again = true; return; }
  busy = true;
  try {
    for (const n of await Notifications.getAllScheduledNotificationsAsync()) if (n.identifier !== 'timer') await Notifications.cancelScheduledNotificationAsync(n.identifier);
    if (remindOn()) for (const r of reminders()) await Notifications.scheduleNotificationAsync({ identifier: r.id, content: { title: r.title, body: r.body, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: 'study' } });
  } catch {} finally { busy = false; if (again) { again = false; syncReminders(); } }
}
/** Tells you a focus session is over, even when Kamo is closed. */
export async function timerNote(end: number | null, body = '') {
  if (!native) return;
  try {
    await Notifications.cancelScheduledNotificationAsync('timer');
    if (end && (await Notifications.getPermissionsAsync()).granted) await Notifications.scheduleNotificationAsync({ identifier: 'timer', content: { title: 'Time’s up', body, sound: true }, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: end, channelId: 'study' } });
  } catch {}
}
let t: ReturnType<typeof setTimeout>;
export function startReminders() {
  onChange(() => { clearTimeout(t); t = setTimeout(syncReminders, 1200); });
  AppState.addEventListener('change', (s) => { if (s === 'active') syncReminders(); });
  if (native && Platform.OS === 'android') Notifications.setNotificationChannelAsync('study', { name: 'Study reminders', importance: Notifications.AndroidImportance.HIGH }).catch(() => {});
}
