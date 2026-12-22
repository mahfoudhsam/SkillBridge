import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing } from '../theme';

type Props = {
  label: string;
  selected?: boolean;
  /** Affiche une croix « × » pour retirer la puce. */
  onRemove?: () => void;
  onPress?: () => void;
  tone?: 'mint' | 'amber' | 'neutral';
};

export function Chip({ label, selected, onRemove, onPress, tone = 'neutral' }: Props) {
  const fond = selected || tone === 'mint' ? colors.mint : tone === 'amber' ? colors.amber : colors.surface;
  const bordure = selected || tone === 'mint' ? colors.primary : tone === 'amber' ? colors.amber : colors.border;
  const texte = tone === 'amber' ? colors.amberText : selected || tone === 'mint' ? colors.primaryDark : colors.text;
  return (
    <Pressable
      accessibilityRole={onRemove ? 'button' : 'button'}
      accessibilityLabel={onRemove ? `Retirer ${label}` : label}
      onPress={onRemove ?? onPress}
      disabled={!onRemove && !onPress}
      style={[styles.chip, { backgroundColor: fond, borderColor: bordure }]}
    >
      <Text style={[styles.text, { color: texte }]}>
        {label}
        {onRemove ? ' ×' : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    minHeight: 32,
    justifyContent: 'center',
  },
  text: { fontSize: 12, fontWeight: '600' },
});
