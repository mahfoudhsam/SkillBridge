/** Écran 6 — Profil d'un étudiant (depuis l'équipe proposée). */
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '../components/Avatar';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { SkillGauge } from '../components/Gauges';
import { Pill } from '../components/Pill';
import { Screen } from '../components/Screen';
import { AsyncView } from '../components/States';
import { Body, H1, H2, Muted } from '../components/Typo';
import { useProfilPublic } from '../hooks/queries';
import type { ProjetsStackParams } from '../navigation/types';
import { colors, spacing } from '../theme';

type Props = NativeStackScreenProps<ProjetsStackParams, 'ProfilEtudiant'>;

export function ProfilEtudiantScreen({ route }: Props) {
  const { etudiantId, apporte } = route.params;
  const profil = useProfilPublic(etudiantId);
  const p = profil.data;

  return (
    <Screen refreshing={profil.isRefetching} onRefresh={() => void profil.refetch()}>
      <AsyncView query={profil}>
        {p ? (
          <>
            <Card style={styles.entete}>
              <View style={styles.bandeau} />
              <View style={styles.avatar}>
                <Avatar nom={p.nom} size={64} />
              </View>
              <View style={styles.corps}>
                <H1>{p.nom}</H1>
                <Muted>Étudiant(e) en ingénierie · Sup'Com</Muted>
                {p.disponible ? <Pill label="✓ Disponible pour un projet" tone="mint" /> : <Pill label="Non disponible" tone="gray" />}
                {p.metier_cible ? (
                  <View style={styles.objectif}>
                    <Muted>Objectif</Muted>
                    <Body style={styles.gras}>{p.metier_cible.nom}</Body>
                  </View>
                ) : null}
              </View>
            </Card>

            {apporte && apporte.length > 0 ? (
              <Card tone="mint">
                <H2>Apporte à l'équipe proposée</H2>
                <View style={styles.chips}>
                  {apporte.map((nom) => (
                    <Chip key={nom} tone="mint" label={`✓ ${nom}`} />
                  ))}
                </View>
              </Card>
            ) : null}

            <Card>
              <H2>Compétences</H2>
              {p.niveaux_competences.length === 0 ? (
                <Muted>Aucune compétence renseignée pour le moment.</Muted>
              ) : (
                [...p.niveaux_competences]
                  .sort((a, b) => b.niveau - a.niveau)
                  .map((n) => <SkillGauge key={n.id} nom={n.competence.nom} niveau={n.niveau} />)
              )}
            </Card>
          </>
        ) : null}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  entete: { padding: 0, overflow: 'hidden', paddingBottom: spacing.lg },
  bandeau: { height: 56, backgroundColor: colors.primary },
  avatar: { marginTop: -32, marginLeft: spacing.lg },
  corps: { paddingHorizontal: spacing.lg, gap: spacing.xs },
  objectif: { gap: 2, marginTop: spacing.xs },
  gras: { fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
