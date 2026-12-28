import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, FileText, Flag, Pencil, Trash2 } from 'lucide-react-native';
import { SERVER } from '@/core/claude';
import { change, dstr, dur, hm, left, pday, remove, replan, sub, tackle, useKamo } from '@/core/data';
import { Bar, Btn, Icon, Page, Row, Swatch, T } from '@/ui/kit';
import { openSheet } from '@/ui/nav';
import { Inline } from '@/ui/Rich';
import { F, useTheme } from '@/ui/theme';

export default function Exam() {
  const { id } = useLocalSearchParams<{ id: string }>(), { P } = useKamo(), c = useTheme(), e = P.exams.find((x) => x.id === id), back = () => (router.canGoBack() ? router.back() : router.replace('/plan'));
  if (!e) return <Page head={<Bar left={<Icon icon={ArrowLeft} label="Back" tone="plain" onPress={back} />} />}><T k="title">This exam was removed</T></Page>;
  const s = sub(e.sub), k = tackle(e), T0 = dstr(), runup = Object.keys(P.days).filter((d) => d >= T0 && d < e.date).reduce((a, d) => a + P.days[d].filter((x) => x.sub === e.sub && !x.done && !x.gone).length, 0);
  return (
    <Page head={<Bar left={<Icon icon={ArrowLeft} label="Back" tone="plain" onPress={back} />} right={<>{SERVER && (e.tips.length || e.parts.length) ? <Icon icon={Flag} label="Report this" tone="plain" onPress={() => openSheet('report', { text: JSON.stringify({ topics: e.topics, parts: e.parts, tips: e.tips }) })} /> : null}<Icon icon={Pencil} label="Edit" tone="plain" onPress={() => openSheet('exam', { id })} /><Icon icon={Trash2} label="Delete" tone="plain" onPress={() => { back(); change('Exam removed', () => { remove(id); replan(); }); }} /></>} />}>
      <T k="hero">{s.name}</T>
      <T mute style={{ marginTop: 6 }}>{e.date ? `${pday(e.date).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })} at ${hm(e.start)}, ${dur(e.dur)}` : 'No date yet'}</T>
      {e.date >= T0 ? <T k="head" style={{ marginTop: 14, color: c.blue }}>{left(e.date)}{left(e.date).endsWith('days') ? ' to go' : ''}{runup ? `, ${runup} session${runup > 1 ? 's' : ''} planned` : ''}</T> : null}
      {e.parts.length ? (
        <View style={{ marginTop: 34 }}>
          <T k="head">How to tackle it</T><T k="small">About {k.rate} min for each mark</T>
          {k.rows.map((r, i) => <Row key={i} left={<T k="row" style={{ width: 54, fontSize: 16, fontVariant: ['tabular-nums'] }}>{hm(r.s)}</T>} title={r.n} note={r.why} last={i === k.rows.length - 1} right={<T k="row" mute>{r.m} min</T>} />)}
        </View>
      ) : null}
      {e.topics.length ? <View style={{ marginTop: 34 }}><T k="head">What it covers</T>{e.topics.map((t, i) => <Row key={t.t} left={<Swatch color={s.color} />} title={t.t} note={t.marks ? `${t.marks} marks` : undefined} last={i === e.topics.length - 1} onPress={() => router.push({ pathname: '/lesson', params: { t: t.t, s: e.sub } })} />)}</View> : (
        <View style={{ marginTop: 34, gap: 14, alignItems: 'flex-start' }}><T mute>Add the past paper or module guide and Kamo reads all of it, finds the topics, and shares the days out.</T><Btn icon={FileText} label="Add a paper" onPress={() => openSheet('exam', { id })} /></View>
      )}
      {e.tips.length ? <View style={{ marginTop: 34, gap: 12 }}><T k="head">For this paper</T>{e.tips.map((t, i) => <View key={i} style={{ flexDirection: 'row', gap: 12 }}><T style={{ color: c.blue, fontFamily: F.b }}>•</T><View style={{ flex: 1 }}><Inline>{t}</Inline></View></View>)}</View> : null}
    </Page>
  );
}
