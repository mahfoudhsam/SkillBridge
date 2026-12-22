/** Types alignés sur les schémas Pydantic du backend (/api/v1). */

export type Role = 'etudiant' | 'enseignant' | 'administrateur';
export type SourceNiveau = 'cv' | 'manuel';
export type StatutEcart = 'acquis' | 'a_renforcer' | 'a_acquerir';

export interface Jeton {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UtilisateurMoi {
  id: number;
  nom: string;
  email: string;
  role: Role;
}

export interface Competence {
  id: number;
  nom: string;
  categorie: string | null;
}

export interface NiveauCompetence {
  id: number;
  competence: Competence;
  niveau: number;
  source: SourceNiveau;
}

export interface ExigenceMetier {
  competence: Competence;
  niveau_requis: number;
}

export interface Metier {
  id: number;
  nom: string;
  description: string | null;
  exigences: ExigenceMetier[];
}

export interface Profil {
  id: number;
  nom: string;
  email: string;
  disponible: boolean;
  metier_cible: Metier | null;
  niveaux_competences: NiveauCompetence[];
}

export interface ProfilPublic {
  id: number;
  nom: string;
  disponible: boolean;
  metier_cible: { id: number; nom: string } | null;
  niveaux_competences: NiveauCompetence[];
}

export interface Formation {
  id: number;
  titre: string;
  plateforme: string;
  url: string | null;
  description: string | null;
  competences_developpees: Competence[];
}

export interface EcartCompetence {
  nom: string;
  niveau_etudiant: number;
  niveau_requis: number;
  statut: StatutEcart;
}

export interface Ecart {
  metier_id: number;
  metier_nom: string;
  competences: EcartCompetence[];
  resume: { acquis: number; a_renforcer: number; a_acquerir: number };
}

export interface FormationRecommandee {
  formation: Formation;
  score_cosinus: number;
}

export interface Parcours {
  ecart: Ecart;
  formations: FormationRecommandee[];
}

export type ActionCV = 'ajoutee' | 'mise_a_jour' | 'conservee_manuel';

export interface CVAnalyse {
  importe_le: string;
  nb_competences_detectees: number;
  competences_extraites: { nom: string; niveau: number; occurrences: number; action: ActionCV }[];
  profil: NiveauCompetence[];
}

export interface CVInfo {
  importe_le: string;
  taille_texte: number;
}

export interface MembreEquipe {
  id: number;
  nom: string;
}

export interface EquipeBrute {
  id: number;
  score_couverture: number;
  validee: boolean;
  membres: MembreEquipe[];
}

export interface Projet {
  id: number;
  titre: string;
  description: string | null;
  taille_equipe: number;
  pilote_id: number;
  competences_requises: Competence[];
  equipes: EquipeBrute[];
}

export interface ProjetCreation {
  titre: string;
  description: string | null;
  taille_equipe: number;
  competence_ids: number[];
}

export interface EquipeSuggeree {
  equipe_id: number;
  validee: boolean;
  score_couverture: number;
  couverture: string; // ex. « 4/5 »
  membres: { id: number; nom: string; competences_apportees: string[] }[];
  competences: { nom: string; couverte: boolean; couverte_par: string[] }[];
}
