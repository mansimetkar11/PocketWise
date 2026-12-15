import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarRange,
  PieChart,
  PiggyBank,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useAuth } from '@/context/AuthContext';
import { analyticsService, isoDate } from '@/services/database/analyticsService';
import { categoryService } from '@/services/database/categoryService';
import { formatCurrency } from '@/utils/format';
import type { Category, Transaction } from '@/types/database';

type Preset = 'thisMonth' | 'lastMonth' | 'last3' | 'last6' | 'custom';

const PRESETS: { id: Preset; label: string }[] = [
  { id: 'thisMonth', label: 'Current month' },
  { id: 'lastMonth', label: 'Previous month' },
  { id: 'last3', label: 'Last 3 months' },
  { id: 'last6', label: 'Last 6 months' },
  { id: 'custom', label: 'Custom range' },
];

const todayISO = () => isoDate(new Date());

const rangeFor = (preset: Preset, customStart: string, customEnd: string) => {
  const now = new Date();
  if (preset === 'custom') {
    const start = customStart || todayISO();
    const end = customEnd || start;
    return { start: start <= end ? start : end, end: end >= start ? end : start };
  }
  if (preset === 'thisMonth') {
    return {
      start: isoDate(new Date(now.getFullYear(), now.getMonth(), 1)),
      end: isoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
    };
  }
  if (preset === 'lastMonth') {
    return {
      start: isoDate(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      end: isoDate(new Date(now.getFullYear(), now.getMonth(), 0)),
    };
  }
  const monthsBack = preset === 'last3' ? 2 : 5;
  return {
    start: isoDate(new Date(now.getFullYear(), now.getMonth() - monthsBack, 1)),
    end: isoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
};

const rangeLabel = (start: string, end: string) =>
  `${new Date(`${start}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} – ${new Date(`${end}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`;

const SLICE_COLORS = ['#2563EB', '#60A5FA', '#16A34A', '#0EA5E9', '#F59E0B', '#EF4444', '#8B5CF6', '#14B8A6'];

const cardAnim = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45 },
};

const SummaryCard = ({
  label,
  value,
  icon: Icon,
  tone,
  delay,
}: {
  label: string;
  value: string;
  icon: typeof Wallet;
  tone: 'income' | 'expense' | 'net' | 'rate';
  delay: number;
}) => {
  const tones: Record<string, string> = {
    income: 'bg-accent-600/10 text-accent-600 dark:text-accent-500',
    expense: 'bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400',
    net: 'bg-primary-600/10 text-primary-600 dark:text-sky-400',
    rate: 'bg-navy-100 text-navy-600 dark:bg-navy-800 dark:text-navy-200',
  };
  return (
    <motion.div {...cardAnim} transition={{ ...cardAnim.transition, delay }} className="card p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-navy-400">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-3 font-display text-2xl font-bold tracking-tight text-navy-800 dark:text-white">{value}</p>
    </motion.div>
  );
};

const EmptyChart = ({ message }: { message: string }) => (
  <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy-200 py-10 text-center dark:border-navy-700">
    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400">
      <BarChart3 size={20} />
    </span>
    <p className="mt-3 max-w-xs text-sm text-navy-400">{message}</p>
  </div>
);

export const ReportsPage = () => {
  const { user } = useAuth();
  const [preset, setPreset] = useState<Preset>('thisMonth');
  const [customStart, setCustomStart] = useState(todayISO());
  const [customEnd, setCustomEnd] = useState(todayISO());
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const range = useMemo(() => rangeFor(preset, customStart, customEnd), [preset, customStart, customEnd]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    setPageError('');
    Promise.all([
      analyticsService.listForRange(user.id, range),
      categoryService.list(user.id),
    ])
      .then(([txRows, categoryRows]) => {
        if (cancelled) return;
        setTransactions(txRows);
        setCategories(categoryRows);
      })
      .catch((err: unknown) => {
        if (!cancelled) setPageError(err instanceof Error ? err.message : 'Could not load your reports.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, range]);

  const categoryNames = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const totals = useMemo(() => analyticsService.summary(transactions), [transactions]);
  const monthly = useMemo(
    () => analyticsService.monthlySeries(transactions, range),
    [transactions, range]
  );
  const breakdown = useMemo(
    () => analyticsService.categoryBreakdown(transactions, categoryNames),
    [transactions, categoryNames]
  );

  const chartHasData = totals.income > 0 || totals.expenses > 0;
  const maxBar = Math.max(1, ...monthly.map((m) => Math.max(m.income, m.expenses)));
  const maxTrend = Math.max(1, ...monthly.map((m) => m.expenses));

  // Donut ring geometry
  const RADIUS = 70;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  let ringOffset = 0;

  const trendPath = () => {
    if (monthly.length < 2) return { line: '', area: '' };
    const step = 100 / (monthly.length - 1);
    const pts = monthly.map((m, i) => [i * step, 100 - (m.expenses / maxTrend) * 100] as const);
    const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
    const area = `${line} L100,100 L0,100 Z`;
    return { line, area };
  };
  const { line, area } = trendPath();

  if (!user) return null;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-navy-800 dark:text-white sm:text-3xl">
              Reports &amp; Analytics
            </h1>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-300">
              Understand your money with real figures from your transactions.
            </p>
          </div>
          <p className="flex items-center gap-2 rounded-xl bg-surface-light px-4 py-2.5 text-xs font-medium text-navy-600 dark:bg-navy-800/70 dark:text-navy-200">
            <CalendarRange size={14} />
            {rangeLabel(range.start, range.end)}
          </p>
        </div>

        {pageError && (
          <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            {pageError}
          </div>
        )}

        {/* Filters */}
        <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Report period">
          {PRESETS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setPreset(id)}
              aria-pressed={preset === id}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors duration-200 ${
                preset === id
                  ? 'bg-primary-600 text-white shadow-glow-blue'
                  : 'bg-white text-navy-600 ring-1 ring-navy-100 hover:bg-navy-50 dark:bg-navy-800 dark:text-navy-200 dark:ring-navy-700 dark:hover:bg-navy-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {preset === 'custom' && (
          <div className="card mt-4 flex flex-col gap-4 p-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="report-from" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                From
              </label>
              <input
                id="report-from"
                type="date"
                value={customStart}
                max={customEnd}
                onChange={(e) => setCustomStart(e.target.value)}
                className="input-base"
              />
            </div>
            <div className="flex-1">
              <label htmlFor="report-to" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                To
              </label>
              <input
                id="report-to"
                type="date"
                value={customEnd}
                min={customStart}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="input-base"
              />
            </div>
          </div>
        )}

        {/* Summary cards */}
        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard label="Total income" value={formatCurrency(totals.income, user.currency)} icon={ArrowUpRight} tone="income" delay={0} />
          <SummaryCard label="Total expenses" value={formatCurrency(totals.expenses, user.currency)} icon={ArrowDownRight} tone="expense" delay={0.07} />
          <SummaryCard label="Net savings" value={formatCurrency(totals.net, user.currency)} icon={PiggyBank} tone="net" delay={0.14} />
          <SummaryCard label="Savings rate" value={`${Math.round(totals.savingsRate)}%`} icon={TrendingUp} tone="rate" delay={0.21} />
        </div>

        {loading ? (
          <div className="mt-6 space-y-5" aria-label="Loading reports">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card h-64 animate-pulse" />
            ))}
          </div>
        ) : !chartHasData ? (
          <div className="card mt-6 flex flex-col items-center justify-center py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400">
              <BarChart3 size={26} />
            </span>
            <p className="mt-4 font-display text-base font-semibold text-navy-800 dark:text-white">
              No transactions in this period
            </p>
            <p className="mt-1.5 max-w-sm text-sm text-navy-400">
              Once you record income or expenses for these dates, your charts and trends will appear here.
            </p>
          </div>
        ) : (
          <>
            {/* Income vs Expenses */}
            <motion.div {...cardAnim} transition={{ ...cardAnim.transition, delay: 0.28 }} className="card mt-6 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-navy-800 dark:text-white">Income vs expenses</h2>
                <div className="flex items-center gap-4 text-xs">
                  <span className="flex items-center gap-1.5 text-navy-500 dark:text-navy-300">
                    <span className="h-2.5 w-2.5 rounded-sm bg-accent-600" /> Income
                  </span>
                  <span className="flex items-center gap-1.5 text-navy-500 dark:text-navy-300">
                    <span className="h-2.5 w-2.5 rounded-sm bg-primary-600" /> Expenses
                  </span>
                </div>
              </div>
              <div className="mt-6 flex items-end justify-between gap-2 sm:gap-4" style={{ height: 220 }}>
                {monthly.map((m) => (
                  <div key={m.key} className="flex h-full flex-1 flex-col justify-end">
                    <div className="flex h-full items-end justify-center gap-1.5">
                      {(['income', 'expenses'] as const).map((kind) => {
                        const value = m[kind];
                        const height = value > 0 ? Math.max(4, (value / maxBar) * 100) : 0;
                        return (
                          <div key={kind} className="group relative flex w-full max-w-8 flex-col justify-end" style={{ height: '100%' }}>
                            {height > 0 && (
                              <div
                                className={`w-full rounded-t-md transition-all duration-500 ${kind === 'income' ? 'bg-accent-600 group-hover:bg-accent-500' : 'bg-primary-600 group-hover:bg-primary-500'}`}
                                style={{ height: `${height}%` }}
                              />
                            )}
                            <div
                              className={`pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 whitespace-nowrap rounded-lg bg-navy-800 px-2 py-1 text-[10px] font-semibold text-white opacity-0 shadow-lifted transition-opacity group-hover:opacity-100 dark:bg-navy-700 ${kind === 'income' ? '' : 'translate-y-[-140%]'}`}
                            >
                              {kind === 'income' ? 'Income' : 'Expenses'}: {formatCurrency(value, user.currency)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-center text-[11px] font-medium text-navy-400">{m.label}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              {/* Expense breakdown donut */}
              <motion.div {...cardAnim} transition={{ ...cardAnim.transition, delay: 0.34 }} className="card p-6">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-800 dark:text-white">
                  <PieChart size={16} />
                  Expense breakdown
                </h2>
                {breakdown.length === 0 ? (
                  <EmptyChart message="No expenses recorded in this period, so there is nothing to break down yet." />
                ) : (
                  <>
                    <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                      <svg viewBox="0 0 200 200" className="h-44 w-44 shrink-0 -rotate-90" role="img" aria-label="Expenses by category">
                        <circle cx="100" cy="100" r={RADIUS} fill="none" strokeWidth="24" className="stroke-navy-100 dark:stroke-navy-800" />
                        {breakdown.map((slice, i) => {
                          const fraction = slice.amount / totals.expenses;
                          const dash = fraction * CIRCUMFERENCE;
                          const circle = (
                            <circle
                              key={slice.categoryId ?? 'uncat'}
                              cx="100"
                              cy="100"
                              r={RADIUS}
                              fill="none"
                              stroke={SLICE_COLORS[i % SLICE_COLORS.length]}
                              strokeWidth="24"
                              strokeDasharray={`${dash} ${CIRCUMFERENCE - dash}`}
                              strokeDashoffset={-ringOffset}
                              strokeLinecap="butt"
                              className="transition-all duration-500"
                            >
                              <title>{`${slice.categoryName}: ${formatCurrency(slice.amount, user.currency)} (${Math.round(slice.percentage)}%)`}</title>
                            </circle>
                          );
                          ringOffset += dash;
                          return circle;
                        })}
                        <text x="100" y="96" textAnchor="middle" className="fill-navy-400 text-[11px] font-medium" transform="rotate(90 100 100)">
                          Total spent
                        </text>
                        <text x="100" y="116" textAnchor="middle" className="fill-navy-800 text-[15px] font-bold dark:fill-white" transform="rotate(90 100 100)">
                          {formatCurrency(totals.expenses, user.currency)}
                        </text>
                      </svg>
                      <ul className="w-full space-y-2.5">
                        {breakdown.slice(0, 6).map((slice, i) => (
                          <li key={slice.categoryId ?? 'uncat'} className="flex items-center justify-between gap-3 text-sm">
                            <span className="flex min-w-0 items-center gap-2">
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: SLICE_COLORS[i % SLICE_COLORS.length] }} />
                              <span className="truncate text-navy-700 dark:text-navy-200">{slice.categoryName}</span>
                            </span>
                            <span className="shrink-0 text-right">
                              <span className="font-semibold text-navy-800 dark:text-white">{formatCurrency(slice.amount, user.currency)}</span>
                              <span className="ml-2 text-xs text-navy-400">{Math.round(slice.percentage)}%</span>
                            </span>
                          </li>
                        ))}
                        {breakdown.length > 6 && (
                          <li className="text-xs text-navy-400">{breakdown.length - 6} more categories</li>
                        )}
                      </ul>
                    </div>
                  </>
                )}
              </motion.div>

              {/* Spending trend line */}
              <motion.div {...cardAnim} transition={{ ...cardAnim.transition, delay: 0.4 }} className="card p-6">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-navy-800 dark:text-white">
                  <TrendingUp size={16} />
                  Spending trend
                </h2>
                {monthly.every((m) => m.expenses === 0) ? (
                  <EmptyChart message="Record expenses across at least one month to see your spending trend." />
                ) : (
                  <>
                    <div className="mt-6">
                      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-44 w-full" role="img" aria-label="Monthly expenses trend">
                        <defs>
                          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {area && <path d={area} fill="url(#trendFill)" />}
                        {line && <path d={line} fill="none" stroke="#2563EB" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />}
                        {monthly.map((m, i) => {
                          const step = monthly.length > 1 ? 100 / (monthly.length - 1) : 0;
                          const x = i * step;
                          const y = 100 - (m.expenses / maxTrend) * 100;
                          return (
                            <circle key={m.key} cx={x} cy={y} r="1.4" className="fill-primary-600 dark:fill-sky-400">
                              <title>{`${m.label}: ${formatCurrency(m.expenses, user.currency)}`}</title>
                            </circle>
                          );
                        })}
                      </svg>
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] font-medium text-navy-400">
                      {monthly.map((m) => (
                        <span key={m.key}>{m.label}</span>
                      ))}
                    </div>
                    <p className="mt-3 text-xs text-navy-400">
                      Highest month: {formatCurrency(maxTrend, user.currency)}
                    </p>
                  </>
                )}
              </motion.div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};
