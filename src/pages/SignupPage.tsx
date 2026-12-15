import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User as UserIcon } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { TextField } from '@/components/common/TextField';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { isValidEmail, passwordStrength } from '@/utils/format';

export const SignupPage = () => {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const strength = useMemo(() => passwordStrength(password), [password]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = 'Full name is required.';
    else if (fullName.trim().length < 2) next.fullName = 'Name looks too short.';
    if (!email.trim()) next.email = 'Email is required.';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    else if (password.length < 8) next.password = 'Use at least 8 characters.';
    if (!confirmPassword) next.confirmPassword = 'Confirm your password.';
    else if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';
    if (!acceptedTerms) next.terms = 'Please accept the terms to continue.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setErrors({});
    setLoading(true);
    try {
      await signUp(fullName, email, password);
      navigate('/onboarding');
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Sign up failed.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start your journey to smarter money habits today."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700 dark:text-sky-400">
            Sign in
          </Link>
        </>
      }
    >
      {!isSupabaseConfigured && (
        <div role="alert" className="mb-5 rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 dark:border-amber-700/40 dark:bg-amber-900/20 dark:text-amber-300">
          Database connection isn't configured for this preview yet — authentication is unavailable until the Supabase environment variables are set.
        </div>
      )}
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {errors.form && (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            {errors.form}
          </div>
        )}
        <TextField
          label="Full name"
          autoComplete="name"
          placeholder="Aarav Sharma"
          icon={<UserIcon size={17} />}
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          error={errors.fullName}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          icon={<Mail size={17} />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <div>
          <TextField
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            icon={<Lock size={17} />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          {password && (
            <div className="mt-2 flex items-center gap-3">
              <div className="flex h-1.5 flex-1 gap-1" aria-hidden>
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={`flex-1 rounded-full transition-colors duration-300 ${
                      i < Math.max(strength.score, 1) ? strength.color : 'bg-navy-100 dark:bg-navy-800'
                    }`}
                  />
                ))}
              </div>
              <span className="w-16 text-right text-xs font-medium text-navy-500 dark:text-navy-300">
                {strength.label}
              </span>
            </div>
          )}
        </div>
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          icon={<Lock size={17} />}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={errors.confirmPassword}
        />
        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm text-navy-600 dark:text-navy-300">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-navy-300 text-primary-600 focus:ring-primary-500"
            />
            <span>
              I agree to the{' '}
              <span className="font-medium text-primary-600 dark:text-sky-400">Terms of Service</span> and{' '}
              <span className="font-medium text-primary-600 dark:text-sky-400">Privacy Policy</span>
            </span>
          </label>
          {errors.terms && <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.terms}</p>}
        </div>
        <Button type="submit" loading={loading} fullWidth size="lg">
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
};
