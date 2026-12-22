import { NetInfoStateType, addEventListener } from '@react-native-community/netinfo';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { getStatus } from './src/api/errors';
import { OfflineBanner } from './src/components/OfflineBanner';
import { RootNavigator } from './src/navigation/RootNavigator';
import { AuthProvider } from './src/store/AuthContext';

// React Query suspend les requêtes tant que l'appareil est hors ligne.
onlineManager.setEventListener((setOnline) =>
  addEventListener((state) => setOnline(state.isConnected !== false && state.type !== NetInfoStateType.none)),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Inutile de réessayer une erreur client (4xx) : seules les pannes réseau/serveur sont retentées.
      retry: (tentatives, error) => {
        const code = getStatus(error);
        return (code === undefined || code >= 500) && tentatives < 2;
      },
    },
  },
});

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="dark" />
          <OfflineBanner />
          <RootNavigator />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
