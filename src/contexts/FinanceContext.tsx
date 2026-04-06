import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { Transaction, Bank, Currency, CURRENCIES } from '../types';
import { transactionApi, bankApi } from '../api';
import { useAuth } from './AuthContext';

interface FinanceContextType {
  transactions: Transaction[];
  banks: Bank[];
  currency: Currency;
  addTransaction: (data: Partial<Transaction>) => Promise<void>;
  connectBank: (bankId: string) => Promise<void>;
  disconnectBank: (bankId: string) => Promise<void>;
  setCurrency: (code: string) => void;
  totals: {
    netWorth: number;
    monthlyIncome: number;
    monthlySpend: number;
  };
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, updateUser, setUser } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);

  const currency = useMemo(() =>
    CURRENCIES.find(c => c.code === (user?.currency || 'INR')) || CURRENCIES[0],
    [user?.currency]
  );

  const fetchInitialData = async () => {
    try {
      const [txRes, bankRes] = await Promise.all([
        transactionApi.listTransactions(),
        bankApi.listBanks()
      ]);
      setTransactions(txRes.data);
      setBanks(bankRes.data);
    } catch (err) {
      console.error('Initial fetch failed', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchInitialData();
    } else {
      setTransactions([]);
    }
  }, [!!user]);

  const addTransaction = async (data: Partial<Transaction>) => {
    const res = await transactionApi.addTransaction(data);
    if (res.data.success) {
      setTransactions(prev => [res.data.transaction, ...prev]);
      // Sync the user state which includes updated bankBalances
      if (res.data.user) setUser(res.data.user);
      // If a new bank was discovered, refresh the bank list
      const bankRes = await bankApi.listBanks();
      setBanks(bankRes.data);
    }
  };

  const connectBank = async (bankId: string) => {
    const res = await bankApi.connectBank(bankId);
    if (res.data.success) {
      setUser(res.data.user);
      const updatedTx = await transactionApi.listTransactions();
      setTransactions(updatedTx.data);
    }
  };

  const disconnectBank = async (bankId: string) => {
    const res = await bankApi.disconnectBank(bankId);
    if (res.data.success) {
      // Disconnect returns the new connectedBanks list
      setUser(prev => prev ? { ...prev, connectedBanks: res.data.connectedBanks, bankBalances: {} } : null); // Backend wipes balance on disconnect
      const updatedTx = await transactionApi.listTransactions();
      setTransactions(updatedTx.data);
    }
  };

  const setCurrency = (code: string) => {
    updateUser({ currency: code });
  };

  const totals = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const monthlyIncome = transactions
      .filter(t => t.type === 'income' && new Date(t.date).getMonth() === currentMonth && new Date(t.date).getFullYear() === currentYear)
      .reduce((sum, t) => sum + t.amount, 0);

    const monthlySpend = transactions
      .filter(t => t.type === 'expense' && new Date(t.date).getMonth() === currentMonth && new Date(t.date).getFullYear() === currentYear)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);

    // REAL-WORLD Net Worth: Sum of all bank account balances
    const bankBalances = user?.bankBalances || {};
    const netWorth = Object.values(bankBalances).reduce((sum: number, val: any) => sum + val, 0);

    return {
      netWorth,
      monthlyIncome: (user?.isSalaried && user?.salariedIncome) ? user.salariedIncome : monthlyIncome,
      monthlySpend
    };
  }, [transactions, user]);

  return (
    <FinanceContext.Provider value={{ transactions, banks, currency, addTransaction, connectBank, disconnectBank, setCurrency, totals }}>
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) throw new Error('useFinance must be used within FinanceProvider');
  return context;
};

