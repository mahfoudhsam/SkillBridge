/** État d'authentification : jetons dans SecureStore, profil minimal en
 * mémoire. L'app mobile est réservée aux étudiants (le tableau de bord
 * enseignant est en V2 ; l'administrateur passe par Swagger). */
import { useQueryClient } from '@tanstack/react-query';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import * as api from '../api/endpoints';
import { setSessionExpiredHandler } from '../api/client';
import { isOfflineError, toMessage } from '../api/errors';
import { clearTokens, getAccessToken, saveTokens } from '../api/tokenStorage';
import type { UtilisateurMoi } from '../api/types';

type Status = 'loading' | 'signedOut' | 'signedIn';

type AuthValue = {
  status: Status;
  user: UtilisateurMoi | null;
  notice: string | null;
  signIn: (email: string, motDePasse: string) => Promise<void>;
  signUp: (nom: string, email: string, motDePasse: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<UtilisateurMoi | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const signOut = useCallback(async () => {
    await clearTokens();
    queryClient.clear();
    setUser(null);
    setStatus('signedOut');
  }, [queryClient]);

  // Session expirée (refresh token invalide) : retour à l'écran de connexion.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      queryClient.clear();
      setUser(null);
      setNotice('Votre session a expiré. Reconnectez-vous.');
      setStatus('signedOut');
    });
    return () => setSessionExpiredHandler(null);
  }, [queryClient]);

  // Restauration de la session au démarrage.
  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        if (!(await getAccessToken())) {
          if (!annule) setStatus('signedOut');
          return;
        }
        const moi = await api.getMe();
        if (annule) return;
        if (moi.role !== 'etudiant') {
          await clearTokens();
          setStatus('signedOut');
          return;
        }
        setUser(moi);
        setStatus('signedIn');
      } catch (e) {
        if (annule) return;
        if (isOfflineError(e)) setNotice(toMessage(e));
        setStatus('signedOut');
      }
    })();
    return () => {
      annule = true;
    };
  }, []);

  const signIn = useCallback(async (email: string, motDePasse: string) => {
    const jeton = await api.login(email.trim().toLowerCase(), motDePasse);
    await saveTokens({ accessToken: jeton.access_token, refreshToken: jeton.refresh_token });
    const moi = await api.getMe();
    if (moi.role !== 'etudiant') {
      await clearTokens();
      throw new Error("Cette application est réservée aux étudiants.");
    }
    setNotice(null);
    setUser(moi);
    setStatus('signedIn');
  }, []);

  const signUp = useCallback(
    async (nom: string, email: string, motDePasse: string) => {
      await api.register(nom.trim(), email.trim().toLowerCase(), motDePasse);
      await signIn(email, motDePasse);
    },
    [signIn],
  );

  const value = useMemo(
    () => ({ status, user, notice, signIn, signUp, signOut }),
    [status, user, notice, signIn, signUp, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>.');
  return ctx;
}
