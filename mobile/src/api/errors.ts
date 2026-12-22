/** Messages d'erreur en français ; aucune donnée personnelle ni jeton dans
 * les messages ou les logs. */
import axios from 'axios';

export class OfflineError extends Error {
  constructor() {
    super('Vous semblez hors ligne ou le serveur est injoignable. Vérifiez votre connexion et réessayez.');
    this.name = 'OfflineError';
  }
}

export function isOfflineError(error: unknown): boolean {
  return error instanceof OfflineError || (axios.isAxiosError(error) && !error.response);
}

export function getStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

type DetailItem = { msg?: string };

export function toMessage(error: unknown): string {
  if (isOfflineError(error)) {
    return 'Vous semblez hors ligne ou le serveur est injoignable. Vérifiez votre connexion et réessayez.';
  }
  if (axios.isAxiosError(error)) {
    const detail: unknown = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const premier = detail[0] as DetailItem;
      if (premier.msg) return `Données invalides : ${premier.msg}`;
    }
    if (error.response?.status === 413) return 'Fichier trop volumineux.';
    if (error.response && error.response.status >= 500) {
      return 'Le serveur rencontre un problème. Réessayez dans un instant.';
    }
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Une erreur est survenue. Réessayez.';
}
