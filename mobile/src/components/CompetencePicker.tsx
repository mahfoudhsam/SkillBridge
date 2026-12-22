import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Competence } from '../api/types';
import { useCompetences } from '../hooks/queries';
import { colors, radius, spacing } from '../theme';
import { normaliser } from '../utils/texte';
import { Button } from './Button';
import { AsyncView, EmptyState } from './States';
import { TextField } from './TextField';

type Props = {
  visible: boolean;
  /** Identifiants déjà choisis, masqués de la liste. */
  exclus: number[];
  onSelect: (competence: Competence) => void;
  onClose: () => void;
};

/** Fenêtre de choix d'une compétence du référentiel (« + Ajouter », écrans 7 et 11). */
export function CompetencePicker({ visible, exclus, onSelect, onClose }: Props) {
  const competences = useCompetences();
  const [recherche, setRecherche] = useState('');

  const liste = useMemo(() => {
    const q = normaliser(recherche.trim());
    return (competences.data ?? []).filter((c) => !exclus.includes(c.id) && normaliser(c.nom).includes(q));
  }, [competences.data, exclus, recherche]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.head}>
          <Text style={styles.titre}>Ajouter une compétence</Text>
          <Button label="Fermer" variant="ghost" compact onPress={onClose} />
        </View>
        <View style={styles.search}>
          <TextField label="Rechercher" value={recherche} onChangeText={setRecherche} placeholder="Ex. Docker" autoFocus />
        </View>
        <AsyncView query={competences}>
          <FlatList
            data={liste}
            keyExtractor={(c) => String(c.id)}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.liste}
            ListEmptyComponent={<EmptyState title="Aucun résultat" message="Aucune compétence disponible ne correspond." />}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Ajouter ${item.nom}`}
                onPress={() => {
                  setRecherche('');
                  onSelect(item);
                }}
                style={styles.item}
              >
                <Text style={styles.nom}>{item.nom}</Text>
                {item.categorie ? <Text style={styles.cat}>{item.categorie}</Text> : null}
              </Pressable>
            )}
          />
        </AsyncView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg },
  titre: { fontSize: 18, fontWeight: '700', color: colors.text },
  search: { paddingHorizontal: spacing.lg },
  liste: { padding: spacing.lg, gap: spacing.sm },
  item: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 44,
    alignItems: 'center',
  },
  nom: { color: colors.text, fontWeight: '600' },
  cat: { color: colors.textMuted, fontSize: 12 },
});
