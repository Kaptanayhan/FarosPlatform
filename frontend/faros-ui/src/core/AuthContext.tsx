import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import axios from 'axios';
import {
  apiClient,
  registerUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from './apiClient';
import { AuthContext, type AuthContextValue } from './useAuth';

interface JwtClaims {
  unique_name?: string;
  name?: string;
  sub?: string;
  tenant?: string;
  exp?: number;
}

function decodeJwtPayload(token: string): JwtClaims | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    return JSON.parse(json) as JwtClaims;
  } catch {
    return null;
  }
}

function extractTenantFromUserName(userName: string | null): string {
  if (!userName) return 'Host';
  const atIndex = userName.indexOf('@');
  if (atIndex === -1) return 'Host';
  const domain = userName.slice(atIndex + 1).trim();
  return domain || 'Host';
}

function resolveInitialAuth(): { token: string | null; userName: string | null; tenantName: string } {
  const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
  const savedUser = localStorage.getItem(USER_STORAGE_KEY);
  if (!savedToken) {
    return { token: null, userName: null, tenantName: 'Host' };
  }

  const claims = decodeJwtPayload(savedToken);
  if (claims?.exp && claims.exp * 1000 < Date.now()) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    return { token: null, userName: null, tenantName: 'Host' };
  }

  const resolvedUser =
    claims?.unique_name || claims?.name || savedUser || 'Admin';
  const resolvedTenant =
    claims?.tenant || extractTenantFromUserName(resolvedUser);

  return {
    token: savedToken,
    userName: resolvedUser,
    tenantName: resolvedTenant,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => resolveInitialAuth(), []);
  const [token, setToken] = useState<string | null>(initial.token);
  const [userName, setUserName] = useState<string | null>(initial.userName);
  const [tenantName, setTenantName] = useState<string>(initial.tenantName);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUserName(null);
    setTenantName('Host');
  }, []);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      logout();
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    });
  }, [logout]);

  const login = useCallback(async (inputUserName: string, password: string) => {
    const trimmedUser = inputUserName.trim();
    if (!trimmedUser) {
      throw new Error('Kullanıcı adı zorunludur.');
    }

    try {
      const response = await apiClient.post<string | { token?: string }>(
        '/api/Authentication/Authenticate',
        {
          userName: trimmedUser,
          password: password ?? '',
        },
        {
          responseType: 'text',
          transformResponse: [(data) => data],
        }
      );

      let rawToken = typeof response.data === 'string' ? response.data.trim() : '';
      if (rawToken.startsWith('{')) {
        const parsed = JSON.parse(rawToken) as { token?: string };
        rawToken = parsed.token ?? '';
      } else if (rawToken.startsWith('"') && rawToken.endsWith('"')) {
        rawToken = JSON.parse(rawToken) as string;
      }

      if (!rawToken) {
        throw new Error('Sunucudan geçerli bir JWT anahtarı alınamadı.');
      }

      const claims = decodeJwtPayload(rawToken);
      const resolvedUser = claims?.unique_name || claims?.name || trimmedUser;
      const resolvedTenant =
        claims?.tenant || extractTenantFromUserName(resolvedUser);

      localStorage.setItem(TOKEN_STORAGE_KEY, rawToken);
      localStorage.setItem(USER_STORAGE_KEY, resolvedUser);
      setToken(rawToken);
      setUserName(resolvedUser);
      setTenantName(resolvedTenant);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          throw new Error('Kullanıcı adı veya parola geçersiz.');
        }
        const serverMsg =
          typeof err.response?.data === 'string' && err.response.data.trim()
            ? err.response.data
            : err.message;
        throw new Error(serverMsg || 'Sunucuya bağlanırken bir hata oluştu.');
      }
      if (err instanceof Error) throw err;
      throw new Error('Giriş işlemi tamamlanamadı.');
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      userName,
      tenantName,
      isAuthenticated: Boolean(token),
      login,
      logout,
    }),
    [token, userName, tenantName, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
