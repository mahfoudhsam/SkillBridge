/** Écrans 1 (Profil) et 5 (Profil à compléter, état vide en 2 étapes). */
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Avatar } from '../components/Avatar';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ProgressBar, SkillGauge } from '../components/Gauges';
import { Pill } from '../components/Pill';
import { Screen } from '../components/Screen';
import { AsyncView } from '../components/States';
import { Body, H1, H2, Muted } from '../components/Typo';
import { useCVInfo, useMesProjets, useProfil } from '../hooks/queries';
import type { ProfilStackParams, TabParams } from '../navigation/types';
import { useAuth } from '../store/AuthContext';
import { colors, spacing } from '../theme';

type Props = CompositeScreenProps<
  NativeStackScreenProps<ProfilStackParams, 'Profil'>,
  BottomTabScreenProps<TabParams>
>;

export function ProfilScreen({ navigation }: Props) {
  const { signOut } = useAuth();
  const profil = useProfil();
  const cv = useCVInfo();
  const projets = useMesProjets();

  const p = profil.data;
  const aCV = !!cv.data;
  const aMetier = !!p?.metier_cible;
  const etapes = Number(aCV) + Number(aMetier);
  const complet = etapes === 2;
  const competences = p?.niveaux_competences ?? [];
  const depuisCV = competences.some((c) => c.source === 'cv');

  const allerMetier = () => navigation.navigate('ParcoursTab', { screen: 'ChoixMetier' });

  return (
    <Screen
      refreshing={profil.isRefetching}
      onRefresh={() => {
        void profil.refetch();
        void cv.refetch();
        void projets.refetch();
      }}
    >
      <AsyncView query={profil}>
        {p ? (
          <>
            {/* Carte de profil façon LinkedIn */}
            <Card style={styles.entete}>
              <View style={styles.bandeau} />
              <View style={styles.avatar}>
                <Avatar nom={p.nom} size={64} />
              </View>
              <View style={styles.corps}>
                <H1>{p.nom}</H1>
                {complet ? (
                  <>
                    <Muted>Étudiant(e) en ingénierie · Sup'Com</Muted>
                    {p.disponible ? <Pill label="✓ Disponible pour un projet" tone="mint" /> : null}
                    <View style={styles.ligne}>
                      <View>
                        <Muted>Objectif</Muted>
                        <Body style={styles.gras}>{p.metier_cible?.nom}</Body>
                      </View>
                      <Button label="Modifier" variant="ghost" compact onPress={allerMetier} />
                    </View>
                    <View style={styles.ligne}>
                      <View>
                        <Muted>CV</Muted>
                        <Body style={styles.gras}>Importé et analysé</Body>
                      </View>
                      <Button label="Mettre à jour" variant="ghost" compact onPress={() => navigation.navigate('ImporterCV')} />
                    </View>
                  </>
                ) : (
                  <>
                    <Muted>Profil à compléter</Muted>
                    <ProgressBar valeur={etapes} max={2} />
                    <Muted style={styles.droite}>{etapes} sur 2 étapes</Muted>
                  </>
                )}
              </View>
            </Card>

            {!complet ? (
              <Card>
                <H2>Pour commencer</H2>
                <View style={styles.etape}>
                  <Text style={[styles.numero, aCV && styles.numeroOk]}>{aCV ? '✓' : '1'}</Text>
                  <View style={styles.etapeTexte}>
                    <Body style={styles.gras}>Importer votre CV</Body>
                    <Muted>Vos compétences sont extraites automatiquement.</Muted>
                  </View>
                </View>
                {!aCV ? <Button testID="importer-cv" label="Importer mon CV (PDF)" onPress={() => navigation.navigate('ImporterCV')} /> : null}
                <View style={styles.etape}>
                  <Text style={[styles.numero, aMetier && styles.numeroOk]}>{aMetier ? '✓' : '2'}</Text>
                  <View style={styles.etapeTexte}>
                    <Body style={styles.gras}>Choisir un métier cible</Body>
                    <Muted>Pour voir l'écart et les formations utiles.</Muted>
                  </View>
                </View>
                {!aMetier ? <Button label="Choisir un métier cible" variant="outline" onPress={allerMetier} /> : null}
              </Card>
            ) : null}

            {/* Projets */}
            <Card>
              <H2>Projets</H2>
              {(projets.data?.length ?? 0) === 0 ? (
                <Muted>
                  {complet
                    ? 'Aucun projet pour le moment. Disponible pour rejoindre une équipe.'
                    : 'Aucun projet. Complétez votre profil pour être proposé dans une équipe.'}
                </Muted>
              ) : (
                projets.data?.map((pr) => (
                  <View key={pr.id} style={styles.ligne}>
                    <View style={styles.etapeTexte}>
                      <Body style={styles.gras}>{pr.titre}</Body>
                      <Muted>Projet PFA · Chef de projet</Muted>
                    </View>
                    <Pill label="En cours" tone="mint" />
                  </View>
                ))
              )}
            </Card>

            {/* Compétences */}
            <Card>
              <View style={styles.ligne}>
                <H2>Compétences</H2>
                {competences.length > 0 ? (
                  <Button testID="modifier-competences" label="Modifier" variant="ghost" compact onPress={() => navigation.navigate('CorrigerCompetences')} />
                ) : null}
              </View>
              {competences.length === 0 ? (
                <Muted>Aucune compétence pour le moment. Importez votre CV pour les extraire.</Muted>
              ) : (
                <>
                  <Muted>{depuisCV ? 'Extraites de votre CV' : 'Saisies manuellement'}</Muted>
                  {[...competences]
                    .sort((a, b) => b.niveau - a.niveau)
                    .map((c) => (
                      <SkillGauge key={c.id} nom={c.competence.nom} niveau={c.niveau} />
                    ))}
                </>
              )}
            </Card>

            <Button label="Se déconnecter" variant="ghost" onPress={() => void signOut()} />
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
  ligne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  gras: { fontWeight: '700' },
  droite: { textAlign: 'right' },
  etape: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  etapeTexte: { flex: 1, gap: 2 },
  numero: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.mint,
    color: colors.primaryDark,
    textAlign: 'center',
    lineHeight: 24,
    fontWeight: '700',
    fontSize: 12,
    overflow: 'hidden',
  },
  numeroOk: { backgroundColor: colors.primary, color: '#fff' },
});
