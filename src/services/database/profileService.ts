import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/database';

export const profileService = {
  async get(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  },

  async update(userId: string, changes: Partial<Pick<Profile, 'full_name' | 'currency' | 'monthly_income'>>): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .update(changes)
      .eq('id', userId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },
};
