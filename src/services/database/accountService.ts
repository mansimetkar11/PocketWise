import { supabase } from '@/lib/supabase';
import type { Account, AccountType } from '@/types/database';

export const accountService = {
  async list(userId: string): Promise<Account[]> {
    const { data, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async create(input: {
    userId: string;
    name: string;
    accountType: AccountType;
    openingBalance?: number;
    currency?: string;
  }): Promise<Account> {
    const { data, error } = await supabase
      .from('accounts')
      .insert({
        user_id: input.userId,
        name: input.name,
        account_type: input.accountType,
        opening_balance: input.openingBalance ?? 0,
        currency: input.currency ?? 'INR',
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async update(accountId: string, changes: Partial<Pick<Account, 'name' | 'account_type' | 'opening_balance' | 'currency' | 'is_default'>>): Promise<Account> {
    const { data, error } = await supabase
      .from('accounts')
      .update(changes)
      .eq('id', accountId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async remove(accountId: string): Promise<void> {
    const { error } = await supabase.from('accounts').delete().eq('id', accountId);
    if (error) throw new Error(error.message);
  },
};
