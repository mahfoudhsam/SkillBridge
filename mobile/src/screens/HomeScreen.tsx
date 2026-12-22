/** Écran 9 — Accueil : parcours, formation recommandée, projets. */
import { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { getStatus } from '../api/errors';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ProgressBar } from '../components/Gauges';
import { Pill } from '../components/Pill';
import { Screen } from '../components/Screen';
import { ErrorView, LoadingView } from '../components/States';
import { Body, H1, H2, Muted } from '../components/Typo';
import { useEcart, useMesProjets, useParcours, useProfil } from '../hooks/queries';
import type { AccueilStackParams, TabParams } from '../navigation/types';
import { useAuth } from '../store/AuthContext';
import { spacing } from '../theme';
import { prenom } from '../utils/texte';

type Props = CompositeScreenProps<
  NativeStackScreenProps<AccueilStackParams, 'Accueil'>,
  BottomTabScreenProps<TabParams>
>;

export function HomeScreen({ navigation }: Props) {
  const { user } = useAuth();
  const profil = useProfil();
  const aMetier = !!profil.data?.metier_cible;
  const ecart = useEcart(aMetier);
  const formations = useParcours(1, aMetier);
  const projets = useMesProjets();

  const rafraichir = () => {
    void profil.refetch();
    void projets.refetch();
    if (aMetier) {
      void ecart.refetch();
      void formations.refetch();
    }
  };

  const e = ecart.data;
  const total = e?.competences.length ?? 0;
  const aDevelopper = e ? e.resume.a_renforcer + e.resume.a_acquerir : 0;
  const top = formations.data?.formations[0]?.formation;

  return (
    <Screen refreshing={profil.isRefetching || projets.isRefetching} onRefresh={rafraichir}>
      <View>
        <H1>Bonjour {user ? prenom(user.nom) : ''}</H1>
        <Muted>Voici où vous en êtes.</Muted>
      </View>

      {/* Mon parcours */}
      <Card>
        <View style={styles.row}>
          <H2>Mon parcours</H2>
          {e ? <Pill label={aDevelopper > 0 ? 'À renforcer' : '✓ Acquis'} tone={aDevelopper > 0 ? 'amber' : 'mint'} /> : null}
        </View>
        {profil.isLoading ? (
          <LoadingView />
        ) : profil.isError ? (
          <ErrorView error={profil.error} onRetry={() => void profil.refetch()} />
        ) : !aMetier ? (
          <>
            <Body>Choisissez un métier cible pour voir votre écart de compétences.</Body>
            <Button label="Choisir un métier cible" onPress={() => navigation.navigate('ParcoursTab', { screen: 'ChoixMetier' })} />
          </>
        ) : ecart.isLoading ? (
          <LoadingView />
        ) : ecart.isError ? (
          <ErrorView error={ecart.error} onRetry={() => void ecart.refetch()} />
        ) : (
          <>
            <Muted>Métier cible : {e?.metier_nom}</Muted>
            <Muted>
              {aDevelopper} compétence{aDevelopper > 1 ? 's' : ''} à développer sur {total}
            </Muted>
            <ProgressBar valeur={total - aDevelopper} max={total} />
            <Button label="Voir mon parcours" variant="outline" onPress={() => navigation.navigate('ParcoursTab', { screen: 'MonParcours' })} />
          </>
        )}
      </Card>

      {/* Recommandé pour vous */}
      <Card>
        <H2>Recommandé pour vous</H2>
        {!aMetier ? (
          <Muted>Vos formations recommandées apparaîtront ici après le choix d'un métier cible.</Muted>
        ) : formations.isLoading ? (
          <LoadingView label="Calcul des recommandations…" />
        ) : formations.isError ? (
          getStatus(formations.error) === 409 ? (
            <Muted>Choisissez un métier cible pour obtenir des recommandations.</Muted>
          ) : (
            <ErrorView error={formations.error} onRetry={() => void formations.refetch()} />
          )
        ) : top ? (
          <>
            <Body style={styles.bold}>{top.titre}</Body>
            <Pill label={`Développe : ${top.competences_developpees.map((c) => c.nom).slice(0, 2).join(', ')}`} tone="indigo" />
            <Button label="Voir les formations" variant="outline" compact onPress={() => navigation.navigate('ParcoursTab', { screen: 'Formations' })} />
          </>
        ) : (
          <Muted>Aucune formation à recommander : vous avez déjà tout acquis pour ce métier.</Muted>
        )}
      </Card>

      {/* Mes projets */}
      <Card>
        <H2>Mes projets</H2>
        {projets.isLoading ? (
          <LoadingView />
        ) : projets.isError ? (
          <ErrorView error={projets.error} onRetry={() => void projets.refetch()} />
        ) : (projets.data?.length ?? 0) === 0 ? (
          <>
            <Muted>Aucun projet pour le moment. Créez-en un pour obtenir une équipe suggérée.</Muted>
            <Button label="Créer un projet" onPress={() => navigation.navigate('ProjetsTab', { screen: 'CreerProjet' })} />
          </>
        ) : (
          <>
            <Body>
              {projets.data?.length} projet{(projets.data?.length ?? 0) > 1 ? 's' : ''} en cours
            </Body>
            <Button label="Voir mes projets" variant="outline" onPress={() => navigation.navigate('ProjetsTab', { screen: 'MesProjets' })} />
          </>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  bold: { fontWeight: '700' },
});
