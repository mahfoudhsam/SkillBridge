/** Écran 13 — Choix du métier cible. */
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { setMetierCible } from '../api/endpoints';
import { toMessage } from '../api/errors';
import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { AsyncView, EmptyState } from '../components/States';
import { TextField } from '../components/TextField';
import { Body, H1, Muted } from '../components/Typo';
import { useInvalidateProfil, useMetiers, useProfil } from '../hooks/queries';
import type { ParcoursStackParams } from '../navigation/types';
import { colors, radius, spacing } from '../theme';
import { normaliser } from '../utils/texte';

type Props = NativeStackScreenProps<ParcoursStackParams, 'ChoixMetier'>;

export function ChoixMetierScreen({ navigation }: Props) {
  const metiers = useMetiers();
  const profil = useProfil();
  const invalider = useInvalidateProfil();
  const [recherche, setRecherche] = useState('');
  const [selection, setSelection] = useState<number | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  // Présélection : le métier cible actuel, tant que l'utilisateur n'a rien choisi.
  const choisi = selection ?? profil.data?.metier_cible?.id ?? null;

  const filtres = useMemo(() => {
    const q = normaliser(recherche.trim());
    return (metiers.data ?? []).filter((m) => normaliser(`${m.nom} ${m.description ?? ''}`).includes(q));
  }, [metiers.data, recherche]);

  const valider = async () => {
    if (choisi === null) return;
    setEnCours(true);
    setErreur(null);
    try {
      await setMetierCible(choisi);
      await invalider();
      navigation.goBack();
    } catch (e) {
      setErreur(toMessage(e));
    } finally {
      setEnCours(false);
    }
  };

  return (
    <Screen
      footer={
        <>
          {erreur ? <Muted style={{ color: colors.danger }}>{erreur}</Muted> : null}
          <Button testID="valider-metier" label="Valider ce métier" onPress={valider} loading={enCours} disabled={choisi === null} />
        </>
      }
    >
      <View>
        <H1>Choisir un métier cible</H1>
        <Muted>Pour voir l'écart et les formations utiles.</Muted>
      </View>
      <TextField label="Rechercher un métier" value={recherche} onChangeText={setRecherche} placeholder="Rechercher un métier" />
      <AsyncView query={metiers}>
        {filtres.length === 0 ? (
          <EmptyState title="Aucun résultat" message="Aucun métier ne correspond à votre recherche." />
        ) : (
          filtres.map((m) => {
            const actif = m.id === choisi;
            return (
              <Pressable
                key={m.id}
                testID={`metier-${m.id}`}
                accessibilityRole="radio"
                accessibilityState={{ selected: actif }}
                accessibilityLabel={m.nom}
                onPress={() => setSelection(m.id)}
                style={[styles.item, actif && styles.itemOn]}
              >
                <View style={styles.texte}>
                  <Body style={styles.nom}>{m.nom}</Body>
                  {m.description ? <Muted>{m.description}</Muted> : null}
                </View>
                <View style={[styles.radio, actif && styles.radioOn]}>{actif ? <View style={styles.radioDot} /> : null}</View>
              </Pressable>
            );
          })
        )}
      </AsyncView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  itemOn: { borderColor: colors.primary, borderWidth: 2 },
  texte: { flex: 1, gap: 2 },
  nom: { fontWeight: '700' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.primary, backgroundColor: colors.primary },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' },
});
