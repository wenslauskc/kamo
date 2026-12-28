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
import { Toasts } from '@/ui/kit';
import { Sheets } from '@/ui/sheets';
import { FONTS, useTheme } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
hydrate();
extend();
loadFocus();
startReminders();

/** The same mark, size and black as the phone's own opening screen, so there is no jump. Then it lifts away. */
function Launch({ onDone }: { onDone: () => void }) {
  const v = useSharedValue(1);
  useEffect(() => { v.value = withDelay(350, withTiming(0, { duration: 420, easing: Easing.inOut(Easing.cubic) }, (ok) => { if (ok) runOnJS(onDone)(); })); }, [v, onDone]);
  const a = useAnimatedStyle(() => ({ opacity: v.value })), m = useAnimatedStyle(() => ({ transform: [{ scale: 1.14 - v.value * 0.14 }] }));
  return <Animated.View pointerEvents="none" onLayout={() => SplashScreen.hide()} style={[StyleSheet.absoluteFill, { backgroundColor: '#0b0b0d', alignItems: 'center', justifyContent: 'center' }, a]}><Animated.Image accessibilityLabel="Kamo" source={require('../assets/splash.png')} style={[{ width: 172, height: 172 }, m]} /></Animated.View>;
}
export default function Root() {
  const [fonts, bad] = useFonts(FONTS), [up, setUp] = useState(false), c = useTheme();
  useEffect(() => { syncReminders(); }, []);
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider>
        <StatusBar style={c.dark || !up ? 'light' : 'dark'} />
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
