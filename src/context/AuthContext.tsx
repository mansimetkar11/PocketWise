import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { supabaseAuth, AuthError } from '@/services/auth/supabaseAuth';
import type { User, Currency } from '@/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  completeOnboarding: (currency: Currency) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabaseAuth
      .getCurrentUser()
      .then((sessionUser) => {
        if (mounted) setUser(sessionUser);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        supabaseAuth.getCurrentUser().then((u) => {
          if (mounted) setUser(u);
        });
      } else {
        setUser(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    try {
      setUser(await supabaseAuth.signIn(email, password));
    } catch (error) {
      if (error instanceof AuthError) throw error;
      throw new AuthError('Something went wrong. Please try again.');
    }
  }, []);

  const signUp = useCallback(async (fullName: string, email: string, password: string) => {
    try {
      setUser(await supabaseAuth.signUp(fullName, email, password));
    } catch (error) {
      if (error instanceof AuthError) throw error;
      throw new AuthError('Something went wrong. Please try again.');
    }
  }, []);

  const signOut = useCallback(async () => {
    await supabaseAuth.signOut();
    setUser(null);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await supabaseAuth.requestPasswordReset(email);
  }, []);

  const completeOnboarding = useCallback(
    (currency: Currency) => {
      if (!user) return;
      supabaseAuth.completeOnboarding(user.id, currency);
      setUser({ ...user, currency, onboarded: true });
    },
    [user]
  );

  const value = useMemo(
    () => ({ user, loading, signIn, signUp, signOut, requestPasswordReset, completeOnboarding }),
    [user, loading, signIn, signUp, signOut, requestPasswordReset, completeOnboarding]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
