import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Banknote,
  CalendarDays,
  CreditCard,
  Landmark,
  MoreHorizontal,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { accountService } from '@/services/database/accountService';
import { transactionService } from '@/services/database/transactionService';
import { formatCurrency } from '@/utils/format';
import type { Account, AccountType, Transaction } from '@/types/database';
import type { Currency } from '@/types';

const ACCOUNT_TYPE_META: Record<AccountType, { label: string; icon: typeof Wallet }> = {
  cash: { label: 'Cash', icon: Banknote },
  bank: { label: 'Bank Account', icon: Landmark },
  savings: { label: 'Savings Account', icon: PiggyBank },
  credit_card: { label: 'Credit Card', icon: CreditCard },
  wallet: { label: 'Wallet', icon: Wallet },
  other: { label: 'Other', icon: Wallet },
};

const NEW_ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank Account' },
  { value: 'savings', label: 'Savings Account' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'other', label: 'Other' },
];

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export const AccountsPage = () => {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('bank');
  const [openingBalance, setOpeningBalance] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<Account | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [detailsFor, setDetailsFor] = useState<Account | null>(null);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setPageError('');
    try {
      const [accountRows, txRows] = await Promise.all([
        accountService.list(user.id),
        transactionService.list(user.id),
      ]);
      setAccounts(accountRows);
      setTransactions(txRows);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Could not load your accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  // Balances are always derived from opening balance + real transactions — never stored.
  const balances = useMemo(() => {
    const map = new Map<string, number>();
    for (const account of accounts) {
      map.set(account.id, Number(account.opening_balance));
    }
    for (const tx of transactions) {
      const current = map.get(tx.account_id);
      if (current === undefined) continue;
      map.set(tx.account_id, current + (tx.type === 'income' ? Number(tx.amount) : -Number(tx.amount)));
    }
    return map;
  }, [accounts, transactions]);

  const txCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      map.set(tx.account_id, (map.get(tx.account_id) ?? 0) + 1);
    }
    return map;
  }, [transactions]);

  const totalBalance = useMemo(
    () => accounts.reduce((sum, a) => sum + (balances.get(a.id) ?? 0), 0),
    [accounts, balances]
  );

  const openCreate = () => {
    setEditing(null);
    setName('');
    setAccountType('bank');
    setOpeningBalance('');
    setFormErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (a: Account) => {
    setEditing(a);
    setName(a.name);
    setAccountType(a.account_type);
    setOpeningBalance(String(a.opening_balance));
    setFormErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = 'Give the account a name.';
    if (!accountType) next.type = 'Choose an account type.';
    if (openingBalance !== '' && Number(openingBalance) < 0) next.balance = 'Opening balance cannot be negative.';
    setFormErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await accountService.update(editing.id, {
          name: name.trim(),
          account_type: accountType,
          opening_balance: openingBalance === '' ? 0 : Number(openingBalance),
        });
      } else {
        await accountService.create({
          userId: user!.id,
          name: name.trim(),
          accountType,
          openingBalance: openingBalance === '' ? 0 : Number(openingBalance),
        });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the account.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await accountService.remove(deleting.id);
      setDeleting(null);
      await load();
    } catch (err) {
      setPageError(
        err instanceof Error
          ? `${err.message} — if this account has transactions linked to it, they may block deletion.`
          : 'Could not delete the account.'
      );
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const asCurrency = (code: string): Currency =>
    (['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD', 'AED'] as const).includes(code as Currency)
      ? (code as Currency)
      : 'INR';

  if (!user) return null;

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-navy-800 dark:text-white sm:text-3xl">
              Accounts
            </h1>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-300">
              Track every wallet, bank and card in one place.
            </p>
          </div>
          <Button size="lg" onClick={openCreate}>
            <Plus size={17} />
            New Account
          </Button>
        </div>

        {pageError && (
          <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            {pageError}
          </div>
        )}

        {/* Total balance */}
        <div className="card mt-6 p-6">
          <p className="text-sm font-medium text-navy-400">Total across accounts</p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight text-navy-800 dark:text-white">
            {formatCurrency(totalBalance, user.currency)}
          </p>
        </div>

        {/* Account list */}
        {loading ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2" aria-label="Loading accounts">
            {[0, 1].map((i) => (
              <div key={i} className="card p-6">
                <div className="h-4 w-1/2 animate-pulse rounded bg-navy-100 dark:bg-navy-800" />
                <div className="mt-4 h-6 w-1/3 animate-pulse rounded bg-navy-100 dark:bg-navy-800" />
                <div className="mt-3 h-3 w-2/3 animate-pulse rounded bg-navy-100 dark:bg-navy-800" />
              </div>
            ))}
          </div>
        ) : accounts.length === 0 ? (
          <div className="card mt-6 flex flex-col items-center justify-center py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400">
              <Wallet size={26} />
            </span>
            <p className="mt-4 font-display text-base font-semibold text-navy-800 dark:text-white">No accounts yet</p>
            <p className="mt-1.5 max-w-xs text-sm text-navy-400">
              Add the places you keep money — cash, bank, savings or cards — to see balances here.
            </p>
            <div className="mt-5">
              <Button size="sm" onClick={openCreate}>
                <Plus size={15} />
                Create your first account
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {accounts.map((account) => {
              const meta = ACCOUNT_TYPE_META[account.account_type] ?? ACCOUNT_TYPE_META.other;
              const Icon = meta.icon;
              const balance = balances.get(account.id) ?? 0;
              const count = txCounts.get(account.id) ?? 0;
              return (
                <div key={account.id} className="card relative p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400">
                        <Icon size={20} />
                      </span>
                      <div>
                        <p className="font-display text-base font-semibold text-navy-800 dark:text-white">{account.name}</p>
                        <span className="mt-0.5 inline-block rounded-full bg-navy-100 px-2 py-0.5 text-[10px] font-semibold text-navy-500 dark:bg-navy-800 dark:text-navy-300">
                          {meta.label}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuFor((prev) => (prev === account.id ? null : account.id));
                      }}
                      aria-label={`Actions for ${account.name}`}
                      aria-expanded={menuFor === account.id}
                      className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 hover:text-navy-600 dark:hover:bg-navy-800"
                    >
                      <MoreHorizontal size={17} />
                    </button>
                  </div>
                  {menuFor === account.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setMenuFor(null)} aria-hidden />
                      <div className="absolute right-4 top-4 z-20 w-44 overflow-hidden rounded-xl border border-navy-100 bg-white py-1 shadow-lifted dark:border-navy-700 dark:bg-navy-800">
                        <button
                          onClick={() => {
                            setDetailsFor(account);
                            setMenuFor(null);
                          }}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-navy-700 transition-colors hover:bg-navy-50 dark:text-navy-100 dark:hover:bg-navy-700"
                        >
                          <Landmark size={14} />
                          View details
                        </button>
                        <button
                          onClick={() => {
                            openEdit(account);
                            setMenuFor(null);
                          }}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-navy-700 transition-colors hover:bg-navy-50 dark:text-navy-100 dark:hover:bg-navy-700"
                        >
                          <Pencil size={14} />
                          Edit account
                        </button>
                        <button
                          onClick={() => {
                            setDeleting(account);
                            setMenuFor(null);
                          }}
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <Trash2 size={14} />
                          Delete account
                        </button>
                      </div>
                    </>
                  )}

                  <p
                    className={`mt-5 font-display text-2xl font-bold tracking-tight ${
                      balance < 0 ? 'text-red-600 dark:text-red-400' : 'text-navy-800 dark:text-white'
                    }`}
                  >
                    {formatCurrency(balance, asCurrency(account.currency))}
                  </p>
                  <p className="mt-1.5 flex items-center gap-1 text-xs text-navy-400">
                    <CalendarDays size={12} />
                    Added {formatDate(account.created_at)} · {count} {count === 1 ? 'transaction' : 'transactions'}
                  </p>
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
              aria-label={editing ? 'Edit account' : 'New account'}
              initial={{ y: 40, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-lifted dark:bg-navy-900 sm:rounded-3xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-navy-800 dark:text-white">
                  {editing ? 'Edit account' : 'New account'}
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
                  <label htmlFor="account-name" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Account name
                  </label>
                  <input
                    id="account-name"
                    type="text"
                    placeholder="e.g. HDFC Salary Account"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`input-base ${formErrors.name ? 'border-red-400' : ''}`}
                  />
                  {formErrors.name && (
                    <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{formErrors.name}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="account-type" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Account type
                  </label>
                  <select
                    id="account-type"
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value as AccountType)}
                    className={`input-base ${formErrors.type ? 'border-red-400' : ''}`}
                  >
                    {NEW_ACCOUNT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  {formErrors.type && (
                    <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{formErrors.type}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="account-balance" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                    Opening balance
                  </label>
                  <input
                    id="account-balance"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="e.g. 10000"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    className={`input-base ${formErrors.balance ? 'border-red-400' : ''}`}
                  />
                  {formErrors.balance ? (
                    <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{formErrors.balance}</p>
                  ) : (
                    <p className="pt-1.5 text-xs text-navy-400">Current balance = opening balance + income − expenses.</p>
                  )}
                </div>
                <div className="flex justify-end gap-3 pt-2">
                  <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" loading={saving}>
                    {editing ? 'Save changes' : 'Create account'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Details modal */}
      <AnimatePresence>
        {detailsFor && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/50 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={() => setDetailsFor(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Details for ${detailsFor.name}`}
              initial={{ y: 40, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 40, opacity: 0, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-lifted dark:bg-navy-900 sm:rounded-3xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-navy-800 dark:text-white">{detailsFor.name}</h2>
                <button
                  onClick={() => setDetailsFor(null)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 hover:text-navy-600 dark:hover:bg-navy-800"
                >
                  <X size={20} />
                </button>
              </div>
              <dl className="mt-5 space-y-3.5 text-sm">
                {[
                  ['Account type', (ACCOUNT_TYPE_META[detailsFor.account_type] ?? ACCOUNT_TYPE_META.other).label],
                  ['Current balance', formatCurrency(balances.get(detailsFor.id) ?? 0, asCurrency(detailsFor.currency))],
                  ['Opening balance', formatCurrency(Number(detailsFor.opening_balance), asCurrency(detailsFor.currency))],
                  ['Transactions linked', String(txCounts.get(detailsFor.id) ?? 0)],
                  ['Added on', formatDate(detailsFor.created_at)],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-4">
                    <dt className="text-navy-400">{label}</dt>
                    <dd className="font-medium text-navy-800 dark:text-navy-100">{value}</dd>
                  </div>
                ))}
              </dl>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={!!deleting}
        title="Delete account?"
        message={`This will permanently remove "${deleting?.name ?? 'this account'}". Transactions linked to it may prevent deletion. This cannot be undone.`}
        loading={deleteBusy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </DashboardLayout>
  );
};
