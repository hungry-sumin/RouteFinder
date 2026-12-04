import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ProfileRow } from '../types';

export interface AuthState {
  user: User | null;
  session: Session | null;
  profile: ProfileRow | null;
  loading: boolean;
  error: string | null;
  isConfigured: boolean;
  signInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpWithEmail: (
    email: string,
    password: string,
    nickname: string,
  ) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

export function useAuth(): AuthState {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    if (!supabase) return;
    const { data, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (profileError) {
      setError('프로필 정보를 불러오지 못했습니다.');
      return;
    }

    setProfile((data as ProfileRow | null) ?? null);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error: sessionError }) => {
        if (!isMounted) return;
        if (sessionError) {
          setError('인증 세션을 확인하지 못했습니다.');
          setLoading(false);
          return;
        }
        setSession(data.session);
        if (data.session?.user) {
          void loadProfile(data.session.user.id);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!isMounted) return;
        setError('인증 상태 확인 중 오류가 발생했습니다.');
        setLoading(false);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        if (nextSession?.user) {
          void loadProfile(nextSession.user.id);
        } else {
          setProfile(null);
        }
      },
    );

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { error: 'Supabase 환경변수가 설정되지 않았습니다.' };
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: signInError ? signInError.message : null };
  }, []);

  const signUpWithEmail = useCallback(
    async (email: string, password: string, nickname: string) => {
      if (!supabase) {
        return { error: 'Supabase 환경변수가 설정되지 않았습니다.' };
      }
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { nickname: nickname.trim() },
        },
      });
      return { error: signUpError ? signUpError.message : null };
    },
    [],
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  return {
    user: session?.user ?? null,
    session,
    profile,
    loading,
    error,
    isConfigured: isSupabaseConfigured,
    signInWithEmail,
    signUpWithEmail,
    signOut,
  };
}
