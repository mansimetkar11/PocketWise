import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock } from 'lucide-react';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { TextField } from '@/components/common/TextField';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { isValidEmail } from '@/utils/format';

export const LoginPage = () => {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [loading, setLoading] = useState(false);

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!email.trim()) next.email = 'Email is required.';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setErrors({});
    setLoading(true);
    try {
      await signIn(email, password);
      navigate('/dashboard');
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : 'Sign in failed.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to stay on top of your money."
      footer={
        <>
          New to PocketWise?{' '}
          <Link to="/signup" className="font-semibold text-primary-600 hover:text-primary-700 dark:text-sky-400">
            Create an account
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
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          icon={<Mail size={17} />}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          icon={<Lock size={17} />}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-navy-600 dark:text-navy-300">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-navy-300 text-primary-600 focus:ring-primary-500"
            />
            Remember me
          </label>
          <Link
            to="/forgot-password"
            className="font-medium text-primary-600 hover:text-primary-700 dark:text-sky-400"
          >
            Forgot password?
          </Link>
        </div>
        <Button type="submit" loading={loading} fullWidth size="lg">
          Sign in
        </Button>
        <div className="flex items-center gap-3 py-1">
          <span className="h-px flex-1 bg-navy-100 dark:bg-navy-800" />
          <span className="text-xs font-medium uppercase tracking-wider text-navy-400">or</span>
          <span className="h-px flex-1 bg-navy-100 dark:bg-navy-800" />
        </div>
        <Button type="button" variant="ghost" size="lg" fullWidth>
          <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5">
            <path fill="#EA4335" d="M12 5.3c1.6 0 3 .55 4.1 1.63l3.06-3.06C17.3 2.14 14.9 1.1 12 1.1 7.62 1.1 3.85 3.65 2.08 7.35l3.57 2.77C6.5 7.2 9 5.3 12 5.3z" />
            <path fill="#4285F4" d="M23.1 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.24c-.27 1.45-1.09 2.67-2.32 3.5l3.53 2.73c2.06-1.9 3.65-4.7 3.65-8.47z" />
            <path fill="#FBBC05" d="M5.66 14.08a7 7 0 0 1 0-4.16L2.08 7.35a11.1 11.1 0 0 0 0 9.5l3.58-2.77z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.53-2.73c-.98.66-2.24 1.05-3.75 1.05-3 0-5.5-1.9-6.34-4.58l-3.57 2.77C3.85 20.55 7.62 23 12 23z" />
          </svg>
          Continue with Google
        </Button>
      </form>
    </AuthLayout>
  );
};
