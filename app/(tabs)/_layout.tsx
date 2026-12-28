import { Redirect } from 'expo-router';
import Tabs from 'expo-router/js-tabs';
import { useKamo } from '@/core/data';
import { Dock } from '@/ui/Dock';
import { useTheme } from '@/ui/theme';

export default function TabsLayout() {
  const { P } = useKamo(), c = useTheme();
  if (!P.life.ready) return <Redirect href="/welcome" />;
  return (
    <Tabs tabBar={(p) => <Dock {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg }, animation: 'fade' }}>
      <Tabs.Screen name="index" /><Tabs.Screen name="plan" /><Tabs.Screen name="learn" /><Tabs.Screen name="ask" />
    </Tabs>
  );
}
