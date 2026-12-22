import type { NavigatorScreenParams } from '@react-navigation/native';

export type AccueilStackParams = { Accueil: undefined };

export type ParcoursStackParams = {
  MonParcours: undefined;
  ChoixMetier: undefined;
  Formations: undefined;
};

export type ProjetsStackParams = {
  MesProjets: undefined;
  CreerProjet: undefined;
  EquipeProposee: { projetId: number };
  ProfilEtudiant: { etudiantId: number; apporte?: string[] };
};

export type ProfilStackParams = {
  Profil: undefined;
  ImporterCV: undefined;
  CorrigerCompetences: undefined;
};

export type TabParams = {
  AccueilTab: NavigatorScreenParams<AccueilStackParams>;
  ParcoursTab: NavigatorScreenParams<ParcoursStackParams>;
  ProjetsTab: NavigatorScreenParams<ProjetsStackParams>;
  ProfilTab: NavigatorScreenParams<ProfilStackParams>;
};
