import { X, ShieldCheck, ChevronRight, CheckCircle2, Smartphone, Bell, Receipt, Search, ArrowRight } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useFinance } from '../contexts/FinanceContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';

export const ConnectBankScreen = ({ onBack }: { onBack: () => void }) => {
  const { banks, connectBank } = useFinance();
  const [step, setStep] = useState<'select' | 'verify' | 'syncing' | 'success'>('select');
  const [selectedBank, setSelectedBank] = useState<any>(null);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [search, setSearch] = useState('');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const filteredBanks = banks.filter(b =>
    b.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleBankSelect = (bank: any) => {
    setSelectedBank(bank);
    setStep('verify');
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when last digit entered
    if (index === 5 && value) {
      setTimeout(() => handleVerify(newOtp), 300);
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = (currentOtp = otp) => {
    const code = currentOtp.join('');
    if (code.length < 6) return;
    setStep('syncing');
    setTimeout(async () => {
      await connectBank(selectedBank.id);
      setStep('success');
    }, 3000);
  };

  const bankIcons: Record<string, string> = {
    'HDFC Bank': '🏦',
    'ICICI Bank': '🏛️',
    'State Bank of India': '🇮🇳',
    'Axis Bank': '💳',
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col font-inter">
      <header className="flex justify-between items-center px-6 h-16 border-b border-outline-variant/10 bg-white/80 backdrop-blur-xl">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-surface-low rounded-full transition-all active:scale-95">
          <X size={20} />
        </button>
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-primary" size={18} />
          <span className="text-xs font-bold uppercase tracking-widest text-primary">AA Framework</span>
        </div>
        <div className="w-10" />
      </header>

      {/* Progress Bar */}
      <div className="h-1 bg-surface-low">
        <motion.div
          className="h-full bg-gradient-to-r from-primary to-tertiary"
          initial={{ width: '0%' }}
          animate={{
            width: step === 'select' ? '25%' : step === 'verify' ? '50%' : step === 'syncing' ? '75%' : '100%'
          }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>

      <main className="flex-grow flex flex-col p-6 max-w-lg mx-auto w-full">
        <AnimatePresence mode="wait">
          {step === 'select' && (
            <motion.div
              key="select"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="space-y-2">
                <h2 className="text-2xl font-bold tracking-tight">Connect your account</h2>
                <p className="text-sm text-on-surface-variant font-medium">Select your bank to securely sync via RBI's Account Aggregator framework.</p>
              </div>

              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-outline" size={18} />
                <input
                  className="w-full pl-12 pr-4 py-4 bg-surface-low border border-outline-variant/30 rounded-2xl focus:ring-2 focus:ring-primary/20 text-sm font-medium"
                  placeholder="Search for your bank..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {filteredBanks.map((bank) => (
                  <button
                    key={bank.id}
                    onClick={() => handleBankSelect(bank)}
                    className="flex flex-col items-center gap-4 p-6 bg-white border border-outline-variant/20 rounded-3xl hover:border-primary/40 hover:shadow-lg transition-all active:scale-95 group"
                  >
                    <div className="w-16 h-16 rounded-2xl bg-primary/5 flex items-center justify-center text-4xl group-hover:scale-110 transition-transform">
                      {bankIcons[bank.name] || '🏦'}
                    </div>
                    <span className="text-xs font-bold text-on-surface text-center px-1">{bank.name}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-center gap-3 text-outline/60 pt-4">
                <ShieldCheck size={14} />
                <span className="text-[10px] font-bold tracking-widest uppercase">RBI Regulated • End-to-End Encrypted</span>
              </div>
            </motion.div>
          )}

          {step === 'verify' && (
            <motion.div
              key="verify"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-10 py-4"
            >
              <div className="space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-4xl">
                  {bankIcons[selectedBank?.name] || '🏦'}
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold tracking-tight">Verify via OTP</h2>
                  <p className="text-sm text-on-surface-variant font-medium leading-relaxed">
                    A 6-digit code has been sent to your mobile number linked with <span className="text-primary font-bold">{selectedBank?.name}</span>.
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex gap-3 justify-between">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <input
                      key={i}
                      ref={el => { inputRefs.current[i] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={otp[i]}
                      className="w-12 h-14 text-center text-xl font-bold bg-surface-low border-2 border-outline-variant/30 rounded-xl focus:border-primary focus:ring-0 transition-colors"
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                      autoFocus={i === 0}
                    />
                  ))}
                </div>

                {/* Quick fill for demo */}
                <button
                  onClick={() => {
                    const demo = ['1','2','3','4','5','6'];
                    setOtp(demo);
                    setTimeout(() => handleVerify(demo), 300);
                  }}
                  className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                >
                  Use demo OTP (123456) <ArrowRight size={12} />
                </button>

                <div className="flex justify-between items-center px-1">
                  <span className="text-xs font-bold text-outline uppercase tracking-widest">Resend in 00:42</span>
                  <button className="text-xs font-extrabold text-primary hover:underline">Resend OTP</button>
                </div>
              </div>

              <Button fullWidth size="lg" onClick={() => handleVerify()} disabled={otp.join('').length < 6}>
                Verify & Connect
              </Button>

              <div className="bg-primary/5 p-6 rounded-3xl border border-primary/10 space-y-3">
                <div className="flex items-center gap-2 text-primary">
                  <ShieldCheck size={18} />
                  <span className="text-xs font-bold uppercase tracking-widest">End-to-End Encryption</span>
                </div>
                <p className="text-[11px] font-medium text-on-surface-variant leading-relaxed">
                  Financial Architect does not store your bank credentials. Connection secured via the RBI-regulated Account Aggregator framework.
                </p>
              </div>
            </motion.div>
          )}

          {step === 'syncing' && (
            <motion.div
              key="syncing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-20 space-y-8"
            >
              <div className="relative">
                <div className="w-32 h-32 rounded-full border-4 border-primary/10 flex items-center justify-center">
                  <div className="w-24 h-24 rounded-full border-4 border-primary border-t-transparent animate-spin" />
                </div>
                <div className="absolute inset-0 flex items-center justify-center text-4xl">
                  {bankIcons[selectedBank?.name] || '🏦'}
                </div>
              </div>
              <div className="text-center space-y-2">
                <h3 className="text-xl font-bold tracking-tight">Syncing your Wealth...</h3>
                <p className="text-sm text-on-surface-variant font-medium">Establishing secure channel with {selectedBank?.name}.</p>
              </div>
              <div className="w-full max-w-xs space-y-3">
                {[
                  { icon: ShieldCheck, label: 'Handshake successful' },
                  { icon: Receipt, label: 'Fetching transaction history' },
                  { icon: Bell, label: 'Enabling real-time alerts' }
                ].map((item, i) => (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.9 }}
                    key={i}
                    className="flex items-center gap-3 text-primary"
                  >
                    <item.icon size={16} />
                    <span className="text-xs font-bold uppercase tracking-widest">{item.label}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {step === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-12 space-y-10 text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', bounce: 0.5, delay: 0.1 }}
                className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center shadow-xl shadow-primary/30 text-5xl"
              >
                ✓
              </motion.div>
              <div className="space-y-3">
                <h2 className="text-3xl font-black tracking-tight text-primary uppercase">Sync Complete</h2>
                <p className="text-sm text-on-surface-variant font-medium max-w-[280px] leading-relaxed">
                  Your <span className="text-on-surface font-bold">{selectedBank?.name}</span> account is now linked. Transactions are synced across your vault.
                </p>
              </div>
              <Button fullWidth size="lg" onClick={onBack}>Go to Dashboard</Button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};
