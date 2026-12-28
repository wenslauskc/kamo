import { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, ArrowRight, Check, Plus, X } from 'lucide-react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { importBackup } from '@/core/backup';
import { addSub, commit, getP, level, remove, replan, setLife, setProfile, toast, useKamo } from '@/core/data';
import { allow, setRemind } from '@/core/remind';
import { Kamo } from '@/ui/Kamo';
import { Bar, Btn, Choice, Field, Icon, Page, Row, Swatch, T, TimeField, buzz, useEnter } from '@/ui/kit';
import { openSheet } from '@/ui/nav';
import { useTheme } from '@/ui/theme';
import { BEST, Dawn, LEVELS, NameField, TimeRows, WeekRows, Who } from './life/[part]';

/** Three short steps, then a real timetable. */
export default function Welcome() {
  const c = useTheme(), slide = useEnter(FadeInRight.duration(260));
  const { P } = useKamo(), [n, setN] = useState(0), [t, setT] = useState(''), L = P.life, life = (x: any) => { setLife(x); commit(); };
  useEffect(() => { const h = BackHandler.addEventListener('hardwareBackPress', () => { if (!n) return false; setN(n - 1); return true; }); return () => h.remove(); }, [n]);
  const add = () => { if (t.trim()) { addSub(t); commit(); setT(''); buzz.tap(); } };
  const next = async () => {
    add();
    if (n === 1 && !getP().subs.length) return toast('Add at least one subject.');
    if (n < 2) return setN(n + 1);
    if (getP().life.own && !getP().life.times?.length) return toast('Add a study time first.');
    setLife({ ready: true }); replan(); commit(); buzz.good();
    router.replace('/');
    if (await allow()) { setRemind({ on: true }); commit(); }
  };
  const load = async () => { try { if ((await importBackup()) != null) { if (getP().life.ready) { replan(); commit(); router.replace('/'); } else setN(1); } } catch { toast('That isn’t a Kamo backup.'); } };
  return (
    <Page head={<Bar left={n ? <Icon icon={ArrowLeft} label="Back" tone="plain" onPress={() => setN(n - 1)} /> : null} />}>
      <Animated.View key={n} entering={slide}>
        {n === 0 ? (
          <View>
            <View style={{ alignItems: 'center' }}><Kamo width={270} /></View>
            <T k="hero" style={{ marginTop: 10 }}>I’m Kamo. I plan your study around your life.</T>
            <View style={{ marginTop: 24, gap: 20 }}><NameField /><Choice label="Where are you studying?" options={LEVELS} value={level()} onChange={(v) => { setProfile({ level: v }); commit(); }} /></View>
          </View>
        ) : n === 1 ? (
          <View>
            <T k="hero">What are you studying?</T>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 22, alignItems: 'flex-end' }}><Field accessibilityLabel="Subject" value={t} onChangeText={setT} placeholder="A subject or module" onSubmitEditing={add} submitBehavior="submit" returnKeyType="done" maxLength={40} /><Icon icon={Plus} label="Add" size={54} tone="solid" disabled={!t.trim()} onPress={add} /></View>
            <View style={{ marginTop: 10 }}>{P.subs.map((s, i) => <Row key={s.id} left={<Swatch color={s.color} />} title={s.name} last={i === P.subs.length - 1} right={<Icon icon={X} label={`Remove ${s.name}`} tone="plain" onPress={() => { remove(s.id); commit(); }} />} />)}</View>
          </View>
        ) : (
          <View>
            <T k="hero">When do you study?</T>
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 22 }}><TimeField label="I wake at" value={L.wake} onChange={(wake) => life({ wake })} /><TimeField label="Asleep by" value={L.sleep} onChange={(sleep) => life({ sleep })} /></View>
            <View style={{ marginTop: 22 }}><Who set={life} />{L.own ? <View style={{ marginTop: 6 }}><TimeRows /></View> : <View style={{ marginTop: 20 }}><Choice label="I think best in the" options={BEST} value={L.best} onChange={(best) => life({ best })} /><Dawn L={L} set={life} /></View>}</View>
            <T k="small" style={{ marginTop: 22 }}>Already fixed in my week</T>
            <View style={{ marginTop: 2 }}><WeekRows /><Row left={<Plus size={22} color={c.mute} />} title="Add lectures, work, anything fixed" onPress={() => openSheet('event')} last /></View>
          </View>
        )}
        <View style={{ marginTop: 30, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>{[0, 1, 2].map((i) => <Dash key={i} on={i <= n} />)}</View>
          <Btn icon={n < 2 ? ArrowRight : Check} label={n < 2 ? 'Next' : 'Make my week'} onPress={next} />
        </View>
        {n === 0 ? <View style={{ marginTop: 12 }}><Row title="I already use Kamo on the web" note="Bring in your backup file" onPress={load} last /></View> : null}
      </Animated.View>
    </Page>
  );
}
function Dash({ on }: { on: boolean }) { const c = useTheme(); return <View style={{ width: 24, height: 5, borderRadius: 5, backgroundColor: on ? c.blue : c.free + '66' }} />; }
