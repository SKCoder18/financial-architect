import { User, ShieldCheck, Wallet, Fingerprint, Bell, HelpCircle, Info, LogOut, Check, Pencil, Building2, PlusCircle, Trash2, ExternalLink, Upload, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { useFinance } from '../contexts/FinanceContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { CURRENCIES, Screen } from '../types';

const BANK_ICONS: Record<string, string> = {
  'HDFC Bank': '🏦',
  'ICICI Bank': '🏛️',
  'State Bank of India': '🇮🇳',
  'Axis Bank': '💳',
};

export const ProfileScreen = ({ onNavigate }: { onNavigate: (s: Screen) => void }) => {
  const { user, logout, updateUser } = useAuth();
  const { setCurrency, currency, banks, disconnectBank } = useFinance();
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(user?.name || '');
  const [tempSalary, setTempSalary] = useState(user?.salariedIncome || 0);
  const [disconnecting, setDisconnecting] = useState<string | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState<string | null>(null);

  const connectedBanks = banks.filter(b => user?.connectedBanks?.includes(b.id));

  const handleUpdateName = async () => {
    await updateUser({ name: tempName });
    setIsEditingName(false);
  };

  const handleUpdateSalary = async () => {
    await updateUser({ salariedIncome: Number(tempSalary) });
  };

  const handleToggleSalaried = async () => {
    await updateUser({ isSalaried: !user?.isSalaried });
  };

  const handleDisconnect = async (bankId: string) => {
    setDisconnecting(bankId);
    try {
      await disconnectBank(bankId);
    } finally {
      setDisconnecting(null);
      setConfirmDisconnect(null);
    }
  };

  return (
    <div className="min-h-screen bg-surface pb-32 font-inter">
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl flex items-center px-6 h-16 shadow-sm">
        <Wallet className="text-primary mr-2" size={20} />
        <h1 className="text-lg font-bold tracking-tighter text-primary uppercase">Profile Vault</h1>
      </header>

      <main className="pt-24 px-5 max-w-2xl mx-auto space-y-8">

        {/* ── Avatar + Name ── */}
        <section className="flex flex-col items-center text-center space-y-4 pt-2">
          <div className="relative">
            <div className="w-28 h-28 rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
              <img
                src={user?.picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-2 -right-2 bg-primary p-2 rounded-xl shadow-lg border-2 border-white">
              <ShieldCheck size={18} className="text-white" />
            </div>
          </div>

          <div className="space-y-1">
            {isEditingName ? (
              <div className="flex items-center gap-2">
                <input
                  className="text-2xl font-black text-on-surface bg-surface-low border-none rounded-xl px-3 py-1 focus:ring-2 focus:ring-primary/20 w-52 text-center"
                  value={tempName}
                  onChange={e => setTempName(e.target.value)}
                  autoFocus
                  onKeyDown={e => e.key === 'Enter' && handleUpdateName()}
                />
                <button onClick={handleUpdateName} className="p-2 bg-primary text-white rounded-xl shadow-md active:scale-95">
                  <Check size={18} />
                </button>
                <button onClick={() => setIsEditingName(false)} className="p-2 bg-surface-low rounded-xl">
                  <LogOut size={16} className="rotate-180" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2">
                <h2 className="text-3xl font-black tracking-tight text-on-surface uppercase">{user?.name}</h2>
                <button onClick={() => { setTempName(user?.name || ''); setIsEditingName(true); }} className="text-outline hover:text-primary transition-colors">
                  <Pencil size={16} />
                </button>
              </div>
            )}
            <p className="text-on-surface-variant font-bold text-xs uppercase tracking-[0.2em]">{user?.email}</p>
          </div>
        </section>

        {/* ── Connected Banks ── */}
        <section className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <h3 className="text-[10px] font-black tracking-[0.3em] text-outline uppercase">Connected Banks</h3>
            <button
              onClick={() => onNavigate('connect-bank')}
              className="flex items-center gap-1.5 text-[10px] font-black text-primary uppercase tracking-widest hover:underline"
            >
              <PlusCircle size={13} /> Add Bank
            </button>
          </div>

          {connectedBanks.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="border-2 border-dashed border-primary/20 rounded-3xl p-8 text-center space-y-4"
            >
              <div className="w-14 h-14 bg-primary/5 rounded-2xl flex items-center justify-center mx-auto">
                <Building2 size={28} className="text-primary/40" />
              </div>
              <div>
                <p className="font-bold text-on-surface">No banks connected yet</p>
                <p className="text-xs text-on-surface-variant mt-1">Connect your Indian bank accounts to sync transactions</p>
              </div>
              <Button size="sm" onClick={() => onNavigate('connect-bank')}>
                Connect Bank via AA
              </Button>
            </motion.div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence>
                {connectedBanks.map(bank => (
                  <motion.div
                    key={bank.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10, height: 0 }}
                    className="bg-white border border-outline-variant/20 rounded-2xl p-4 flex items-center gap-4 shadow-sm"
                  >
                    <div className="w-12 h-12 bg-surface-low rounded-xl flex items-center justify-center text-2xl flex-shrink-0">
                      {BANK_ICONS[bank.name] || '🏦'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-on-surface text-sm">{bank.name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                        <p className="text-[10px] text-green-600 font-bold uppercase tracking-widest">Synced • Active</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {confirmDisconnect === bank.id ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleDisconnect(bank.id)}
                            disabled={disconnecting === bank.id}
                            className="text-[10px] font-black text-error uppercase tracking-widest px-3 py-1.5 bg-error/10 rounded-xl hover:bg-error hover:text-white transition-all"
                          >
                            {disconnecting === bank.id ? 'Removing...' : 'Confirm'}
                          </button>
                          <button
                            onClick={() => setConfirmDisconnect(null)}
                            className="text-[10px] font-black text-outline uppercase tracking-widest px-3 py-1.5 bg-surface-low rounded-xl"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDisconnect(bank.id)}
                          className="p-2 text-outline hover:text-error hover:bg-error/10 rounded-xl transition-all"
                          title="Disconnect bank"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Real AA info */}
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Info size={14} className="text-blue-500" />
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">About Real Bank Connection</span>
                </div>
                <p className="text-[11px] text-blue-700 leading-relaxed font-medium">
                  Real bank sync requires RBI's Account Aggregator (AA) license. Apps like <strong>CAMS Finserv</strong> and <strong>Perfios</strong> provide this. Currently using secure mock data.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* ── Base Currency ── */}
        <section className="space-y-4">
          <h3 className="text-[10px] font-black tracking-[0.3em] text-outline uppercase px-1">Financial Nodes</h3>
          <Card variant="low" className="p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h4 className="font-bold text-lg">Base Currency</h4>
                <p className="text-xs text-on-surface-variant font-medium">Global view for your assets</p>
              </div>
              <div className="bg-primary/10 p-2 rounded-xl text-primary"><Wallet size={20} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {CURRENCIES.map(curr => (
                <button
                  key={curr.code}
                  onClick={() => setCurrency(curr.code)}
                  className={`px-3 py-3 rounded-2xl text-xs font-bold border-2 transition-all ${currency.code === curr.code ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-105' : 'bg-white border-outline-variant/20 text-on-surface hover:border-primary/40'}`}
                >
                  <span className="text-lg block">{curr.symbol}</span>
                  {curr.code}
                </button>
              ))}
            </div>
          </Card>
        </section>

        {/* ── Salaried Status ── */}
        <section>
          <Card variant="low" className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-lg">Salaried Status</h4>
                <p className="text-xs text-on-surface-variant font-medium">Lock your monthly income</p>
              </div>
              <button
                onClick={handleToggleSalaried}
                className={`w-14 h-7 rounded-full relative transition-colors duration-300 ${user?.isSalaried ? 'bg-primary' : 'bg-outline-variant/30'}`}
              >
                <div className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-300 ${user?.isSalaried ? 'translate-x-7' : ''}`} />
              </button>
            </div>
            <AnimatePresence>
              {user?.isSalaried && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-3"
                >
                  <label className="text-[10px] font-black tracking-widest text-outline uppercase">Monthly Salary ({currency.symbol})</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      className="flex-grow bg-white border-2 border-outline-variant/30 rounded-2xl px-4 py-3 text-sm font-bold focus:border-primary focus:ring-0"
                      value={tempSalary}
                      onChange={e => setTempSalary(Number(e.target.value))}
                    />
                    <Button onClick={handleUpdateSalary}>Save</Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        </section>

        {/* ── Security Cards ── */}
        <section className="space-y-3">
          <h3 className="text-[10px] font-black tracking-[0.3em] text-outline uppercase px-1">Security & Identity</h3>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: Fingerprint, title: 'Biometrics', desc: 'Secure Access' },
              { icon: Bell, title: 'Alerts', desc: 'Real-time' },
              { icon: HelpCircle, title: 'Support', desc: '24/7 Architect' },
              { icon: Info, title: 'Compliance', desc: 'RBI Standards' }
            ].map((item, i) => (
              <Card key={i} variant="lowest" className="group hover:translate-y-[-4px] transition-all cursor-pointer border border-outline-variant/10">
                <div className="w-10 h-10 rounded-xl bg-primary/5 flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-white transition-colors">
                  <item.icon size={20} />
                </div>
                <h4 className="font-bold text-sm mb-1">{item.title}</h4>
                <p className="text-[10px] text-on-surface-variant font-bold uppercase">{item.desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* ── Import Data ── */}
        <section className="space-y-3">
          <h3 className="text-[10px] font-black tracking-[0.3em] text-outline uppercase px-1">Import Transactions</h3>
          <button
            onClick={() => onNavigate('import-data')}
            className="w-full flex items-center gap-4 p-5 bg-gradient-to-r from-primary/5 to-tertiary/5 border-2 border-primary/15 rounded-2xl hover:border-primary/30 hover:shadow-md transition-all active:scale-[0.99] group"
          >
            <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-primary transition-colors">
              <Upload size={22} className="text-primary group-hover:text-white transition-colors" />
            </div>
            <div className="text-left flex-1">
              <p className="font-bold text-on-surface">Import Bank Data</p>
              <p className="text-xs text-on-surface-variant mt-0.5">Upload CSV statement or paste SMS messages</p>
            </div>
            <ChevronRight size={18} className="text-outline group-hover:text-primary group-hover:translate-x-1 transition-all" />
          </button>
        </section>

        {/* ── Sign Out ── */}
        <Button
          fullWidth
          variant="secondary"
          className="bg-error/5 text-error border-error/20 hover:bg-error hover:text-white py-4 gap-3 shadow-xl shadow-error/5 group"
          onClick={logout}
        >
          <LogOut size={20} className="group-hover:translate-x-1 transition-transform" />
          <span className="font-black uppercase tracking-widest text-sm">Sign Out</span>
        </Button>
      </main>
    </div>
  );
};
