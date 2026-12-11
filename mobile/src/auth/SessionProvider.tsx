import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';
import { ApiError, apiRequest, isApiConfigured } from '../api';
import type { SessionUser } from '../types';
import { readSessionItem, removeSessionItem, writeSessionItem } from './storage';

const TOKEN_KEY = 'oasis.accessToken';
const USER_KEY = 'oasis.sessionUser';

type LoginResponse = {
  access_token: string;
  user: unknown;
};

type ProfileResponse = {
  user: unknown;
};

type SessionContextValue = {
  token: string | null;
  user: SessionUser | null;
  isLoading: boolean;
  sessionNotice: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  handleUnauthorized: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

function normalizeUser(value: unknown): SessionUser | null {
  if (typeof value !== 'object' || value === null) return null;

  const record = value as Record<string, unknown>;
  const id = Number(record.id ?? record.userId);
  if (!Number.isInteger(id) || typeof record.email !== 'string' || typeof record.role !== 'string') {
    return null;
  }

  return {
    id,
    email: record.email,
    name: typeof record.name === 'string' ? record.name : record.email,
    role: record.role,
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'No se pudo validar la sesión.';
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const clearSession = useCallback(async (notice: string | null = null) => {
    await Promise.all([
      removeSessionItem(TOKEN_KEY),
      removeSessionItem(USER_KEY),
    ]);
    setToken(null);
    setUser(null);
    setSessionNotice(notice);
  }, []);

  const handleUnauthorized = useCallback(
    async () => clearSession('La sesión expiró. Vuelve a iniciar sesión.'),
    [clearSession],
  );

  const validateStoredSession = useCallback(async (storedToken: string) => {
    const response = await apiRequest<ProfileResponse>('/auth/profile', {
      method: 'POST',
      token: storedToken,
      body: {},
    });
    const profile = normalizeUser(response.user);
    if (!profile) throw new ApiError('El perfil recibido por la API no es válido.');
    await writeSessionItem(USER_KEY, JSON.stringify(profile));
    setUser(profile);
    setSessionNotice(null);
  }, []);

  useEffect(() => {
    let active = true;

    const restore = async () => {
      try {
        const [storedToken, storedUser] = await Promise.all([
          readSessionItem(TOKEN_KEY),
          readSessionItem(USER_KEY),
        ]);
        if (!active) return;
        if (!storedToken) {
          setIsLoading(false);
          return;
        }

        setToken(storedToken);
        if (storedUser) {
          try {
            setUser(normalizeUser(JSON.parse(storedUser) as unknown));
          } catch {
            await removeSessionItem(USER_KEY);
          }
        }

        try {
          if (!isApiConfigured) {
            throw new ApiError('Configura EXPO_PUBLIC_API_URL en mobile/.env para validar la sesión.');
          }
          await validateStoredSession(storedToken);
        } catch (error) {
          if (error instanceof ApiError && error.status === 401) {
            await clearSession('La sesión expiró. Vuelve a iniciar sesión.');
          } else if (active) {
            setSessionNotice(errorMessage(error));
          }
        }
      } catch (error) {
        if (active) setSessionNotice(errorMessage(error));
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void restore();
    return () => {
      active = false;
    };
  }, [clearSession, validateStoredSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: { email: email.trim(), password },
    });
    const authenticatedUser = normalizeUser(response.user);
    if (!response.access_token || !authenticatedUser) {
      throw new ApiError('La API no devolvió una sesión válida.');
    }

    await Promise.all([
      writeSessionItem(TOKEN_KEY, response.access_token),
      writeSessionItem(USER_KEY, JSON.stringify(authenticatedUser)),
    ]);
    setToken(response.access_token);
    setUser(authenticatedUser);
    setSessionNotice(null);
  }, []);

  const signOut = useCallback(async () => clearSession(), [clearSession]);

  const value = useMemo(
    () => ({ token, user, isLoading, sessionNotice, signIn, signOut, handleUnauthorized }),
    [token, user, isLoading, sessionNotice, signIn, signOut, handleUnauthorized],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession debe utilizarse dentro de SessionProvider.');
  return context;
}
