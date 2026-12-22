import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing } from '../theme';

const ICONES: Record<string, React.ComponentProps<typeof Ionicons>['name']> = {
  AccueilTab: 'home-outline',
  ParcoursTab: 'footsteps-outline',
  ProjetsTab: 'people-outline',
  ProfilTab: 'person-outline',
};

const LIBELLES: Record<string, string> = {
  AccueilTab: 'Accueil',
  ParcoursTab: 'Parcours',
  ProjetsTab: 'Projets',
  ProfilTab: 'Profil',
};

/** Barre d'onglets en bas : l'onglet actif est surligné (liseré vert + texte vert), comme sur les maquettes. */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
      {state.routes.map((route, index) => {
        const actif = state.index === index;
        const couleur = actif ? colors.primary : colors.textMuted;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!event.defaultPrevented) navigation.navigate(route.name);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: actif }}
            accessibilityLabel={LIBELLES[route.name]}
            testID={`tab-${route.name}`}
            onPress={onPress}
            style={styles.item}
          >
            <View style={[styles.indicator, actif && styles.indicatorOn]} />
            <Ionicons name={ICONES[route.name]} size={22} color={couleur} />
            <Text style={[styles.label, { color: couleur }, actif && styles.labelOn]}>{LIBELLES[route.name]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  item: { flex: 1, alignItems: 'center', gap: 2, paddingBottom: 2 },
  indicator: { height: 2, alignSelf: 'stretch', backgroundColor: 'transparent', marginBottom: spacing.sm },
  indicatorOn: { backgroundColor: colors.primary },
  label: { fontSize: 11 },
  labelOn: { fontWeight: '700' },
});
