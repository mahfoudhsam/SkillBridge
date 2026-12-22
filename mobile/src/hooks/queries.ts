/** Hooks React Query : une clé par ressource, invalidations groupées après
 * chaque modification pour garder profil, écart, formations et équipes cohérents. */
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';

import * as api from '../api/endpoints';

export const keys = {
  profil: ['profil'] as const,
  cv: ['cv'] as const,
  metiers: ['metiers'] as const,
  competences: ['competences'] as const,
  ecart: ['ecart'] as const,
  parcours: (topN: number) => ['parcours', topN] as const,
  projets: ['projets'] as const,
  projet: (id: number) => ['projet', id] as const,
  equipes: (id: number) => ['equipes', id] as const,
  profilPublic: (id: number) => ['profilPublic', id] as const,
};

export const useProfil = () => useQuery({ queryKey: keys.profil, queryFn: api.getProfil });
export const useCVInfo = () => useQuery({ queryKey: keys.cv, queryFn: api.getCVInfo });
export const useMetiers = () => useQuery({ queryKey: keys.metiers, queryFn: api.getMetiers });
export const useCompetences = () =>
  useQuery({ queryKey: keys.competences, queryFn: api.getCompetences, staleTime: 5 * 60_000 });

/** `enabled` : l'écart exige un métier cible (sinon l'API répond 409). */
export const useEcart = (enabled = true) =>
  useQuery({ queryKey: keys.ecart, queryFn: api.getEcart, enabled, retry: false });

export const useParcours = (topN: number, enabled = true) =>
  useQuery({
    queryKey: keys.parcours(topN),
    queryFn: () => api.getFormationsRecommandees(topN),
    enabled,
    retry: false,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

export const useMesProjets = () => useQuery({ queryKey: keys.projets, queryFn: api.getMesProjets });
export const useProjet = (id: number) => useQuery({ queryKey: keys.projet(id), queryFn: () => api.getProjet(id) });
export const useEquipes = (projetId: number) =>
  useQuery({ queryKey: keys.equipes(projetId), queryFn: () => api.getEquipes(projetId) });
export const useProfilPublic = (id: number) =>
  useQuery({ queryKey: keys.profilPublic(id), queryFn: () => api.getProfilPublic(id) });

/** À appeler après toute modification du profil ou des compétences. */
export function useInvalidateProfil() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: keys.profil }),
      qc.invalidateQueries({ queryKey: keys.cv }),
      qc.invalidateQueries({ queryKey: keys.ecart }),
      qc.invalidateQueries({ queryKey: ['parcours'] }),
      qc.invalidateQueries({ queryKey: ['profilPublic'] }),
    ]);
}
