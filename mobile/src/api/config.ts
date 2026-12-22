/** URL de l'API : configurable par variable d'environnement (aucune valeur
 * secrète dans le bundle). `10.0.2.2` = « localhost » de la machine hôte vue
 * depuis l'émulateur Android. En production, HTTPS est obligatoire. */

const DEFAULT_DEV_URL = 'http://10.0.2.2:8000';

export const API_URL: string = (process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_DEV_URL).replace(/\/+$/, '');
export const API_PREFIX = '/api/v1';

export function isSecureUrl(url: string): boolean {
  return url.toLowerCase().startsWith('https://');
}

/** Refuse toute requête HTTP en clair hors développement (MASVS-NETWORK). */
export function assertTransportSecurity(url: string = API_URL, dev: boolean = __DEV__): void {
  if (!dev && !isSecureUrl(url)) {
    throw new Error("Configuration invalide : l'API doit être jointe en HTTPS.");
  }
}
