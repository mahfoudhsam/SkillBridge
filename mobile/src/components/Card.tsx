import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { colors, radius, spacing } from '../theme';

type Props = { children: React.ReactNode; tone?: 'default' | 'mint'; style?: ViewStyle };

/** Carte arrondie : un bloc par sujet, fond clair. */
export function Card({ children, tone = 'default', style }: Props) {
  return <View style={[styles.card, tone === 'mint' && styles.mint, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  mint: { backgroundColor: colors.mintSoft, borderColor: colors.mint },
});
