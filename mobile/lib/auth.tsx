import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { ApiError, apiRequest } from './api';
import { defaultApiBase, normalizeApiBase } from './config';
import { promptFaceUnlock } from './face-lock';

const TOKEN_KEY = 'ldc.token';
const USER_KEY = 'ldc.user';
const API_BASE_KEY = 'ldc.apiBase';
const FACE_KEY = 'ldc.faceLock';

export type MobileUser = {
  id: string;
  email: string;
  name: string | null;
  role: string;
};

export class PasswordChangeRequired extends Error {
  constructor() {
    super('Choose a new password before continuing');
    this.name = 'PasswordChangeRequired';
  }
}

type AuthContextValue = {
  ready: boolean;
  token: string | null;
  user: MobileUser | null;
  apiBase: string;
  setApiBase: (value: string) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
  faceLock: boolean;
  locked: boolean;
  setFaceLock: (enabled: boolean) => Promise<void>;
  unlock: () => Promise<boolean>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<MobileUser | null>(null);
  const [apiBase, setApiBaseState] = useState(defaultApiBase());
  const [faceLock, setFaceLockState] = useState(false);
  const [locked, setLocked] = useState(false);
  const sessionEpoch = useRef(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [storedToken, storedUser, face] = await Promise.all([
        SecureStore.getItemAsync(TOKEN_KEY),
        SecureStore.getItemAsync(USER_KEY),
        SecureStore.getItemAsync(FACE_KEY),
      ]);
      if (cancelled) return;
      await SecureStore.deleteItemAsync(API_BASE_KEY).catch(() => undefined);
      const useFace = face === '1';
      setFaceLockState(useFace);
      if (storedToken) {
        setToken(storedToken);
        if (useFace) setLocked(true);
      }
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser) as MobileUser);
        } catch {
          setUser(null);
        }
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function setApiBase(value: string) {
    const next = normalizeApiBase(value);
    setApiBaseState(next);
    await SecureStore.setItemAsync(API_BASE_KEY, next);
  }

  async function signIn(email: string, password: string) {
    const result = await apiRequest<{ token?: string; user?: MobileUser; mustChangePassword?: boolean }>(apiBase, '/api/v1/auth/mobile', {
      method: 'POST',
      body: { email, password },
      action: 'Could not sign in',
    });
    if (result.mustChangePassword || !result.token || !result.user) {
      throw new PasswordChangeRequired();
    }
    setToken(result.token);
    setUser(result.user);
    await SecureStore.setItemAsync(TOKEN_KEY, result.token);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(result.user));
  }

  async function signOut() {
    const epoch = ++sessionEpoch.current;
    setToken(null);
    setUser(null);
    setLocked(false);
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
    if (sessionEpoch.current !== epoch) return;
    // A refresh that started before sign-out can write a new token during the delete.
    if (await SecureStore.getItemAsync(TOKEN_KEY)) {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      setToken(null);
      setUser(null);
    }
  }

  const refreshSession = useCallback(async () => {
    const epoch = sessionEpoch.current;
    const current = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!current || sessionEpoch.current !== epoch) return;
    try {
      const result = await apiRequest<{ token?: string }>(apiBase, '/api/v1/auth/mobile/refresh', {
        method: 'POST',
        token: current,
        action: 'Could not stay signed in',
      });
      if (!result.token || sessionEpoch.current !== epoch) return;
      setToken(result.token);
      await SecureStore.setItemAsync(TOKEN_KEY, result.token);
      if (sessionEpoch.current !== epoch) {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        setToken(null);
        setUser(null);
      }
    } catch (err) {
      if (sessionEpoch.current !== epoch) return;
      if (err instanceof ApiError && err.status === 401) {
        setToken(null);
        setUser(null);
        setLocked(false);
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        await SecureStore.deleteItemAsync(USER_KEY);
      }
    }
  }, [apiBase]);

  async function setFaceLock(enabled: boolean) {
    if (enabled) {
      const result = await promptFaceUnlock();
      if (!result.ok) {
        throw new Error(result.unavailable
          ? 'This phone does not have Face ID or a device passcode set up.'
          : 'Face ID did not unlock the app.');
      }
    }
    await SecureStore.setItemAsync(FACE_KEY, enabled ? '1' : '0');
    setFaceLockState(enabled);
    setLocked(false);
  }

  const unlock = useCallback(async () => {
    const result = await promptFaceUnlock();
    if (result.unavailable) {
      setLocked(false);
      return true;
    }
    if (result.ok) setLocked(false);
    return result.ok;
  }, []);

  return (
    <AuthContext.Provider value={{ ready, token, user, apiBase, setApiBase, signIn, signOut, refreshSession, faceLock, locked, setFaceLock, unlock }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is missing');
  return value;
}
