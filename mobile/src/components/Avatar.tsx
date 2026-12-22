import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';
import { initiale } from '../utils/texte';

export function Avatar({ nom, size = 40 }: { nom: string; size?: number }) {
  return (
    <View
      accessibilityElementsHidden
      style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Text style={[styles.text, { fontSize: size * 0.42 }]}>{initiale(nom)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  text: { color: colors.primaryDark, fontWeight: '700' },
});
