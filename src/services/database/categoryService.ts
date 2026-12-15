import { supabase } from '@/lib/supabase';
import type { Category, TransactionType } from '@/types/database';

export const categoryService = {
  async list(userId: string, type?: TransactionType): Promise<Category[]> {
    let query = supabase
      .from('categories')
      .select('*')
      .eq('user_id', userId)
      .order('name', { ascending: true });
    if (type) query = query.eq('type', type);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  async create(input: {
    userId: string;
    name: string;
    type: TransactionType;
    icon?: string;
    color?: string;
  }): Promise<Category> {
    const { data, error } = await supabase
      .from('categories')
      .insert({
        user_id: input.userId,
        name: input.name,
        type: input.type,
        icon: input.icon,
        color: input.color,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async update(categoryId: string, changes: Partial<Pick<Category, 'name' | 'icon' | 'color'>>): Promise<Category> {
    const { data, error } = await supabase
      .from('categories')
      .update(changes)
      .eq('id', categoryId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async remove(categoryId: string): Promise<void> {
    const { error } = await supabase.from('categories').delete().eq('id', categoryId);
    if (error) throw new Error(error.message);
  },
};
