import { Switch, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Bell, BookOpen, CalendarClock, Clock, HardDriveDownload, Palette, ShieldCheck, Sparkles, Sun, UserRound, type LucideIcon } from 'lucide-react-native';
import app from '@/app.json';
import { SERVER, hasKey, model, MODELS } from '@/core/claude';
import { hm, commit, toast, useKamo } from '@/core/data';
import { allow, remindMin, remindOn, setRemind } from '@/core/remind';
import { Bar, Icon, Page, Row, T } from '@/ui/kit';
import { openSheet } from '@/ui/nav';
import { useTheme, WALLS } from '@/ui/theme';

const Lead = ({ icon: I }: { icon: LucideIcon }) => { const c = useTheme(); return <I size={22} color={c.ink} strokeWidth={2} />; };
export default function Life() {
  const { P, S } = useKamo(), c = useTheme(), L = P.life, fixed = P.fixed.filter((f) => !f.ex), n = (k: number, w: string) => (k ? `${k} ${w}${k > 1 ? 's' : ''}` : 'None yet');
  const flip = async (on: boolean) => { if (on && !(await allow())) return toast('Allow notifications for Kamo in your phone’s settings first.'); setRemind({ on }); commit(); if (on) toast(`You’ll hear from Kamo ${remindMin() || 'no'} min before study`); };
  return (
    <Page head={<Bar left={<Icon icon={ArrowLeft} label="Back" tone="plain" onPress={() => router.back()} />} />}>
      <T k="hero" style={{ marginBottom: 12 }}>My life</T>
      <View>
        <Row left={<Lead icon={UserRound} />} title="My name" note={S.profile.name || 'Tell Kamo what to call you'} onPress={() => openSheet('name')} />
        <Row left={<Lead icon={Sun} />} title="My day" note={`Up at ${hm(L.wake)}, asleep by ${hm(L.sleep)}`} onPress={() => router.push('/life/day')} />
        <Row left={<Lead icon={Clock} />} title="Study times" note={!L.own ? 'Kamo chooses. Tap to choose your own' : L.times?.length ? L.times.map((w) => `${hm(w.start)} to ${hm(w.end)}`).join(', ') : 'None yet'} onPress={() => router.push('/life/times')} />
        <Row left={<Lead icon={CalendarClock} />} title="My week" note={n(fixed.length, 'commitment')} onPress={() => router.push('/life/week')} />
        <Row left={<Lead icon={BookOpen} />} title="Subjects" note={P.subs.map((s) => s.name).join(', ') || 'None yet'} onPress={() => router.push('/life/subjects')} />
        <Row left={<Lead icon={Bell} />} title="Reminders" note={remindOn() ? (remindMin() ? `${remindMin()} min before` : 'When it starts') : 'Off'} onPress={() => router.push('/life/reminders')} right={<Switch accessibilityLabel="Reminders" value={remindOn()} onValueChange={flip} trackColor={{ true: c.blue, false: c.line }} thumbColor="#fff" />} />
        {SERVER ? null : <Row left={<Lead icon={Sparkles} />} title="Claude" note={hasKey() ? `Connected, ${MODELS[model()].label.toLowerCase()}` : 'Not connected yet'} onPress={() => (hasKey() ? router.push('/life/claude') : openSheet('key'))} />}
        <Row left={<Lead icon={Palette} />} title="School and background" note={(WALLS as any)[S.profile.wall]?.name || 'Mist'} onPress={() => router.push('/life/look')} />
        <Row left={<Lead icon={HardDriveDownload} />} title="Backup" note="Save a copy, or bring one in" onPress={() => router.push('/life/backup')} />
        <Row left={<Lead icon={ShieldCheck} />} title="Privacy" note="What is sent, and how to delete it" onPress={() => router.push('/life/privacy')} last />
      </View>
      <T k="small" mute style={{ marginTop: 18 }}>Kamo {app.expo.version}</T>
    </Page>
  );
}
