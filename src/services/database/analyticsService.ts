import { supabase } from '@/lib/supabase';
import type { Transaction } from '@/types/database';

export interface PeriodRange {
  start: string;
  end: string;
}

export interface MonthlyPoint {
  key: string;
  label: string;
  year: number;
  month: number;
  income: number;
  expenses: number;
}

export interface CategorySlice {
  categoryId: string | null;
  categoryName: string;
  amount: number;
  percentage: number;
}

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const analyticsService = {
  /** All transactions for the user in a date range, ordered oldest first. */
  async listForRange(userId: string, range: PeriodRange): Promise<Transaction[]> {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .gte('transaction_date', range.start)
      .lte('transaction_date', range.end)
      .order('transaction_date', { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  },

  /** Whole-month buckets covering [range.start, range.end], oldest first. */
  monthlySeries(transactions: Transaction[], range: PeriodRange): MonthlyPoint[] {
    const start = new Date(`${range.start}T00:00:00`);
    const end = new Date(`${range.end}T00:00:00`);
    const points: MonthlyPoint[] = [];
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    while (cursor <= end) {
      points.push({
        key: `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`,
        label: MONTH_LABELS[cursor.getMonth()],
        year: cursor.getFullYear(),
        month: cursor.getMonth(),
        income: 0,
        expenses: 0,
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    const byKey = new Map(points.map((p) => [p.key, p]));
    for (const tx of transactions) {
      const point = byKey.get(tx.transaction_date.slice(0, 7));
      if (!point) continue;
      if (tx.type === 'income') point.income += Number(tx.amount);
      else point.expenses += Number(tx.amount);
    }
    return points;
  },

  categoryBreakdown(transactions: Transaction[], categoryNames: Map<string, string>): CategorySlice[] {
    const map = new Map<string, number>();
    let total = 0;
    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      const amount = Number(tx.amount);
      const key = tx.category_id ?? '__uncategorised';
      map.set(key, (map.get(key) ?? 0) + amount);
      total += amount;
    }
    if (total === 0) return [];
    return [...map.entries()]
      .map(([key, amount]) => ({
        categoryId: key === '__uncategorised' ? null : key,
        categoryName: key === '__uncategorised' ? 'Uncategorised' : categoryNames.get(key) ?? 'Category',
        amount,
        percentage: (amount / total) * 100,
      }))
      .sort((a, b) => b.amount - a.amount);
  },

  summary(transactions: Transaction[]) {
    let income = 0;
    let expenses = 0;
    for (const tx of transactions) {
      if (tx.type === 'income') income += Number(tx.amount);
      else expenses += Number(tx.amount);
    }
    return {
      income,
      expenses,
      net: income - expenses,
      savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0,
      count: transactions.length,
    };
  },
};
