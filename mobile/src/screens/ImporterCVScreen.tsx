/** Écran 12 — Importer mon CV (sélecteur de fichier PDF). */
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as DocumentPicker from 'expo-document-picker';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { importerCV } from '../api/endpoints';
import { toMessage } from '../api/errors';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { Body, H1, H2, Muted } from '../components/Typo';
import { useInvalidateProfil } from '../hooks/queries';
import type { ProfilStackParams } from '../navigation/types';
import { colors, radius, spacing } from '../theme';

type Props = NativeStackScreenProps<ProfilStackParams, 'ImporterCV'>;
const TAILLE_MAX = 5 * 1024 * 1024; // identique à la limite serveur (CV_TAILLE_MAX_OCTETS)

export function ImporterCVScreen({ navigation }: Props) {
  const invalider = useInvalidateProfil();
  const [fichier, setFichier] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  const choisir = async () => {
    setErreur(null);
    const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false });
    if (res.canceled || res.assets.length === 0) return;
    const asset = res.assets[0];
    if (!asset.name.toLowerCase().endsWith('.pdf')) return setErreur('Choisissez un fichier au format PDF.');
    if (asset.size !== undefined && asset.size > TAILLE_MAX) return setErreur('Ce fichier dépasse 5 Mo.');
    setFichier(asset);
  };

  const importer = async () => {
    if (!fichier) return;
    setEnCours(true);
    setErreur(null);
    try {
      const analyse = await importerCV({ uri: fichier.uri, name: fichier.name, mimeType: fichier.mimeType });
      await invalider();
      if (analyse.nb_competences_detectees === 0) {
        Alert.alert(
          'Aucune compétence détectée',
          "Nous n'avons pas trouvé de compétence dans ce CV (PDF scanné ?). Ajoutez-les à la main.",
        );
      }
      // Extraction éventuellement imparfaite : on enchaîne sur la correction.
      navigation.replace('CorrigerCompetences');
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
          {erreur ? (
            <Muted accessibilityRole="alert" style={{ color: colors.danger }}>
              {erreur}
            </Muted>
          ) : null}
          <Button testID="envoyer-cv" label="Importer mon CV (PDF)" onPress={importer} loading={enCours} disabled={!fichier} />
        </>
      }
    >
      <View>
        <H1>Importer mon CV</H1>
        <Muted>Vos compétences sont extraites automatiquement.</Muted>
      </View>

      <Pressable testID="choisir-fichier" accessibilityRole="button" accessibilityLabel="Choisir un fichier PDF" onPress={() => void choisir()} style={styles.zone}>
        <Text style={styles.fleche}>⬆</Text>
        <Body style={styles.zoneTitre}>Choisir un fichier PDF</Body>
        <Muted>5 Mo maximum</Muted>
      </Pressable>

      {fichier ? (
        <Card>
          <View style={styles.fichier}>
            <View style={styles.fichierTexte}>
              <Body style={styles.zoneTitre} numberOfLines={1}>
                {fichier.name}
              </Body>
              <Muted>Prêt à être analysé</Muted>
            </View>
            <Text style={styles.ok}>✓</Text>
          </View>
        </Card>
      ) : null}

      <Card>
        <H2>Ensuite</H2>
        <Muted>Les compétences détectées s'affichent avec un niveau estimé. Vous pourrez les corriger.</Muted>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  zone: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.mintSoft,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xxl,
    minHeight: 140,
  },
  fleche: { fontSize: 26, color: colors.primary },
  zoneTitre: { fontWeight: '700' },
  fichier: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  fichierTexte: { flex: 1 },
  ok: { color: colors.primary, fontSize: 18, fontWeight: '700' },
});
