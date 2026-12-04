import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isSupabaseConfigured, supabase } from '../config/supabase';
import { fetchMe } from '../services/authApi';
import type { AppUser } from '../types';
import { extractErrorMessage } from '../utils/errorMessage';

export interface AuthContextValue {
  user: AppUser | null;
  loading: boolean;
  error: string | null;
  isConfigured: boolean;
  signInWithEmail: (
    email: string,
    password: string,
  ) => Promise<{ error: string | null }>;
  signUpWithEmail: (
    email: string,
    password: string,
    name: string,
  ) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  // Generation counter guards against stale async responses after account switch/logout
  const generationRef = useRef(0);
  const lastUserIdRef = useRef<string | null>(null);

  const syncVerifiedUser = useCallback(
    async (sessionUserId: string | null) => {
      const currentGen = ++generationRef.current;

      if (!sessionUserId) {
        if (lastUserIdRef.current !== null) {
          queryClient.clear();
        }
        lastUserIdRef.current = null;
        setUser(null);
        setError(null);
        setLoading(false);
        return;
      }

      if (
        lastUserIdRef.current !== null &&
        lastUserIdRef.current !== sessionUserId
      ) {
        queryClient.clear();
      }
      lastUserIdRef.current = sessionUserId;

      try {
        const verifiedUser = await fetchMe();
        if (generationRef.current !== currentGen) return;
        setUser(verifiedUser);
        setError(null);
      } catch (err) {
        if (generationRef.current !== currentGen) return;
        setUser(null);
        setError(extractErrorMessage(err, '인증 정보를 확인할 수 없습니다.'));
      } finally {
        if (generationRef.current === currentGen) {
          setLoading(false);
        }
      }
    },
    [queryClient],
  );

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!isMounted) return;
        void syncVerifiedUser(data.session?.user?.id ?? null);
      })
      .catch(() => {
        if (!isMounted) return;
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        void syncVerifiedUser(nextSession?.user?.id ?? null);
      },
    );

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
    };
  }, [syncVerifiedUser]);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        return { error: 'Supabase 환경변수가 설정되지 않았습니다.' };
      }
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error: signInError ? signInError.message : null };
    },
    [],
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, name: string) => {
      if (!supabase) {
        return { error: 'Supabase 환경변수가 설정되지 않았습니다.' };
      }
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name: name.trim() },
        },
      });
      return { error: signUpError ? signUpError.message : null };
    },
    [],
  );

  const signOut = useCallback(async () => {
    generationRef.current += 1;
    lastUserIdRef.current = null;
    queryClient.clear();
    setUser(null);
    if (supabase) {
      await supabase.auth.signOut();
    }
  }, [queryClient]);

  const refreshUser = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    await syncVerifiedUser(data.session?.user?.id ?? null);
  }, [syncVerifiedUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        isConfigured: isSupabaseConfigured,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
