import { PlusCircle, Bell, TrendingUp, Wallet, Utensils, ShoppingBag, History, ChevronRight, Building2, ArrowUpRight, ArrowDownRight, Zap, Sparkles, Clipboard, MessageSquare, CheckCircle2, RefreshCw, X, Smartphone } from 'lucide-react';
import React, { useEffect, useRef } from 'react';
import { motion, useMotionValue, useTransform, animate, AnimatePresence } from 'motion/react';
import { useFinance } from '../contexts/FinanceContext';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Screen } from '../types';
import { parseSMS } from '../utils/smsParser';

function AnimatedNumber({ value, prefix = '', decimals = 0 }: { value: number; prefix?: string; decimals?: number }) {
  const motionVal = useMotionValue(0);
  const displayVal = useTransform(motionVal, v => `${prefix}${Math.abs(v).toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const controls = animate(motionVal, value, { duration: 1.2, ease: 'easeOut' });
    return controls.stop;
  }, [value]);

  return <motion.span ref={ref}>{displayVal}</motion.span>;
}

const CATEGORY_ICONS: Record<string, any> = {
  Food: Utensils,
  Shopping: ShoppingBag,
  Travel: History,
  Entertainment: Zap,
  Bills: Wallet,
  Health: Building2,
  Debt: ChevronRight,
  Other: History,
  Transfer: TrendingUp,
};

const BANK_ICONS: Record<string, string> = {
  'HDFC Bank': '🏦',
  'ICICI Bank': '🏛️',
  'State Bank of India': '🇮🇳',
  'Axis Bank': '💳',
};

export const DashboardScreen = ({ onNavigate }: { onNavigate: (s: Screen) => void }) => {
  const { totals, transactions, currency, banks, addTransaction } = useFinance();
  const { user } = useAuth();
  const [isPasteModalOpen, setIsPasteModalOpen] = React.useState(false);
  const [manualText, setManualText] = React.useState('');
  const [syncing, setSyncing] = React.useState(false);
  const [syncStatus, setSyncStatus] = React.useState<{ msg: string; type: 'success' | 'error' | null }>({ msg: '', type: null });

  const handleMagicSync = async () => {
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      setIsPasteModalOpen(true);
      return;
    }

    setSyncing(true);
    setSyncStatus({ msg: 'Reading clipboard...', type: null });
    try {
      const text = await navigator.clipboard.readText();
      processSyncText(text);
    } catch (err) {
      setIsPasteModalOpen(true); 
    } finally {
      setSyncing(false);
    }
  };

  const processSyncText = async (text: string) => {
    const parsed = parseSMS(text);
    if (parsed.length === 0) {
      setSyncStatus({ msg: 'No bank SMS found in text', type: 'error' });
    } else {
      let count = 0;
      for (const tx of parsed) {
        await addTransaction(tx);
        count++;
      }
      setSyncStatus({ msg: `Magic! Imported ${count} transactions`, type: 'success' });
    }
    setTimeout(() => setSyncStatus({ msg: '', type: null }), 4000);
  };

  const handleManualSync = () => {
    processSyncText(manualText);
    setIsPasteModalOpen(false);
    setManualText('');
  };

  const simulateIncomingSMS = async () => {
    const fakeSMS = `Rs 1,500.00 debited from A/c **1234 to ZOMATO on ${new Date().toLocaleDateString('en-IN')}. Avl Bal: Rs 42,900.00 -HDFC Bank`;
    setSyncStatus({ msg: 'Incoming Bank SMS Detected...', type: null });
    setTimeout(async () => {
      const parsed = parseSMS(fakeSMS);
      if (parsed[0]) {
        await addTransaction(parsed[0]);
        setSyncStatus({ msg: 'Auto-tracked HDFC Transaction!', type: 'success' });
      }
      setTimeout(() => setSyncStatus({ msg: '', type: null }), 4000);
    }, 1500);
  };


  const connectedBankDetails = banks.filter(b => user?.connectedBanks?.includes(b.id));

  return (
    <div className="min-h-screen bg-surface pb-32 font-inter">
      <header className="fixed top-0 w-full z-50 bg-white/80 dark:bg-slate-950/80 backdrop-blur-xl flex justify-between items-center px-6 h-16 shadow-sm">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ rotate: [0, 5, -5, 0] }}
            transition={{ duration: 3, repeat: Infinity, repeatDelay: 5 }}
          >
            <Wallet className="text-primary" size={24} />
          </motion.div>
          <h1 className="text-lg font-bold tracking-tighter text-primary uppercase">Financial Architect</h1>
        </div>
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-1 bg-surface-low px-3 py-1 rounded-full border border-outline-variant/30 active:scale-95 transition-all">
            <span className="font-bold text-xs text-primary">{currency.code}</span>
            <ChevronRight size={14} className="rotate-90 text-outline" />
          </button>
          <button className="text-outline hover:text-primary transition-colors relative">
            <Bell size={20} />
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-error rounded-full" />
          </button>
        </div>
      </header>

      <main className="pt-24 px-6 max-w-2xl mx-auto space-y-8">
        {/* Net Worth Hero Card */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative"
        >
          <div className="absolute -inset-4 bg-gradient-to-tr from-primary/5 to-tertiary/5 rounded-[2rem] blur-2xl" />
          <div className="relative rounded-3xl overflow-hidden" style={{ background: 'linear-gradient(135deg, #003178 0%, #0D47A1 60%, #1565C0 100%)' }}>
            {/* Glowing orbs */}
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute -left-5 -bottom-5 w-32 h-32 bg-tertiary/20 rounded-full blur-2xl" />

            <div className="relative z-10 p-8 text-white">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">Total Net Worth</p>
                  <h2 className="text-4xl font-black tracking-tighter leading-none">
                    {totals.netWorth < 0 ? '-' : ''}
                    <AnimatedNumber value={Math.abs(totals.netWorth)} prefix={currency.symbol} decimals={2} />
                  </h2>
                  <div className="flex items-center gap-1.5 mt-2">
                    <ArrowUpRight size={14} className="text-green-300" />
                    <span className="text-[10px] font-bold text-green-300 uppercase tracking-widest">Synchronized</span>
                  </div>
                </div>
                <div className="bg-white/15 backdrop-blur-md p-3 rounded-xl">
                  <TrendingUp size={24} />
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-1 bg-white/10 backdrop-blur-md rounded-2xl p-4">
                  <div className="flex items-center gap-1.5 mb-1">
                    <ArrowUpRight size={12} className="text-green-300" />
                    <p className="text-[10px] text-white/70 uppercase tracking-wider">Monthly Income</p>
                  </div>
                  <p className="font-bold text-lg">
                    +<AnimatedNumber value={totals.monthlyIncome} prefix={currency.symbol} decimals={0} />
                  </p>
                </div>
                <div className="flex-1 bg-white/10 backdrop-blur-md rounded-2xl p-4">
                  <div className="flex items-center gap-1.5 mb-1">
                    <ArrowDownRight size={12} className="text-red-300" />
                    <p className="text-[10px] text-white/70 uppercase tracking-wider">Monthly Spend</p>
                  </div>
                  <p className="font-bold text-lg text-red-200">
                    -<AnimatedNumber value={totals.monthlySpend} prefix={currency.symbol} decimals={0} />
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Magic Sync Bar */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="relative group"
        >
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-tertiary/20 rounded-2xl blur opacity-25 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
          <div className="relative flex flex-col gap-3">
            <button
              onClick={handleMagicSync}
              disabled={syncing}
              className="flex items-center justify-between bg-white border-2 border-primary/20 p-4 rounded-2xl shadow-sm hover:shadow-md active:scale-[0.98] transition-all group overflow-hidden"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                  {syncing ? <RefreshCw size={24} className="animate-spin" /> : <Sparkles size={24} className="text-primary group-hover:text-white" />}
                </div>
                <div className="text-left font-inter">
                  <p className="font-bold text-on-surface">Magic SMS Sync</p>
                  <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-widest mt-0.5">Sync from Clipboard</p>
                </div>
              </div>
              <ArrowUpRight size={20} className="text-outline group-hover:text-primary group-hover:translate-x-1 transition-all" />
              
              {/* Progress shimmer */}
              {syncing && <motion.div initial={{ x: '-100%' }} animate={{ x: '100%' }} transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }} className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent skew-x-12" />}
            </button>

            {/* Manual Paste Modal Fallback */}
            <AnimatePresence>
              {isPasteModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
                  <motion.div 
                    initial={{ opacity: 0 }} 
                    animate={{ opacity: 1 }} 
                    exit={{ opacity: 0 }}
                    onClick={() => setIsPasteModalOpen(false)}
                    className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" 
                  />
                  <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    className="relative w-full max-w-lg bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 shadow-2xl overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary via-tertiary to-primary" />
                    
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                          <Clipboard size={20} />
                        </div>
                        <div>
                          <h3 className="font-black text-lg">Manual Sync</h3>
                          <p className="text-[10px] font-bold text-outline uppercase tracking-widest">Paste your bank SMS below</p>
                        </div>
                      </div>
                      <button onClick={() => setIsPasteModalOpen(false)} className="p-2 hover:bg-surface-low rounded-full">
                        <X size={20} />
                      </button>
                    </div>

                    <textarea
                      value={manualText}
                      onChange={(e) => setManualText(e.target.value)}
                      placeholder="Ex: Rs 500 debited from A/c... -HDFC"
                      className="w-full h-40 bg-surface-low border-2 border-outline-variant/30 rounded-3xl p-5 text-sm font-medium focus:border-primary focus:ring-0 resize-none transition-all mb-6"
                      autoFocus
                    />

                    <Button 
                      fullWidth 
                      size="lg" 
                      onClick={handleManualSync}
                      disabled={!manualText.trim()}
                    >
                      Sync These Transactions
                    </Button>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Sync Status Toast */}
            <AnimatePresence>
              {syncStatus.msg && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  className={`fixed bottom-24 left-1/2 -translate-x-1/2 z-[110] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border ${
                    syncStatus.type === 'success' ? 'bg-green-600 text-white border-green-400' :
                    syncStatus.type === 'error' ? 'bg-error text-white border-red-400' :
                    'bg-slate-800 text-white border-slate-700'
                  }`}
                >
                  {syncStatus.type === 'success' ? <CheckCircle2 size={20} /> : <Sparkles size={20} className="animate-pulse" />}
                  <span className="font-bold text-sm">{syncStatus.msg}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>


        {/* Connected Banks or CTA */}
        {connectedBankDetails.length > 0 ? (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="space-y-3"
          >
            <div className="flex justify-between items-center px-2">
              <h3 className="font-bold text-sm text-on-surface-variant uppercase tracking-widest">Bank Accounts</h3>
              <button onClick={simulateIncomingSMS} className="text-[10px] font-black text-tertiary hover:opacity-80 flex items-center gap-2 bg-tertiary/10 px-3 py-1.5 rounded-full border border-tertiary/20">
                <Smartphone size={12} /> SIMULATE SMS
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {connectedBankDetails.map(bank => (
                <div key={bank.id} className="flex-shrink-0 flex items-center gap-3 bg-white border border-outline-variant/20 px-4 py-3 rounded-2xl shadow-sm">
                  <span className="text-2xl">{BANK_ICONS[bank.name] || '🏛️'}</span>
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-bold text-on-surface truncate">{bank.name}</p>
                    <p className="font-black text-sm text-primary">
                      {currency.symbol}{((user?.bankBalances || {})[bank.id] || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.section>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <Card variant="low" className="p-6 border-2 border-dashed border-primary/20 bg-primary/5">
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="p-3 bg-primary/10 rounded-full"><Building2 size={32} className="text-primary" /></div>
                <div>
                  <h3 className="font-bold text-primary">Connect Your Bank</h3>
                  <p className="text-sm text-on-surface-variant mt-1">Securely sync Indian bank accounts via RBI's Account Aggregator.</p>
                </div>
                <Button size="sm" onClick={() => onNavigate('connect-bank')}>Link Account Now</Button>
              </div>
            </Card>
          </motion.div>
        )}

        {/* Recent Activity */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="space-y-4"
        >
          <div className="flex justify-between items-center px-2">
            <h3 className="font-bold text-lg text-primary tracking-tight">Recent Activity</h3>
            <Button variant="tertiary" size="sm">View All</Button>
          </div>
          <div className="space-y-3">
            {transactions.length === 0 ? (
              <div className="p-10 text-center bg-white rounded-3xl border border-outline-variant/10">
                <p className="text-outline text-sm font-medium">No transactions yet.</p>
                <p className="text-[11px] text-on-surface-variant mt-1">Add an expense or connect a bank to get started.</p>
                <button onClick={() => onNavigate('add-expense')} className="mt-4 text-xs font-bold text-primary hover:underline flex items-center gap-1 mx-auto">
                  Record your first transaction <ArrowUpRight size={12} />
                </button>
              </div>
            ) : (
              transactions.slice(0, 6).map((tx, i) => {
                const Icon = CATEGORY_ICONS[tx.category] || History;
                return (
                  <motion.div
                    key={tx.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 * i }}
                    className="bg-white p-4 rounded-2xl flex items-center gap-4 transition-all hover:shadow-md active:scale-[0.99] cursor-pointer border border-outline-variant/10"
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${tx.type === 'income' ? 'bg-primary/10 text-primary' : 'bg-error/10 text-error'}`}>
                      <Icon size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-sm text-on-surface truncate">{tx.title}</p>
                      <p className="text-[10px] text-on-surface-variant uppercase font-bold">
                        {tx.bankName || 'Manual'} • {new Date(tx.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={`font-bold text-sm ${tx.type === 'income' ? 'text-primary' : 'text-error'}`}>
                        {tx.type === 'income' ? '+' : '-'}{currency.symbol}{Math.abs(tx.amount).toLocaleString()}
                      </p>
                      <span className={`text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${tx.status === 'approved' ? 'bg-green-50 text-green-600' : 'bg-yellow-50 text-yellow-600'}`}>
                        {tx.status}
                      </span>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </motion.section>
      </main>
    </div>
  );
};
