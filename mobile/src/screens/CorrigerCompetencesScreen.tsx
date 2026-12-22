/** Écran 7 — Corriger mes compétences : − / +, supprimer, ajouter, enregistrer. */
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { ajouterCompetence, corrigerCompetence, supprimerCompetence } from '../api/endpoints';
import { toMessage } from '../api/errors';
import type { Competence, NiveauCompetence } from '../api/types';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { CompetencePicker } from '../components/CompetencePicker';
import { Screen } from '../components/Screen';
import { AsyncView, EmptyState } from '../components/States';
import { Stepper } from '../components/Stepper';
import { Body, H1, Muted } from '../components/Typo';
import { NIVEAU_MAX, colors, spacing } from '../theme';
import { useInvalidateProfil, useProfil } from '../hooks/queries';
import type { ProfilStackParams } from '../navigation/types';

type Props = NativeStackScreenProps<ProfilStackParams, 'CorrigerCompetences'>;

/** Ligne du brouillon : `niveauId` absent = compétence ajoutée localement. */
type Ligne = { cle: string; niveauId?: number; competence: Competence; niveau: number; initial?: number };

/** Charge le profil, puis monte l'éditeur : le brouillon est initialisé une seule fois
 * (un rafraîchissement ne doit pas écraser les modifications en cours). */
export function CorrigerCompetencesScreen({ navigation }: Props) {
  const profil = useProfil();
  const [version, setVersion] = useState(0);
  return (
    <AsyncView query={profil}>
      {profil.data ? (
        <Editeur
          key={version}
          niveaux={profil.data.niveaux_competences}
          onTermine={() => navigation.goBack()}
          onResynchroniser={() => setVersion((v) => v + 1)}
        />
      ) : null}
    </AsyncView>
  );
}

function Editeur({
  niveaux,
  onTermine,
  onResynchroniser,
}: {
  niveaux: NiveauCompetence[];
  onTermine: () => void;
  onResynchroniser: () => void;
}) {
  const invalider = useInvalidateProfil();
  const [lignes, setLignes] = useState<Ligne[]>(() =>
    niveaux.map((n) => ({
      cle: `n${n.id}`,
      niveauId: n.id,
      competence: n.competence,
      niveau: Math.max(1, n.niveau),
      initial: n.niveau,
    })),
  );
  const [supprimes, setSupprimes] = useState<number[]>([]);
  const [picker, setPicker] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const modifications = lignes.some((l) => l.niveauId === undefined || l.niveau !== l.initial) || supprimes.length > 0;

  const changer = (cle: string, niveau: number) =>
    setLignes((ls) => ls.map((l) => (l.cle === cle ? { ...l, niveau } : l)));

  const retirer = (ligne: Ligne) => {
    setLignes((ls) => ls.filter((l) => l.cle !== ligne.cle));
    if (ligne.niveauId !== undefined) setSupprimes((s) => [...s, ligne.niveauId as number]);
  };

  const enregistrer = async () => {
    setEnCours(true);
    setErreur(null);
    const taches: Promise<unknown>[] = [
      ...supprimes.map((id) => supprimerCompetence(id)),
      ...lignes
        .filter((l) => l.niveauId !== undefined && l.niveau !== l.initial)
        .map((l) => corrigerCompetence(l.niveauId as number, l.niveau)),
      ...lignes.filter((l) => l.niveauId === undefined).map((l) => ajouterCompetence(l.competence.id, l.niveau)),
    ];
    const resultats = await Promise.allSettled(taches);
    await invalider();
    setEnCours(false);
    const echec = resultats.find((r): r is PromiseRejectedResult => r.status === 'rejected');
    if (echec) {
      // Resynchronise le brouillon avec le serveur pour ne pas rejouer des actions déjà appliquées.
      onResynchroniser();
      Alert.alert('Enregistrement incomplet', `Certaines modifications n'ont pas été enregistrées : ${toMessage(echec.reason)}`);
      return;
    }
    onTermine();
  };

  return (
    <Screen
      footer={
        <>
          {erreur ? (
            <Muted accessibilityRole="alert" style={{ color: colors.danger }}>
              {erreur}
            </Muted>
          ) : null}
          <Button label="Ajouter une compétence" variant="outline" onPress={() => setPicker(true)} />
          <Button testID="enregistrer" label="Enregistrer les modifications" onPress={enregistrer} loading={enCours} disabled={!modifications} />
        </>
      }
    >
      <View>
        <H1>Corriger mes compétences</H1>
        <Muted>Niveaux estimés à partir de votre CV. Ajustez-les si besoin.</Muted>
      </View>

      {lignes.length === 0 ? (
        <EmptyState title="Aucune compétence" message="Ajoutez vos compétences ou importez votre CV pour les extraire." />
      ) : (
        <Card>
          {lignes.map((l) => (
            <View key={l.cle} style={styles.ligne} testID={`ligne-${l.competence.nom}`}>
              <Body style={styles.nom} numberOfLines={2}>
                {l.competence.nom}
              </Body>
              <Stepper
                nom={l.competence.nom}
                valeur={l.niveau}
                min={1}
                max={NIVEAU_MAX}
                affichage={`${l.niveau}/${NIVEAU_MAX}`}
                onChange={(v) => changer(l.cle, v)}
                onDelete={() => retirer(l)}
              />
            </View>
          ))}
        </Card>
      )}

      <CompetencePicker
        visible={picker}
        exclus={lignes.map((l) => l.competence.id)}
        onClose={() => setPicker(false)}
        onSelect={(c) => {
          setLignes((ls) => [...ls, { cle: `new${c.id}`, competence: c, niveau: 3 }]);
          setPicker(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  ligne: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, minHeight: 44 },
  nom: { flex: 1 },
});
