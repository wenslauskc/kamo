import { View } from 'react-native';
import { router } from 'expo-router';
import { Pause, Play, RotateCcw, Settings2 } from 'lucide-react-native';
import { blocks, daysTo, dstr, dur, greeting, hm, left, myName, missed, now, refit, sub, useKamo, what, when } from '@/core/data';
import { beginSession, useLeft } from '@/core/focus';
import { DayList } from '@/ui/DayList';
import { useClock } from '@/ui/hooks';
import { Compass } from '@/ui/Compass';
import { useTheme } from '@/ui/theme';
import { Bar, Btn, Icon, Page, Press, Row, T } from '@/ui/kit';
import { openSheet } from '@/ui/nav';

export const mmss = (s: number) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;
export default function Today() {
  useClock();
  const c = useTheme();
  const { P } = useKamo(), { f, left: l } = useLeft(), T0 = dstr(), m = now();
  const next = Object.keys(P.days).filter((d) => d >= T0).sort().flatMap((d) => P.days[d].map((x) => ({ d, x }))).find(({ d, x }) => !x.done && !x.gone && (d > T0 || x.end > m));
  const live = next && next.d === T0 && next.x.start <= m, miss = missed().filter(({ x }) => x.id !== next?.x.id), ex = P.exams.find((e) => e.date >= T0), any = blocks(T0).length;
  return (
    <Page dock head={<Bar left={<View style={{ paddingLeft: 6 }}><Press label={myName() ? `${greeting()}. Change your name` : 'Add your name'} onPress={() => openSheet('name')} style={{ minHeight: 30, justifyContent: 'center' }}><T k="row" numberOfLines={1}>{greeting()}{myName() ? null : <T k="row" style={{ color: c.blue }}>{'.  Add your name'}</T>}</T></Press><T k="small" mute>{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</T></View>} right={<Icon icon={Settings2} label="My life" tone="plain" onPress={() => router.push('/life')} />} />}>
      <Compass day={next?.d || T0} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 6 }}>
        <View style={{ flex: 1 }}>
          {f ? <><T k="hero" style={{ fontVariant: ['tabular-nums'] }}>{mmss(l)}</T><T mute style={{ marginTop: 4 }}>{sub(f.sub).name}, {f.topic}</T></>
            : next ? <><T k="hero">{sub(next.x.sub).name}{'\n'}{live ? 'now' : next.d === T0 ? `at ${hm(next.x.start)}` : `${when(next.d, true)}, ${hm(next.x.start)}`}</T><T mute style={{ marginTop: 6 }}>{what(next.x)}, {dur(next.x.end - next.x.start)}</T></>
              : <><T k="hero">{P.subs.length ? 'You’re free' : 'What are you studying?'}</T><T mute style={{ marginTop: 6 }}>{P.subs.length ? (P.life.own && !P.life.times?.length ? 'Add a study time and your week fills in.' : 'Nothing left to study in your plan.') : 'Add a subject and your week fills in.'}</T></>}
        </View>
        {f ? <Icon icon={f.end ? Pause : Play} label="Open the timer" tone="blue" size={76} onPress={() => router.push('/focus')} />
          : next ? <Icon icon={Play} label={`Start ${sub(next.x.sub).name}`} tone="blue" size={76} onPress={() => { beginSession(next.d, next.x); router.push('/focus'); }} /> : null}
      </View>
      {!next && !P.subs.length ? <View style={{ marginTop: 18, alignSelf: 'flex-start' }}><Btn label="Add a subject" onPress={() => openSheet('subject')} /></View> : null}
      {!next && P.subs.length && P.life.own && !P.life.times?.length ? <View style={{ marginTop: 18, alignSelf: 'flex-start' }}><Btn label="Add a study time" onPress={() => openSheet('time')} /></View> : null}
      {miss.length || ex ? (
        <View style={{ marginTop: 20 }}>
          {miss.length ? <Row title={miss.length > 1 ? `${miss.length} sessions missed` : `${sub(miss[0].x.sub).name} was missed`} note="Fit it back in" onPress={refit} right={<Icon icon={RotateCcw} label="Fit missed study back in" tone="plain" onPress={refit} />} last={!ex} /> : null}
          {ex ? <Row title={`${sub(ex.sub).name} exam`} note={daysTo(T0, ex.date) < 2 ? `${left(ex.date)} at ${hm(ex.start)}` : `In ${left(ex.date)}`} onPress={() => router.push(`/exam/${ex.id}`)} last /> : null}
        </View>
      ) : null}
      {any ? <View style={{ marginTop: 24 }}><T k="head" style={{ marginBottom: 2 }}>Today</T><DayList d={T0} /></View> : null}
    </Page>
  );
}
