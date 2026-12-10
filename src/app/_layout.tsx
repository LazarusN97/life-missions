import { Anton_400Regular } from '@expo-google-fonts/anton';
import { Rajdhani_600SemiBold, Rajdhani_700Bold } from '@expo-google-fonts/rajdhani';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { CelebrationProvider } from '@/providers/celebration-provider';
import { CrewDataProvider } from '@/providers/crew-data-provider';
import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { loading, session, profile } = useAuth();
  const [fontsLoaded, fontError] = useFonts({ Anton_400Regular, Rajdhani_600SemiBold, Rajdhani_700Bold });
  const ready = !loading && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  const signedIn = !!session;
  const inCrew = !!profile?.crew_id;

  return (
    <CrewDataProvider>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !inCrew}>
          <Stack.Screen name="crew" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && inCrew}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="mission/new" options={{ presentation: 'modal' }} />
          <Stack.Screen name="mission/[id]" />
        </Stack.Protected>
      </Stack>
    </CrewDataProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <CelebrationProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </CelebrationProvider>
    </AuthProvider>
  );
}
