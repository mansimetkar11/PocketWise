export type Currency = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AUD' | 'CAD' | 'SGD' | 'AED';

export interface CurrencyOption {
  code: Currency;
  symbol: string;
  label: string;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee' },
  { code: 'USD', symbol: '$', label: 'US Dollar' },
  { code: 'EUR', symbol: '€', label: 'Euro' },
  { code: 'GBP', symbol: '£', label: 'British Pound' },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar' },
  { code: 'CAD', symbol: 'C$', label: 'Canadian Dollar' },
  { code: 'SGD', symbol: 'S$', label: 'Singapore Dollar' },
  { code: 'AED', symbol: 'د.إ', label: 'UAE Dirham' },
];

export const currencySymbol = (code: Currency): string =>
  CURRENCIES.find((c) => c.code === code)?.symbol ?? '₹';

export const DEFAULT_CATEGORIES = [
  'Groceries',
  'Dining Out',
  'Transport',
  'Shopping',
  'Bills & Utilities',
  'Entertainment',
  'Health',
  'Education',
  'Travel',
  'Other',
] as const;

export type ExpenseCategory = (typeof DEFAULT_CATEGORIES)[number];

export interface SavingsGoalDraft {
  name: string;
  targetAmount: string;
  targetDate?: string;
}

export interface OnboardingData {
  currency: Currency;
  monthlyIncome?: number;
  monthlyBudget?: number;
  categories: string[];
  goal?: SavingsGoalDraft;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  currency: Currency;
  onboarded: boolean;
}
