import { supabase } from '@/lib/supabase';
import { isoDateLocal } from '@/utils/format';
import type { SavingsGoal } from '@/types/database';

export interface GoalContribution {
  id: string;
  goal_id: string;
  user_id: string;
  amount: number;
  contribution_date: string;
  note: string | null;
  created_at: string;
}

export const savingsGoalService = {
  async list(userId: string): Promise<SavingsGoal[]> {
    const { data, error } = await supabase
      .from('savings_goals')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async create(input: {
    userId: string;
    name: string;
    targetAmount: number;
    targetDate?: string | null;
  }): Promise<SavingsGoal> {
    if (!(input.targetAmount > 0)) throw new Error('Target amount must be greater than zero.');
    const { data, error } = await supabase
      .from('savings_goals')
      .insert({
        user_id: input.userId,
        name: input.name,
        target_amount: input.targetAmount,
        target_date: input.targetDate ?? null,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async update(goalId: string, changes: Partial<Pick<SavingsGoal, 'name' | 'target_amount' | 'current_amount' | 'target_date'>>): Promise<SavingsGoal> {
    if (changes.target_amount !== undefined && !(changes.target_amount > 0))
      throw new Error('Target amount must be greater than zero.');
    if (changes.current_amount !== undefined && changes.current_amount < 0)
      throw new Error('Current amount cannot be negative.');
    const { data, error } = await supabase
      .from('savings_goals')
      .update(changes)
      .eq('id', goalId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async remove(goalId: string): Promise<void> {
    const { error } = await supabase.from('savings_goals').delete().eq('id', goalId);
    if (error) throw new Error(error.message);
  },

  async listContributions(goalId: string): Promise<GoalContribution[]> {
    const { data, error } = await supabase
      .from('goal_contributions')
      .select('*')
      .eq('goal_id', goalId)
      .order('contribution_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async listAllContributions(userId: string): Promise<GoalContribution[]> {
    const { data, error } = await supabase
      .from('goal_contributions')
      .select('*')
      .eq('user_id', userId)
      .order('contribution_date', { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  /**
   * Adds a contribution row. The parent goal's current_amount is recalculated
   * atomically by a database trigger, and the database rejects contributions
   * that would exceed the goal's target or reference another user's goal.
   */
  async addContribution(input: {
    userId: string;
    goalId: string;
    amount: number;
    contributionDate?: string;
    note?: string | null;
  }): Promise<GoalContribution> {
    if (!(input.amount > 0)) throw new Error('Contribution amount must be greater than zero.');
    const { data, error } = await supabase
      .from('goal_contributions')
      .insert({
        user_id: input.userId,
        goal_id: input.goalId,
        amount: input.amount,
        contribution_date: input.contributionDate ?? isoDateLocal(),
        note: input.note ?? null,
      })
      .select()
      .single();
    if (error) {
      if (/exceed the goal target/i.test(error.message))
        throw new Error('This contribution would exceed the goal target amount.');
      throw new Error(error.message);
    }
    return data;
  },

  async removeContribution(contributionId: string): Promise<void> {
    const { error } = await supabase.from('goal_contributions').delete().eq('id', contributionId);
    if (error) throw new Error(error.message);
  },
};
