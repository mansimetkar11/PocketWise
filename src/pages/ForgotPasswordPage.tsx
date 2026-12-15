import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MailCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { TextField } from '@/components/common/TextField';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { isValidEmail } from '@/utils/format';

export const ForgotPasswordPage = () => {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the reset link. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={sent ? 'Check your inbox' : 'Reset your password'}
      subtitle={
        sent
          ? 'We have emailed you a link to reset your password.'
          : 'Enter the email you signed up with and we will send you a reset link.'
      }
      footer={
        <>
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700 dark:text-sky-400">
            Back to sign in
          </Link>
        </>
      }
    >
      {!isSupabaseConfigured && (
        <div role="alert" className="mb-5 rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 dark:border-amber-700/40 dark:bg-amber-900/20 dark:text-amber-300">
          Database connection isn't configured for this preview yet — authentication is unavailable until the Supabase environment variables are set.
        </div>
      )}
      {sent ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="rounded-2xl border border-accent-100 bg-accent-50 p-6 text-center dark:border-accent-700/40 dark:bg-accent-700/10"
        >
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent-600/10 text-accent-600 dark:text-accent-500">
            <MailCheck size={28} />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold text-navy-800 dark:text-white">
            Reset link sent
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-navy-500 dark:text-navy-300">
            If an account exists for <span className="font-semibold">{email}</span>, a password
            reset link is on its way. It may take a minute to arrive.
          </p>
          <div className="mt-5">
            <Button variant="ghost" onClick={() => setSent(false)}>
              Use a different email
            </Button>
          </div>
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            icon={<Mail size={17} />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
          />
          <Button type="submit" loading={loading} fullWidth size="lg">
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};
