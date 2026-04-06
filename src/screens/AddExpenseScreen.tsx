import { X, Wallet, Utensils, ShoppingBag, History, Sparkles, Receipt, Calendar, CreditCard, ArrowRight, ShieldCheck, LayoutGrid, Heart, Plane } from 'lucide-react';
import { useState } from 'react';
import { useFinance } from '../contexts/FinanceContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';

const CATEGORIES = [
  { icon: Utensils, label: 'Food' },
  { icon: ShoppingBag, label: 'Shopping' },
  { icon: Plane, label: 'Travel' },
  { icon: Sparkles, label: 'Entertainment' },
  { icon: Wallet, label: 'Bills' },
  { icon: Heart, label: 'Health' },
  { icon: CreditCard, label: 'Debt' },
  { icon: LayoutGrid, label: 'Other' },
];

export const AddExpenseScreen = ({ onBack }: { onBack: () => void }) => {
  const { addTransaction, currency } = useFinance();
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Food');
  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) return;
    setIsSubmitting(true);
    try {
      await addTransaction({
        title: title.trim() || `${category} ${type === 'income' ? 'Entry' : 'Expense'}`,
        category,
        amount: Math.abs(Number(amount)),
        type,
        status: 'approved'
      });
      onBack();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface pb-32 font-inter">
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl flex justify-between items-center px-6 h-16 shadow-sm">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-surface-low rounded-full transition-all active:scale-95">
          <X size={20} />
        </button>
        <h1 className="text-lg font-bold tracking-tighter text-primary uppercase leading-tight">Financial Record</h1>
        <div className="w-10" />
      </header>

      <main className="pt-24 px-6 max-w-2xl mx-auto space-y-8">
        {/* Amount Input */}
        <section className="py-8 text-center bg-primary/5 rounded-[2.5rem] mt-4 border border-primary/10">
          <label className="text-[10px] font-black tracking-[0.3em] text-primary/60 uppercase mb-4 block">Transaction Amount</label>
          <div className="relative flex items-baseline justify-center">
            <span className="text-4xl font-black text-primary mr-2 leading-none">{currency.symbol}</span>
            <input
              autoFocus
              className="bg-transparent border-none text-7xl font-black text-on-surface focus:ring-0 w-56 text-center placeholder:text-outline/20 tracking-tighter"
              placeholder="0.00"
              type="number"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="flex justify-center gap-2 mt-6">
            <button
              onClick={() => setType('expense')}
              className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${type === 'expense' ? 'bg-error text-white shadow-lg shadow-error/20' : 'bg-surface-low text-outline'}`}
            >
              Expense
            </button>
            <button
              onClick={() => setType('income')}
              className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${type === 'income' ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-surface-low text-outline'}`}
            >
              Income
            </button>
          </div>
        </section>

        <div className="space-y-8">
          {/* Title */}
          <div className="space-y-2">
            <label className="text-[10px] font-black tracking-[0.3em] text-outline uppercase px-2">Description (optional)</label>
            <input
              className="w-full px-4 py-3 bg-white border-2 border-outline-variant/30 rounded-2xl font-medium text-sm focus:border-primary focus:ring-0 transition-colors"
              placeholder="e.g. Zomato order, Salary credit..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Category */}
          <section>
            <h3 className="text-[10px] font-black tracking-[0.3em] text-outline uppercase px-2 mb-4">Architecture Segment</h3>
            <div className="grid grid-cols-4 gap-3">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <button
                    key={cat.label}
                    onClick={() => setCategory(cat.label)}
                    className={`flex flex-col items-center gap-2 p-4 rounded-3xl transition-all active:scale-95 ${category === cat.label ? 'bg-primary text-white shadow-xl shadow-primary/25 scale-105' : 'bg-white border border-outline-variant/20 text-on-surface-variant hover:border-primary/40'}`}
                  >
                    <Icon size={20} />
                    <span className="text-[10px] font-black uppercase tracking-tighter">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Meta info */}
          <div className="grid grid-cols-2 gap-4">
            <Card variant="lowest" padding="sm" className="space-y-1 border border-outline-variant/10">
              <label className="text-[10px] font-black tracking-widest text-outline uppercase block opacity-60">Entry Node</label>
              <div className="flex items-center gap-2">
                <Calendar size={18} className="text-primary" />
                <span className="font-bold text-on-surface text-sm">Today</span>
              </div>
            </Card>
            <Card variant="lowest" padding="sm" className="space-y-1 border border-outline-variant/10">
              <label className="text-[10px] font-black tracking-widest text-outline uppercase block opacity-60">Vault Mode</label>
              <div className="flex items-center gap-2">
                <CreditCard size={18} className="text-primary" />
                <span className="font-bold text-on-surface text-sm">Manual Record</span>
              </div>
            </Card>
          </div>

          <div className="pt-4">
            <Button
              fullWidth
              size="lg"
              className="h-16 rounded-[2rem] bg-primary shadow-2xl shadow-primary/30 group"
              onClick={handleSubmit}
              disabled={isSubmitting || !amount || Number(amount) <= 0}
            >
              {isSubmitting ? 'Syncing...' : 'Verify & Sync Transaction'}
              {!isSubmitting && <ArrowRight size={20} className="ml-2 group-hover:translate-x-1 transition-transform" />}
            </Button>
            <p className="text-center mt-6 text-[10px] text-on-surface-variant font-black tracking-widest uppercase opacity-60 flex items-center justify-center gap-2">
              <ShieldCheck size={14} /> Bank-Grade Verification Active
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
