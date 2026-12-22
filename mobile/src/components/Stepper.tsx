import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '../theme';

type Props = {
  valeur: number;
  onChange: (valeur: number) => void;
  min: number;
  max: number;
  /** Texte affiché (par défaut la valeur) — ex. « 4/5 ». */
  affichage?: string;
  nom: string;
  onDelete?: () => void;
};

/** Sélecteur − / + (niveau d'une compétence, écran 7 ; taille d'équipe, écran 11). */
export function Stepper({ valeur, onChange, min, max, affichage, nom, onDelete }: Props) {
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Diminuer ${nom}`}
        disabled={valeur <= min}
        onPress={() => onChange(valeur - 1)}
        style={[styles.btn, valeur <= min && styles.off]}
      >
        <Text style={styles.sign}>−</Text>
      </Pressable>
      <Text style={styles.value} accessibilityLabel={`${nom} : ${affichage ?? valeur}`}>
        {affichage ?? valeur}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Augmenter ${nom}`}
        disabled={valeur >= max}
        onPress={() => onChange(valeur + 1)}
        style={[styles.btn, valeur >= max && styles.off]}
      >
        <Text style={styles.sign}>+</Text>
      </Pressable>
      {onDelete ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Supprimer ${nom}`} onPress={onDelete} style={styles.btn}>
          <Text style={styles.trash}>🗑</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  btn: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: { opacity: 0.4 },
  sign: { fontSize: 18, color: colors.text, fontWeight: '600' },
  trash: { fontSize: 14 },
  value: { minWidth: 34, textAlign: 'center', fontSize: 13, color: colors.text, fontWeight: '600' },
});
