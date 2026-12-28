import { View } from 'react-native';
import { Circle, CircleCheck } from 'lucide-react-native';
import { router } from 'expo-router';
import { blocks, dstr, dur, hm, now, useKamo, what } from '@/core/data';
import { Icon, Row, T } from './kit';
import { openSheet } from './nav';
import { F, useTheme } from './theme';

/** A day from top to bottom: when, what, and a circle to tick study off. */
export function DayList({ d }: { d: string }) {
  useKamo();
  const c = useTheme(), list = blocks(d), today = d === dstr(), m = now();
  return (
    <View>
      {list.map((b, i) => {
        const x = b.x, past = today && b.end <= m, live = today && b.start <= m && m < b.end;
        return (
          <Row key={b.id} last={i === list.length - 1} faded={x ? !!x.done : past} struck={!!x?.done}
            left={<View style={{ width: 54, flexDirection: 'row' }}><T k="row" style={{ fontSize: 16, fontFamily: live ? F.b : F.m, color: live ? c.blue : past ? c.mute : c.ink, fontVariant: ['tabular-nums'] }}>{hm(b.start)}</T></View>}
            title={b.t} note={x ? `${what(x)}, ${dur(x.end - x.start)}` : `Until ${hm(b.end)}`}
            label={`${hm(b.start)}, ${b.t}${x ? ', ' + what(x) : ''}`}
            onPress={() => (x ? openSheet('session', { d, id: x.id }) : b.f?.ex ? router.push(`/exam/${b.f.ex}`) : openSheet('event', { id: b.f!.id }))}
            right={x ? <Icon icon={x.done ? CircleCheck : Circle} tone="plain" label={x.done ? `${b.t}, done` : `Mark ${b.t} done`} onPress={() => openSheet(x.done ? 'session' : 'feel', { d, id: x.id })} /> : <View style={{ width: 10, height: 10, marginRight: 19, borderRadius: 4, backgroundColor: b.color || c.free }} />} />
        );
      })}
    </View>
  );
}
