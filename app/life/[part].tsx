import { useState } from 'react';
import { Alert, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Check, Clock, Download, ExternalLink, Plus, Sunrise, Trash2, Upload, WandSparkles } from 'lucide-react-native';
import { exportBackup, importBackup } from '@/core/backup';
import { SERVER, model, MODELS, setKey, setModel, why, type ModelKey } from '@/core/claude';
import { change, commit, hm, level, myName, pday, replan, setLife, setProfile, toast, useKamo, wipe } from '@/core/data';
import { setChat } from '@/core/chat';
import { disk } from '@/core/storage';
import { remindMin, setRemind } from '@/core/remind';
import { readWeek } from '@/core/teach';
import type { Life, Slot, Wall } from '@/core/types';
import { Bar, Btn, Choice, Field, Icon, Page, Press, Row, Swatch, T, TimeField } from '@/ui/kit';
import { openSheet } from '@/ui/nav';
import { stop } from '@/core/focus';
import { ready } from '@/ui/ready';
import { DN } from '@/ui/sheets';
import { useTheme, WALLS } from '@/ui/theme';

const Head = ({ t, right }: { t: string; right?: React.ReactNode }) => <Bar left={<Icon icon={ArrowLeft} label="Back" tone="plain" onPress={() => router.back()} />} right={right} key={t} />;
export const days = (f: { days?: number[]; date?: string }) => { const d = [...(f.days || [])].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).join(); return f.date ? pday(f.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : d === '1,2,3,4,5' ? 'Weekdays' : d === '1,2,3,4,5,6,0' ? 'Every day' : d === '6,0' ? 'Weekends' : d.split(',').map((x) => DN[+x].slice(0, 3)).join(', '); };
export function WeekRows() {
  const { P } = useKamo(), l = P.fixed.filter((f) => !f.ex);
  return <View>{l.map((f, i) => <Row key={f.id} title={f.t} note={`${days(f)}, ${hm(f.start)} to ${hm(f.end)}`} last={i === l.length - 1} onPress={() => openSheet('event', { id: f.id })} />)}</View>;
}
const PARTS: Record<string, () => React.JSX.Element> = { day: Day, times: Times, week: Week, subjects: Subjects, reminders: Reminders, claude: Claude, look: Look, backup: Backup, privacy: Privacy };
export default function Part() { const { part } = useLocalSearchParams<{ part: string }>(), C = PARTS[part] || Day; return <C />; }

/** Early study only fits if the alarm does too. Offered, never changed quietly. */
export function Dawn({ L, set }: { L: Life; set: (x: Partial<Life>) => void }) {
  if (L.best !== 'early morning' || L.wake <= 330 || L.wake > 900) return null;
  return <View style={{ marginTop: 6 }}><Row left={<Sunrise size={22} color="#b97a08" />} title="Wake at 05:00" note={`You wake at ${hm(L.wake)} now. Tap if you rise earlier to read.`} onPress={() => set({ wake: 300 })} last /></View>;
}
function Day() {
  const { P } = useKamo(), [L, set] = useState<Life>(P.life), up = (x: Partial<Life>) => set((o) => ({ ...o, ...x }));
  const save = () => { router.back(); change('Your week was planned again', () => { setLife({ wake: L.wake, sleep: L.sleep }); replan(); }); };
  return (
    <Page head={<Head t="day" right={<Icon icon={Check} label="Save" tone="solid" onPress={save} />} />}>
      <T k="hero">My day</T>
      <View style={{ gap: 24, marginTop: 22 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}><TimeField label="I wake at" value={L.wake} onChange={(wake) => up({ wake })} /><TimeField label="Asleep by" value={L.sleep} onChange={(sleep) => up({ sleep })} /></View>
        <Row title="Study times" note={P.life.own ? 'You choose them' : 'Kamo chooses them'} onPress={() => router.push('/life/times')} last />
      </View>
    </Page>
  );
}
/** Who picks the hours: the student, or Kamo. */
export function Who({ set }: { set: (x: Partial<Life>) => void }) {
  const { P } = useKamo(), L = P.life;
  return <Choice label="Who chooses when I study?" options={[['me', 'I do'], ['kamo', 'Kamo does']]} value={L.own ? 'me' : 'kamo'} onChange={(v) => { set({ own: v === 'me' }); if (v === 'me' && !L.times?.length) openSheet('time'); }} />;
}
export function TimeRows() {
  const { P } = useKamo(), c = useTheme(), l = P.life.times || [];
  const names = (w: Slot) => { const g = w.subs.map((id) => P.subs.find((s) => s.id === id)?.name).filter(Boolean), k = w.n - g.length; return g.length ? g.join(', ') + (k > 0 ? ` and ${k} Kamo picks` : '') : `${w.n} subject${w.n > 1 ? 's' : ''}, Kamo picks`; };
  return (
    <View>
      {l.map((w) => <Row key={w.id} left={<Clock size={22} color={c.ink} />} title={`${hm(w.start)} to ${hm(w.end)}`} note={`${days(w)}. ${names(w)}`} onPress={() => openSheet('time', { id: w.id })} />)}
      <Row left={<Plus size={22} color={c.mute} />} title={l.length ? 'Add another study time' : 'Add a study time'} onPress={() => openSheet('time')} last />
    </View>
  );
}
function Times() {
  const { P } = useKamo(), L = P.life, set = (x: Partial<Life>) => { setLife(x); replan(); commit(); };
  return (
    <Page head={<Head t="times" />}>
      <T k="hero">Study times</T>
      <View style={{ gap: 24, marginTop: 22 }}>
        <Who set={set} />
        {L.own ? <View><T mute>Kamo plans study in these hours and nowhere else.</T><View style={{ marginTop: 8 }}><TimeRows /></View></View> : (
          <>
            <View><Choice label="I think best in the" options={BEST} value={L.best} onChange={(best) => set({ best })} /><Dawn L={L} set={set} /></View>
            <Choice label="One session" options={[[25, '25 min'], [45, '45 min'], [60, '1 hour'], [90, '90 min']]} value={L.len} onChange={(len) => set({ len })} />
            <Choice label="Most in a day" options={[[60, '1 h'], [120, '2 h'], [180, '3 h'], [240, '4 h'], [360, '6 h']]} value={L.max} onChange={(max) => set({ max })} />
            <Choice label="Day off" options={[[-1, 'None'], [6, 'Saturday'], [0, 'Sunday'], [5, 'Friday']]} value={L.off} onChange={(off) => set({ off })} />
          </>
        )}
      </View>
    </Page>
  );
}
export const BEST: [Life['best'], string][] = [['early morning', 'Early morning'], ['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening'], ['night', 'Night']];
function Week() {
  const { P } = useKamo(), [t, setT] = useState(''), [busy, setBusy] = useState(false);
  const read = async () => { if (!t.trim()) return; if (!(await ready())) return; setBusy(true); try { let n = 0; n = await readWeek(t); if (n) { replan(); commit(); setT(''); toast(`${n} added`); } else toast('I couldn’t find any times in that.'); } catch (e) { toast(why(e)); } setBusy(false); };
  return (
    <Page head={<Head t="week" right={<Icon icon={Plus} label="Add" onPress={() => openSheet('event')} />} />}>
      <T k="hero">My week</T><T mute style={{ marginTop: 6 }}>Kamo never plans study over these.</T>
      <View style={{ marginTop: 14 }}><WeekRows /></View>
      <View style={{ marginTop: 26, gap: 12 }}><Field label={P.fixed.length ? 'Or tell Kamo what else is on' : 'Tell Kamo about your week'} value={t} onChangeText={setT} multiline placeholder="Lectures 8 to 1 on weekdays, church Sunday 9 to 12" />{t.trim() ? <View style={{ alignSelf: 'flex-start' }}><Btn icon={WandSparkles} label="Put it in" busy={busy} onPress={read} /></View> : null}</View>
    </Page>
  );
}
function Subjects() {
  const { P } = useKamo();
  return (
    <Page head={<Head t="subjects" right={<Icon icon={Plus} label="Add a subject" onPress={() => openSheet('subject')} />} />}>
      <T k="hero">Subjects</T>
      <View style={{ marginTop: 14 }}>{P.subs.length ? P.subs.map((s, i) => <Row key={s.id} left={<Swatch color={s.color} />} title={s.name} note={s.topics.length ? `${s.topics.length} topic${s.topics.length > 1 ? 's' : ''}` : 'No topics yet'} last={i === P.subs.length - 1} onPress={() => openSheet('subject', { id: s.id })} />) : <T mute>None yet. Add the first with the plus.</T>}</View>
    </Page>
  );
}
function Reminders() {
  useKamo();
  return <Page head={<Head t="r" />}><T k="hero">Reminders</T><T mute style={{ marginTop: 6 }}>Before study, the evening before an exam, and an hour before it.</T><View style={{ marginTop: 24 }}><Choice label="Remind me before study" options={[[0, 'When it starts'], [10, '10 min'], [30, '30 min'], [60, '1 hour']]} value={remindMin()} onChange={(al) => { setRemind({ al }); commit(); }} /></View></Page>;
}
function Claude() {
  const [m, setM] = useState(model());
  return (
    <Page head={<Head t="c" />}>
      <T k="hero">Claude</T><T mute style={{ marginTop: 6 }}>You pay Anthropic for what you use. The cheapest costs far less and suits quick questions.</T>
      <View style={{ gap: 28, marginTop: 24, alignItems: 'flex-start' }}>
        <Choice label="Which Claude?" options={Object.entries(MODELS).map(([v, x]) => [v as ModelKey, x.label])} value={m} onChange={(v) => { setModel(v); setM(v); commit(); }} />
        <Btn icon={Trash2} tone="soft" label="Remove my key" onPress={() => { setKey(''); commit(); router.back(); toast('Your key was removed from this phone'); }} />
      </View>
    </Page>
  );
}
function Look() {
  const { S } = useKamo(), [b, setB] = useState(S.profile.board || '');
  return (
    <Page head={<Head t="l" />}>
      <T k="hero">School and background</T>
      <View style={{ gap: 26, marginTop: 22 }}>
        <Choice label="I’m in" options={LEVELS} value={level()} onChange={(v) => { setProfile({ level: v }); commit(); }} />
        <Field label="School or exam body, if you like" value={b} onChangeText={setB} onEndEditing={() => { setProfile({ board: b.trim() }); commit(); }} onBlur={() => { setProfile({ board: b.trim() }); commit(); }} maxLength={60} placeholder="IAC" />
        <Walls title="Light backgrounds" list={(Object.keys(WALLS) as Wall[]).filter((w) => !WALLS[w].dark)} />
        <Walls title="Dark backgrounds" list={(Object.keys(WALLS) as Wall[]).filter((w) => WALLS[w].dark)} />
      </View>
    </Page>
  );
}
function Walls({ title, list }: { title: string; list: Wall[] }) {
  const { S } = useKamo(), c = useTheme(), now = WALLS[S.profile.wall as Wall] ? S.profile.wall : 'mist';
  return (
    <View style={{ gap: 12 }}>
      <T k="small">{title}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 }}>
        {list.map((w) => { const on = now === w, bg = WALLS[w].bg; return (
          <View key={w} style={{ width: '25%', alignItems: 'center' }}><Press label={WALLS[w].name} selected={on} onPress={() => { setProfile({ wall: w }); commit(); }} style={{ alignItems: 'center', gap: 6 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: bg, borderWidth: on ? 2.5 : 1, borderColor: on ? c.ink : c.free, alignItems: 'center', justifyContent: 'center' }}>{on ? <Check size={18} color={c.ink} strokeWidth={2.6} /> : null}</View>
            <T k="small">{WALLS[w].name}</T>
          </Press></View>
        ); })}
      </View>
    </View>
  );
}
export function NameField() {
  const [n, set] = useState(myName());
  return <Field label="What should Kamo call you?" value={n} onChangeText={(v) => { set(v); setProfile({ name: v.trim() }); commit(); }} placeholder="Your name" maxLength={24} autoCapitalize="words" autoComplete="given-name" returnKeyType="done" />;
}
export const LEVELS: [string, string][] = [['diploma', 'Diploma'], ['uni', 'University']];
function Backup() {
  const load = async () => { try { const n = await importBackup(); if (n != null) { toast(n ? `${n} things brought in` : 'You already have all of it'); } } catch { toast('That isn’t a Kamo backup.'); } };
  return (
    <Page head={<Head t="b" />}>
      <T k="hero">Backup</T><T mute style={{ marginTop: 6 }}>Everything is kept on this phone. Save a copy now and then, or use one to move between the website and the app.</T>
      <View style={{ marginTop: 18 }}>
        <Row title="Save a copy" note="kamo-backup.json" onPress={() => exportBackup().catch(() => toast('That didn’t save. Please try again.'))} right={<Icon icon={Upload} label="Save a copy" tone="plain" onPress={() => exportBackup().catch(() => toast('That didn’t save. Please try again.'))} />} />
        <Row title="Bring one in" note="Nothing you have is lost" onPress={load} last right={<Icon icon={Download} label="Bring a copy in" tone="plain" onPress={load} />} />
      </View>
    </Page>
  );
}
function Privacy() {
  const c = useTheme();
  const gone = () => { stop(); setKey(''); setChat([]); for (const k of ['kamo-agreed', 'kamo-id', 'kamo-model', 'kamo-focus']) disk.set(k, ''); router.dismissAll(); wipe(); router.replace('/welcome'); };
  const sure = () => Alert.alert('Delete everything?', 'Your timetable, exams, lessons and conversations will be removed from this phone. This cannot be undone.', [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete everything', style: 'destructive', onPress: gone }]);
  return (
    <Page head={<Head t="p" />}>
      <T k="hero">Privacy</T>
      <View style={{ marginTop: 16, gap: 14 }}>
        <T>Your timetable, exams, lessons and conversations are kept on this phone. There is no account, no adverts and no tracking.</T>
        <T>When you ask something, your question, any photo or file you add, and your timetable go to Claude, an AI made by Anthropic, to be answered.</T>
        {SERVER ? <T>Reporting an answer sends that answer to the people who run Kamo.</T> : null}
      </View>
      <View style={{ marginTop: 22 }}>
        {SERVER ? <Row title="Read the full policy" onPress={() => { WebBrowser.openBrowserAsync(SERVER + '/privacy').catch(() => toast('That didn’t open. Check your internet.')); }} right={<ExternalLink size={20} color={c.mute} />} /> : null}
        <Row title="Delete everything" note="Removes all of it from this phone" onPress={sure} right={<Trash2 size={20} color={c.mute} />} last />
      </View>
    </Page>
  );
}
