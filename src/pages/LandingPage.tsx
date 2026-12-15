import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  LayoutDashboard,
  LineChart,
  PiggyBank,
  Receipt,
  Target,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { Button } from '@/components/common/Button';
import { formatCurrency } from '@/utils/format';

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
};

const features = [
  {
    icon: Receipt,
    title: 'Expense tracking',
    description: 'Log spending in seconds and see exactly where your money goes, category by category.',
  },
  {
    icon: Target,
    title: 'Budget planning',
    description: 'Set monthly limits per category and get gentle nudges before you overspend.',
  },
  {
    icon: LineChart,
    title: 'Insightful analytics',
    description: 'Trends, patterns and clear charts that make your financial picture obvious.',
  },
  {
    icon: PiggyBank,
    title: 'Savings goals',
    description: 'Name it, target it, and watch progress build towards what matters most.',
  },
];

const PreviewCard = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <motion.div
    {...fadeUp}
    transition={{ duration: 0.6, ease: 'easeOut' }}
    className={`card overflow-hidden p-6 ${className}`}
  >
    {children}
  </motion.div>
);

const ExpensePreview = () => (
  <PreviewCard>
    <div className="flex items-center justify-between">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-800 dark:text-white">
        <Receipt size={16} className="text-primary-600 dark:text-sky-400" /> Recent expenses
      </h3>
      <span className="rounded-full bg-accent-50 px-2.5 py-0.5 text-xs font-semibold text-accent-700 dark:bg-accent-700/20 dark:text-accent-500">
        This week
      </span>
    </div>
    <ul className="mt-5 space-y-3.5">
      {[
        { name: 'Groceries — Fresh Mart', cat: 'Groceries', amt: -1240, icon: '🛒' },
        { name: 'Team lunch', cat: 'Dining Out', amt: -650, icon: '🍝' },
        { name: 'Metro recharge', cat: 'Transport', amt: -300, icon: '🚇' },
        { name: 'Monthly salary', cat: 'Income', amt: 62000, icon: '💼' },
      ].map((tx) => (
        <li key={tx.name} className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-light text-base dark:bg-navy-800">
              {tx.icon}
            </span>
            <div>
              <p className="text-sm font-medium text-navy-800 dark:text-navy-100">{tx.name}</p>
              <p className="text-xs text-navy-400">{tx.cat}</p>
            </div>
          </div>
          <span
            className={`text-sm font-semibold ${tx.amt > 0 ? 'text-accent-600 dark:text-accent-500' : 'text-navy-700 dark:text-navy-200'}`}
          >
            {tx.amt > 0 ? '+' : ''}
            {formatCurrency(tx.amt)}
          </span>
        </li>
      ))}
    </ul>
  </PreviewCard>
);

const BudgetPreview = () => (
  <PreviewCard>
    <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-800 dark:text-white">
      <Target size={16} className="text-primary-600 dark:text-sky-400" /> Monthly budget
    </h3>
    <div className="mt-5 space-y-4">
      {[
        { name: 'Groceries', spent: 3200, cap: 5000, color: 'bg-primary-500' },
        { name: 'Dining Out', spent: 2100, cap: 2500, color: 'bg-amber-500' },
        { name: 'Transport', spent: 900, cap: 2000, color: 'bg-sky-400' },
      ].map((b) => {
        const pct = Math.min(100, Math.round((b.spent / b.cap) * 100));
        return (
          <div key={b.name}>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-navy-700 dark:text-navy-200">{b.name}</span>
              <span className="text-navy-400">
                {formatCurrency(b.spent)} / {formatCurrency(b.cap)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${pct}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className={`h-full rounded-full ${b.color}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  </PreviewCard>
);

const AnalyticsPreview = () => (
  <PreviewCard>
    <div className="flex items-center justify-between">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-800 dark:text-white">
        <LineChart size={16} className="text-primary-600 dark:text-sky-400" /> Spending trend
      </h3>
      <span className="text-xs text-navy-400">Last 6 months</span>
    </div>
    <div className="mt-6 flex h-36 items-end gap-3">
      {[42, 58, 35, 70, 52, 64].map((h, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-2">
          <motion.div
            initial={{ height: 0 }}
            whileInView={{ height: `${h}%` }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: i * 0.07, ease: 'easeOut' }}
            className={`w-full rounded-t-lg ${i === 3 ? 'bg-gradient-to-t from-primary-600 to-sky-400' : 'bg-primary-100 dark:bg-navy-800'}`}
          />
          <span className="text-[10px] font-medium text-navy-400">
            {['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i]}
          </span>
        </div>
      ))}
    </div>
  </PreviewCard>
);

const GoalPreview = () => (
  <PreviewCard>
    <h3 className="flex items-center gap-2 text-sm font-semibold text-navy-800 dark:text-white">
      <PiggyBank size={16} className="text-primary-600 dark:text-sky-400" /> Savings goals
    </h3>
    <div className="mt-5 space-y-4">
      {[
        { name: 'Emergency fund', saved: 85000, target: 150000 },
        { name: 'Japan trip', saved: 42000, target: 180000 },
      ].map((g) => {
        const pct = Math.round((g.saved / g.target) * 100);
        return (
          <div key={g.name} className="rounded-xl bg-surface-light p-4 dark:bg-navy-800/70">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-navy-800 dark:text-navy-100">{g.name}</span>
              <span className="font-semibold text-accent-600 dark:text-accent-500">{pct}%</span>
            </div>
            <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-700">
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${pct}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-accent-600 to-accent-500"
              />
            </div>
            <p className="mt-2 text-xs text-navy-400">
              {formatCurrency(g.saved)} saved of {formatCurrency(g.target)}
            </p>
          </div>
        );
      })}
    </div>
  </PreviewCard>
);

export const LandingPage = () => (
  <div className="min-h-screen bg-surface-light dark:bg-navy-950">
    {/* Nav */}
    <header className="sticky top-0 z-40 border-b border-navy-100/60 bg-white/80 backdrop-blur-md dark:border-navy-800 dark:bg-navy-950/80">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-8">
        <Logo />
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <Link to="/login" className="hidden sm:block">
            <Button variant="ghost" size="sm">
              Login
            </Button>
          </Link>
          <Link to="/signup">
            <Button size="sm">
              Get started
              <ArrowRight size={15} />
            </Button>
          </Link>
        </div>
      </nav>
    </header>

    {/* Hero */}
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 h-[480px] w-[820px] -translate-x-1/2 rounded-full bg-primary-200/40 blur-3xl dark:bg-primary-800/20" />
      <div className="relative mx-auto max-w-7xl px-6 py-20 text-center lg:px-8 lg:py-28">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mx-auto inline-flex items-center gap-2 rounded-full border border-primary-200 bg-white/70 px-4 py-1.5 text-xs font-semibold text-primary-700 dark:border-primary-800 dark:bg-navy-900 dark:text-sky-300"
        >
          <Sparkles size={13} />
          Personal finance, made beautiful
        </motion.div>
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mx-auto mt-6 max-w-3xl font-display text-4xl font-bold leading-tight tracking-tight text-navy-800 dark:text-white sm:text-5xl lg:text-6xl"
        >
          Your Money.{' '}
          <span className="bg-gradient-to-r from-primary-600 to-sky-400 bg-clip-text text-transparent">
            Your Control.
          </span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-navy-500 dark:text-navy-300 sm:text-lg"
        >
          PocketWise brings your spending, budgets and savings goals together in one calm,
          beautifully designed space.
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
        >
          <Link to="/signup" className="w-full sm:w-auto">
            <Button size="lg" fullWidth>
              Get started — it's free
              <ArrowRight size={17} />
            </Button>
          </Link>
          <Link to="/login" className="w-full sm:w-auto">
            <Button variant="ghost" size="lg" fullWidth>
              Login
            </Button>
          </Link>
        </motion.div>

        {/* Hero preview strip */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.45 }}
          className="mx-auto mt-16 max-w-4xl"
        >
          <div className="card relative overflow-hidden p-6 sm:p-8">
            <div className="grid gap-6 sm:grid-cols-3">
              {[
                { label: 'Total balance', value: formatCurrency(184250), icon: Wallet, trend: '+2.4% this month' },
                { label: 'Income', value: formatCurrency(62000), icon: LayoutDashboard, trend: 'Monthly salary' },
                { label: 'Expenses', value: formatCurrency(28740), icon: Receipt, trend: '-8% vs last month' },
              ].map(({ label, value, icon: Icon, trend }) => (
                <div
                  key={label}
                  className="rounded-2xl bg-surface-light p-5 text-left dark:bg-navy-800/70"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-navy-400">
                    <Icon size={14} className="text-primary-600 dark:text-sky-400" />
                    {label}
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-navy-800 dark:text-white">{value}</p>
                  <p className="mt-1 text-xs text-accent-600 dark:text-accent-500">{trend}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>

    {/* Features */}
    <section className="mx-auto max-w-7xl px-6 py-16 lg:px-8 lg:py-24">
      <motion.div {...fadeUp} transition={{ duration: 0.6 }} className="mx-auto max-w-2xl text-center">
        <h2 className="font-display text-3xl font-bold tracking-tight text-navy-800 dark:text-white sm:text-4xl">
          Everything you need to feel confident
        </h2>
        <p className="mt-4 text-base text-navy-500 dark:text-navy-300">
          Four powerful pillars, one calm experience.
        </p>
      </motion.div>
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, description }, i) => (
          <motion.div
            key={title}
            {...fadeUp}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            whileHover={{ y: -4 }}
            className="card p-6"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400">
              <Icon size={21} />
            </span>
            <h3 className="mt-4 font-display text-base font-semibold text-navy-800 dark:text-white">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy-500 dark:text-navy-300">{description}</p>
          </motion.div>
        ))}
      </div>
    </section>

    {/* Product previews */}
    <section className="mx-auto max-w-7xl px-6 pb-16 lg:px-8 lg:pb-24">
      <motion.div {...fadeUp} transition={{ duration: 0.6 }} className="mx-auto max-w-2xl text-center">
        <h2 className="font-display text-3xl font-bold tracking-tight text-navy-800 dark:text-white sm:text-4xl">
          A look inside
        </h2>
        <p className="mt-4 text-base text-navy-500 dark:text-navy-300">
          Real previews of what you will use every day.
        </p>
      </motion.div>
      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <ExpensePreview />
        <BudgetPreview />
        <AnalyticsPreview />
        <GoalPreview />
      </div>
    </section>

    {/* CTA */}
    <section className="px-6 pb-20 lg:px-8">
      <motion.div
        {...fadeUp}
        transition={{ duration: 0.6 }}
        className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-navy-800 px-6 py-16 text-center sm:px-16"
      >
        <div aria-hidden className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-primary-600/40 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-16 h-72 w-72 rounded-full bg-sky-400/30 blur-3xl" />
        <ShieldCheck size={36} className="mx-auto text-sky-400" />
        <h2 className="mt-5 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Ready to take control?
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-sky-100/80 sm:text-base">
          Join PocketWise today and turn money stress into money confidence.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/signup" className="w-full sm:w-auto">
            <Button size="lg" fullWidth className="!bg-white !text-navy-800 hover:!bg-sky-100">
              Get started
            </Button>
          </Link>
          <Link to="/login" className="w-full sm:w-auto">
            <Button variant="ghost" size="lg" fullWidth className="!bg-transparent !text-white !ring-white/30 hover:!ring-white/60">
              Login
            </Button>
          </Link>
        </div>
      </motion.div>
    </section>

    {/* Footer */}
    <footer className="border-t border-navy-100 dark:border-navy-800">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 py-10 sm:flex-row lg:px-8">
        <Logo size="sm" />
        <nav className="flex flex-wrap items-center justify-center gap-6 text-sm text-navy-500 dark:text-navy-300">
          <Link to="/" className="transition-colors hover:text-primary-600 dark:hover:text-sky-400">Home</Link>
          <Link to="/login" className="transition-colors hover:text-primary-600 dark:hover:text-sky-400">Login</Link>
          <Link to="/signup" className="transition-colors hover:text-primary-600 dark:hover:text-sky-400">Sign up</Link>
        </nav>
        <p className="text-xs text-navy-400">© {new Date().getFullYear()} PocketWise. Your Money. Your Control.</p>
      </div>
    </footer>
  </div>
);
