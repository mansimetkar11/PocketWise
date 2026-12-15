import { supabase } from '@/lib/supabase';
import { isoDateLocal } from '@/utils/format';
import type { Transaction, TransactionType } from '@/types/database';

export interface TransactionFilters {
  type?: TransactionType;
  fromDate?: string;
  toDate?: string;
  limit?: number;
}

export const transactionService = {
  async list(userId: string, filters: TransactionFilters = {}): Promise<Transaction[]> {
    let query = supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (filters.type) query = query.eq('type', filters.type);
    if (filters.fromDate) query = query.gte('transaction_date', filters.fromDate);
    if (filters.toDate) query = query.lte('transaction_date', filters.toDate);
    if (filters.limit) query = query.limit(filters.limit);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async create(input: {
    userId: string;
    accountId: string;
    categoryId?: string | null;
    type: TransactionType;
    amount: number;
    description?: string;
    transactionDate?: string;
    notes?: string | null;
  }): Promise<Transaction> {
    if (!(input.amount > 0)) throw new Error('Amount must be greater than zero.');
    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: input.userId,
        account_id: input.accountId,
        category_id: input.categoryId ?? null,
        type: input.type,
        amount: input.amount,
        description: input.description,
        transaction_date: input.transactionDate ?? isoDateLocal(),
        notes: input.notes ?? null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async update(transactionId: string, changes: Partial<Pick<Transaction, 'amount' | 'description' | 'category_id' | 'transaction_date' | 'notes' | 'type'>>): Promise<Transaction> {
    if (changes.amount !== undefined && !(changes.amount > 0)) throw new Error('Amount must be greater than zero.');
    const { data, error } = await supabase
      .from('transactions')
      .update(changes)
      .eq('id', transactionId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async remove(transactionId: string): Promise<void> {
    const { error } = await supabase.from('transactions').delete().eq('id', transactionId);
    if (error) throw new Error(error.message);
  },
};
