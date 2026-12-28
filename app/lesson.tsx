import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Speech from 'expo-speech';
import { ArrowLeft, Check, CircleHelp, RotateCcw, Square, Volume2, X } from 'lucide-react-native';
import { hasKey, why } from '@/core/claude';
import { commit, record, toast, useKamo } from '@/core/data';
import { findLesson, page, readyLesson, saveLesson } from '@/core/lesson';
import { makeQuiz, teach } from '@/core/teach';
import { blocksOf, plain, words } from '@/core/text';
import type { Question } from '@/core/types';
import { useQuit } from '@/ui/hooks';
import { Kamo } from '@/ui/Kamo';
import { Bar, Btn, Dots, Icon, Page, Press, T, buzz } from '@/ui/kit';
import { openSheet, useSheet } from '@/ui/nav';
import { SITE, toSite } from '@/ui/site';
import { Inline, Md } from '@/ui/Rich';
import { F, useTheme } from '@/ui/theme';

const aloud = (md: string) => blocksOf(md).map((b: any) => (b.bits ? b.bits.map((x: any) => (x.math ? plain(x.t) : x.t)).join('') : b.k === 'math' ? plain(b.t) : '')).filter(Boolean).join('.\n').slice(0, Speech.maxSpeechInputLength || 4000);
export default function Lesson() {
  const { t = '', s = '' } = useLocalSearchParams<{ t: string; s: string }>(), { P } = useKamo(), quit = useQuit(), sheet = useSheet((x) => x.name);
  const [md, setMd] = useState(() => { const l = findLesson(t) || readyLesson(t); return l ? page(l) : ''; }), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [talk, setTalk] = useState(false), [quiz, setQuiz] = useState<Question[] | null>(null), [making, setMaking] = useState(false);
  const own = P.subs.find((x) => x.id === s) || P.subs.find((x) => x.topics.includes(t)), waiting = useRef(false);
  const run = async () => {
    if (!hasKey() && SITE) { toSite(`Teach me ${t}${own && own.name !== t ? `, for ${own.name}` : ''}.`); if (!md) router.back(); return; }
    if (!hasKey()) { waiting.current = true; openSheet('key', { q: `Teach me ${t}${own && own.name !== t ? `, for ${own.name}` : ''}.` }); return; }
    Speech.stop(); setTalk(false); setBusy(true); setErr(''); setMd(''); setQuiz(null);
    try {
      const r = await teach(own && own.name !== t ? `${t} (in ${own.name})` : t, setMd, quit.start());
      setMd(r.text); saveLesson(t, r.text); commit();
    } catch (e: any) { if (!quit.gone()) { setErr(why(e)); buzz.bad(); } }
    setBusy(false);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!md) run(); return () => { Speech.stop(); }; }, []);
  // After connecting Claude, carry on with what was asked for.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!sheet && waiting.current) { waiting.current = false; if (hasKey()) run(); else if (!md) router.back(); } }, [sheet]);
  const speak = () => { if (talk) { Speech.stop(); setTalk(false); } else { setTalk(true); Speech.speak(aloud(md), { onDone: () => setTalk(false), onStopped: () => setTalk(false), onError: () => { setTalk(false); toast('Your phone has no voice for this yet.'); } }); } };
  const test = async () => { if (!hasKey()) return toSite(`Test me on ${t}, one question at a time.`); setMaking(true); try { setQuiz(await makeQuiz(t, [t])); } catch (e) { toast(why(e)); } setMaking(false); };
  return (
    <Page head={<Bar left={<Icon icon={ArrowLeft} label="Back" tone="plain" onPress={() => router.back()} />} right={busy ? <Icon icon={Square} label="Stop" tone="plain" onPress={() => { quit.stop(); setBusy(false); if (!md) router.back(); }} /> : md ? <><Icon icon={talk ? Square : Volume2} label={talk ? 'Stop reading' : 'Read it to me'} tone="plain" on={talk} onPress={speak} /><Icon icon={RotateCcw} label="Explain it another way" tone="plain" onPress={run} /></> : null} />}>
      <T k="hero" style={{ marginBottom: 20 }}>{words(t)}</T>
      {busy && !md ? <View style={{ alignItems: 'center', marginTop: 30, gap: 8 }}><Kamo pose="think" width={250} /><T mute>Writing it for you</T><Dots /></View> : null}
      {md ? <Md busy={busy}>{md}</Md> : null}
      {err ? <View style={{ gap: 16, alignItems: 'flex-start', marginTop: 10 }}><T>{err}</T><Btn icon={RotateCcw} label="Try again" onPress={run} /></View> : null}
      {md && !busy && !err ? <View style={{ marginTop: 40 }}>{quiz ? <Quiz q={quiz} sid={own?.id} onClose={() => setQuiz(null)} /> : <View style={{ alignSelf: 'flex-start' }}><Btn icon={CircleHelp} tone="soft" busy={making} label="Check I’ve got it" onPress={test} /></View>}</View> : null}
    </Page>
  );
}
/** Five questions, only when asked for. The answers quietly shape the plan. */
function Quiz({ q, sid, onClose }: { q: Question[]; sid?: string; onClose: () => void }) {
  const c = useTheme(), [i, setI] = useState(0), [pick, setPick] = useState<number | null>(null), got = useRef<{ topic?: string; ok: boolean }[]>([]), [end, setEnd] = useState<string | null>(null), x = q[i];
  const next = () => { if (i < q.length - 1) { setI(i + 1); setPick(null); } else { setEnd(record(sid, got.current)); buzz.good(); } };
  if (end != null) return <View style={{ gap: 8 }}><T k="title">{got.current.filter((a) => a.ok).length} of {q.length}</T>{end ? <T mute>{end}</T> : null}</View>;
  return (
    <View style={{ gap: 14, borderTopWidth: 1, borderColor: c.line, paddingTop: 22 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><T k="small">{i + 1} of {q.length}</T><Icon icon={X} label="Close questions" tone="plain" onPress={onClose} /></View>
      <Inline size={20} lead={28} font={F.s}>{x.q}</Inline>
      {x.options.map((o, n) => {
        const right = pick != null && n === x.answer, wrong = pick === n && !right;
        return (
          <Press key={n} label={words(o)} disabled={false} scale={0.98} onPress={() => { if (pick != null) return; setPick(n); got.current.push({ topic: x.topic, ok: n === x.answer }); if (n === x.answer) buzz.good(); else buzz.bad(); }}
            style={{ minHeight: 56, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.field, borderWidth: 2, borderColor: right ? c.good : wrong ? c.bad : 'transparent', opacity: pick != null && !right && !wrong ? 0.55 : 1 }}>
            <View style={{ flex: 1 }}><Inline>{o}</Inline></View>{right ? <Check size={22} color={c.good} strokeWidth={2.6} /> : wrong ? <X size={22} color={c.bad} strokeWidth={2.6} /> : null}
          </Press>
        );
      })}
      {pick != null ? <><Inline>{x.why}</Inline><View style={{ alignSelf: 'flex-start' }}><Btn label={i < q.length - 1 ? 'Next' : 'Finish'} onPress={next} /></View></> : null}
    </View>
  );
}
