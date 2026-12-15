import type { Currency } from '@/types';

/**
 * Real Supabase authentication service. Replaces the Sprint 1 mock.
 * Only the publishable (anon) key is used — never the secret key.
 * Onboarding progress lives in localStorage until Sprint 2 data tables land.
 */
import { supabase } from '@/lib/supabase';
import type { User } from '@/types';

const ONBOARDING_KEY = 'pocketwise.onboarding';

export class AuthError extends Error {}

/** Maps Supabase auth failures to clear, human-friendly messages. */
const friendlyAuthError = (message: string): string => {
  if (/invalid login credentials/i.test(message)) return 'Incorrect email or password.';
  if (/user already registered/i.test(message)) return 'An account with this email already exists.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email before signing in.';
  if (/rate limit/i.test(message)) return 'Too many attempts. Please wait a moment and try again.';
  if (/password/i.test(message) && /at least|should be|must be/i.test(message))
    return 'Password is too weak — use at least 6 characters.';
  if (/failed to fetch|network/i.test(message))
    return 'Could not reach the authentication service. Check your connection and try again.';
  return message;
};

interface OnboardingPrefs {
  currency: Currency;
  onboarded: boolean;
}

const readPrefs = (userId: string): OnboardingPrefs => {
  try {
    const all = JSON.parse(localStorage.getItem(ONBOARDING_KEY) ?? '{}') as Record<string, OnboardingPrefs>;
    return all[userId] ?? { currency: 'INR', onboarded: false };
  } catch {
    return { currency: 'INR', onboarded: false };
  }
};

const writePrefs = (userId: string, prefs: OnboardingPrefs) => {
  try {
    const all = JSON.parse(localStorage.getItem(ONBOARDING_KEY) ?? '{}') as Record<string, OnboardingPrefs>;
    all[userId] = prefs;
    localStorage.setItem(ONBOARDING_KEY, JSON.stringify(all));
  } catch {
    // ignore storage failures; onboarding can be redone
  }
};

const nameFromMetadata = (metadata: Record<string, unknown> | undefined): string => {
  const name = metadata?.['full_name'];
  return typeof name === 'string' && name.trim() ? name : 'there';
};

const userFromSession = (
  sessionUser: { id: string; email?: string | null; user_metadata?: Record<string, unknown> | null },
  fallbackName?: string
): User => {
  const prefs = readPrefs(sessionUser.id);
  return {
    id: sessionUser.id,
    fullName: fallbackName ?? nameFromMetadata(sessionUser.user_metadata ?? undefined),
    email: sessionUser.email ?? '',
    currency: prefs.currency,
    onboarded: prefs.onboarded,
  };
};

export const supabaseAuth = {
  async signUp(fullName: string, email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (error) throw new AuthError(friendlyAuthError(error.message));
    if (!data.session || !data.user) {
      throw new AuthError('Account created — but you can sign in right away since email confirmation is off.');
    }
    return userFromSession(data.user, fullName.trim());
  },

  async signIn(email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new AuthError(friendlyAuthError(error.message));
    if (!data.user) throw new AuthError('Sign in failed. Please try again.');
    return userFromSession(data.user);
  },

  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw new AuthError(friendlyAuthError(error.message));
  },

  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) throw new AuthError(friendlyAuthError(error.message));
  },

  async getCurrentUser(): Promise<User | null> {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) return null;
    return userFromSession(data.session.user);
  },

  completeOnboarding(userId: string, currency: Currency): void {
    writePrefs(userId, { currency, onboarded: true });
  },
};
