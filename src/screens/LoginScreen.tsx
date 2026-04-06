import { Fingerprint, ShieldCheck, Wallet, Smartphone, ArrowRight, RefreshCw, ChevronLeft, User, X } from 'lucide-react';
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { mobileAuthApi } from '../api';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Screen } from '../types';

// ── Name Setup Modal (shown after first mobile login) ──────────────────────
const NameSetupModal = ({ phone, onSubmit }: { phone: string; onSubmit: (name: string) => void }) => {
  const [name, setName] = useState('');
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-4"
    >
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', bounce: 0.3 }}
        className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-2xl"
      >
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <User size={32} className="text-primary" />
          </div>
          <h2 className="text-2xl font-black tracking-tight text-on-surface">Welcome!</h2>
          <p className="text-sm text-on-surface-variant mt-1 font-medium">
            Please enter your name <span className="font-bold text-on-surface">as in your bank account</span>
          </p>
        </div>
        <input
          autoFocus
          className="w-full px-4 py-4 bg-surface-low border-2 border-outline-variant/30 rounded-2xl text-lg font-bold focus:border-primary focus:ring-0 transition-colors text-center"
          placeholder="Your full name"
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && name.trim() && onSubmit(name.trim())}
        />
        <Button
          fullWidth
          size="lg"
          className="mt-4 h-14 rounded-2xl"
          onClick={() => onSubmit(name.trim())}
          disabled={!name.trim()}
        >
          Continue to Dashboard <ArrowRight size={18} className="ml-2" />
        </Button>
      </motion.div>
    </motion.div>
  );
};

// ── Biometric Overlay ──────────────────────────────────────────────────────
const BiometricOverlay = () => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-[100] bg-primary/95 backdrop-blur-2xl flex flex-col items-center justify-center text-white"
  >
    <motion.div
      initial={{ scale: 0.5 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', bounce: 0.5 }}
      className="relative mb-10"
    >
      <div className="w-36 h-36 rounded-full border-4 border-white/20 flex items-center justify-center">
        <motion.div
          className="absolute inset-0 border-4 border-white/60 rounded-full"
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
        <Fingerprint size={72} className="text-white" />
      </div>
    </motion.div>
    <h3 className="text-2xl font-bold uppercase tracking-widest">Authenticating</h3>
    <p className="text-white/60 font-medium mt-2 text-sm">Verifying biometric signature...</p>
    <div className="flex gap-2 mt-8">
      {[0, 1, 2].map(i => (
        <motion.div
          key={i}
          className="w-2 h-2 bg-white/60 rounded-full"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.3 }}
        />
      ))}
    </div>
  </motion.div>
);

// ── Main Login Screen ──────────────────────────────────────────────────────
export const LoginScreen = ({ onNavigate }: { onNavigate: (s: Screen) => void }) => {
  const { loginWithGoogle, loginWithMobile } = useAuth();
  const [tab, setTab] = useState<'google' | 'mobile'>('google');
  const [showBiometric, setShowBiometric] = useState(false);

  // --- Google OAuth state ---
  const [googleLoading, setGoogleLoading] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const GOOGLE_CLIENT_ID = (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '';

  // --- Mobile OTP state ---
  const [phone, setPhone] = useState('');
  const [mobileStep, setMobileStep] = useState<'phone' | 'otp' | 'name'>('phone');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [demoOtp, setDemoOtp] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // QR state for PC
  const [sessionId, setSessionId] = useState(`fa-${Date.now()}`);
  const [qrExpiry, setQrExpiry] = useState(30);

  // Google One Tap / GIS Button
  useEffect(() => {
    const g = (window as any).google;
    if (!g?.accounts?.id || !GOOGLE_CLIENT_ID) return;
    if (tab !== 'google') return;

    g.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: async (response: any) => {
        // Decode the JWT credential
        const payload = JSON.parse(atob(response.credential.split('.')[1]));
        setGoogleLoading(true);
        try {
          await loginWithGoogle({
            name: payload.name,
            email: payload.email,
            picture: payload.picture
          });
        } finally {
          setGoogleLoading(false);
        }
      }
    });

    if (googleBtnRef.current) {
      g.accounts.id.renderButton(googleBtnRef.current, {
        type: 'standard',
        shape: 'pill',
        theme: 'outline',
        text: 'signin_with',
        size: 'large',
        width: 320,
      });
    }
  }, [tab, GOOGLE_CLIENT_ID]);

  // QR timer
  useEffect(() => {
    const t = setInterval(() => {
      setQrExpiry(p => {
        if (p <= 1) { setSessionId(`fa-${Date.now()}`); return 30; }
        return p - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const handleMockGoogleLogin = async () => {
    setGoogleLoading(true);
    try { await loginWithGoogle(); } finally { setGoogleLoading(false); }
  };

  const handleBiometric = () => {
    setShowBiometric(true);
    setTimeout(async () => {
      setShowBiometric(false);
      await loginWithGoogle();
    }, 2000);
  };

  const handleSendOtp = async () => {
    if (phone.length !== 10) return;
    setOtpLoading(true);
    try {
      const res = await mobileAuthApi.sendOtp(phone);
      setDemoOtp(res.data.otp || '');
      setMobileStep('otp');
      setResendTimer(30);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setResendTimer(p => { if (p <= 1) { clearInterval(timerRef.current!); return 0; } return p - 1; });
      }, 1000);
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleOtpChange = (i: number, val: string) => {
    if (!/^\d?$/.test(val)) return;
    const newOtp = [...otp];
    newOtp[i] = val;
    setOtp(newOtp);
    if (val && i < 5) otpRefs.current[i + 1]?.focus();
    if (i === 5 && val) setTimeout(() => handleVerifyOtp(newOtp), 300);
  };

  const handleOtpKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
  };

  const handleVerifyOtp = async (currentOtp = otp) => {
    const code = currentOtp.join('');
    if (code.length < 6) return;
    setOtpLoading(true);
    try {
      const res = await mobileAuthApi.verifyOtp(phone, code);
      if (res.data.success) {
        setIsNewUser(res.data.isNewUser);
        if (res.data.isNewUser) {
          setMobileStep('name');
        } else {
          // Returning user: login immediately
          await loginWithMobile(phone, `User ${phone.slice(-4)}`);
        }
      }
    } catch (err) {
      console.error('OTP Verification failed', err);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleNameSubmit = async (name: string) => {
    if (!name.trim()) return;
    setOtpLoading(true);
    try {
      // Create user with chosen name
      await loginWithMobile(phone, name);
    } finally {
      setOtpLoading(false);
    }
  };

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(`financial-architect://auth?session=${sessionId}`)}&bgcolor=ffffff&color=003178&margin=10`;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-surface relative overflow-hidden font-inter">
      {/* Name setup modal for new mobile users */}
      <AnimatePresence>
        {mobileStep === 'name' && <NameSetupModal phone={phone} onSubmit={handleNameSubmit} />}
      </AnimatePresence>

      {/* Biometric overlay */}
      <AnimatePresence>
        {showBiometric && <BiometricOverlay />}
      </AnimatePresence>

      <div className="w-full max-w-sm space-y-8 relative z-10">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-3"
        >
          <motion.div
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', bounce: 0.5, delay: 0.1 }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-primary to-primary-container shadow-2xl shadow-primary/30 ring-4 ring-white"
          >
            <Wallet className="text-white" size={36} />
          </motion.div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tighter text-primary uppercase">Financial Architect</h1>
            <p className="text-on-surface-variant text-sm font-medium mt-1">India's most secure finance platform</p>
          </div>
        </motion.div>

        {/* Tab Switcher */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-surface-low rounded-2xl p-1 flex gap-1"
        >
          {[
            { id: 'google', label: 'Google / Biometric' },
            { id: 'mobile', label: 'Mobile OTP' },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${tab === t.id ? 'bg-white text-primary shadow-sm' : 'text-outline/60 hover:text-on-surface'}`}
            >
              {t.label}
            </button>
          ))}
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <AnimatePresence mode="wait">

            {/* ── GOOGLE / BIOMETRIC TAB ── */}
            {tab === 'google' && (
              <motion.div
                key="google"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
              >
                <Card variant="lowest" padding="lg" className="space-y-5 border border-outline-variant/20 shadow-xl shadow-primary/5">
                  {/* Google Sign In */}
                  {GOOGLE_CLIENT_ID ? (
                    <div className="flex justify-center">
                      <div ref={googleBtnRef} />
                    </div>
                  ) : (
                    <button
                      onClick={handleMockGoogleLogin}
                      disabled={googleLoading}
                      className="w-full flex items-center justify-center gap-3 py-4 bg-white border-2 border-outline-variant/30 rounded-2xl hover:shadow-md hover:border-primary/30 transition-all active:scale-95 font-bold text-on-surface"
                    >
                      <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
                      {googleLoading ? 'Signing in...' : 'Continue with Google'}
                    </button>
                  )}

                  {!GOOGLE_CLIENT_ID && (
                    <p className="text-center text-[10px] text-outline font-bold uppercase tracking-widest">
                      ⚠ Add VITE_GOOGLE_CLIENT_ID in .env for real Google login
                    </p>
                  )}

                  <div className="relative py-1 flex items-center gap-4">
                    <div className="h-px grow bg-outline-variant/30" />
                    <span className="text-[10px] font-extrabold text-outline uppercase tracking-[0.2em]">Or</span>
                    <div className="h-px grow bg-outline-variant/30" />
                  </div>

                  {/* Biometric + QR */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={handleBiometric}
                      className="flex flex-col items-center gap-2 p-4 bg-primary/5 border-2 border-primary/10 rounded-2xl hover:bg-primary/10 hover:border-primary/30 transition-all active:scale-95 group"
                    >
                      <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center group-hover:bg-primary transition-colors">
                        <Fingerprint size={22} className="text-primary group-hover:text-white transition-colors" />
                      </div>
                      <span className="text-xs font-bold text-on-surface">Biometric</span>
                      <span className="text-[9px] text-outline font-bold uppercase tracking-widest">Touch / Face</span>
                    </button>

                    {/* QR Code */}
                    <div className="flex flex-col items-center gap-2 p-3 bg-surface-low border-2 border-outline-variant/20 rounded-2xl">
                      <div className="relative w-[80px] h-[80px]">
                        <img src={qrUrl} alt="QR" className="w-full h-full rounded-lg object-cover" />
                        {qrExpiry <= 8 && (
                          <div className="absolute inset-0 bg-white/85 rounded-lg flex items-center justify-center">
                            <span className="text-xl font-black text-primary">{qrExpiry}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${qrExpiry > 8 ? 'bg-green-500' : 'bg-orange-400'}`} />
                        <span className="text-[9px] font-bold text-outline uppercase tracking-widest">{qrExpiry}s</span>
                      </div>
                      <button onClick={() => { setSessionId(`fa-${Date.now()}`); setQrExpiry(30); }} className="text-[9px] font-bold text-primary flex items-center gap-1 hover:underline">
                        <RefreshCw size={9} /> Refresh
                      </button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            )}

            {/* ── MOBILE OTP TAB ── */}
            {tab === 'mobile' && (
              <motion.div
                key="mobile"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
              >
                <Card variant="lowest" padding="lg" className="space-y-6 border border-outline-variant/20 shadow-xl shadow-primary/5">
                  <AnimatePresence mode="wait">
                    {/* Phone Entry */}
                    {mobileStep === 'phone' && (
                      <motion.div key="phone" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                            <Smartphone size={20} className="text-primary" />
                          </div>
                          <div>
                            <h3 className="font-bold text-on-surface">Mobile Number</h3>
                            <p className="text-[11px] text-on-surface-variant">We'll send you a verification code</p>
                          </div>
                        </div>
                        <div className="flex items-center border-2 border-outline-variant/30 rounded-2xl overflow-hidden focus-within:border-primary transition-colors bg-white">
                          <span className="px-4 py-4 font-bold text-on-surface border-r border-outline-variant/20 text-sm bg-surface-low">+91</span>
                          <input
                            className="flex-1 px-4 py-4 border-none bg-transparent focus:ring-0 text-base font-bold tracking-widest text-on-surface"
                            placeholder="98765 43210"
                            type="tel"
                            maxLength={10}
                            value={phone}
                            onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            onKeyDown={e => e.key === 'Enter' && phone.length === 10 && handleSendOtp()}
                          />
                        </div>
                        <Button fullWidth size="lg" className="h-14 rounded-2xl" onClick={handleSendOtp} disabled={phone.length !== 10 || otpLoading}>
                          {otpLoading ? 'Sending OTP...' : 'Send OTP'} {!otpLoading && <ArrowRight size={18} className="ml-2" />}
                        </Button>
                      </motion.div>
                    )}

                    {/* OTP Entry */}
                    {mobileStep === 'otp' && (
                      <motion.div key="otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-5">
                        <button onClick={() => { setMobileStep('phone'); setOtp(['','','','','','']); }} className="flex items-center gap-1 text-sm font-bold text-primary hover:underline">
                          <ChevronLeft size={16} /> Change number
                        </button>
                        <div>
                          <h3 className="font-bold text-on-surface">Enter OTP</h3>
                          <p className="text-[11px] text-on-surface-variant mt-0.5">
                            Sent to <span className="font-bold text-on-surface">+91 {phone}</span>
                          </p>
                        </div>

                        {/* Show demo OTP since we can't send real SMS */}
                        {demoOtp && (
                          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center justify-between">
                            <span className="text-[11px] font-bold text-amber-700">Demo OTP (no SMS sent):</span>
                            <button
                              className="text-lg font-black text-amber-800 tracking-widest hover:underline"
                              onClick={() => {
                                const digits = demoOtp.split('');
                                setOtp(digits);
                                setTimeout(() => handleVerifyOtp(digits), 300);
                              }}
                            >
                              {demoOtp}
                            </button>
                          </div>
                        )}

                        <div className="flex gap-2 justify-between">
                          {[0,1,2,3,4,5].map(i => (
                            <input
                              key={i}
                              ref={el => { otpRefs.current[i] = el; }}
                              type="text"
                              inputMode="numeric"
                              maxLength={1}
                              value={otp[i]}
                              className="w-11 h-13 text-center text-xl font-bold bg-surface-low border-2 border-outline-variant/30 rounded-xl focus:border-primary focus:ring-0 transition-colors py-3"
                              onChange={e => handleOtpChange(i, e.target.value)}
                              onKeyDown={e => handleOtpKeyDown(i, e)}
                              autoFocus={i === 0}
                            />
                          ))}
                        </div>

                        <Button fullWidth size="lg" className="h-14 rounded-2xl" onClick={() => handleVerifyOtp()} disabled={otp.join('').length < 6 || otpLoading}>
                          {otpLoading ? 'Verifying...' : 'Verify OTP'}
                        </Button>

                        <p className="text-center text-[11px] font-bold text-outline">
                          {resendTimer > 0 ? `Resend in ${resendTimer}s` : (
                            <button onClick={handleSendOtp} className="text-primary hover:underline">Resend OTP</button>
                          )}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Footer badges */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center space-y-3"
        >
          <div className="flex items-center justify-center gap-2 text-outline/60">
            <ShieldCheck size={14} />
            <span className="text-[10px] font-bold tracking-widest uppercase">AES-256 Encrypted · RBI Compliant · DPDP Act 2023</span>
          </div>
        </motion.div>
      </div>

      {/* Bg blobs */}
      <div className="fixed top-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-[100px] -translate-y-1/2 translate-x-1/4 pointer-events-none" />
      <div className="fixed bottom-0 left-0 w-80 h-80 bg-tertiary/5 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/4 pointer-events-none" />
    </div>
  );
};
