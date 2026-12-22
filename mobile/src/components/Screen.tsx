import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing } from '../theme';

type Props = {
  children: React.ReactNode;
  /** Bords protégés par la zone sûre ; l'en-tête et la barre d'onglets gèrent les autres. */
  edges?: Edge[];
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Contenu fixe en bas (ex. bouton principal), au-dessus du clavier. */
  footer?: React.ReactNode;
};

/** Conteneur d'écran : zone sûre, défilement, gestion du clavier, tirer pour rafraîchir. */
export function Screen({ children, edges = ['left', 'right'], refreshing, onRefresh, footer }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined
          }
        >
          {children}
        </ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  footer: { padding: spacing.lg, backgroundColor: colors.background, gap: spacing.sm },
});
