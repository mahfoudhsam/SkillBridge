/** Client Axios : jeton Bearer, renouvellement automatique par refresh token
 * (une seule tentative simultanée), HTTPS imposé hors développement. */
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

import { API_PREFIX, API_URL, assertTransportSecurity } from './config';
import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from './tokenStorage';
import type { Jeton } from './types';

export const http = axios.create({
  baseURL: `${API_URL}${API_PREFIX}`,
  timeout: 20000,
});

let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(handler: (() => void) | null): void {
  onSessionExpired = handler;
}

http.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  assertTransportSecurity();
  const token = await getAccessToken();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

let refreshEnCours: Promise<string | null> | null = null;

async function rafraichirJeton(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;
  try {
    // Client « nu » : pas d'intercepteur, pour éviter toute boucle.
    const { data } = await axios.post<Jeton>(`${API_URL}${API_PREFIX}/auth/refresh`, {
      refresh_token: refreshToken,
    });
    await saveTokens({ accessToken: data.access_token, refreshToken: data.refresh_token });
    return data.access_token;
  } catch {
    return null;
  }
}

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined;
    const estAuth = original?.url?.includes('/auth/login') || original?.url?.includes('/auth/refresh');
    if (error.response?.status === 401 && original && !original._retry && !estAuth) {
      original._retry = true;
      refreshEnCours ??= rafraichirJeton().finally(() => {
        refreshEnCours = null;
      });
      const nouveauJeton = await refreshEnCours;
      if (nouveauJeton) {
        original.headers.set('Authorization', `Bearer ${nouveauJeton}`);
        return http(original);
      }
      await clearTokens();
      onSessionExpired?.();
    }
    return Promise.reject(error);
  },
);
