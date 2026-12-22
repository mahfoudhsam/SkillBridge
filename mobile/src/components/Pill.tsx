import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { StatutEcart } from '../api/types';
import { colors, radius, spacing } from '../theme';
import { STATUT_LIBELLE } from '../utils/format';

type Tone = 'mint' | 'amber' | 'gray' | 'indigo' | 'danger';

const TONES: Record<Tone, { bg: string; fg: string }> = {
  mint: { bg: colors.mint, fg: colors.primaryDark },
  amber: { bg: colors.amber, fg: colors.amberText },
  gray: { bg: colors.grayPill, fg: colors.textMuted },
  indigo: { bg: colors.indigo, fg: colors.indigoText },
  danger: { bg: colors.dangerSoft, fg: colors.danger },
};

export function Pill({ label, tone = 'gray' }: { label: string; tone?: Tone }) {
  const { bg, fg } = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color: fg }]}>{label}</Text>
    </View>
  );
}

const STATUT_TONE: Record<StatutEcart, Tone> = { acquis: 'mint', a_renforcer: 'amber', a_acquerir: 'amber' };

/** Pastille de statut d'une compétence : Acquis / À renforcer / À acquérir. */
export function StatusPill({ statut }: { statut: StatutEcart }) {
  const prefixe = statut === 'acquis' ? '✓ ' : '';
  return <Pill label={`${prefixe}${STATUT_LIBELLE[statut]}`} tone={STATUT_TONE[statut]} />;
}

const styles = StyleSheet.create({
  pill: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 3 },
  text: { fontSize: 11, fontWeight: '700' },
});
