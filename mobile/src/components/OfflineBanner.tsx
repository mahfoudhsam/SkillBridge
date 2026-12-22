import { useNetInfo } from '@react-native-community/netinfo';
import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '../theme';

/** Bandeau affiché quand l'appareil n'a pas de connexion (mode hors ligne). */
export function OfflineBanner() {
  const { isConnected } = useNetInfo();
  const insets = useSafeAreaInsets();
  if (isConnected !== false) return null;
  return (
    <Text accessibilityRole="alert" style={[styles.banner, { paddingTop: insets.top + spacing.xs }]}>
      Vous êtes hors ligne. Les données affichées peuvent être obsolètes.
    </Text>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.amber,
    color: colors.amberText,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
  },
});
