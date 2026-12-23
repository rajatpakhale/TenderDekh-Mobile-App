import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NotoSans_400Regular } from '@expo-google-fonts/noto-sans/400Regular';
import { NotoSans_600SemiBold } from '@expo-google-fonts/noto-sans/600SemiBold';
import { NotoSans_700Bold } from '@expo-google-fonts/noto-sans/700Bold';
import { NotoSansDevanagari_400Regular } from '@expo-google-fonts/noto-sans-devanagari/400Regular';
import { NotoSansDevanagari_600SemiBold } from '@expo-google-fonts/noto-sans-devanagari/600SemiBold';
import { NotoSansDevanagari_700Bold } from '@expo-google-fonts/noto-sans-devanagari/700Bold';
import { SignInPromptProvider } from '@/components/SignInPrompt';
import { ToastProvider } from '@/components/ui/Sheet';
import { LanguageProvider, useI18n } from '@/i18n';
import { TourProvider } from '@/tour/Tour';
import { c } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Refetch when the app returns to the foreground.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'));
}

export default function RootLayout() {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
  }));
  const [fontsLoaded, fontError] = useFonts({
    NotoSans_400Regular, NotoSans_600SemiBold, NotoSans_700Bold,
    NotoSansDevanagari_400Regular, NotoSansDevanagari_600SemiBold, NotoSansDevanagari_700Bold,
  });
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={client}>
        <LanguageProvider>
          <Gate ready={fontsLoaded || !!fontError} />
        </LanguageProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

/** Waits for fonts and the stored language before showing UI (if fonts fail, system fonts are used). */
function Gate({ ready }: { ready: boolean }) {
  const { ready: langReady } = useI18n();
  const show = ready && langReady;
  useEffect(() => { if (show) SplashScreen.hideAsync().catch(() => {}); }, [show]);
  if (!show) return null;
  return (
    <ToastProvider>
      <SignInPromptProvider>
        <TourProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.canvas }, animation: 'slide_from_right' }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
            <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
            {/* Bottom sheet over the screen it was opened from: RouteSheet draws and animates it. */}
            <Stack.Screen name="category/[slug]" options={{ presentation: 'transparentModal', animation: 'none', gestureEnabled: false, contentStyle: { backgroundColor: 'transparent' } }} />
            <Stack.Screen name="tender/[id]" />
            <Stack.Screen name="alerts" />
            <Stack.Screen name="saved" />
            <Stack.Screen name="profile/[section]" />
          </Stack>
        </TourProvider>
      </SignInPromptProvider>
    </ToastProvider>
  );
}
