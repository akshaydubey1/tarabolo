import { DarkTheme, DefaultTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { applyTextSize } from '@/lib/textSize';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SideNav } from '@/components/SideNav';
import { useWide } from '@/lib/layout';
import { useAppFonts } from '@/lib/fonts';
import { AppProvider, useApp } from '@/lib/state';
import { C, IS_LIGHT } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const base = IS_LIGHT ? DefaultTheme : DarkTheme;
const theme = { ...base, colors: { ...base.colors, background: C.bg, card: C.bg, primary: C.gold, text: C.text, border: C.line } };

function Root() {
  const { ready: stateReady, auth, profiles } = useApp();
  const wide = useWide();
  const path = usePathname() || '/';
  const fontsReady = useAppFonts();
  const ready = stateReady && fontsReady;
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  useEffect(() => { applyTextSize(); }, []);
  if (!ready) return null;
  // Laptops/desktops: one sidebar beside every signed-in page (not sign-in or first-time setup).
  const withNav = wide && !!auth && profiles.length > 0 && !/^\/(signin|onboarding)\b/.test(path);
  const stack = (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade' }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="signin" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="premium" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
    </Stack>
  );
  if (!withNav) return stack;
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: C.bg }}>
      <SideNav />
      <View style={{ flex: 1, minWidth: 0 }}>{stack}</View>
    </View>
  );
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <AppProvider>
          <StatusBar style={IS_LIGHT ? 'dark' : 'light'} />
          <Root />
        </AppProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
