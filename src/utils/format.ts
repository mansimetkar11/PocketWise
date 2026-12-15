import { CURRENCIES } from '@/types';
import type { Currency } from '@/types';

/** Local-time ISO date (YYYY-MM-DD). `toISOString()` would use UTC and shift
 *  the date a day off for users ahead of UTC, e.g. IST. */
export const isoDateLocal = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const formatCurrency = (amount: number, currency: Currency = 'INR'): string => {
  const symbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? '₹';
  return `${symbol}${amount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};

export const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  color: string;
}

export const passwordStrength = (password: string): PasswordStrength => {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-lime-500', 'bg-accent-600'];
  const clamped = Math.min(4, Math.max(0, score)) as PasswordStrength['score'];
  return { score: clamped, label: labels[clamped], color: colors[clamped] };
};
