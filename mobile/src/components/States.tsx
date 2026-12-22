import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { isOfflineError, toMessage } from '../api/errors';
import { colors, spacing } from '../theme';
import { Button } from './Button';

export function LoadingView({ label = 'Chargement…' }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <ActivityIndicator color={colors.primary} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const hors = isOfflineError(error);
  return (
    <View style={styles.center} accessibilityRole="alert">
      <Text style={styles.icon}>{hors ? '📡' : '⚠️'}</Text>
      <Text style={styles.title}>{hors ? 'Hors ligne' : 'Oups, une erreur'}</Text>
      <Text style={styles.muted}>{toMessage(error)}</Text>
      {onRetry ? <Button label="Réessayer" variant="outline" compact onPress={onRetry} /> : null}
    </View>
  );
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.muted}>{message}</Text>
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} compact /> : null}
    </View>
  );
}

type QueryLike = { isLoading: boolean; isError: boolean; error: unknown; refetch: () => unknown };

/** Affiche chargement / erreur (avec « Réessayer ») ou le contenu. */
export function AsyncView({ query, children, label }: { query: QueryLike; children: React.ReactNode; label?: string }) {
  if (query.isLoading) return <LoadingView label={label} />;
  if (query.isError) return <ErrorView error={query.error} onRetry={() => void query.refetch()} />;
  return <>{children}</>;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: spacing.sm, padding: spacing.xl },
  icon: { fontSize: 28 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text, textAlign: 'center' },
  muted: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
});
