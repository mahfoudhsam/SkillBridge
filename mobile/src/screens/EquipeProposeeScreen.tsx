/** Écran 4 — Équipe proposée : couverture, membres, « Valider cette équipe ». */
import { useQueryClient } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { suggererEquipes, validerEquipe } from '../api/endpoints';
import { toMessage } from '../api/errors';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { ProgressBar } from '../components/Gauges';
import { Screen } from '../components/Screen';
import { AsyncView, EmptyState } from '../components/States';
import { Body, H1, Muted } from '../components/Typo';
import { keys, useEquipes, useProjet } from '../hooks/queries';
import type { ProjetsStackParams } from '../navigation/types';
import { colors, spacing } from '../theme';

type Props = NativeStackScreenProps<ProjetsStackParams, 'EquipeProposee'>;

export function EquipeProposeeScreen({ navigation, route }: Props) {
  const { projetId } = route.params;
  const qc = useQueryClient();
  const projet = useProjet(projetId);
  const equipes = useEquipes(projetId);
  const [index, setIndex] = useState(0);
  const [enCours, setEnCours] = useState(false);

  const liste = equipes.data ?? [];
  const equipe = liste[Math.min(index, Math.max(0, liste.length - 1))];

  const recharger = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: keys.equipes(projetId) }),
      qc.invalidateQueries({ queryKey: keys.projets }),
      qc.invalidateQueries({ queryKey: keys.projet(projetId) }),
    ]);

  const valider = async () => {
    if (!equipe) return;
    setEnCours(true);
    try {
      await validerEquipe(projetId, equipe.equipe_id);
      await recharger();
    } catch (e) {
      Alert.alert('Validation impossible', toMessage(e));
    } finally {
      setEnCours(false);
    }
  };

  const suggerer = async () => {
    setEnCours(true);
    try {
      await suggererEquipes(projetId);
      await recharger();
    } catch (e) {
      Alert.alert('Équipe non disponible', toMessage(e));
    } finally {
      setEnCours(false);
    }
  };

  const [couvertes, requises] = equipe ? equipe.couverture.split('/') : ['0', '0'];

  return (
    <Screen
      refreshing={equipes.isRefetching}
      onRefresh={() => void equipes.refetch()}
      footer={
        equipe ? (
          <Button
            testID="valider-equipe"
            label={equipe.validee ? '✓ Équipe validée' : 'Valider cette équipe'}
            onPress={valider}
            loading={enCours}
            disabled={equipe.validee}
          />
        ) : undefined
      }
    >
      <View>
        <H1>Équipe proposée</H1>
        <Muted>Projet PFA · {projet.data?.titre ?? '…'}</Muted>
      </View>

      <AsyncView query={equipes}>
        {!equipe ? (
          <EmptyState
            title="Aucune équipe proposée"
            message="Lancez la suggestion pour composer une équipe aux compétences complémentaires."
            actionLabel={enCours ? 'Calcul…' : 'Obtenir une équipe suggérée'}
            onAction={() => void suggerer()}
          />
        ) : (
          <>
            {liste.length > 1 ? (
              <View style={styles.chips}>
                {liste.map((e, i) => (
                  <Chip key={e.equipe_id} label={`Proposition ${i + 1}`} selected={i === index} onPress={() => setIndex(i)} />
                ))}
              </View>
            ) : null}

            <Card>
              <Muted>Couverture des compétences</Muted>
              <Text style={styles.score} accessibilityLabel={`Couverture ${couvertes} sur ${requises}`} testID="couverture">
                {couvertes} / {requises}
              </Text>
              <ProgressBar valeur={equipe.score_couverture} max={1} height={8} />
              <View style={styles.chips}>
                {equipe.competences.map((c) => (
                  <Chip key={c.nom} tone={c.couverte ? 'mint' : 'amber'} label={`${c.couverte ? '✓' : '✕'} ${c.nom}`} />
                ))}
              </View>
            </Card>

            {equipe.membres.map((m) => (
              <Card key={m.id} style={styles.membre}>
                <Avatar nom={m.nom} />
                <View style={styles.membreTexte}>
                  <Body style={styles.nom}>{m.nom}</Body>
                  <Muted>Apporte : {m.competences_apportees.length > 0 ? m.competences_apportees.join(', ') : '—'}</Muted>
                </View>
                <Button
                  label="Profil"
                  variant="outline"
                  compact
                  onPress={() => navigation.navigate('ProfilEtudiant', { etudiantId: m.id, apporte: m.competences_apportees })}
                />
              </Card>
            ))}
          </>
        )}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  score: { fontSize: 34, fontWeight: '800', color: colors.primary },
  membre: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  membreTexte: { flex: 1, gap: 2 },
  nom: { fontWeight: '700' },
});
