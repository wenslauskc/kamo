import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { extend, hydrate } from '@/core/data';
import { loadFocus } from '@/core/focus';
import { startReminders, syncReminders } from '@/core/remind';
import { Kamo } from '@/ui/Kamo';
import { Toasts } from '@/ui/kit';
import { Sheets } from '@/ui/sheets';
import { FONTS, useTheme } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
hydrate();
extend();
loadFocus();
startReminders();

/** Takes over from the phone's own splash without a blank frame, then lifts away. */
function Launch({ onDone }: { onDone: () => void }) {
  const c = useTheme(), v = useSharedValue(1);
  useEffect(() => { v.value = withDelay(650, withTiming(0, { duration: 380, easing: Easing.inOut(Easing.cubic) }, (ok) => { if (ok) runOnJS(onDone)(); })); }, [v, onDone]);
  const a = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ scale: 1.08 - v.value * 0.08 }] }));
  return <Animated.View pointerEvents="none" onLayout={() => SplashScreen.hide()} style={[StyleSheet.absoluteFill, { backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }, a]}><Kamo width={290} /></Animated.View>;
}
export default function Root() {
  const [fonts, bad] = useFonts(FONTS), [up, setUp] = useState(false), c = useTheme();
  useEffect(() => { syncReminders(); }, []);
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider>
        <StatusBar style={c.dark ? 'light' : 'dark'} />
        {fonts || bad ? (
          <View style={{ flex: 1 }}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'slide_from_right' }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false }} />
              <Stack.Screen name="focus" options={{ animation: 'fade' }} />
            </Stack>
            <Toasts />
            <Sheets />
          </View>
        ) : null}
        {up ? null : <Launch onDone={() => setUp(true)} />}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
