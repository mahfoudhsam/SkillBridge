/** Écran 10 — Mes projets. */
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { suggererEquipes } from '../api/endpoints';
import { toMessage } from '../api/errors';
import type { Projet } from '../api/types';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Pill } from '../components/Pill';
import { Screen } from '../components/Screen';
import { AsyncView, EmptyState } from '../components/States';
import { Body, H1, H2, Muted } from '../components/Typo';
import { useMesProjets } from '../hooks/queries';
import type { ProjetsStackParams } from '../navigation/types';
import { spacing } from '../theme';

type Props = NativeStackScreenProps<ProjetsStackParams, 'MesProjets'>;

function meilleureEquipe(projet: Projet) {
  return [...projet.equipes].sort((a, b) => Number(b.validee) - Number(a.validee) || b.score_couverture - a.score_couverture)[0];
}

export function MesProjetsScreen({ navigation }: Props) {
  const projets = useMesProjets();
  const [enCours, setEnCours] = useState<number | null>(null);

  const obtenirEquipe = async (projetId: number) => {
    setEnCours(projetId);
    try {
      await suggererEquipes(projetId);
      await projets.refetch();
      navigation.navigate('EquipeProposee', { projetId });
    } catch (e) {
      Alert.alert('Équipe non disponible', toMessage(e));
    } finally {
      setEnCours(null);
    }
  };

  return (
    <Screen
      refreshing={projets.isRefetching}
      onRefresh={() => void projets.refetch()}
      footer={<Button testID="creer-projet" label="+ Créer un projet" onPress={() => navigation.navigate('CreerProjet')} />}
    >
      <View>
        <H1>Mes projets</H1>
        <Muted>Vos projets PFA et leurs équipes.</Muted>
      </View>
      <AsyncView query={projets}>
        {(projets.data?.length ?? 0) === 0 ? (
          <EmptyState title="Aucun projet" message="Créez un projet PFA pour obtenir une équipe suggérée." />
        ) : (
          projets.data?.map((p) => {
            const equipe = meilleureEquipe(p);
            return (
              <Card key={p.id}>
                <View style={styles.row}>
                  <H2 style={styles.titre}>{p.titre}</H2>
                  <Pill label="En cours" tone="mint" />
                </View>
                <Muted>Projet PFA · Chef de projet</Muted>
                <Body>
                  {equipe
                    ? `${equipe.validee ? 'Équipe validée' : 'Équipe proposée'} : ${equipe.membres.length} membres`
                    : 'Aucune équipe proposée pour le moment'}
                </Body>
                {equipe ? (
                  <Button label="Voir l'équipe proposée" variant="outline" onPress={() => navigation.navigate('EquipeProposee', { projetId: p.id })} />
                ) : (
                  <Button label="Obtenir une équipe suggérée" variant="outline" loading={enCours === p.id} onPress={() => void obtenirEquipe(p.id)} />
                )}
              </Card>
            );
          })
        )}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  titre: { flex: 1 },
});
