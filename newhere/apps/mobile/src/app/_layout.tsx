import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { isRtl } from '@newhere/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { I18nManager, Platform } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from '@/components/ui';
import { AuthProvider } from '@/lib/AuthProvider';
import { deviceLocale, i18n } from '@/lib/i18n';
import { configureNotifications } from '@/lib/notifications';
import { useSupabaseSync } from '@/lib/sync';
import { useAppStore } from '@/store/appStore';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 1000 * 60 * 30, retry: 1, refetchOnWindowFocus: false } },
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const hydrated = useAppStore((s) => s.hydrated);
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <ToastProvider>
                <AppShell />
              </ToastProvider>
            </AuthProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}

function AppShell() {
  const { colors, scheme } = useTheme();
  const { t } = useTranslation();
  const locale = useAppStore((s) => s.locale);
  const localeChosen = useAppStore((s) => s.localeChosen);
  const reduceMotion = useReducedMotion();
  useSupabaseSync();

  // Follow the device language until the user picks one explicitly.
  useEffect(() => {
    if (!localeChosen) useAppStore.setState({ locale: deviceLocale() });
  }, [localeChosen]);

  useEffect(() => {
    void i18n.changeLanguage(locale);
    // RTL layouts (Arabic, Persian, Urdu) need an app reload after switching direction.
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.dir = isRtl(locale) ? 'rtl' : 'ltr';
      document.documentElement.lang = locale;
    }
    I18nManager.allowRTL(true);
    if (I18nManager.isRTL !== isRtl(locale)) I18nManager.forceRTL(isRtl(locale));
  }, [locale]);

  useEffect(() => {
    void configureNotifications(t);
  }, [t]);

  const header = {
    headerShown: true,
    headerStyle: { backgroundColor: colors.background },
    headerTintColor: colors.text,
    headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.text },
    headerShadowVisible: false,
    headerBackButtonDisplayMode: 'minimal' as const,
  };

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: reduceMotion ? 'none' : 'default',
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="welcome" options={{ animation: reduceMotion ? 'none' : 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: reduceMotion ? 'none' : 'fade' }} />
        <Stack.Screen name="task/[id]" options={{ ...header, title: '' }} />
        <Stack.Screen name="article/[id]" options={{ ...header, title: '' }} />
        <Stack.Screen name="settings" options={{ ...header, title: t('settings.title') }} />
        <Stack.Screen name="reminders/index" options={{ ...header, title: t('reminders.title') }} />
        <Stack.Screen name="reminders/new" options={{ ...header, title: t('reminders.newTitle'), presentation: 'modal' }} />
        <Stack.Screen name="emergency" options={{ ...header, title: t('emergency.title') }} />
        <Stack.Screen name="feedback" options={{ ...header, title: t('feedback.title'), presentation: 'modal' }} />
        <Stack.Screen name="privacy" options={{ ...header, title: t('privacy.title') }} />
        <Stack.Screen name="letters" options={{ ...header, title: t('letters.title') }} />
        <Stack.Screen name="phrases" options={{ ...header, title: t('phrases.title') }} />
        <Stack.Screen name="find-help" options={{ ...header, title: t('findHelp.title') }} />
        <Stack.Screen name="documents/index" options={{ ...header, title: t('documents.title') }} />
        <Stack.Screen name="documents/edit" options={{ ...header, title: t('documents.add'), presentation: 'modal' }} />
        <Stack.Screen name="language" options={{ ...header, title: t('welcome.changeLanguage'), presentation: 'modal' }} />
        <Stack.Screen name="auth/sign-in" options={{ ...header, title: '' }} />
        <Stack.Screen name="auth/sign-up" options={{ ...header, title: '' }} />
        <Stack.Screen name="auth/forgot-password" options={{ ...header, title: '' }} />
        <Stack.Screen name="auth/reset-password" options={{ ...header, title: '' }} />
      </Stack>
    </>
  );
}
