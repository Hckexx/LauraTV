import React from 'react';
import { AppState, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

import { colors } from '../src/theme/colors';
import { UpdateGate } from '../src/features/update/UpdateGate';
import { AnnouncementGate } from '../src/features/announcement/AnnouncementGate';
import { ServerStatusBanner } from '../src/components/common/ServerStatusBanner';
import { OfflineBanner } from '../src/features/network/OfflineBanner';
import { PresenceReporter } from '../src/features/presence/PresenceReporter';
import { WhatsNewGate } from '../src/features/whats-new/WhatsNewGate';
import { SyncStarter } from '../src/features/sync/SyncCard';
import { QuickActionsProvider } from '../src/features/quick-actions/QuickActionsProvider';
import { loadThemePreset } from '../src/theme/preferences';
import { getThemeVersion, subscribeThemeVersion } from '../src/theme/themed';
import { refreshRemoteConfig } from '../src/features/config/remote-config';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootLayout() {
  // Load the saved theme before anything draws, so the app never flashes the wrong colours. The race
  // guarantees a slow or broken storage read can never hold the app on a blank screen.
  const [themeReady, setThemeReady] = React.useState(false);
  // Changing theme bumps this number; keying the navigator on it re-renders every screen with fresh colours.
  const themeVersion = React.useSyncExternalStore(subscribeThemeVersion, getThemeVersion);

  React.useEffect(() => {
    let alive = true;
    const done = () => { if (alive) setThemeReady(true); };
    const timer = setTimeout(done, 1500);
    loadThemePreset().then(done, done);
    void refreshRemoteConfig();
    // Pick up the owner's changes whenever the app comes back to the foreground.
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') void refreshRemoteConfig(); });
    return () => { alive = false; clearTimeout(timer); sub.remove(); };
  }, []);

  if (!themeReady) {
    return <View style={{ flex: 1, backgroundColor: '#0d0f12' }} />;
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider
        client={queryClient}
      >
        <StatusBar style="light" />
        <PresenceReporter />
        <SyncStarter />
        <OfflineBanner />
        <WhatsNewGate />

        <UpdateGate>
          <AnnouncementGate>
            <QuickActionsProvider>
            <Stack
              key={themeVersion}
              screenOptions={{
                headerShown: false,
                contentStyle: {
                  backgroundColor:
                    colors.bg.base,
                },
                animation:
                  'fade',
                animationDuration: 180,
              }}
            >
              <Stack.Screen
                name="(tabs)"
                options={{
                  headerShown: false,
                }}
              />

              <Stack.Screen
                name="movie/[id]"
                options={{
                  headerShown: false,
                }}
              />

              <Stack.Screen
                name="tv/[id]"
                options={{
                  headerShown: false,
                }}
              />

              <Stack.Screen
                name="tv/[id]/season/[seasonNumber]"
                options={{
                  headerShown: false,
                }}
              />

              <Stack.Screen
                name="watch/[mediaId]"
                options={{
                  headerShown: false,
                }}
              />

              <Stack.Screen
                name="watchlist"
                options={{
                  headerShown: false,
                }}
              />

              <Stack.Screen
                name="profile"
                options={{
                  headerShown: false,
                }}
              />

              <Stack.Screen
                name="copyright"
                options={{
                  headerShown: false,
                }}
              />
              <Stack.Screen name="anime/[malId]" options={{ headerShown: false }} />
              <Stack.Screen name="browse" options={{ headerShown: false }} />
              <Stack.Screen name="inbox" options={{ headerShown: false }} />
              <Stack.Screen name="genre/[type]/[id]" options={{ headerShown: false }} />
            </Stack>
            </QuickActionsProvider>
            <ServerStatusBanner />
          </AnnouncementGate>
        </UpdateGate>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}