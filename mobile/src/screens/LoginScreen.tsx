/** Écran 8 — Connexion / Inscription. */
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { toMessage } from '../api/errors';
import { Button } from '../components/Button';
import { Screen } from '../components/Screen';
import { TextField } from '../components/TextField';
import { Muted } from '../components/Typo';
import { useAuth } from '../store/AuthContext';
import { colors, radius, spacing } from '../theme';

type Mode = 'connexion' | 'inscription';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginScreen() {
  const { signIn, signUp, notice } = useAuth();
  const [mode, setMode] = useState<Mode>('connexion');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreurs, setErreurs] = useState<{ nom?: string; email?: string; mdp?: string }>({});
  const [erreurServeur, setErreurServeur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);

  const valider = (): boolean => {
    const e: typeof erreurs = {};
    if (mode === 'inscription' && !nom.trim()) e.nom = 'Indiquez votre nom.';
    if (!EMAIL.test(email.trim())) e.email = 'Adresse e-mail invalide.';
    if (motDePasse.length < (mode === 'inscription' ? 8 : 1)) {
      e.mdp = mode === 'inscription' ? 'Au moins 8 caractères.' : 'Indiquez votre mot de passe.';
    }
    setErreurs(e);
    return Object.keys(e).length === 0;
  };

  const soumettre = async () => {
    setErreurServeur(null);
    if (!valider()) return;
    setChargement(true);
    try {
      if (mode === 'connexion') await signIn(email, motDePasse);
      else await signUp(nom, email, motDePasse);
    } catch (e) {
      setErreurServeur(toMessage(e));
    } finally {
      setChargement(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.head}>
        <Text style={styles.logo}>SkillBridge</Text>
        <Muted>Smart Learning & Skill Matching</Muted>
      </View>

      <View style={styles.segment} accessibilityRole="tablist">
        {(['connexion', 'inscription'] as const).map((m) => (
          <Pressable
            key={m}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === m }}
            onPress={() => {
              setMode(m);
              setErreurs({});
              setErreurServeur(null);
            }}
            style={[styles.segmentItem, mode === m && styles.segmentOn]}
          >
            <Text style={[styles.segmentText, mode === m && styles.segmentTextOn]}>
              {m === 'connexion' ? 'Connexion' : 'Inscription'}
            </Text>
          </Pressable>
        ))}
      </View>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      {mode === 'inscription' ? (
        <TextField label="Nom complet" value={nom} onChangeText={setNom} placeholder="Prénom Nom" autoComplete="name" error={erreurs.nom} />
      ) : null}
      <TextField
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        placeholder="prenom.nom@supcom.tn"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        error={erreurs.email}
      />
      <TextField
        label="Mot de passe"
        value={motDePasse}
        onChangeText={setMotDePasse}
        placeholder="••••••••"
        secureTextEntry
        autoCapitalize="none"
        autoComplete={mode === 'connexion' ? 'current-password' : 'new-password'}
        onSubmitEditing={soumettre}
        error={erreurs.mdp}
      />

      {erreurServeur ? (
        <Text accessibilityRole="alert" style={styles.erreur}>
          {erreurServeur}
        </Text>
      ) : null}

      <Button
        testID="submit-auth"
        label={mode === 'connexion' ? 'Se connecter' : 'Créer mon compte'}
        onPress={soumettre}
        loading={chargement}
      />

      {mode === 'connexion' ? (
        <>
          <Pressable
            accessibilityRole="link"
            onPress={() =>
              Alert.alert('Mot de passe oublié', "La réinitialisation n'est pas encore disponible. Contactez l'administration de Sup'Com.")
            }
          >
            <Text style={styles.lien}>Mot de passe oublié ?</Text>
          </Pressable>
          <Text style={styles.pied}>
            Pas encore de compte ?{' '}
            <Text style={styles.lien} onPress={() => setMode('inscription')} accessibilityRole="link">
              Créer un compte
            </Text>
          </Text>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { marginTop: spacing.xxl, marginBottom: spacing.md, gap: 2 },
  logo: { fontSize: 30, fontWeight: '800', color: colors.primary },
  segment: { flexDirection: 'row', backgroundColor: colors.grayPill, borderRadius: radius.pill, padding: 4 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.pill },
  segmentOn: { backgroundColor: colors.primary },
  segmentText: { color: colors.textMuted, fontWeight: '600' },
  segmentTextOn: { color: '#fff' },
  notice: { backgroundColor: colors.amber, color: colors.amberText, padding: spacing.md, borderRadius: radius.md, fontSize: 13 },
  erreur: { color: colors.danger, fontSize: 13, backgroundColor: colors.dangerSoft, padding: spacing.md, borderRadius: radius.md },
  lien: { color: colors.primary, fontWeight: '700', textAlign: 'center', fontSize: 13 },
  pied: { textAlign: 'center', color: colors.textMuted, fontSize: 13 },
});
