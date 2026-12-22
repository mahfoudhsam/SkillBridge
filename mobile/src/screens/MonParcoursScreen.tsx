/** Écran 2 — Mon parcours : écart entre le profil et le métier visé. */
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { getStatus } from '../api/errors';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ProgressBar } from '../components/Gauges';
import { StatusPill } from '../components/Pill';
import { Screen } from '../components/Screen';
import { AsyncView, EmptyState } from '../components/States';
import { Body, H1, Muted } from '../components/Typo';
import { useEcart, useProfil } from '../hooks/queries';
import type { ParcoursStackParams } from '../navigation/types';
import { colors, spacing } from '../theme';

type Props = NativeStackScreenProps<ParcoursStackParams, 'MonParcours'>;

export function MonParcoursScreen({ navigation }: Props) {
  const profil = useProfil();
  const aMetier = !!profil.data?.metier_cible;
  const ecart = useEcart(aMetier);
  const e = ecart.data;
  const total = e?.competences.length ?? 0;
  const aDevelopper = e ? e.resume.a_renforcer + e.resume.a_acquerir : 0;

  return (
    <Screen
      refreshing={profil.isRefetching || ecart.isRefetching}
      onRefresh={() => {
        void profil.refetch();
        if (aMetier) void ecart.refetch();
      }}
    >
      <View>
        <H1>Mon parcours</H1>
        <Muted>Écart entre votre profil et le métier visé</Muted>
      </View>

      <AsyncView query={profil}>
        <Card>
          <View style={styles.row}>
            <View>
              <Muted>Métier cible</Muted>
              <Body style={styles.bold}>{profil.data?.metier_cible?.nom ?? 'Aucun'}</Body>
            </View>
            <Button
              testID="changer-metier"
              label={aMetier ? 'Changer ›' : 'Choisir ›'}
              variant="ghost"
              compact
              onPress={() => navigation.navigate('ChoixMetier')}
            />
          </View>
        </Card>

        {!aMetier ? (
          <EmptyState
            title="Aucun métier cible"
            message="Choisissez le métier que vous visez pour voir les compétences à développer."
            actionLabel="Choisir un métier cible"
            onAction={() => navigation.navigate('ChoixMetier')}
          />
        ) : (
          <AsyncView query={{ ...ecart, isError: ecart.isError && getStatus(ecart.error) !== 409 }}>
            {e ? (
              <>
                <Card tone="mint">
                  <Text style={styles.resume}>
                    {aDevelopper} compétence{aDevelopper > 1 ? 's' : ''} à développer sur {total}
                  </Text>
                  <Muted>Niveaux requis pour {e.metier_nom}, comparés à votre profil</Muted>
                  <View style={styles.liste}>
                    {e.competences.map((c) => (
                      <View key={c.nom} style={styles.item} testID={`ecart-${c.nom}`}>
                        <View style={styles.row}>
                          <Body style={styles.bold}>{c.nom}</Body>
                          <StatusPill statut={c.statut} />
                        </View>
                        <ProgressBar valeur={c.niveau_etudiant} max={c.niveau_requis} />
                        <Muted style={styles.droite}>
                          {c.niveau_etudiant} / {c.niveau_requis}
                        </Muted>
                      </View>
                    ))}
                  </View>
                </Card>
                <Button label="Voir les formations recommandées" onPress={() => navigation.navigate('Formations')} />
              </>
            ) : null}
          </AsyncView>
        )}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  bold: { fontWeight: '700' },
  resume: { fontSize: 15, fontWeight: '700', color: colors.text },
  liste: { gap: spacing.sm, marginTop: spacing.sm },
  item: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md, gap: 6 },
  droite: { textAlign: 'right' },
});
