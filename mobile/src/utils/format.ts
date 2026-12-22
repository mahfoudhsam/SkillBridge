import type { StatutEcart } from '../api/types';

export const STATUT_LIBELLE: Record<StatutEcart, string> = {
  acquis: 'Acquis',
  a_renforcer: 'À renforcer',
  a_acquerir: 'À acquérir',
};

export function pourcentage(score: number): string {
  return `${Math.round(score * 100)} %`;
}

export function clamp(valeur: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valeur));
}
