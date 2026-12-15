import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, LineChart, PiggyBank, Target } from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { WorkspaceIllustration } from '@/components/common/WorkspaceIllustration';

const highlights = [
  { icon: LineChart, text: 'Track spending with beautiful, live analytics' },
  { icon: Target, text: 'Set budgets that actually keep you on track' },
  { icon: PiggyBank, text: 'Reach savings goals faster with smart plans' },
];

export const AuthLayout = ({
  children,
  footer,
  title,
  subtitle,
}: {
  children: ReactNode;
  footer?: ReactNode;
  title: string;
  subtitle: string;
}) => (
  <div className="flex min-h-screen bg-surface-light dark:bg-navy-950">
    {/* Illustration panel — desktop only */}
    <aside className="relative hidden w-[46%] max-w-xl flex-col justify-between overflow-hidden bg-navy-800 p-10 lg:flex xl:p-14">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-primary-600/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl"
      />
      <div className="relative">
        <Logo />
      </div>
      <div className="relative">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6 }}
        >
          <WorkspaceIllustration />
        </motion.div>
        <ul className="mt-8 space-y-4">
          {highlights.map(({ icon: Icon, text }, i) => (
            <motion.li
              key={text}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + i * 0.15, duration: 0.5 }}
              className="flex items-center gap-3 text-sm font-medium text-sky-100/90"
            >
              <Icon size={18} className="shrink-0 text-sky-400" />
              {text}
            </motion.li>
          ))}
        </ul>
      </div>
      <p className="relative text-xs text-sky-200/50">
        © {new Date().getFullYear()} PocketWise — Your Money. Your Control.
      </p>
    </aside>

    {/* Form panel */}
    <main className="relative flex flex-1 flex-col px-6 py-8 sm:px-10 lg:px-14">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-navy-500 transition-colors hover:text-primary-600 dark:text-navy-300 dark:hover:text-sky-400"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>
        <ThemeToggle />
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        <div className="mb-8 lg:hidden">
          <Logo />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <h1 className="font-display text-3xl font-bold tracking-tight text-navy-800 dark:text-white">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-navy-500 dark:text-navy-300">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </motion.div>
      </div>

      {footer && (
        <div className="mx-auto w-full max-w-md border-t border-navy-100 pt-5 text-center text-sm text-navy-500 dark:border-navy-800 dark:text-navy-300">
          {footer}
        </div>
      )}

      <div className="pointer-events-none absolute bottom-6 right-6 hidden items-center gap-1.5 text-xs text-navy-400 dark:text-navy-500 sm:flex">
        <CheckCircle2 size={13} />
        Secured by Supabase Authentication
      </div>
    </main>
  </div>
);
