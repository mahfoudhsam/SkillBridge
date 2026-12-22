/** Fonctions d'accès à l'API REST (une par route utilisée par l'app). */
import { http } from './client';
import type {
  CVAnalyse,
  CVInfo,
  Competence,
  Ecart,
  EquipeSuggeree,
  Jeton,
  Metier,
  NiveauCompetence,
  Parcours,
  Profil,
  ProfilPublic,
  Projet,
  ProjetCreation,
  UtilisateurMoi,
} from './types';

// --- Authentification ---
export async function login(email: string, motDePasse: string): Promise<Jeton> {
  const corps = new URLSearchParams({ username: email, password: motDePasse });
  const { data } = await http.post<Jeton>('/auth/login', corps.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  return data;
}

export async function register(nom: string, email: string, motDePasse: string): Promise<UtilisateurMoi> {
  const { data } = await http.post<UtilisateurMoi>('/auth/register', {
    nom,
    email,
    mot_de_passe: motDePasse,
  });
  return data;
}

export async function getMe(): Promise<UtilisateurMoi> {
  return (await http.get<UtilisateurMoi>('/auth/me')).data;
}

// --- Profil ---
export async function getProfil(): Promise<Profil> {
  return (await http.get<Profil>('/profil')).data;
}

export async function setMetierCible(metierId: number): Promise<Profil> {
  return (await http.put<Profil>('/profil/metier-cible', { metier_id: metierId })).data;
}

export async function getCompetencesProfil(): Promise<NiveauCompetence[]> {
  return (await http.get<NiveauCompetence[]>('/profil/competences')).data;
}

export async function ajouterCompetence(competenceId: number, niveau: number): Promise<NiveauCompetence> {
  return (await http.post<NiveauCompetence>('/profil/competences', { competence_id: competenceId, niveau }))
    .data;
}

export async function corrigerCompetence(niveauId: number, niveau: number): Promise<NiveauCompetence> {
  return (await http.patch<NiveauCompetence>(`/profil/competences/${niveauId}`, { niveau })).data;
}

export async function supprimerCompetence(niveauId: number): Promise<void> {
  await http.delete(`/profil/competences/${niveauId}`);
}

export async function getProfilPublic(etudiantId: number): Promise<ProfilPublic> {
  return (await http.get<ProfilPublic>(`/etudiants/${etudiantId}`)).data;
}

// --- Catalogue ---
export async function getMetiers(): Promise<Metier[]> {
  return (await http.get<Metier[]>('/metiers')).data;
}

export async function getCompetences(): Promise<Competence[]> {
  return (await http.get<Competence[]>('/competences')).data;
}

// --- CV ---
export async function getCVInfo(): Promise<CVInfo | null> {
  try {
    return (await http.get<CVInfo>('/cv')).data;
  } catch (e) {
    if ((e as { response?: { status?: number } }).response?.status === 404) return null;
    throw e;
  }
}

export type FichierPDF = { uri: string; name: string; mimeType?: string };

export async function importerCV(fichier: FichierPDF): Promise<CVAnalyse> {
  const form = new FormData();
  // React Native accepte cet objet { uri, name, type } dans un FormData.
  form.append('fichier', {
    uri: fichier.uri,
    name: fichier.name,
    type: fichier.mimeType ?? 'application/pdf',
  } as unknown as Blob);
  return (
    await http.post<CVAnalyse>('/cv', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000,
    })
  ).data;
}

// --- Parcours ---
export async function getEcart(): Promise<Ecart> {
  return (await http.get<Ecart>('/parcours/ecart')).data;
}

export async function getFormationsRecommandees(topN: number): Promise<Parcours> {
  // Le premier appel charge le modèle d'embeddings côté serveur : délai large.
  return (await http.get<Parcours>('/parcours/formations', { params: { top_n: topN }, timeout: 120000 })).data;
}

// --- Projets ---
export async function getMesProjets(): Promise<Projet[]> {
  return (await http.get<Projet[]>('/projets/moi')).data;
}

export async function getProjet(projetId: number): Promise<Projet> {
  return (await http.get<Projet>(`/projets/${projetId}`)).data;
}

export async function creerProjet(donnees: ProjetCreation): Promise<Projet> {
  return (await http.post<Projet>('/projets', donnees)).data;
}

export async function suggererEquipes(projetId: number): Promise<EquipeSuggeree[]> {
  return (await http.post<EquipeSuggeree[]>(`/projets/${projetId}/equipes/suggerer`)).data;
}

export async function getEquipes(projetId: number): Promise<EquipeSuggeree[]> {
  return (await http.get<EquipeSuggeree[]>(`/projets/${projetId}/equipes`)).data;
}

export async function validerEquipe(projetId: number, equipeId: number): Promise<Projet> {
  return (await http.post<Projet>(`/projets/${projetId}/equipes/${equipeId}/valider`)).data;
}
