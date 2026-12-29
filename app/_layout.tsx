import { useCallback, useEffect, useState } from 'react';
import { Appearance, Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { extend, hydrate } from '@/core/data';
import { loadFocus } from '@/core/focus';
import { startReminders, syncReminders } from '@/core/remind';
import { Launch } from '@/ui/Launch';
import { Toasts } from '@/ui/kit';
import { Sheets } from '@/ui/sheets';
import { FONTS, useTheme } from '@/ui/theme';

SplashScreen.setOptions({ duration: 80 }); // Kamo's own opening takes over at once
SplashScreen.preventAutoHideAsync().catch(() => {});
hydrate();
extend();
loadFocus();
startReminders();

export default function Root() {
  const [fonts, bad] = useFonts(FONTS), [up, setUp] = useState(false), c = useTheme(), opened = useCallback(() => setUp(true), []);
  useEffect(() => { syncReminders(); }, []);
  // The keyboard, the clock and other phone windows match Kamo's colour, not the phone's own setting.
  useEffect(() => { if (Platform.OS !== 'web') Appearance.setColorScheme(c.dark ? 'dark' : 'light'); }, [c.dark]);
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider>
        <StatusBar style={c.dark || !up ? 'light' : 'dark'} />
        <NavigationBar style={c.dark || !up ? 'light' : 'dark'} />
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
        {up ? null : <Launch onDone={opened} />}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
