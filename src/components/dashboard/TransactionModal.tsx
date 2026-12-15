import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { TextField } from '@/components/common/TextField';
import { Button } from '@/components/common/Button';
import { transactionService } from '@/services/database/transactionService';
import { isoDateLocal } from '@/utils/format';
import type { Transaction, TransactionType } from '@/types/database';

export interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  userId: string;
  categories: { id: string; name: string; type: TransactionType }[];
  accounts: { id: string; name: string }[];
  editing?: Transaction | null;
  defaultType?: TransactionType;
}

const todayISO = () => isoDateLocal();

const typeTabClass = (active: boolean) =>
  `flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-200 ${
    active
      ? 'bg-white text-navy-800 shadow-sm dark:bg-navy-800 dark:text-white'
      : 'text-navy-400 hover:text-navy-600 dark:hover:text-navy-200'
  }`;

export const TransactionModal = ({
  open,
  onClose,
  onSaved,
  userId,
  categories,
  accounts,
  editing,
  defaultType = 'expense',
}: TransactionModalProps) => {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(todayISO());
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setCategoryId(editing.category_id ?? '');
      setAccountId(editing.account_id);
      setDescription(editing.description ?? '');
      setDate(editing.transaction_date);
      setNotes(editing.notes ?? '');
    } else {
      setType(defaultType);
      setAmount('');
      setCategoryId('');
      setAccountId(accounts[0]?.id ?? '');
      setDescription('');
      setDate(todayISO());
      setNotes('');
    }
    setErrors({});
    setFormError('');
  }, [open, editing, accounts, defaultType]);

  const visibleCategories = categories.filter((c) => c.type === type);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!amount || Number(amount) <= 0) next.amount = 'Enter an amount greater than zero.';
    if (!accountId) next.accountId = 'Choose an account.';
    if (!categoryId) next.categoryId = 'Choose a category.';
    if (!date) next.date = 'Pick a date.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        userId,
        accountId,
        categoryId,
        type,
        amount: Number(amount),
        description: description.trim() || undefined,
        transactionDate: date,
        notes: notes.trim() || null,
      };
      if (editing) {
        await transactionService.update(editing.id, {
          amount: payload.amount,
          type,
          category_id: categoryId,
          description: description.trim() || null,
          transaction_date: date,
          notes: notes.trim() || null,
        });
      } else {
        await transactionService.create(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save the transaction. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-navy-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={editing ? 'Edit transaction' : 'Add transaction'}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-lifted dark:bg-navy-900 sm:rounded-3xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-navy-800 dark:text-white">
                {editing ? 'Edit transaction' : 'Add transaction'}
              </h2>
              <button
                onClick={onClose}
                aria-label="Close"
                className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 hover:text-navy-600 dark:hover:bg-navy-800"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-4 flex gap-1 rounded-xl bg-navy-100/70 p-1 dark:bg-navy-800/70">
              <button type="button" className={typeTabClass(type === 'expense')} onClick={() => { setType('expense'); setCategoryId(''); }} aria-pressed={type === 'expense'}>
                Expense
              </button>
              <button type="button" className={typeTabClass(type === 'income')} onClick={() => { setType('income'); setCategoryId(''); }} aria-pressed={type === 'income'}>
                Income
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              {formError && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                  {formError}
                </div>
              )}
              <TextField
                label="Amount"
                type="number"
                min={0.01}
                step={0.01}
                placeholder="e.g. 250"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                error={errors.amount}
              />
              <div>
                <label htmlFor="tx-account" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                  Account
                </label>
                <select
                  id="tx-account"
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className={`input-base ${errors.accountId ? 'border-red-400' : ''}`}
                >
                  <option value="">Select account…</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                {errors.accountId && <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.accountId}</p>}
              </div>
              <div>
                <label htmlFor="tx-category" className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-100">
                  Category
                </label>
                <select
                  id="tx-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className={`input-base ${errors.categoryId ? 'border-red-400' : ''}`}
                >
                  <option value="">Select category…</option>
                  {visibleCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {errors.categoryId && <p className="pt-1.5 text-xs font-medium text-red-600 dark:text-red-400">{errors.categoryId}</p>}
              </div>
              <TextField
                label="Description"
                placeholder="e.g. Groceries at Fresh Mart"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <TextField
                label="Date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                error={errors.date}
              />
              <TextField
                label="Notes (optional)"
                placeholder="Anything worth remembering"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="ghost" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  {editing ? 'Save changes' : 'Add transaction'}
                </Button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
