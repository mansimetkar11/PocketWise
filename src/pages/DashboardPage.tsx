import { useEffect, useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TransactionModal } from '@/components/dashboard/TransactionModal';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { profileService } from '@/services/database/profileService';
import { savingsGoalService } from '@/services/database/savingsGoalService';
import { accountService } from '@/services/database/accountService';
import { categoryService } from '@/services/database/categoryService';
import { transactionService } from '@/services/database/transactionService';
import { formatCurrency, isoDateLocal } from '@/utils/format';
import type { Account, Category, SavingsGoal, Transaction } from '@/types/database';

const monthStart = () => {
  const d = new Date();
  return isoDateLocal(new Date(d.getFullYear(), d.getMonth(), 1));
};
const monthEnd = () => {
  const d = new Date();
  return isoDateLocal(new Date(d.getFullYear(), d.getMonth() + 1, 0));
};
const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const cardAnim = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45 },
};

const StatCard = ({
  label,
  value,
  trend,
  positive,
  icon: Icon,
  delay,
}: {
  label: string;
  value: string;
  trend: string;
  positive: boolean;
  icon: typeof Wallet;
  delay: number;
}) => (
  <motion.div {...cardAnim} transition={{ ...cardAnim.transition, delay }} className="card p-6">
    <div className="flex items-center justify-between">
      <p className="text-sm font-medium text-navy-400">{label}</p>
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
          positive
            ? 'bg-accent-600/10 text-accent-600 dark:text-accent-500'
            : 'bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400'
        }`}
      >
        <Icon size={17} />
      </span>
    </div>
    <p className="mt-3 font-display text-2xl font-bold tracking-tight text-navy-800 dark:text-white">
      {value}
    </p>
    <p className={`mt-1.5 flex items-center gap-1 text-xs font-medium ${positive ? 'text-accent-600 dark:text-accent-500' : 'text-navy-400'}`}>
      {positive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
      {trend}
    </p>
  </motion.div>
);

export const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profileName, setProfileName] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [monthTransactions, setMonthTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [goalsLoading, setGoalsLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const firstName = (profileName ?? user?.fullName ?? 'there').split(' ')[0];

  const loadTransactions = async (userId: string) => {
    const data = await transactionService.list(userId, {
      fromDate: monthStart(),
      toDate: monthEnd(),
    });
    setMonthTransactions(data);
  };

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setLoading(true);
    setDataError('');

    Promise.all([
      profileService.get(user.id),
      accountService.list(user.id),
      categoryService.list(user.id),
      transactionService.list(user.id, { fromDate: monthStart(), toDate: monthEnd() }),
    ])
      .then(([profile, accountRows, categoryRows, txRows]) => {
        if (cancelled) return;
        if (profile?.full_name) setProfileName(profile.full_name);
        setAccounts(accountRows);
        setCategories(categoryRows);
        setMonthTransactions(txRows);
      })
      .catch((err: unknown) => {
        if (!cancelled) setDataError(err instanceof Error ? err.message : 'Could not load your data.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setGoalsLoading(true);
    savingsGoalService
      .list(user.id)
      .then((rows) => {
        if (!cancelled) setGoals(rows);
      })
      .catch(() => {
        // goals section shows a fallback message; not fatal
      })
      .finally(() => {
        if (!cancelled) setGoalsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, monthTransactions.length]);

  const summary = useMemo(() => {
    let income = 0;
    let expenses = 0;
    for (const tx of monthTransactions) {
      if (tx.type === 'income') income += Number(tx.amount);
      else expenses += Number(tx.amount);
    }
    const balances = accounts.reduce((sum, a) => sum + Number(a.opening_balance), 0);
    return { income, expenses, balance: balances + income - expenses };
  }, [monthTransactions, accounts]);

  const categoryById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const topCategoryName = useMemo(() => {
    const spent = new Map<string, number>();
    for (const tx of monthTransactions) {
      if (tx.type !== 'expense' || !tx.category_id) continue;
      spent.set(tx.category_id, (spent.get(tx.category_id) ?? 0) + Number(tx.amount));
    }
    let top: string | null = null;
    let topAmount = 0;
    for (const [id, amount] of spent) {
      if (amount > topAmount) {
        topAmount = amount;
        top = id;
      }
    }
    return top ? categoryById.get(top) ?? 'Uncategorised' : 'None yet';
  }, [monthTransactions, categoryById]);

  const goalTotals = useMemo(() => {
    const saved = goals.reduce((s, g) => s + Number(g.current_amount), 0);
    const target = goals.reduce((s, g) => s + Number(g.target_amount), 0);
    return { saved, target, progress: target > 0 ? (saved / target) * 100 : 0 };
  }, [goals]);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await transactionService.remove(deleting.id);
      if (user) await loadTransactions(user.id);
      setDeleting(null);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Could not delete the transaction.');
    } finally {
      setDeleteBusy(false);
    }
  };

  const openMenu = (e: MouseEvent, id: string) => {
    e.stopPropagation();
    setMenuFor((prev) => (prev === id ? null : id));
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-navy-800 dark:text-white sm:text-3xl">
              Welcome back, {firstName}
            </h1>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-300">
              Here's your money at a glance — {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}.
            </p>
          </div>
          <Button
            size="lg"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus size={17} />
            Quick Add Transaction
          </Button>
        </div>

        {dataError && (
          <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            {dataError}
          </div>
        )}

        {/* Stat cards */}
        <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Total balance" value={formatCurrency(summary.balance, user?.currency)} trend="Across all accounts" positive icon={Wallet} delay={0} />
          <StatCard label="Income" value={formatCurrency(summary.income, user?.currency)} trend="This month" positive icon={ArrowUpRight} delay={0.07} />
          <StatCard label="Expenses" value={formatCurrency(summary.expenses, user?.currency)} trend="This month" positive={false} icon={ArrowDownRight} delay={0.14} />
          <StatCard label="Net this month" value={formatCurrency(summary.income - summary.expenses, user?.currency)} trend={`${monthTransactions.length} transactions`} positive={summary.income - summary.expenses >= 0} icon={BarChart3} delay={0.21} />
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {/* Recent transactions */}
          <motion.div {...cardAnim} transition={{ ...cardAnim.transition, delay: 0.32 }} className="card p-6 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-navy-800 dark:text-white">This month's transactions</h2>
              <span className="text-xs text-navy-400">
                {formatDate(monthStart())} – {formatDate(monthEnd())}
              </span>
            </div>

            {loading ? (
              <div className="mt-6 space-y-3" aria-label="Loading transactions">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-10 w-10 animate-pulse rounded-xl bg-navy-100 dark:bg-navy-800" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-1/3 animate-pulse rounded bg-navy-100 dark:bg-navy-800" />
                      <div className="h-3 w-1/4 animate-pulse rounded bg-navy-100 dark:bg-navy-800" />
                    </div>
                    <div className="h-3.5 w-16 animate-pulse rounded bg-navy-100 dark:bg-navy-800" />
                  </div>
                ))}
              </div>
            ) : monthTransactions.length === 0 ? (
              <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy-200 py-10 text-center dark:border-navy-700">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400">
                  <Wallet size={22} />
                </span>
                <p className="mt-4 text-sm font-semibold text-navy-800 dark:text-white">No transactions yet</p>
                <p className="mt-1 max-w-xs text-xs text-navy-400">
                  Add your first income or expense this month and it will show up here instantly.
                </p>
                <div className="mt-5">
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditing(null);
                      setModalOpen(true);
                    }}
                  >
                    <Plus size={15} />
                    Add your first transaction
                  </Button>
                </div>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-navy-100 dark:divide-navy-800">
                {monthTransactions.map((tx) => {
                  const positive = tx.type === 'income';
                  return (
                    <li key={tx.id} className="relative flex items-center justify-between gap-3 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                            positive
                              ? 'bg-accent-600/10 text-accent-600'
                              : 'bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400'
                          }`}
                        >
                          {positive ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-navy-800 dark:text-navy-100">
                            {tx.description || categoryById.get(tx.category_id ?? '') || (positive ? 'Income' : 'Expense')}
                          </p>
                          <p className="text-xs text-navy-400">
                            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${positive ? 'bg-accent-600/10 text-accent-700 dark:text-accent-500' : 'bg-primary-50 text-primary-700 dark:bg-primary-900/40 dark:text-sky-400'}`}>
                              {positive ? 'Income' : 'Expense'}
                            </span>
                            {' · '}
                            {tx.category_id ? categoryById.get(tx.category_id) ?? 'Uncategorised' : 'Uncategorised'}
                            {' · '}
                            {formatDate(tx.transaction_date)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-semibold ${positive ? 'text-accent-600 dark:text-accent-500' : 'text-navy-700 dark:text-navy-200'}`}>
                          {positive ? '+' : '-'}
                          {formatCurrency(Number(tx.amount), user?.currency)}
                        </span>
                        <button
                          onClick={(e) => openMenu(e, tx.id)}
                          aria-label={`Actions for ${tx.description || 'transaction'}`}
                          aria-expanded={menuFor === tx.id}
                          className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 hover:text-navy-600 dark:hover:bg-navy-800"
                        >
                          <MoreHorizontal size={17} />
                        </button>
                      </div>
                      {menuFor === tx.id && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setMenuFor(null)} aria-hidden />
                          <div className="absolute right-0 top-11 z-20 w-40 overflow-hidden rounded-xl border border-navy-100 bg-white py-1 shadow-lifted dark:border-navy-700 dark:bg-navy-800">
                            <button
                              onClick={() => {
                                setEditing(tx);
                                setMenuFor(null);
                                setModalOpen(true);
                              }}
                              className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-navy-700 transition-colors hover:bg-navy-50 dark:text-navy-100 dark:hover:bg-navy-700"
                            >
                              <Pencil size={14} />
                              Edit
                            </button>
                            <button
                              onClick={() => {
                                setDeleting(tx);
                                setMenuFor(null);
                              }}
                              className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                            >
                              <Trash2 size={14} />
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.div>

          <motion.div {...cardAnim} transition={{ ...cardAnim.transition, delay: 0.35 }} className="card p-6 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-navy-800 dark:text-white">Savings goals</h2>
              <button
                onClick={() => navigate('/dashboard/goals')}
                className="text-xs font-medium text-primary-600 hover:text-primary-700 dark:text-sky-400"
              >
                View all
              </button>
            </div>
            {goalsLoading ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-3" aria-label="Loading goals">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-xl bg-navy-100 dark:bg-navy-800" />
                ))}
              </div>
            ) : goals.length === 0 ? (
              <p className="mt-4 text-sm text-navy-400">
                No savings goals yet — create one from the Goals page to track your progress here.
              </p>
            ) : (
              <>
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-navy-700 dark:text-navy-200">
                      {formatCurrency(goalTotals.saved, user?.currency)} saved
                    </span>
                    <span className="text-navy-400">
                      of {formatCurrency(goalTotals.target, user?.currency)} · {Math.round(goalTotals.progress)}%
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, goalTotals.progress)}%` }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className="h-full rounded-full bg-gradient-to-r from-primary-600 to-sky-400"
                    />
                  </div>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  {goals.slice(0, 3).map((g) => {
                    const pct = Number(g.target_amount) > 0 ? (Number(g.current_amount) / Number(g.target_amount)) * 100 : 0;
                    return (
                      <div key={g.id} className="rounded-xl bg-surface-light p-4 dark:bg-navy-800/70">
                        <div className="flex items-center justify-between text-sm">
                          <span className="truncate font-medium text-navy-800 dark:text-navy-100">{g.name}</span>
                          <span className="ml-2 shrink-0 text-xs font-semibold text-accent-600 dark:text-accent-500">
                            {Math.round(pct)}%
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-navy-400">
                          {formatCurrency(Number(g.current_amount), user?.currency)} of {formatCurrency(Number(g.target_amount), user?.currency)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </motion.div>

          {/* Compact analytics overview */}
          <motion.div {...cardAnim} transition={{ ...cardAnim.transition, delay: 0.39 }} className="card p-6 lg:col-span-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-navy-800 dark:text-white">Spending overview</h2>
              <button
                onClick={() => navigate('/dashboard/reports')}
                className="text-xs font-medium text-primary-600 hover:text-primary-700 dark:text-sky-400"
              >
                Full reports
              </button>
            </div>
            {loading ? (
              <div className="mt-4 grid gap-4 sm:grid-cols-3" aria-label="Loading analytics">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-24 animate-pulse rounded-xl bg-navy-100 dark:bg-navy-800" />
                ))}
              </div>
            ) : summary.income === 0 && summary.expenses === 0 ? (
              <p className="mt-4 text-sm text-navy-400">
                No income or expenses recorded yet this month — add a transaction to see your analytics.
              </p>
            ) : (
              <>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl bg-surface-light p-4 dark:bg-navy-800/70">
                    <p className="text-xs font-medium text-navy-400">Savings rate</p>
                    <p className="mt-1 font-display text-xl font-bold text-navy-800 dark:text-white">
                      {summary.income > 0 ? Math.round(((summary.income - summary.expenses) / summary.income) * 100) : 0}%
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface-light p-4 dark:bg-navy-800/70">
                    <p className="text-xs font-medium text-navy-400">Top spending category</p>
                    <p className="mt-1 truncate font-display text-xl font-bold text-navy-800 dark:text-white">
                      {topCategoryName}
                    </p>
                  </div>
                  <div className="rounded-xl bg-surface-light p-4 dark:bg-navy-800/70">
                    <p className="text-xs font-medium text-navy-400">Net this month</p>
                    <p className={`mt-1 font-display text-xl font-bold ${summary.income - summary.expenses >= 0 ? 'text-accent-600 dark:text-accent-500' : 'text-red-600 dark:text-red-400'}`}>
                      {formatCurrency(summary.income - summary.expenses, user?.currency)}
                    </p>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-navy-400">Expenses vs income</span>
                    <span className="text-navy-400">
                      {summary.income > 0 ? `${Math.round((summary.expenses / summary.income) * 100)}% of income spent` : 'No income yet'}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${summary.income > 0 ? Math.min(100, (summary.expenses / summary.income) * 100) : 100}%` }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      className={`h-full rounded-full ${summary.expenses > summary.income ? 'bg-red-500' : 'bg-gradient-to-r from-primary-600 to-sky-400'}`}
                    />
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </div>
      </div>

      {user && (
        <TransactionModal
          open={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
          onSaved={async () => {
            if (user) await loadTransactions(user.id);
          }}
          userId={user.id}
          categories={categories.map((c) => ({ id: c.id, name: c.name, type: c.type }))}
          accounts={accounts.map((a) => ({ id: a.id, name: a.name }))}
          editing={editing}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Delete transaction?"
        message={`This will permanently remove "${deleting?.description || 'this transaction'}". This cannot be undone.`}
        loading={deleteBusy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </DashboardLayout>
  );
};
