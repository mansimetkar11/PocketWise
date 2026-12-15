import { supabase } from '@/lib/supabase';
import type { Budget } from '@/types/database';

export const budgetService = {
  async list(userId: string, month?: string): Promise<Budget[]> {
    let query = supabase
      .from('budgets')
      .select('*')
      .eq('user_id', userId)
      .order('month', { ascending: false });
    if (month) query = query.eq('month', month);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async create(input: { userId: string; categoryId: string; amount: number; month: string }): Promise<Budget> {
    if (!(input.amount > 0)) throw new Error('Budget amount must be greater than zero.');
    const { data, error } = await supabase
      .from('budgets')
      .insert({
        user_id: input.userId,
        category_id: input.categoryId,
        amount: input.amount,
        month: input.month,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async update(budgetId: string, changes: Partial<Pick<Budget, 'amount' | 'month'>>): Promise<Budget> {
    if (changes.amount !== undefined && !(changes.amount > 0)) throw new Error('Budget amount must be greater than zero.');
    const { data, error } = await supabase
      .from('budgets')
      .update(changes)
      .eq('id', budgetId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async remove(budgetId: string): Promise<void> {
    const { error } = await supabase.from('budgets').delete().eq('id', budgetId);
    if (error) throw new Error(error.message);
  },
};
