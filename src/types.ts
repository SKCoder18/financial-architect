export type Screen = 'login' | 'register' | 'dashboard' | 'add-expense' | 'insights' | 'profile' | 'connect-bank' | 'import-data';

export interface User {
  id: string;
  email: string;
  name: string;
  picture?: string;
  currency: string;
  isSalaried: boolean;
  salariedIncome: number;
  connectedBanks: string[];
  bankBalances: Record<string, number>;
}

export interface Bank {
  id: string;
  name: string;
  icon: string;
}

export interface Transaction {
  id: string;
  userId: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  type: 'income' | 'expense';
  status: 'approved' | 'pending' | 'settled';
  bankName?: string;
  bankId?: string;
}

export interface Currency {
  code: string;
  symbol: string;
  name: string;
}

export const CURRENCIES: Currency[] = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
];
