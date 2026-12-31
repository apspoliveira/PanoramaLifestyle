import { Caudex_400Regular, Caudex_400Regular_Italic, Caudex_700Bold } from '@expo-google-fonts/caudex';
import {
  NunitoSans_400Regular,
  NunitoSans_500Medium,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
} from '@expo-google-fonts/nunito-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components/feedback/Toast';
import { I18nProvider } from '@/i18n';
import { configureNotifications } from '@/services/notifications';
import { ProfileProvider } from '@/services/profile';

configureNotifications();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Caudex_400Regular,
    Caudex_400Regular_Italic,
    Caudex_700Bold,
    NunitoSans_400Regular,
    NunitoSans_500Medium,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
  });

  // Wait for the fonts so text doesn't flash in the system font; a load error falls back to it.
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <I18nProvider>
          <ProfileProvider>
            <ToastProvider>
              <StatusBar style="dark" />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="index" />
                <Stack.Screen name="setup" />
                <Stack.Screen name="(drawer)" />
                <Stack.Screen name="workout-session" options={{ animation: 'fade' }} />
                <Stack.Screen name="recipe/[id]" options={{ headerShown: true }} />
                <Stack.Screen name="cook/[id]" options={{ animation: 'fade' }} />
                <Stack.Screen name="recipes" options={{ headerShown: true }} />
                <Stack.Screen name="calendar" options={{ headerShown: true }} />
              </Stack>
            </ToastProvider>
          </ProfileProvider>
        </I18nProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
