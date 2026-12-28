import { useRef, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { BookOpen, CalendarPlus, Camera, Check, ClipboardPaste, Clock, FileText, Frown, GraduationCap, Image as Img, Meh, Moon, Play, SkipForward, Smile, Timer, Trash2, X, type LucideIcon } from 'lucide-react-native';
import { addSub, change, commit, dstr, finish, getS, hm, light, myName, preview, put, remove, replan, saveDay, saveExam, saveTime, setLife, setProfile, spare, sub, toast, uid, useKamo, what, when } from '@/core/data';
import { model, MODELS, setKey, report, setModel, tryKey, why, type ModelKey } from '@/core/claude';
import { beginSession } from '@/core/focus';
import { readPaper, type Read } from '@/core/teach';
import type { Slot } from '@/core/types';
import { useQuit } from './hooks';
import { Btn, Choice, DateField, Dots, Field, Icon, Press, Row, Sheet, T, TimeField, buzz, FadeIn, Animated, useEnter } from './kit';
import { Coil } from './Coil';
import { closeSheet, openSheet, useSheet } from './nav';
import { pickFile, pickPhotos, takePhoto, type Picked } from './pick';
import { ready } from './ready';
import { useTheme } from './theme';

const DAYS: [number, string][] = [[1, 'M'], [2, 'T'], [3, 'W'], [4, 'T'], [5, 'F'], [6, 'S'], [0, 'S']];
export const DN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const Lead = ({ icon: I }: { icon: LucideIcon }) => { const c = useTheme(); return <I size={22} color={c.ink} strokeWidth={2} />; };

export function Sheets() {
  const { name, arg, n } = useSheet(), last = useRef<any>({ name: 'add', arg: {} });
  if (name) last.current = { name, arg, n };
  const s = last.current, p = { key: s.name + s.n, open: !!name, a: s.arg || {} };
  switch (s.name) {
    case 'report': return <ReportSheet {...p} />;
    case 'event': return <EventSheet {...p} />;
    case 'time': return <TimeSheet {...p} />;
    case 'subject': return <SubjectSheet {...p} />;
    case 'exam': return <ExamSheet {...p} />;
    case 'session': return <SessionSheet {...p} />;
    case 'feel': return <FeelSheet {...p} />;
    case 'key': return <KeySheet {...p} />;
    case 'name': return <NameSheet {...p} />;
    default: return <AddSheet {...p} />;
  }
}
type P = { open: boolean; a: any };

function AddSheet({ open }: P) {
  const { P } = useKamo(), go = (f: () => void) => () => { closeSheet(); f(); };
  return (
    <Sheet open={open} onClose={closeSheet} title="Add">
      <View>
        <Row left={<Lead icon={CalendarPlus} />} title="Something in my week" note="A lecture, a shift, church, football" onPress={() => openSheet('event')} />
        <Row left={<Lead icon={Clock} />} title="A study time" note="You choose the hours and the subjects" onPress={() => openSheet('time')} />
        <Row left={<Lead icon={GraduationCap} />} title="An exam" note="With a paper or module guide if you have one" onPress={() => openSheet('exam')} />
        <Row left={<Lead icon={BookOpen} />} title="A subject" onPress={() => openSheet('subject')} />
        <Row left={<Lead icon={Timer} />} title="I have 30 minutes now" onPress={go(() => { const x = spare(); if (x) { beginSession(dstr(), x); router.push('/focus'); } })} last={!P.life.ready} />
        {P.life.ready ? <Row left={<Lead icon={Moon} />} title="I’m tired today" note="Keeps one short session and moves the rest" onPress={go(() => change('Today is lighter', () => { light(dstr()); replan(); }))} last /> : null}
      </View>
    </Sheet>
  );
}

function EventSheet({ open, a }: P) {
  const old = a.id ? getS().items[a.id] : null;
  const [t, setT] = useState(old?.t || ''), [mode, setMode] = useState<'w' | 'd'>(old?.date || a.date ? 'd' : 'w'), [days, setDays] = useState<number[]>(old?.days || [1, 2, 3, 4, 5]), [date, setDate] = useState(old?.date || a.date || dstr()), [s, setS] = useState(old?.start ?? 480), [e, setE] = useState(old?.end ?? 780);
  const save = () => {
    if (!t.trim()) return toast('What is it called?');
    if (s === e % 1440) return toast('Start and end are the same time.');
    if (mode === 'w' && !days.length) return toast('Pick at least one day.');
    change(old ? 'Saved' : 'Added. Study moves around it.', () => { put(a.id || uid(), { kind: 'fixed', t: t.trim().slice(0, 40), start: s, end: e || 1440, ...(mode === 'w' ? { days } : { date }), made: old?.made || Date.now() }); replan(); });
    buzz.good(); closeSheet();
  };
  return (
    <Sheet open={open} onClose={closeSheet} onSave={save} title={old ? 'Edit' : 'In my week'} extra={old ? <Icon icon={Trash2} label="Delete" size={46} onPress={() => { closeSheet(); change('Removed', () => { remove(a.id); replan(); }); }} /> : null}>
      <Field label="What is it?" value={t} onChangeText={setT} placeholder="Lectures" maxLength={40} />
      <Choice options={[['w', 'Every week'], ['d', 'Once']]} value={mode} onChange={setMode} />
      {mode === 'w' ? <Days value={days} onChange={setDays} /> : <DateField label="Date" value={date} onChange={setDate} />}
      <View style={{ flexDirection: 'row', gap: 12 }}><TimeField label="Starts" value={s} onChange={setS} /><TimeField label="Ends" value={e} onChange={setE} /></View>
    </Sheet>
  );
}
/** From when to when, on which days, how many subjects, and which. */
function TimeSheet({ open, a }: P) {
  const { P } = useKamo(), c = useTheme(), all = P.life.times || [], old = all.find((w) => w.id === a.id), early = P.life.best === 'early morning';
  const [mode, setMode] = useState<'w' | 'd'>(old?.date ? 'd' : 'w'), [days, setDays] = useState<number[]>(old?.days || [0, 1, 2, 3, 4, 5, 6]), [date, setDate] = useState(old?.date || dstr()), [s, setS] = useState(old?.start ?? (early ? 270 : 1080)), [e, setE] = useState(old?.end ?? (early ? 390 : 1200));
  const [subs, setSubs] = useState<string[]>((old?.subs || []).filter((id) => P.subs.some((s) => s.id === id))), [n, setN] = useState(old?.n || Math.min(2, Math.max(1, P.subs.length)));
  const w: Slot = { id: uid(), start: s, end: e || 1440, n, subs, ...(mode === 'w' ? { days } : { date }) }, see = preview(w), most = Math.min(6, Math.max(1, P.subs.length));
  const pick = (id: string) => { const l = subs.includes(id) ? subs.filter((x) => x !== id) : [...subs, id].slice(-6); setSubs(l); if (l.length > n) setN(l.length); };
  const save = () => {
    if (w.end <= w.start) return toast('It has to end after it starts. For past midnight, add a second time from 00:00.');
    if (w.end - w.start < 15) return toast('Make it at least 15 minutes.');
    if (mode === 'w' && !days.length) return toast('Pick at least one day.');
    const same = old && JSON.stringify({ ...w, id: 0 }) === JSON.stringify({ ...old, id: 0 }), first = !P.life.own;
    if (!same) change(first && P.life.ready ? 'Kamo now studies in your hours only' : 'Study time saved', () => { if (old) setLife({ times: all.filter((x) => x.id !== old.id) }); saveTime(w); replan(); });
    buzz.good(); closeSheet();
  };
  return (
    <Sheet open={open} onClose={closeSheet} onSave={save} title="Study time" extra={old ? <Icon icon={Trash2} label="Delete" size={46} onPress={() => { closeSheet(); change('Removed', () => { setLife({ times: all.filter((x) => x.id !== old.id) }); replan(); }); }} /> : null}>
      <View style={{ flexDirection: 'row', gap: 12 }}><TimeField label="From" value={s} onChange={setS} /><TimeField label="To" value={e % 1440} onChange={setE} /></View>
      <Choice options={[['w', 'Every week'], ['d', 'Once']]} value={mode} onChange={setMode} />
      {mode === 'w' ? <Days value={days} onChange={setDays} /> : <DateField label="Date" value={date} onChange={setDate} />}
      <Choice label="How many subjects?" options={Array.from({ length: most }, (_, i) => [i + 1, String(i + 1)] as [number, string])} value={n} onChange={(v) => { setN(v); setSubs(subs.slice(0, v)); }} />
      {P.subs.length ? <Choice label="Which ones? Tap them in the order you want" options={P.subs.map((s) => [s.id, s.name] as [string, string])} value={subs} onChange={pick} /> : null}
      {see.rows.length ? <View style={{ gap: 6 }}>{see.rows.map((r) => <View key={r.a} style={{ flexDirection: 'row', gap: 14 }}><T k="row" style={{ fontVariant: ['tabular-nums'] }}>{hm(r.a)} to {hm(r.b)}</T><T k="row" numberOfLines={1} style={{ flex: 1, color: r.name === 'Kamo picks' ? c.mute : c.ink }}>{r.name}</T></View>)}</View> : null}
      {see.hit.length ? <T k="small">{see.hit.join(', ')} {see.hit.length > 1 ? 'are' : 'is'} in part of this time. Kamo plans around it.</T> : null}
    </Sheet>
  );
}
export function Days({ value, onChange }: { value: number[]; onChange: (d: number[]) => void }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {DAYS.map(([d, l]) => { const on = value.includes(d); return <Press key={d} label={DN[d]} selected={on} scale={0.9} onPress={() => onChange(on ? value.filter((x) => x !== d) : [...value, d].sort())} style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : c.field }}><T k="row" style={{ fontSize: 16, color: on ? (c.dark ? '#10131c' : '#fff') : c.ink }}>{l}</T></Press>; })}
    </View>
  );
}

export const FEEL: [number, string][] = [[1.5, 'Hard'], [3, 'Okay'], [4.5, 'Easy']];
const near = (c: number) => (c < 2.3 ? 1.5 : c > 3.7 ? 4.5 : 3);
function SubjectSheet({ open, a }: P) {
  const old = a.id ? getS().items[a.id] : null, start = near(old?.conf || 3);
  const [t, setT] = useState(old?.name || ''), [conf, setConf] = useState(start), [tp, setTp] = useState((old?.topics || []).join('\n'));
  const save = () => {
    if (!t.trim()) return toast('What is it called?');
    const topics = [...new Set(tp.split(/\n|;/).map((x: string) => x.trim().slice(0, 90)).filter(Boolean))].slice(0, 80);
    change('Saved', () => { if (old) put(a.id, { ...old, name: t.trim().slice(0, 40), topics, ...(conf !== start ? { conf } : {}) }); else addSub(t, { conf, topics }); replan(); });
    buzz.good(); closeSheet();
  };
  return (
    <Sheet open={open} onClose={closeSheet} onSave={save} title={old ? 'Edit subject' : 'New subject'} extra={old ? <Icon icon={Trash2} label="Delete" size={46} onPress={() => { closeSheet(); change('Removed', () => { remove(a.id); for (const e of Object.entries(getS().items)) if (e[1].kind === 'exam' && e[1].sub === a.id) remove(e[0]); replan(); }); }} /> : null}>
      <Field label="Subject or module" value={t} onChangeText={setT} placeholder="Costing" maxLength={40} />
      <Choice label="How does it feel?" options={FEEL} value={conf} onChange={setConf} />
      <Field label="Topics, one on each line" value={tp} onChangeText={setTp} multiline placeholder="Leave empty and add an exam paper or module guide later. Kamo fills these in." />
    </Sheet>
  );
}

/** Kamo reads the paper while you watch the topics appear. */
export function Reading({ found, what: w }: { found: string[]; what: string }) {
  const fade = useEnter(FadeIn.duration(260));
  const c = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 6, paddingBottom: 10 }}>
      <View style={{ marginTop: 18, marginBottom: 20 }}><Coil size={84} label="Reading" /></View>
      <T k="head">{found.length ? `${found.length} topic${found.length > 1 ? 's' : ''} so far` : w}</T>
      <View style={{ height: 78, overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'center' }}>
        {found.slice(-3).map((t) => <Animated.View key={t} entering={fade}><T k="small" numberOfLines={1} style={{ lineHeight: 26 }}>{t}</T></Animated.View>)}
      </View>
    </View>
  );
}
function ExamSheet({ open, a }: P) {
  const { P } = useKamo(), old = a.id ? P.exams.find((e) => e.id === a.id) : null;
  const [name, setName] = useState(old ? sub(old.sub).name : a.sub || ''), [date, setDate] = useState(old?.date || ''), [s, setS] = useState(old?.start ?? 540), [min, setMin] = useState(String(old?.dur ?? '')), [files, setFiles] = useState<Picked[]>([]), [found, setFound] = useState<string[] | null>(null), [err, setErr] = useState('');
  const quit = useQuit(), got = useRef<Read | null>(null);
  const add = (f: () => Promise<any>) => async () => { try { const r = await f(); if (r) setFiles((x) => [...x, ...(Array.isArray(r) ? r : [r])].slice(0, 12)); got.current = null; setErr(''); } catch (e) { setErr(why(e)); } };
  const save = async () => {
    if (found) return;
    if (!files.length && !name.trim()) return setErr('Which subject is it?');
    if (!files.length && !date) return setErr('When is it?');
    if (files.length && !got.current && !(await ready())) return;
    setErr('');
    let r = got.current;
    if (files.length && !r) {
      setFound([]);
      try {
        r = got.current = await readPaper(files.flatMap((f) => (f.file ? [f.file] : [])), files.map((f) => f.text || '').join('\n\n'), setFound, quit.start());
      } catch (e) { setFound(null); if (!quit.gone()) { setErr(why(e)); buzz.bad(); } return; }
      setFound(null);
      if (r.date && !date) setDate(r.date);
      if (r.subject && !name.trim()) setName(r.subject);
      // The paper rarely says when the next exam is, so ask before saving.
      if (!(name.trim() || r.subject)) return setErr('I read it. Which subject is it?');
      if (!(date || r.date)) return setErr('I read it. When is the exam?');
    }
    const d = Math.min(480, Math.max(15, Math.round(+min) || r?.dur || old?.dur || 120));
    let id = '';
    change('Your plan now builds up to it', () => { id = saveExam(old?.id, name.trim() || r!.subject, { date: date || r?.date || '', start: s, dur: d, ...(r ? { parts: r.parts, topics: r.topics, tips: r.tips, marks: r.marks || r.parts.reduce((n, p) => n + p.marks, 0), ...(r.name ? { name: r.name } : {}) } : {}) }); });
    buzz.good(); closeSheet();
    if (r) router.push(`/exam/${id}`);
  };
  const close = () => { quit.stop(); closeSheet(); };
  return (
    <Sheet open={open} onClose={close} onSave={found ? undefined : save} title={old ? 'Edit exam' : 'New exam'}>
      {found ? <Reading found={found} what="Reading all of it" /> : (
        <>
          <Field label="Subject" value={name} onChangeText={setName} placeholder="Costing" maxLength={40} />
          <View style={{ flexDirection: 'row', gap: 12 }}><DateField label="Date" value={date} onChange={setDate} /><TimeField label="Starts" value={s} onChange={setS} /></View>
          <Field label="Minutes allowed" value={min} onChangeText={setMin} keyboardType="number-pad" placeholder="120" maxLength={3} />
          <View>
            <T k="small">Add a past paper, module guide or syllabus and Kamo finds the topics for you.</T>
            {files.map((f, i) => <Row key={i} left={<Lead icon={f.file?.type.startsWith('image') ? Img : FileText} />} title={f.name} right={<Icon icon={X} label="Remove" tone="plain" onPress={() => setFiles((x) => x.filter((_, j) => j !== i))} />} />)}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <Icon icon={FileText} label="Add a PDF" onPress={add(pickFile)} size={54} /><Icon icon={Camera} label="Take a photo" onPress={add(takePhoto)} size={54} /><Icon icon={Img} label="Choose photos" onPress={add(() => pickPhotos(true))} size={54} />
            </View>
          </View>
          {err ? <Err>{err}</Err> : null}
        </>
      )}
    </Sheet>
  );
}
export const Err = ({ children }: { children: string }) => { const c = useTheme(); return <T k="row" accessibilityLiveRegion="polite" style={{ color: c.bad, fontSize: 16 }}>{children}</T>; };

function SessionSheet({ open, a }: P) {
  const { P } = useKamo(), x = (P.days[a.d] || []).find((y) => y.id === a.id), [st, setSt] = useState(x?.start ?? 540);
  if (!x) return <Sheet open={false} onClose={closeSheet} title="" />;
  const T0 = dstr(), len = x.end - x.start, edit = (f: any) => P.days[a.d].map((y) => (y.id === x.id ? { ...y, ...f } : y));
  const move = () => { if (st !== x.start) change('Moved', () => { const s = Math.min(st, 1440 - len); saveDay(a.d, edit({ start: s, end: s + len, lock: true })); replan(); }); closeSheet(); };
  return (
    <Sheet open={open} onClose={closeSheet} onSave={!x.done && st !== x.start ? move : undefined} saveLabel="Save the new time" title={sub(x.sub).name} note={`${what(x)}. ${when(a.d)}, ${hm(x.start)} to ${hm(x.end)}`}>
      {x.ts && x.ts.length > 1 ? <T k="small">{x.ts.join(', ')}</T> : null}
      {x.done ? <T>This one is done.</T> : (
        <>
          <Btn icon={Play} label={a.d === T0 ? 'Start' : 'Start it now'} onPress={() => { closeSheet(); beginSession(a.d, x); router.push('/focus'); }} />
          <TimeField label="Move it to" value={st} onChange={setSt} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Btn icon={Check} tone="soft" label="Done" onPress={() => openSheet('feel', a)} /></View>
            <View style={{ flex: 1 }}><Btn icon={SkipForward} tone="soft" label="Skip" onPress={() => { closeSheet(); change('Skipped. It comes back another day.', () => { saveDay(a.d, edit({ done: true, gone: true })); replan(); }); }} /></View>
          </View>
        </>
      )}
      {x.topic ? <Btn icon={BookOpen} tone="soft" label="Read about this" onPress={() => { closeSheet(); router.push({ pathname: '/lesson', params: { t: x.topic, s: x.sub } }); }} /> : null}
    </Sheet>
  );
}
export function Feel({ onPick }: { onPick: (n: number) => void }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 8 }}>
      {([[-1, Frown, 'Hard'], [0, Meh, 'Okay'], [1, Smile, 'Easy']] as const).map(([n, I, l]) => <Press key={l} label={l} onPress={() => { buzz.good(); onPick(n); }} style={{ alignItems: 'center', gap: 8, width: 92 }}><View style={{ width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: c.field }}><I size={36} color={c.ink} strokeWidth={1.8} /></View><T k="row">{l}</T></Press>)}
    </View>
  );
}
function FeelSheet({ open, a }: P) {
  return <Sheet open={open} onClose={closeSheet} title="How did it go?" note="Hard subjects get more of your time."><Feel onPick={(n) => { closeSheet(); finish(a.d, a.id, n); }} /></Sheet>;
}

function NameSheet({ open }: P) {
  const [n, setN] = useState(myName()), save = () => { setProfile({ name: n.trim() }); commit(); buzz.good(); closeSheet(); };
  return <Sheet open={open} onClose={closeSheet} onSave={save} title="What should Kamo call you?"><View style={{ flexDirection: 'row' }}><Field accessibilityLabel="Your name" value={n} onChangeText={setN} placeholder="Your name" maxLength={24} autoCapitalize="words" autoComplete="given-name" returnKeyType="done" onSubmitEditing={save} /></View></Sheet>;
}

/** Only for builds without Kamo's server. */
function KeySheet({ open }: P) {
  const [k, setK] = useState(''), [m, setM] = useState<ModelKey>(model()), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const save = async () => {
    const key = k.trim();
    if (!/^sk-ant-/.test(key)) return setErr('A Claude key starts with sk-ant-.');
    setBusy(true); setErr(''); setModel(m);
    const e = await tryKey(key);
    setBusy(false);
    if (e) { buzz.bad(); return setErr(e); }
    setKey(key); commit(); buzz.good(); closeSheet(); toast('Claude is connected');
  };
  return (
    <Sheet open={open} onClose={closeSheet} onSave={busy ? undefined : save} saveLabel="Connect" title="Connect Claude">
      <View style={{ gap: 6 }}>
        <T>1. Open platform.claude.com in your browser and sign up.</T>
        <T>2. Add a little credit. It is paid for as you use it, separate from a Claude subscription.</T>
        <T>3. Make an API key, copy it, and paste it here.</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
        <Field label="Your key" value={k} onChangeText={setK} placeholder="sk-ant-…" autoCapitalize="none" autoCorrect={false} secureTextEntry />
        <Icon icon={ClipboardPaste} label="Paste" size={54} onPress={async () => setK((await Clipboard.getStringAsync()).trim())} />
      </View>
      <Choice label="Which Claude?" options={Object.entries(MODELS).map(([v, x]) => [v as ModelKey, x.label])} value={m} onChange={setM} />
      {busy ? <Dots /> : err ? <Err>{err}</Err> : null}
      <T k="small">The key is stored encrypted on this phone and is only ever sent to Claude.</T>
    </Sheet>
  );
}

const WRONG: [string, string][] = [['wrong', 'It’s wrong'], ['harmful', 'Harmful or offensive'], ['other', 'Something else']];
function ReportSheet({ open, a }: P) {
  const [w, setW] = useState('wrong'), [n, setN] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const send = async () => { setBusy(true); setErr(''); try { await report(a.text || '', w, n.trim()); buzz.good(); closeSheet(); toast('Thank you. Your report was sent.'); } catch (e) { setErr(why(e)); } setBusy(false); };
  return (
    <Sheet open={open} onClose={closeSheet} onSave={busy ? undefined : send} saveLabel="Send report" title="Report this answer" note="The answer is sent with your report, so it can be checked.">
      <Choice label="What’s wrong with it?" options={WRONG} value={w} onChange={setW} />
      <Field label="Anything to add?" value={n} onChangeText={setN} multiline maxLength={1000} placeholder="Leave empty if you like" />
      {busy ? <Dots /> : err ? <Err>{err}</Err> : null}
    </Sheet>
  );
}
