import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LayoutGrid, PlusCircle, Sparkles, User } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { FinanceProvider } from './contexts/FinanceContext';
import { LoginScreen } from './screens/LoginScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { AddExpenseScreen } from './screens/AddExpenseScreen';
import { InsightsScreen } from './screens/InsightsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { ConnectBankScreen } from './screens/ConnectBankScreen';
import { ImportDataScreen } from './screens/ImportDataScreen';
import { Screen } from './types';

const AppContent = () => {
  const { user, loading } = useAuth();
  const [screen, setScreen] = useState<Screen>('dashboard');

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-6 text-center space-y-6">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-14 h-14 rounded-2xl bg-primary/10 border-4 border-primary border-t-transparent"
        />
        <h2 className="text-lg font-bold tracking-tight text-primary uppercase">Loading Architect</h2>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onNavigate={setScreen} />;
  }

  // Full-screen sub-screens (no nav bar)
  if (screen === 'add-expense') return <AddExpenseScreen onBack={() => setScreen('dashboard')} />;
  if (screen === 'connect-bank') return <ConnectBankScreen onBack={() => setScreen('profile')} />;
  if (screen === 'import-data') return <ImportDataScreen onBack={() => setScreen('profile')} />;

  const NAV_TABS = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
    { id: 'add-expense', label: 'Record', icon: PlusCircle },
    { id: 'insights', label: 'Aeon AI', icon: Sparkles },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen bg-surface font-inter">
      <AnimatePresence mode="wait">
        <motion.div
          key={screen}
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -10 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="min-h-screen"
        >
          {screen === 'dashboard' && <DashboardScreen onNavigate={setScreen} />}
          {screen === 'insights' && <InsightsScreen />}
          {screen === 'profile' && <ProfileScreen onNavigate={setScreen} />}
        </motion.div>
      </AnimatePresence>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-0 w-full h-24 bg-white/90 backdrop-blur-2xl shadow-[0_-12px_32px_rgba(13,71,161,0.06)] flex justify-around items-center px-8 pb-6 z-50 rounded-t-[2.5rem] border-t border-outline-variant/10">
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = screen === tab.id;
          return (
            <button
              key={tab.id}
              id={`nav-${tab.id}`}
              onClick={() => setScreen(tab.id as Screen)}
              className={`flex flex-col items-center justify-center transition-all duration-300 ease-out ${
                isActive
                  ? 'bg-primary text-white rounded-2xl w-16 h-16 -mt-8 shadow-2xl shadow-primary/40 border-4 border-surface active:scale-90'
                  : 'text-outline/60 gap-1 hover:text-primary active:scale-95'
              }`}
            >
              <Icon size={isActive ? 26 : 22} strokeWidth={isActive ? 2.5 : 2} />
              {!isActive && (
                <span className="font-black text-[9px] uppercase tracking-widest leading-tight">{tab.label}</span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <FinanceProvider>
        <AppContent />
      </FinanceProvider>
    </AuthProvider>
  );
}
