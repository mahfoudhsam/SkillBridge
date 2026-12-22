import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { NIVEAU_MAX, colors, radius, spacing } from '../theme';
import { clamp } from '../utils/format';

/** Jauge de niveau sur 5 : cinq segments, libellé « 4/5 » (profils, écrans 1, 6). */
export function SkillGauge({ nom, niveau }: { nom: string; niveau: number }) {
  const n = clamp(niveau, 0, NIVEAU_MAX);
  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${nom} : niveau ${n} sur ${NIVEAU_MAX}`}
      testID={`gauge-${nom}`}
    >
      <Text style={styles.nom} numberOfLines={2}>
        {nom}
      </Text>
      <View style={styles.segments}>
        {Array.from({ length: NIVEAU_MAX }, (_, i) => (
          <View key={i} style={[styles.segment, i < n && styles.segmentOn]} />
        ))}
      </View>
      <Text style={styles.valeur}>
        {n}/{NIVEAU_MAX}
      </Text>
    </View>
  );
}

/** Barre de progression fine (écrans 2 et 9). `valeur` et `max` en unités quelconques. */
export function ProgressBar({ valeur, max, height = 6 }: { valeur: number; max: number; height?: number }) {
  const ratio = max > 0 ? clamp(valeur / max, 0, 1) : 0;
  return (
    <View style={[styles.track, { height }]} accessibilityRole="progressbar">
      <View style={[styles.fill, { width: `${ratio * 100}%`, height }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 28 },
  nom: { flex: 1, fontSize: 13, color: colors.text },
  segments: { flexDirection: 'row', gap: 3 },
  segment: { width: 22, height: 5, borderRadius: radius.pill, backgroundColor: colors.track },
  segmentOn: { backgroundColor: colors.primary },
  valeur: { width: 28, textAlign: 'right', fontSize: 12, color: colors.textMuted },
  track: { backgroundColor: colors.track, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { backgroundColor: colors.primary, borderRadius: radius.pill },
});
