import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Clock, Plus } from 'lucide-react-native';
import { addD, blocks, dayOf, daysTo, dstr, dur, hm, left, pday, sub, useKamo, when } from '@/core/data';
import { DayList } from '@/ui/DayList';
import { useClock } from '@/ui/hooks';
import { Bar, Btn, Icon, Page, Press, Row, Swatch, T } from '@/ui/kit';
import { openSheet } from '@/ui/nav';
import { F, useTheme } from '@/ui/theme';

export default function Plan() {
  useClock(60000);
  const { P } = useKamo(), c = useTheme(), T0 = dstr(), [tab, setTab] = useState<'w' | 'e'>('w'), [pick, setPick] = useState(T0), day = pick < T0 ? T0 : pick;
  const Tab = ({ v, t }: { v: 'w' | 'e'; t: string }) => <Press role="tab" label={t} selected={tab === v} onPress={() => setTab(v)} style={{ paddingHorizontal: 6, paddingVertical: 8 }}><T k="title" style={{ color: tab === v ? c.ink : c.mute, opacity: tab === v ? 1 : 0.65 }}>{t}</T></Press>;
  const study = dayOf(day).reduce((a, x) => a + x.end - x.start, 0);
  return (
    <Page dock head={<Bar left={<><Tab v="w" t="Week" /><Tab v="e" t="Exams" /></>} right={tab === 'e' ? <Icon icon={Plus} label="Add an exam" tone="plain" onPress={() => openSheet('exam')} /> : null} />}>
      {tab === 'w' ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -22 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 2, paddingVertical: 8 }}>
            {Array.from({ length: 14 }, (_, i) => addD(T0, i)).map((d) => {
              const on = d === day, n = pday(d), has = dayOf(d).length, exam = P.exams.some((e) => e.date === d);
              return (
                <Press key={d} label={`${when(d)}${exam ? ', exam' : has ? `, ${has} study sessions` : ''}`} selected={on} onPress={() => setPick(d)} style={{ width: 52, height: 76, borderRadius: 26, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? c.ink : 'transparent' }}>
                  <T k="small" style={{ fontSize: 13, color: on ? (c.dark ? '#10131c' : '#fff') : c.mute }}>{n.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3)}</T>
                  <T k="row" style={{ fontFamily: F.s, fontSize: 19, color: on ? (c.dark ? '#10131c' : '#fff') : c.ink }}>{n.getDate()}</T>
                  <View style={{ width: exam ? 14 : 5, height: 5, borderRadius: 5, backgroundColor: exam ? c.bad : has ? c.blue : 'transparent' }} />
                </Press>
              );
            })}
          </ScrollView>
          <View style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}><T k="head">{when(day)}</T><T k="small">{study ? `${dur(study)} of study` : 'No study'}</T></View>
            <Btn icon={Clock} tone="soft" label="Study times" onPress={() => router.push('/life/times')} />
          </View>
          <View style={{ marginTop: 6 }}>{blocks(day).length ? <DayList d={day} /> : <T mute style={{ marginTop: 10 }}>A free day. Rest counts too.</T>}</View>
        </>
      ) : P.exams.length ? (
        <View style={{ marginTop: 8 }}>
          {P.exams.map((e, i) => { const n = e.date ? daysTo(T0, e.date) : -1; return <Row key={e.id} left={<Swatch color={sub(e.sub).color} />} title={sub(e.sub).name} note={e.date ? `${pday(e.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}, ${hm(e.start)}` : 'Add a date'} faded={n < 0} last={i === P.exams.length - 1} onPress={() => router.push(`/exam/${e.id}`)} right={<T k="head">{e.date ? left(e.date) : ''}</T>} />; })}
        </View>
      ) : (
        <View style={{ marginTop: 40, gap: 18, alignItems: 'flex-start' }}><T k="title">No exams yet</T><T mute>Add one with its date. Give Kamo the past paper or module guide and it plans the days before it.</T><Btn icon={Plus} label="Add an exam" onPress={() => openSheet('exam')} /></View>
      )}
    </Page>
  );
}
