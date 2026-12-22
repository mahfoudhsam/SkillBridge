import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { LoadingView } from '../components/States';
import { CorrigerCompetencesScreen } from '../screens/CorrigerCompetencesScreen';
import { CreerProjetScreen } from '../screens/CreerProjetScreen';
import { ChoixMetierScreen } from '../screens/ChoixMetierScreen';
import { EquipeProposeeScreen } from '../screens/EquipeProposeeScreen';
import { FormationsScreen } from '../screens/FormationsScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ImporterCVScreen } from '../screens/ImporterCVScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { MesProjetsScreen } from '../screens/MesProjetsScreen';
import { MonParcoursScreen } from '../screens/MonParcoursScreen';
import { ProfilEtudiantScreen } from '../screens/ProfilEtudiantScreen';
import { ProfilScreen } from '../screens/ProfilScreen';
import { useAuth } from '../store/AuthContext';
import { colors } from '../theme';
import { TabBar } from './TabBar';
import type {
  AccueilStackParams,
  ParcoursStackParams,
  ProfilStackParams,
  ProjetsStackParams,
  TabParams,
} from './types';

function Logo() {
  return <Text style={styles.logo}>SkillBridge</Text>;
}

const racine = {
  title: '',
  headerLeft: () => <Logo />,
};

const screenOptions = {
  headerShadowVisible: false,
  headerStyle: { backgroundColor: colors.surface },
  headerTintColor: colors.primary,
  headerTitleStyle: { color: colors.text, fontSize: 15 },
  contentStyle: { backgroundColor: colors.background },
} as const;

const AccueilStack = createNativeStackNavigator<AccueilStackParams>();
const ParcoursStack = createNativeStackNavigator<ParcoursStackParams>();
const ProjetsStack = createNativeStackNavigator<ProjetsStackParams>();
const ProfilStack = createNativeStackNavigator<ProfilStackParams>();
const Tabs = createBottomTabNavigator<TabParams>();

function AccueilNav() {
  return (
    <AccueilStack.Navigator screenOptions={screenOptions}>
      <AccueilStack.Screen name="Accueil" component={HomeScreen} options={racine} />
    </AccueilStack.Navigator>
  );
}

function ParcoursNav() {
  return (
    <ParcoursStack.Navigator screenOptions={screenOptions}>
      <ParcoursStack.Screen name="MonParcours" component={MonParcoursScreen} options={racine} />
      <ParcoursStack.Screen name="ChoixMetier" component={ChoixMetierScreen} options={{ title: 'Mon parcours' }} />
      <ParcoursStack.Screen name="Formations" component={FormationsScreen} options={{ title: 'Mon parcours' }} />
    </ParcoursStack.Navigator>
  );
}

function ProjetsNav() {
  return (
    <ProjetsStack.Navigator screenOptions={screenOptions}>
      <ProjetsStack.Screen name="MesProjets" component={MesProjetsScreen} options={racine} />
      <ProjetsStack.Screen name="CreerProjet" component={CreerProjetScreen} options={{ title: 'Créer un projet' }} />
      <ProjetsStack.Screen name="EquipeProposee" component={EquipeProposeeScreen} options={{ title: 'Équipe proposée' }} />
      <ProjetsStack.Screen name="ProfilEtudiant" component={ProfilEtudiantScreen} options={{ title: 'Équipe proposée' }} />
    </ProjetsStack.Navigator>
  );
}

function ProfilNav() {
  return (
    <ProfilStack.Navigator screenOptions={screenOptions}>
      <ProfilStack.Screen name="Profil" component={ProfilScreen} options={racine} />
      <ProfilStack.Screen name="ImporterCV" component={ImporterCVScreen} options={{ title: 'Mon profil' }} />
      <ProfilStack.Screen name="CorrigerCompetences" component={CorrigerCompetencesScreen} options={{ title: 'Mon profil' }} />
    </ProfilStack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tabs.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="AccueilTab" component={AccueilNav} />
      <Tabs.Screen name="ParcoursTab" component={ParcoursNav} />
      <Tabs.Screen name="ProjetsTab" component={ProjetsNav} />
      <Tabs.Screen name="ProfilTab" component={ProfilNav} />
    </Tabs.Navigator>
  );
}

/** Connexion → Accueil → {Parcours, Projets, Profil} (arborescence Semaine 4). */
export function RootNavigator() {
  const { status } = useAuth();
  if (status === 'loading') {
    return (
      <View style={styles.splash}>
        <Text style={styles.logoBig}>SkillBridge</Text>
        <LoadingView />
      </View>
    );
  }
  return <NavigationContainer>{status === 'signedIn' ? <MainTabs /> : <LoginScreen />}</NavigationContainer>;
}

const styles = StyleSheet.create({
  logo: { color: colors.primary, fontWeight: '800', fontSize: 18 },
  logoBig: { color: colors.primary, fontWeight: '800', fontSize: 32 },
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
});
