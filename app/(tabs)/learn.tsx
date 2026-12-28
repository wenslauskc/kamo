import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, Trash2 } from 'lucide-react-native';
import { change, dstr, items, level, low, remove, sub, useKamo } from '@/core/data';
import { FIRST } from '@/core/ready';
import type { Level } from '@/core/types';
import { words } from '@/core/text';
import { Field, Icon, Page, Row, Swatch, T } from '@/ui/kit';

export default function Learn() {
  const { P } = useKamo(), [t, setT] = useState(''), T0 = dstr(), saved = items('lesson'), have = new Set(saved.map((l) => low(l.t)));
  const open = (t: string, s = '') => router.push({ pathname: '/lesson', params: { t, s } });
  const go = () => { const v = t.trim(); if (v) { setT(''); open(v); } };
  // What the plan will reach next, so there is always something sensible to read.
  const soon = [...new Map(Object.keys(P.days).filter((d) => d >= T0).sort().flatMap((d) => P.days[d]).filter((x) => !x.done && !x.gone && x.topic).map((x) => [low(x.topic), x])).values()].filter((x) => !have.has(low(x.topic))).slice(0, 6);
  return (
    <Page dock>
      <T k="hero" style={{ marginTop: 26 }}>What do you want to understand?</T>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 20 }}>
        <Field value={t} onChangeText={setT} placeholder="Any topic" accessibilityLabel="Topic" returnKeyType="go" onSubmitEditing={go} maxLength={200} />
        <Icon icon={ArrowRight} label="Teach me" tone="solid" size={54} disabled={!t.trim()} onPress={go} />
      </View>
      {soon.length ? <View style={{ marginTop: 32 }}><T k="head">Next in your plan</T>{soon.map((x, i) => <Row key={x.id} left={<Swatch color={sub(x.sub).color} />} title={words(x.topic)} note={sub(x.sub).name} last={i === soon.length - 1} onPress={() => open(x.topic, x.sub)} />)}</View> : null}
      {saved.length ? <View style={{ marginTop: 32 }}><T k="head">Read again</T>{saved.map((l, i) => <Row key={l.id} title={words(l.t)} last={i === saved.length - 1} onPress={() => open(l.t)} right={<Icon icon={Trash2} label={`Delete ${l.t}`} tone="plain" onPress={() => change('Deleted', () => remove(l.id))} />} />)}</View> : null}
      {!soon.length && !saved.length ? <View style={{ marginTop: 32 }}><T k="head">See an example</T><Row title={(FIRST as Record<Level, string>)[level()]} note="Two minutes to read" last onPress={() => open((FIRST as Record<Level, string>)[level()])} /></View> : null}
    </Page>
  );
}
