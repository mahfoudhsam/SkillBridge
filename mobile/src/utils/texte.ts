/** Utilitaires de texte : normalisation, prénom, initiale, suggestions. */

export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function prenom(nomComplet: string): string {
  return nomComplet.trim().split(/\s+/)[0] ?? nomComplet;
}

export function initiale(nom: string): string {
  return (nom.trim()[0] ?? '?').toUpperCase();
}

// Mots (sans accents) qui évoquent une compétence du référentiel.
const SYNONYMES: Record<string, string[]> = {
  Backend: ['backend', 'back-end', 'serveur', 'api', 'base de donnees'],
  Interface: ['interface', 'ihm', 'ui', 'ux', 'ecran'],
  Frontend: ['frontend', 'front-end', 'site web'],
  DevOps: ['devops', 'deploy', 'en ligne', 'cloud', 'mise en production'],
  'Machine learning': ['machine learning', 'apprentissage', 'prediction', 'intelligence artificielle', 'donnees'],
  Statistiques: ['statistique'],
  Visualisation: ['visualisation', 'tableau de bord', 'graphique'],
  'Présentation orale': ['presentation', 'soutenance', 'expose'],
  Docker: ['docker', 'conteneur'],
};

/** Compétences du référentiel évoquées par le titre/la description d'un
 * projet (correspondance directe sur le nom + mots associés). Écran 11 :
 * « Compétences suggérées — détectées à partir de votre description ». */
export function suggererCompetences<T extends { nom: string }>(texte: string, referentiel: T[]): T[] {
  const t = normaliser(texte);
  if (!t.trim()) return [];
  return referentiel.filter((competence) => {
    const nom = normaliser(competence.nom);
    if (t.includes(nom)) return true;
    return (SYNONYMES[competence.nom] ?? []).some((mot) => t.includes(mot));
  });
}
