/** Écran 3 — Formations recommandées (cartes façon Coursera, filtres par compétence). */
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { getStatus } from '../api/errors';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Pill } from '../components/Pill';
import { Screen } from '../components/Screen';
import { AsyncView, EmptyState } from '../components/States';
import { Body, H1, H2, Muted } from '../components/Typo';
import { useParcours } from '../hooks/queries';
import type { ParcoursStackParams } from '../navigation/types';
import { colors, spacing } from '../theme';
import { pourcentage } from '../utils/format';

type Props = NativeStackScreenProps<ParcoursStackParams, 'Formations'>;
const PAS = 5;
const MAX = 20;

async function ouvrirFormation(url: string | null) {
  // Uniquement des liens HTTPS (pas de schéma arbitraire).
  if (!url || !url.toLowerCase().startsWith('https://')) {
    Alert.alert('Lien indisponible', "Cette formation n'a pas de lien sécurisé.");
    return;
  }
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Lien indisponible', "Impossible d'ouvrir ce lien.");
  }
}

export function FormationsScreen({ navigation }: Props) {
  const [topN, setTopN] = useState(PAS);
  const [filtre, setFiltre] = useState<string | null>(null);
  const parcours = useParcours(topN);
  const data = parcours.data;

  const competencesCibles = useMemo(
    () => (data?.ecart.competences ?? []).filter((c) => c.statut !== 'acquis').map((c) => c.nom),
    [data],
  );
  const formations = useMemo(
    () =>
      (data?.formations ?? []).filter(
        (f) => !filtre || f.formation.competences_developpees.some((c) => c.nom === filtre),
      ),
    [data, filtre],
  );

  const sansMetier = parcours.isError && getStatus(parcours.error) === 409;

  return (
    <Screen refreshing={parcours.isRefetching && !parcours.isPlaceholderData} onRefresh={() => void parcours.refetch()}>
      <View>
        <H1>Formations recommandées</H1>
        <Muted>{data ? `Pour devenir ${data.ecart.metier_nom}` : 'Classées pour combler votre écart'}</Muted>
      </View>

      {sansMetier ? (
        <EmptyState
          title="Aucun métier cible"
          message="Choisissez d'abord un métier cible pour recevoir des formations."
          actionLabel="Choisir un métier cible"
          onAction={() => navigation.navigate('ChoixMetier')}
        />
      ) : (
        <AsyncView query={parcours} label="Calcul de vos recommandations…">
          {competencesCibles.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              <Chip label="Toutes" selected={filtre === null} onPress={() => setFiltre(null)} />
              {competencesCibles.map((nom) => (
                <Chip key={nom} label={nom} selected={filtre === nom} onPress={() => setFiltre(nom)} />
              ))}
            </ScrollView>
          ) : null}

          <Card tone="mint">
            <H2>Recommandé pour vous</H2>
            {formations.length === 0 ? (
              <Muted>
                {data && data.formations.length === 0
                  ? 'Aucune formation à recommander : vous avez acquis toutes les compétences du métier.'
                  : 'Aucune formation ne correspond à ce filtre.'}
              </Muted>
            ) : (
              formations.map(({ formation, score_cosinus }) => (
                <Pressable
                  key={formation.id}
                  testID={`formation-${formation.id}`}
                  accessibilityRole="link"
                  accessibilityLabel={`${formation.titre}, ${formation.plateforme}`}
                  onPress={() => void ouvrirFormation(formation.url)}
                  style={styles.carte}
                >
                  <Muted>[{formation.plateforme}]</Muted>
                  <Body style={styles.titre}>{formation.titre}</Body>
                  <View style={styles.ligne}>
                    <Pill
                      label={`Développe : ${formation.competences_developpees.map((c) => c.nom).slice(0, 2).join(', ')}`}
                      tone="indigo"
                    />
                    <Muted>Pertinence {pourcentage(score_cosinus)}</Muted>
                  </View>
                </Pressable>
              ))
            )}
          </Card>

          {data && data.formations.length >= topN && topN < MAX ? (
            <Button label="Voir plus de formations" variant="outline" onPress={() => setTopN((n) => Math.min(MAX, n + PAS))} loading={parcours.isFetching} />
          ) : null}
        </AsyncView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { gap: spacing.sm, paddingVertical: spacing.xs },
  carte: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md, gap: 6 },
  titre: { fontWeight: '700' },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
});
