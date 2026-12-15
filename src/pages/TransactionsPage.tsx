import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TransactionModal } from '@/components/dashboard/TransactionModal';
import { ConfirmDialog } from '@/components/dashboard/ConfirmDialog';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { accountService } from '@/services/database/accountService';
import { categoryService } from '@/services/database/categoryService';
import { transactionService } from '@/services/database/transactionService';
import { formatCurrency } from '@/utils/format';
import type { Account, Category, Transaction } from '@/types/database';
import type { Currency } from '@/types';

type SortOption = 'newest' | 'oldest' | 'highest' | 'lowest';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'highest', label: 'Highest amount' },
  { value: 'lowest', label: 'Lowest amount' },
];

const PAGE_SIZE = 25;

const monthRangeISO = (offset: number) => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
  return {
    start: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-01`,
    end: `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`,
  };
};

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

interface Filters {
  search: string;
  type: '' | 'income' | 'expense';
  accountId: string;
  categoryId: string;
  fromDate: string;
  toDate: string;
}

const EMPTY_FILTERS: Filters = { search: '', type: '', accountId: '', categoryId: '', fromDate: '', toDate: '' };

export const TransactionsPage = () => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const load = async () => {
    if (!user?.id) return;
    setLoading(true);
    setPageError('');
    try {
      const [txRows, accountRows, categoryRows] = await Promise.all([
        transactionService.list(user.id),
        accountService.list(user.id),
        categoryService.list(user.id),
      ]);
      setTransactions(txRows);
      setAccounts(accountRows);
      setCategories(categoryRows);
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Could not load your transactions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const categoryNameById = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const accountNameById = useMemo(() => new Map(accounts.map((a) => [a.id, a.name])), [accounts]);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const result = transactions.filter((tx) => {
      if (filters.type && tx.type !== filters.type) return false;
      if (filters.accountId && tx.account_id !== filters.accountId) return false;
      if (filters.categoryId && tx.category_id !== filters.categoryId) return false;
      if (filters.fromDate && tx.transaction_date < filters.fromDate) return false;
      if (filters.toDate && tx.transaction_date > filters.toDate) return false;
      if (q) {
        const haystack =
          [
            tx.description ?? '',
            tx.notes ?? '',
            tx.category_id ? categoryNameById.get(tx.category_id) ?? '' : '',
          ]
            .join(' ')
            .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
    result.sort((a, b) => {
      if (sortBy === 'newest') return b.transaction_date.localeCompare(a.transaction_date) || b.created_at.localeCompare(a.created_at);
      if (sortBy === 'oldest') return a.transaction_date.localeCompare(b.transaction_date) || a.created_at.localeCompare(b.created_at);
      if (sortBy === 'highest') return Number(b.amount) - Number(a.amount);
      return Number(a.amount) - Number(b.amount);
    });
    return result;
  }, [transactions, filters, sortBy, categoryNameById]);

  const totals = useMemo(() => {
    let income = 0;
    let expenses = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') income += Number(tx.amount);
      else expenses += Number(tx.amount);
    }
    return { income, expenses, count: filtered.length };
  }, [filtered]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [filters, sortBy]);

  const activeFilterCount =
    (filters.search ? 1 : 0) +
    (filters.type ? 1 : 0) +
    (filters.accountId ? 1 : 0) +
    (filters.categoryId ? 1 : 0) +
    (filters.fromDate ? 1 : 0) +
    (filters.toDate ? 1 : 0);

  const applyMonthPreset = (offset: number) => {
    const { start, end } = monthRangeISO(offset);
    setFilters((f) => ({ ...f, fromDate: start, toDate: end }));
  };

  const asCurrency = (code: string): Currency =>
    (['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'SGD', 'AED'] as const).includes(code as Currency)
      ? (code as Currency)
      : 'INR';

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await transactionService.remove(deleting.id);
      setDeleting(null);
      await load();
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'Could not delete the transaction.');
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  if (!user) return null;

  const filterBar = (
    <div className="space-y-4">
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-400" />
        <input
          type="search"
          aria-label="Search transactions"
          placeholder="Search description, notes or category…"
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          className="input-base pl-10"
        />
      </div>

      {showFilters && (
        <div className="rounded-2xl border border-navy-100 bg-surface-light p-4 dark:border-navy-700 dark:bg-navy-800/60">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="filter-type" className="mb-1.5 block text-xs font-medium text-navy-600 dark:text-navy-300">Type</label>
              <select
                id="filter-type"
                value={filters.type}
                onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value as Filters['type'] }))}
                className="input-base"
              >
                <option value="">All types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>
            <div>
              <label htmlFor="filter-account" className="mb-1.5 block text-xs font-medium text-navy-600 dark:text-navy-300">Account</label>
              <select
                id="filter-account"
                value={filters.accountId}
                onChange={(e) => setFilters((f) => ({ ...f, accountId: e.target.value }))}
                className="input-base"
              >
                <option value="">All accounts</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filter-category" className="mb-1.5 block text-xs font-medium text-navy-600 dark:text-navy-300">Category</label>
              <select
                id="filter-category"
                value={filters.categoryId}
                onChange={(e) => setFilters((f) => ({ ...f, categoryId: e.target.value }))}
                className="input-base"
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="filter-from" className="mb-1.5 block text-xs font-medium text-navy-600 dark:text-navy-300">From</label>
              <input
                id="filter-from"
                type="date"
                value={filters.fromDate}
                max={filters.toDate || undefined}
                onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))}
                className="input-base"
              />
            </div>
            <div>
              <label htmlFor="filter-to" className="mb-1.5 block text-xs font-medium text-navy-600 dark:text-navy-300">To</label>
              <input
                id="filter-to"
                type="date"
                value={filters.toDate}
                min={filters.fromDate || undefined}
                onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))}
                className="input-base"
              />
            </div>
            <div>
              <label htmlFor="filter-sort" className="mb-1.5 block text-xs font-medium text-navy-600 dark:text-navy-300">Sort by</label>
              <select
                id="filter-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="input-base"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              onClick={() => applyMonthPreset(0)}
              className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-navy-600 ring-1 ring-navy-100 transition-colors hover:bg-navy-50 dark:bg-navy-800 dark:text-navy-200 dark:ring-navy-700"
            >
              Current month
            </button>
            <button
              onClick={() => applyMonthPreset(-1)}
              className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-navy-600 ring-1 ring-navy-100 transition-colors hover:bg-navy-50 dark:bg-navy-800 dark:text-navy-200 dark:ring-navy-700"
            >
              Previous month
            </button>
            {activeFilterCount > 0 && (
              <button
                onClick={() => {
                  setFilters(EMPTY_FILTERS);
                  setSortBy('newest');
                }}
                className="flex items-center gap-1 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 dark:bg-red-950/40 dark:text-red-400"
              >
                <X size={12} />
                Clear all filters
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-navy-400">
          {loading ? 'Loading…' : `${totals.count} ${totals.count === 1 ? 'transaction' : 'transactions'} · income ${formatCurrency(totals.income, user.currency)} · expenses ${formatCurrency(totals.expenses, user.currency)}`}
        </p>
        <button
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-navy-500 ring-1 ring-navy-100 transition-colors hover:bg-navy-50 dark:text-navy-300 dark:ring-navy-700 dark:hover:bg-navy-800"
        >
          <SlidersHorizontal size={13} />
          {showFilters ? 'Hide filters' : 'Filters'}
          {activeFilterCount > 0 && (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary-600 text-[10px] text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-navy-800 dark:text-white sm:text-3xl">
              Transactions
            </h1>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-300">
              Search, filter and manage every income and expense.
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
            Add Transaction
          </Button>
        </div>

        {pageError && (
          <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            {pageError}
          </div>
        )}

        <div className="card mt-6 p-5">
          {filterBar}

          {loading ? (
            <div className="mt-5 space-y-3" aria-label="Loading transactions">
              {[0, 1, 2, 3].map((i) => (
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
          ) : filtered.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy-200 py-12 text-center dark:border-navy-700">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400">
                <ArrowLeftRight size={22} />
              </span>
              <p className="mt-4 text-sm font-semibold text-navy-800 dark:text-white">
                {activeFilterCount > 0 ? 'No matching transactions' : 'No transactions yet'}
              </p>
              <p className="mt-1 max-w-xs text-xs text-navy-400">
                {activeFilterCount > 0
                  ? 'Try changing your search or clearing the filters to see more results.'
                  : 'Record your first income or expense and it will appear here.'}
              </p>
              {activeFilterCount > 0 ? (
                <div className="mt-5">
                  <Button size="sm" variant="ghost" onClick={() => setFilters(EMPTY_FILTERS)}>
                    <X size={15} />
                    Clear all filters
                  </Button>
                </div>
              ) : (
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
              )}
            </div>
          ) : (
            <>
              <ul className="mt-4 divide-y divide-navy-100 dark:divide-navy-800">
                {pageRows.map((tx) => {
                  const positive = tx.type === 'income';
                  return (
                    <li key={tx.id} className="relative flex items-center justify-between gap-3 py-3.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            positive
                              ? 'bg-accent-600/10 text-accent-600'
                              : 'bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-sky-400'
                          }`}
                        >
                          {positive ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-navy-800 dark:text-navy-100">
                            {tx.description || categoryNameById.get(tx.category_id ?? '') || (positive ? 'Income' : 'Expense')}
                          </p>
                          <p className="truncate text-xs text-navy-400">
                            <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${positive ? 'bg-accent-600/10 text-accent-700 dark:text-accent-500' : 'bg-primary-50 text-primary-700 dark:bg-primary-900/40 dark:text-sky-400'}`}>
                              {positive ? 'Income' : 'Expense'}
                            </span>
                            {' · '}
                            {tx.category_id ? categoryNameById.get(tx.category_id) ?? 'Uncategorised' : 'Uncategorised'}
                            {' · '}
                            {accountNameById.get(tx.account_id) ?? 'Account'}
                            {' · '}
                            {formatDate(tx.transaction_date)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className={`text-sm font-semibold ${positive ? 'text-accent-600 dark:text-accent-500' : 'text-navy-700 dark:text-navy-200'}`}>
                          {positive ? '+' : '-'}
                          {formatCurrency(Number(tx.amount), asCurrency(accounts.find((a) => a.id === tx.account_id)?.currency ?? 'INR'))}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuFor((prev) => (prev === tx.id ? null : tx.id));
                          }}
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

              {pageCount > 1 && (
                <div className="mt-5 flex items-center justify-between border-t border-navy-100 pt-4 dark:border-navy-800">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    className="rounded-lg p-2 text-navy-500 transition-colors hover:bg-navy-100 disabled:opacity-40 dark:hover:bg-navy-800"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <p className="text-xs font-medium text-navy-500 dark:text-navy-300">
                    Page {safePage} of {pageCount}
                  </p>
                  <button
                    onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                    disabled={safePage >= pageCount}
                    aria-label="Next page"
                    className="rounded-lg p-2 text-navy-500 transition-colors hover:bg-navy-100 disabled:opacity-40 dark:hover:bg-navy-800"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSaved={load}
        userId={user.id}
        categories={categories.map((c) => ({ id: c.id, name: c.name, type: c.type }))}
        accounts={accounts.map((a) => ({ id: a.id, name: a.name }))}
        editing={editing}
      />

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
