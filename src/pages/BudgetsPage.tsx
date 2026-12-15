import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, MoreHorizontal, Pencil, Plus, Target, Trash2, X } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { budgetService } from '@/services/database/budgetService';
import { categoryService } from '@/services/database/categoryService';
import { transactionService } from '@/services/database/transactionService';
import { formatCurrency, isoDateLocal } from '@/utils/format';
import type { Budget, Category } from '@/types/database';

interface BudgetRow {
  budget: Budget;
  spent: number;
  utilization: number;
  remaining: number;
  alert: 'normal' | 'approaching' | 'near' | 'exceeded';
}

const alertStyles: Record<
  BudgetRow['alert'],
  { label: string; badge: string; bar: string }
> = {
  normal: {
    label: 'On track',
    badge: 'bg-accent-600/10 text-accent-700 dark:text-accent-500',
    bar: 'bg-accent-600',
  },
  approaching: {
    label: 'Approaching limit',
    badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    bar: 'bg-amber-500',
  },
  near: {
    label: 'Near limit',
    badge: 'bg-orange-500/10 text-orange-700 dark:text-orange-400',
    bar: 'bg-orange-500',
  },
  exceeded: {
    label: 'Budget exceeded',
    badge: 'bg-red-500/10 text-red-700 dark:text-red-400',
    bar: 'bg-red-500',
  },
};

const alertFor = (utilization: number): BudgetRow['alert'] => {
  if (utilization >= 100) return 'exceeded';
  if (utilization >= 90) return 'near';
  if (utilization >= 75) return 'approaching';
  return 'normal';
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const monthToISO = (year: number, month: number) =>
  `${year}-${String(month + 1).padStart(2, '0')}-01`;

const monthRange = (year: number, month: number) => {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 0);
  return { start: isoDateLocal(start), end: isoDateLocal(end) };
};

export const BudgetsPage = () => {
  const { user } = useAuth();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenseTransactions, setExpenseTransactions] = useState<{ category_id: string | null; amount: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Budget | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [deleting, setDeleting] = useState<Budget | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const { start, end } = monthRange(year, month);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setPageError('');
    try {
      const [budgetRows, categoryRows, txRows] = await Promise.all([
        budgetService.list(user.id, monthToISO(year, month)),
        categoryService.list(user.id, 'expense'),
        transactionService.list(user.id, { type: 'expense', fromDate: start, toDate: end }),
      ]);
      setBudgets(budgetRows);
      setCategories(categoryRows);
      setExpenseTransactions(txRows.map((t) => ({ category_id: t.category_id, amount: t.amount })));
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Could not load your budgets.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, year, month]);

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of expenseTransactions) {
      if (!tx.category_id) continue;
      map.set(tx.category_id, (map.get(tx.category_id) ?? 0) + Number(tx.amount));
    }
    return map;
  }, [expenseTransactions]);

  const rows: BudgetRow[] = useMemo(
    () =>
      budgets.map((b) => {
        const spent = spentByCategory.get(b.category_id) ?? 0;
        const utilization = Number(b.amount) > 0 ? (spent / Number(b.amount)) * 100 : 0;
        return {
          budget: b,
          spent,
          utilization,
          remaining: Number(b.amount) - spent,
          alert: alertFor(utilization),
        };
      }),
    [budgets, spentByCategory]
  );

  const totals = useMemo(() => {
    const totalBudget = rows.reduce((s, r) => s + Number(r.budget.amount), 0);
    const totalSpent = rows.reduce((s, r) => s + r.spent, 0);
    return {
      totalBudget,
      totalSpent,
      remaining: totalBudget - totalSpent,
      utilization: totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0,
    };
  }, [rows]);

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Category';

  const openCreate = () => {
    setEditing(null);
    setAmount('');
    setCategoryId('');
    setFormErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (b: Budget) => {
    setEditing(b);
    setAmount(String(b.amount));
    setCategoryId(b.category_id);
    setFormErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!categoryId) next.categoryId = 'Choose a category.';
    if (!amount || Number(amount) <= 0) next.amount = 'Enter an amount greater than zero.';
    setFormErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await budgetService.update(editing.id, { amount: Number(amount) });
      } else {
        const duplicate = budgets.some((b) => b.category_id === categoryId);
        if (duplicate) {
          setFormError('A budget already exists for this category and month. Edit it instead.');
          setSaving(false);
          return;
        }
        await budgetService.create({
          userId: user!.id,
          categoryId,
          amount: Number(amount),
          month: monthToISO(year, month),
        });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the budget.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await budgetService.remove(deleting.id);
      setDeleting(null);
      await load();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Could not delete the budget.');
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const prevMonth = () => {
    const d = new Date(year, month - 1, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };
  const nextMonth = () => {
    const d = new Date(year, month + 1, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  if (!user) return null;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-navy-800 dark:text-white sm:text-3xl">
              Budgets
            </h1>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-300">
              Set monthly limits per category and see how you're doing.
            </p>
          </div>
          <Button size="lg" onClick={openCreate}>
            <Plus size={17} />
            New Budget
          </Button>
        </div>

        {/* Month navigation */}
        <div className="card mt-6 flex items-center justify-between p-4">
          <button
            onClick={prevMonth}
            aria-label="Previous month"
            className="rounded-lg p-2 text-navy-500 transition-colors hover:bg-navy-100 dark:hover:bg-navy-800"
          >
            <ChevronLeft size={18} />
          </button>
          <p className="font-display text-base font-semibold text-navy-800 dark:text-white">
            {MONTH_NAMES[month]} {year}
          </p>
          <button
            onClick={nextMonth}
            aria-label="Next month"
            className="rounded-lg p-2 text-navy-500 transition-colors hover:bg-navy-100 dark:hover:bg-navy-800"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {pageError && (
          <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            {pageError}
          </div>
        )}

        {/* Overview */}
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          {[
            { label: 'Total budget', value: totals.totalBudget },
            { label: 'Total spent', value: totals.totalSpent },
            { label: 'Remaining', value: totals.remaining },
          ].map(({ label, value }) => (
            <div key={label} className="card p-6">
              <p className="text-sm font-medium text-navy-400">{label}</p>
              <p
                className={`mt-2 font-display text-2xl font-bold tracking-tight ${
                  label === 'Remaining'
                    ? totals.remaining < 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-accent-600 dark:text-accent-500'
                    : 'text-navy-800 dark:text-white'
                }`}
              >
                {formatCurrency(value, user.currency)}
              </p>
            </div>
          ))}
        </div>

        {totals.totalBudget > 0 && (
          <div className="card mt-5 p-6">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-navy-700 dark:text-navy-200">Overall utilization</span>
              <span className="font-semibold text-navy-800 dark:text-white">
                {Math.round(totals.utilization)}%
              </span>
            </div>
            <div className="mt-2.5 h-3 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${alertStyles[alertFor(totals.utilization)].bar}`}
                style={{ width: `${Math.min(100, totals.utilization)}%` }}
              />
            </div>
          </div>
        )}

        {/* Budget list */}
        {loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2" aria-label="Loading budgets">
            {[0, 1].map((i) => (
              <div key={i} className="card p-6">
                <div className="h-4 w-1/2 animate-pulse rounded bg-navy-100 dark:bg-navy-800" />
                <div className="mt-4 h-2.5 w-full animate-pulse rounded-full bg-navy-100 dark:bg-navy-800" />
                <div className="mt-3 h-3 w-2/3 animate-pulse rounded bg-navy-100 dark:bg-navy-800" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="card mt-6 flex flex-col items-center justify-center py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400">
              <Target size={26} />
            </span>
            <p className="mt-4 font-display text-base font-semibold text-navy-800 dark:text-white">
              No budgets for {MONTH_NAMES[month]}
            </p>
            <p className="mt-1.5 max-w-xs text-sm text-navy-400">
              Create a budget for any expense category to track your spending against it.
            </p>
            <div className="mt-5">
              <Button size="sm" onClick={openCreate}>
                <Plus size={15} />
                Create your first budget
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {rows.map((row) => {
              const style = alertStyles[row.alert];
              return (
                <div key={row.budget.id} className="card relative p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-base font-semibold text-navy-800 dark:text-white">
                        {categoryName(row.budget.category_id)}
                      </p>
                      <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${style.badge}`}>
                        {style.label}
                      </span>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuFor((prev) => (prev === row.budget.id ? null : row.budget.id));
                      }}
                      aria-label={`Actions for ${categoryName(row.budget.category_id)} budget`}
                      aria-expanded={menuFor === row.budget.id}
                      className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 hover:text-navy-600 dark:hover:bg-navy-800"
                    >
                      <MoreHorizontal size={17} />
                    </button>
                  </div>
                  {menuFor === row.budget.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setMenuFor(null)} aria-hidden />
                      <div className="absolute right-4 top-12 z-20 w-40 overflow-hidden rounded-xl border border-navy-100 bg-white py-1 shadow-lifted dark:border-navy-700 dark:bg-navy-800">
                        <button
                          onClick={() => {
                            openEdit(row.budget);
                            setMenuFor(null);
                          }}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-navy-700 transition-colors hover:bg-navy-50 dark:text-navy-100 dark:hover:bg-navy-700"
                        >
                          <Pencil size={14} />
                          Edit
                        </button>
                        <button
                          onClick={() => {
                            setDeleting(row.budget);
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

                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-navy-400">
                        {formatCurrency(row.spent, user.currency)} of {formatCurrency(Number(row.budget.amount), user.currency)}
                      </span>
                      <span className={`font-semibold ${row.remaining < 0 ? 'text-red-600 dark:text-red-400' : 'text-navy-600 dark:text-navy-300'}`}>
                        {row.remaining < 0
                          ? `${formatCurrency(Math.abs(row.remaining), user.currency)} over`
                          : `${formatCurrency(row.remaining, user.currency)} left`}
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, row.utilization)}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                        className={`h-full rounded-full ${style.bar}`}
                      />
                    </div>
                    <p className="mt-2 text-xs text-navy-400">{Math.round(row.utilization)}% used</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create/Edit modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/50 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={editing ? 'Edit budget' : 'New budget'}
              initial={{ y: 40, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-lifted dark:bg-navy-900 sm:rounded-3xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-navy-800 dark:text-white">
                  {editing ? 'Edit budget' : `New budget — ${MONTH_NAMES[month]} ${year}`}
                </h2>
                <button
                  onClick={() => setModalOpen(false)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 hover:text-navy-600 dark:hover:bg-navy-800"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                {formError && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                    {formError}
                  </div>
                )}
                <div>
                  <label htmlFor="budget-category" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Expense category
                  </label>
                  <select
                    id="budget-category"
                    value={categoryId}
                    disabled={!!editing}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className={`input-base ${formErrors.categoryId ? 'border-red-400' : ''} ${editing ? 'opacity-60' : ''}`}
                  >
                    <option value="">Select category…</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {formErrors.categoryId && (
                    <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{formErrors.categoryId}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="budget-amount" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Budget amount
                  </label>
                  <input
                    id="budget-amount"
                    type="number"
                    min={0.01}
                    step={0.01}
                    placeholder="e.g. 5000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className={`input-base ${formErrors.amount ? 'border-red-400' : ''}`}
                  />
                  {formErrors.amount && (
                    <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{formErrors.amount}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="budget-month" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Month
                  </label>
                  <input
                    id="budget-month"
                    type="text"
                    value={`${MONTH_NAMES[month]} ${year}`}
                    disabled
                    className="input-base opacity-60"
                  />
                  <p className="pt-1.5 text-xs text-navy-400">Use the arrows to switch months before creating.</p>
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={saving}>
                    {editing ? 'Save changes' : 'Create budget'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={!!deleting}
        title="Delete budget?"
        message={`This will remove the ${deleting ? categoryName(deleting.category_id) : ''} budget for ${MONTH_NAMES[month]}. This cannot be undone.`}
        loading={deleteBusy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </DashboardLayout>
  );
};
