import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CalendarDays,
  MoreHorizontal,
  PiggyBank,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { savingsGoalService } from '@/services/database/savingsGoalService';
import type { GoalContribution } from '@/services/database/savingsGoalService';
import { formatCurrency, isoDateLocal } from '@/utils/format';
import type { SavingsGoal } from '@/types/database';

const todayISO = () => isoDateLocal();
const formatDate = (iso: string | null) =>
  iso
    ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;

const progressColor = (pct: number) =>
  pct >= 100 ? 'bg-accent-600' : pct >= 50 ? 'bg-primary-500' : 'bg-sky-400';

export const GoalsPage = () => {
  const { user } = useAuth();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [goalErrors, setGoalErrors] = useState<Record<string, string>>({});
  const [goalFormError, setGoalFormError] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);

  const [contributeFor, setContributeFor] = useState<SavingsGoal | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [contribDate, setContribDate] = useState(todayISO());
  const [contribNote, setContribNote] = useState('');
  const [contribErrors, setContribErrors] = useState<Record<string, string>>({});
  const [contribFormError, setContribFormError] = useState('');
  const [savingContrib, setSavingContrib] = useState(false);

  const [historyFor, setHistoryFor] = useState<SavingsGoal | null>(null);
  const [history, setHistory] = useState<GoalContribution[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [deletingGoal, setDeletingGoal] = useState<SavingsGoal | null>(null);
  const [deletingContrib, setDeletingContrib] = useState<GoalContribution | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    setPageError('');
    try {
      setGoals(await savingsGoalService.list(user.id));
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Could not load your goals.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const totals = useMemo(() => {
    const totalSaved = goals.reduce((s, g) => s + Number(g.current_amount), 0);
    const totalTarget = goals.reduce((s, g) => s + Number(g.target_amount), 0);
    return {
      totalSaved,
      totalTarget,
      progress: totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0,
    };
  }, [goals]);

  const openCreateGoal = () => {
    setEditingGoal(null);
    setGoalName('');
    setTargetAmount('');
    setTargetDate('');
    setGoalErrors({});
    setGoalFormError('');
    setGoalModalOpen(true);
  };

  const openEditGoal = (g: SavingsGoal) => {
    setEditingGoal(g);
    setGoalName(g.name);
    setTargetAmount(String(g.target_amount));
    setTargetDate(g.target_date ?? '');
    setGoalErrors({});
    setGoalFormError('');
    setGoalModalOpen(true);
  };

  const handleGoalSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!goalName.trim()) next.name = 'Give your goal a name.';
    if (!targetAmount || Number(targetAmount) <= 0) next.target = 'Enter a target greater than zero.';
    if (editingGoal && Number(targetAmount) < Number(editingGoal.current_amount)) {
      next.target = 'Target cannot be less than what you have already saved.';
    }
    setGoalErrors(next);
    if (Object.keys(next).length > 0) return;

    setSavingGoal(true);
    setGoalFormError('');
    try {
      if (editingGoal) {
        await savingsGoalService.update(editingGoal.id, {
          name: goalName.trim(),
          target_amount: Number(targetAmount),
          target_date: targetDate || null,
        });
      } else {
        await savingsGoalService.create({
          userId: user!.id,
          name: goalName.trim(),
          targetAmount: Number(targetAmount),
          targetDate: targetDate || null,
        });
      }
      setGoalModalOpen(false);
      await load();
    } catch (err) {
      setGoalFormError(err instanceof Error ? err.message : 'Could not save the goal.');
    } finally {
      setSavingGoal(false);
    }
  };

  const openContribute = (g: SavingsGoal) => {
    setContributeFor(g);
    setContribAmount('');
    setContribDate(todayISO());
    setContribNote('');
    setContribErrors({});
    setContribFormError('');
  };

  const handleContribute = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!contribAmount || Number(contribAmount) <= 0) next.amount = 'Enter an amount greater than zero.';
    if (!contribDate) next.date = 'Pick a date.';
    setContribErrors(next);
    if (Object.keys(next).length > 0) return;

    setSavingContrib(true);
    setContribFormError('');
    try {
      await savingsGoalService.addContribution({
        userId: user!.id,
        goalId: contributeFor!.id,
        amount: Number(contribAmount),
        contributionDate: contribDate,
        note: contribNote.trim() || null,
      });
      setContributeFor(null);
      await load();
    } catch (err) {
      setContribFormError(err instanceof Error ? err.message : 'Could not add the contribution.');
    } finally {
      setSavingContrib(false);
    }
  };

  const openHistory = async (g: SavingsGoal) => {
    setHistoryFor(g);
    setHistoryLoading(true);
    try {
      setHistory(await savingsGoalService.listContributions(g.id));
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Could not load contribution history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleDeleteGoal = async () => {
    if (!deletingGoal) return;
    setDeleteBusy(true);
    try {
      await savingsGoalService.remove(deletingGoal.id);
      setDeletingGoal(null);
      await load();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Could not delete the goal.');
      setDeletingGoal(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleDeleteContribution = async () => {
    if (!deletingContrib) return;
    setDeleteBusy(true);
    try {
      await savingsGoalService.removeContribution(deletingContrib.id);
      const updated = await savingsGoalService.listContributions(deletingContrib.goal_id);
      setHistory(updated);
      setDeletingContrib(null);
      await load();
      setHistoryFor((prev) => (prev ? { ...prev, current_amount: updated.reduce((s, c) => s + Number(c.amount), 0) } : prev));
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Could not delete the contribution.');
      setDeletingContrib(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  if (!user) return null;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-navy-800 dark:text-white sm:text-3xl">
              Savings Goals
            </h1>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-300">
              Set targets, add money, and watch your progress grow.
            </p>
          </div>
          <Button size="lg" onClick={openCreateGoal}>
            <Plus size={17} />
            New Goal
          </Button>
        </div>

        {pageError && (
          <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            {pageError}
          </div>
        )}

        {/* Overview */}
        {goals.length > 0 && (
          <div className="card mt-6 p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <p className="text-sm font-medium text-navy-700 dark:text-navy-200">Overall progress</p>
              <p className="text-sm text-navy-400">
                {formatCurrency(totals.totalSaved, user.currency)} of {formatCurrency(totals.totalTarget, user.currency)}
              </p>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, totals.progress)}%` }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-primary-600 to-sky-400"
              />
            </div>
            <p className="mt-2 text-xs font-medium text-navy-400">{Math.round(totals.progress)}% saved overall</p>
          </div>
        )}

        {/* Goals grid */}
        {loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2" aria-label="Loading goals">
            {[0, 1].map((i) => (
              <div key={i} className="card p-6">
                <div className="h-4 w-1/2 animate-pulse rounded bg-navy-100 dark:bg-navy-800" />
                <div className="mt-4 h-2.5 w-full animate-pulse rounded-full bg-navy-100 dark:bg-navy-800" />
                <div className="mt-3 h-3 w-2/3 animate-pulse rounded bg-navy-100 dark:bg-navy-800" />
              </div>
            ))}
          </div>
        ) : goals.length === 0 ? (
          <div className="card mt-6 flex flex-col items-center justify-center py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400">
              <PiggyBank size={26} />
            </span>
            <p className="mt-4 font-display text-base font-semibold text-navy-800 dark:text-white">No savings goals yet</p>
            <p className="mt-1.5 max-w-xs text-sm text-navy-400">
              Name a goal, set a target, and start putting money aside towards it.
            </p>
            <div className="mt-5">
              <Button size="sm" onClick={openCreateGoal}>
                <Plus size={15} />
                Create your first goal
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {goals.map((g) => {
              const pct = Number(g.target_amount) > 0 ? (Number(g.current_amount) / Number(g.target_amount)) * 100 : 0;
              const remaining = Number(g.target_amount) - Number(g.current_amount);
              return (
                <div key={g.id} className="card relative p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-base font-semibold text-navy-800 dark:text-white">{g.name}</p>
                      {g.target_date && (
                        <p className="mt-1 flex items-center gap-1 text-xs text-navy-400">
                          <CalendarDays size={12} />
                          by {formatDate(g.target_date)}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => setMenuFor((prev) => (prev === g.id ? null : g.id))}
                      aria-label={`Actions for ${g.name}`}
                      aria-expanded={menuFor === g.id}
                      className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 hover:text-navy-600 dark:hover:bg-navy-800"
                    >
                      <MoreHorizontal size={17} />
                    </button>
                  </div>
                  {menuFor === g.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setMenuFor(null)} aria-hidden />
                      <div className="absolute right-4 top-4 z-20 w-44 overflow-hidden rounded-xl border border-navy-100 bg-white py-1 shadow-lifted dark:border-navy-700 dark:bg-navy-800">
                        <button
                          onClick={() => {
                            openEditGoal(g);
                            setMenuFor(null);
                          }}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-navy-700 transition-colors hover:bg-navy-50 dark:text-navy-100 dark:hover:bg-navy-700"
                        >
                          <Pencil size={14} />
                          Edit goal
                        </button>
                        <button
                          onClick={() => {
                            openHistory(g);
                            setMenuFor(null);
                          }}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-navy-700 transition-colors hover:bg-navy-50 dark:text-navy-100 dark:hover:bg-navy-700"
                        >
                          <PiggyBank size={14} />
                          Contributions
                        </button>
                        <button
                          onClick={() => {
                            setDeletingGoal(g);
                            setMenuFor(null);
                          }}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <Trash2 size={14} />
                          Delete goal
                        </button>
                      </div>
                    </>
                  )}

                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-navy-700 dark:text-navy-200">
                        {formatCurrency(Number(g.current_amount), user.currency)}
                      </span>
                      <span className="text-navy-400">
                        {remaining <= 0 ? 'Goal reached!' : `${formatCurrency(remaining, user.currency)} to go`}
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, pct)}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                        className={`h-full rounded-full ${progressColor(pct)}`}
                      />
                    </div>
                    <p className="mt-2 text-xs text-navy-400">
                      {Math.round(pct)}% of {formatCurrency(Number(g.target_amount), user.currency)}
                    </p>
                  </div>

                  <div className="mt-4">
                    <Button size="sm" fullWidth onClick={() => openContribute(g)}>
                      <Plus size={15} />
                      Add Money
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create/Edit goal modal */}
      <AnimatePresence>
        {goalModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/50 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={() => setGoalModalOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={editingGoal ? 'Edit goal' : 'New goal'}
              initial={{ y: 40, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-lifted dark:bg-navy-900 sm:rounded-3xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-navy-800 dark:text-white">
                  {editingGoal ? 'Edit goal' : 'New savings goal'}
                </h2>
                <button
                  onClick={() => setGoalModalOpen(false)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 hover:text-navy-600 dark:hover:bg-navy-800"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleGoalSubmit} noValidate className="mt-5 space-y-4">
                {goalFormError && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                    {goalFormError}
                  </div>
                )}
                <div>
                  <label htmlFor="goal-name" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Goal name
                  </label>
                  <input
                    id="goal-name"
                    type="text"
                    placeholder="e.g. Emergency fund, Japan trip"
                    value={goalName}
                    onChange={(e) => setGoalName(e.target.value)}
                    className={`input-base ${goalErrors.name ? 'border-red-400' : ''}`}
                  />
                  {goalErrors.name && <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{goalErrors.name}</p>}
                </div>
                <div>
                  <label htmlFor="goal-target" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Target amount
                  </label>
                  <input
                    id="goal-target"
                    type="number"
                    min={0.01}
                    step={0.01}
                    placeholder="e.g. 150000"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className={`input-base ${goalErrors.target ? 'border-red-400' : ''}`}
                  />
                  {goalErrors.target && <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{goalErrors.target}</p>}
                </div>
                <div>
                  <label htmlFor="goal-date" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Target date (optional)
                  </label>
                  <input
                    id="goal-date"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="input-base"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <Button type="button" variant="ghost" onClick={() => setGoalModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={savingGoal}>
                    {editingGoal ? 'Save changes' : 'Create goal'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contribution modal */}
      <AnimatePresence>
        {contributeFor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/50 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={() => setContributeFor(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Add money to ${contributeFor.name}`}
              initial={{ y: 40, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-lifted dark:bg-navy-900 sm:rounded-3xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-800 dark:text-white">Add money</h2>
                  <p className="text-xs text-navy-400">
                    {contributeFor.name} · {formatCurrency(Number(contributeFor.current_amount), user.currency)} of{' '}
                    {formatCurrency(Number(contributeFor.target_amount), user.currency)}
                  </p>
                </div>
                <button
                  onClick={() => setContributeFor(null)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 hover:text-navy-600 dark:hover:bg-navy-800"
                >
                  <X size={20} />
                </button>
              </div>
              <form onSubmit={handleContribute} noValidate className="mt-5 space-y-4">
                {contribFormError && (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                    {contribFormError}
                  </div>
                )}
                <div>
                  <label htmlFor="contrib-amount" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Amount
                  </label>
                  <input
                    id="contrib-amount"
                    type="number"
                    min={0.01}
                    step={0.01}
                    placeholder="e.g. 5000"
                    value={contribAmount}
                    onChange={(e) => setContribAmount(e.target.value)}
                    className={`input-base ${contribErrors.amount ? 'border-red-400' : ''}`}
                  />
                  {contribErrors.amount && <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{contribErrors.amount}</p>}
                </div>
                <div>
                  <label htmlFor="contrib-date" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Contribution date
                  </label>
                  <input
                    id="contrib-date"
                    type="date"
                    value={contribDate}
                    onChange={(e) => setContribDate(e.target.value)}
                    className={`input-base ${contribErrors.date ? 'border-red-400' : ''}`}
                  />
                  {contribErrors.date && <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{contribErrors.date}</p>}
                </div>
                <div>
                  <label htmlFor="contrib-note" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Note (optional)
                  </label>
                  <input
                    id="contrib-note"
                    type="text"
                    placeholder="e.g. Monthly set-aside"
                    value={contribNote}
                    onChange={(e) => setContribNote(e.target.value)}
                    className="input-base"
                  />
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <Button type="button" variant="ghost" onClick={() => setContributeFor(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={savingContrib}>
                    Add contribution
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contribution history modal */}
      <AnimatePresence>
        {historyFor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/50 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={() => setHistoryFor(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Contribution history for ${historyFor.name}`}
              initial={{ y: 40, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 shadow-lifted dark:bg-navy-900 sm:rounded-3xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-800 dark:text-white">{historyFor.name}</h2>
                  <p className="text-xs text-navy-400">Contribution history</p>
                </div>
                <button
                  onClick={() => setHistoryFor(null)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 hover:text-navy-600 dark:hover:bg-navy-800"
                >
                  <X size={20} />
                </button>
              </div>
              {historyLoading ? (
                <div className="mt-6 space-y-3" aria-label="Loading history">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-10 animate-pulse rounded-xl bg-navy-100 dark:bg-navy-800" />
                  ))}
                </div>
              ) : history.length === 0 ? (
                <p className="mt-8 text-center text-sm text-navy-400">
                  No contributions yet. Use "Add Money" on the goal card to record one.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-navy-100 dark:divide-navy-800">
                  {history.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-semibold text-accent-600 dark:text-accent-500">
                          +{formatCurrency(Number(c.amount), user.currency)}
                        </p>
                        <p className="text-xs text-navy-400">
                          {formatDate(c.contribution_date)}
                          {c.note ? ` · ${c.note}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => setDeletingContrib(c)}
                        aria-label="Delete contribution"
                        className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={!!deletingGoal}
        title="Delete goal?"
        message={`This will permanently remove "${deletingGoal?.name ?? ''}" and its contribution history. This cannot be undone.`}
        loading={deleteBusy}
        onConfirm={handleDeleteGoal}
        onCancel={() => setDeletingGoal(null)}
      />

      <ConfirmDialog
        open={!!deletingContrib}
        title="Delete contribution?"
        message={`This will remove the ${deletingContrib ? formatCurrency(Number(deletingContrib.amount), user.currency) : ''} contribution and recalculate the goal's saved amount. This cannot be undone.`}
        loading={deleteBusy}
        onConfirm={handleDeleteContribution}
        onCancel={() => setDeletingContrib(null)}
      />
    </DashboardLayout>
  );
};
