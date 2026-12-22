/** Écran 11 — Créer un projet : compétences suggérées modifiables, taille d'équipe − / +. */
import { useQueryClient } from '@tanstack/react-query';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { creerProjet, suggererEquipes } from '../api/endpoints';
import { toMessage } from '../api/errors';
import type { Competence } from '../api/types';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { CompetencePicker } from '../components/CompetencePicker';
import { Screen } from '../components/Screen';
import { Stepper } from '../components/Stepper';
import { TextField } from '../components/TextField';
import { Body, H1, H2, Muted } from '../components/Typo';
import { keys, useCompetences } from '../hooks/queries';
import type { ProjetsStackParams } from '../navigation/types';
import { colors, spacing } from '../theme';
import { suggererCompetences } from '../utils/texte';

type Props = NativeStackScreenProps<ProjetsStackParams, 'CreerProjet'>;
const TAILLE_MIN = 2;
const TAILLE_MAX = 8;

export function CreerProjetScreen({ navigation }: Props) {
  const qc = useQueryClient();
  const competences = useCompetences();
  const [titre, setTitre] = useState('');
  const [description, setDescription] = useState('');
  const [taille, setTaille] = useState(3);
  const [retirees, setRetirees] = useState<number[]>([]);
  const [ajoutees, setAjoutees] = useState<Competence[]>([]);
  const [picker, setPicker] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  // Suggestions détectées dans le titre/la description ; l'utilisateur garde la main (retirer / ajouter).
  const suggerees = useMemo(
    () => suggererCompetences(`${titre} ${description}`, competences.data ?? []),
    [titre, description, competences.data],
  );
  const choisies = useMemo(() => {
    const ids = new Set<number>();
    const liste: Competence[] = [];
    for (const c of [...suggerees.filter((s) => !retirees.includes(s.id)), ...ajoutees]) {
      if (!ids.has(c.id)) {
        ids.add(c.id);
        liste.push(c);
      }
    }
    return liste;
  }, [suggerees, retirees, ajoutees]);

  const soumettre = async () => {
    setErreur(null);
    if (!titre.trim()) return setErreur('Donnez un titre à votre projet.');
    if (choisies.length === 0) return setErreur('Ajoutez au moins une compétence requise.');
    setEnCours(true);
    let projetId: number | null = null;
    try {
      const projet = await creerProjet({
        titre: titre.trim(),
        description: description.trim() || null,
        taille_equipe: taille,
        competence_ids: choisies.map((c) => c.id),
      });
      projetId = projet.id;
      await suggererEquipes(projet.id);
      await Promise.all([qc.invalidateQueries({ queryKey: keys.projets }), qc.invalidateQueries({ queryKey: keys.equipes(projet.id) })]);
      navigation.replace('EquipeProposee', { projetId: projet.id });
    } catch (e) {
      if (projetId !== null) {
        // Le projet existe : seule la composition d'équipe a échoué (ex. pas assez d'étudiants disponibles).
        await qc.invalidateQueries({ queryKey: keys.projets });
        Alert.alert('Projet créé, équipe indisponible', toMessage(e));
        navigation.popToTop();
      } else {
        setErreur(toMessage(e));
      }
    } finally {
      setEnCours(false);
    }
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
          <Button testID="obtenir-equipe" label="Obtenir une équipe suggérée" onPress={soumettre} loading={enCours} />
        </>
      }
    >
      <H1>Nouveau projet PFA</H1>
      <TextField label="Titre du projet" value={titre} onChangeText={setTitre} placeholder="Titre du projet" maxLength={200} />
      <TextField label="Description" value={description} onChangeText={setDescription} placeholder="Décrivez votre projet" multiline />

      <Card tone="mint">
        <H2>✦ Compétences suggérées</H2>
        <Muted>Détectées à partir de votre description. Vous pouvez les ajuster.</Muted>
        <View style={styles.chips}>
          {choisies.map((c) => (
            <Chip
              key={c.id}
              tone="mint"
              label={`✓ ${c.nom}`}
              onRemove={() => {
                setRetirees((r) => [...r, c.id]);
                setAjoutees((a) => a.filter((x) => x.id !== c.id));
              }}
            />
          ))}
          <Chip label="+ Ajouter" onPress={() => setPicker(true)} />
        </View>
      </Card>

      <View style={styles.taille}>
        <Body style={styles.label}>Taille de l'équipe</Body>
        <Stepper nom="la taille de l'équipe" valeur={taille} min={TAILLE_MIN} max={TAILLE_MAX} onChange={setTaille} />
      </View>

      <CompetencePicker
        visible={picker}
        exclus={choisies.map((c) => c.id)}
        onClose={() => setPicker(false)}
        onSelect={(c) => {
          setRetirees((r) => r.filter((id) => id !== c.id));
          setAjoutees((a) => [...a, c]);
          setPicker(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  taille: { gap: spacing.sm },
  label: { fontWeight: '600' },
});
