import { Sparkles, User, Send, Paperclip, TrendingUp, TrendingDown, PieChart, Target, Zap, Brain } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useFinance } from '../contexts/FinanceContext';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';

interface Message {
  id: string;
  text: string;
  sender: 'ai' | 'user';
  timestamp: string;
  data?: { type: string; value: number; label: string; trend?: 'up' | 'down' };
}

const QUICK_CHIPS = [
  { label: 'Spending Analysis', prompt: 'Analyze my spending this month' },
  { label: 'Save More', prompt: 'How can I save more money?' },
  { label: 'Net Worth', prompt: 'What is my net worth?' },
  { label: 'Budget Advice', prompt: 'Give me budget advice' },
  { label: 'Top Categories', prompt: 'What are my top spending categories?' },
];

export const InsightsScreen = () => {
  const { totals, currency, transactions } = useFinance();
  const { user } = useAuth();
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'ai',
      text: `Hello ${user?.name?.split(' ')[0] || 'Architect'}! 👋 I'm Aeon, your personal finance intelligence. I've analyzed your financial blueprint and I'm ready to help you optimize your wealth architecture. What would you like to explore?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const generateAIResponse = (userInput: string): { text: string; data?: any } => {
    const lower = userInput.toLowerCase();
    const sym = currency.symbol;

    // Category breakdown
    const categoryTotals: Record<string, number> = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + Math.abs(t.amount);
    });
    const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];

    if (lower.includes('spend') || lower.includes('expense') || lower.includes('analysis')) {
      const savingsOpportunity = totals.monthlySpend * 0.15;
      return {
        text: `Your monthly spend is **${sym}${totals.monthlySpend.toLocaleString()}**. ${topCategory ? `Your biggest category is **${topCategory[0]}** at ${sym}${topCategory[1].toLocaleString()}.` : ''} I've identified a potential **${sym}${savingsOpportunity.toLocaleString(undefined, { maximumFractionDigits: 0 })}** saving opportunity (15% trimming).`,
        data: { type: 'savings', value: savingsOpportunity, label: 'Monthly Savings Target', trend: 'down' }
      };
    }

    if (lower.includes('save') || lower.includes('saving')) {
      const saveable = Math.max(0, totals.monthlyIncome - totals.monthlySpend);
      return {
        text: `Based on your current income and spending, you can potentially save **${sym}${saveable.toLocaleString()}** this month. I recommend the 50-30-20 rule: 50% needs, 30% wants, 20% savings. That target would be **${sym}${(totals.monthlyIncome * 0.2).toLocaleString(undefined, { maximumFractionDigits: 0 })}**.`,
        data: { type: 'target', value: totals.monthlyIncome * 0.2, label: 'Recommended Monthly Savings', trend: 'up' }
      };
    }

    if (lower.includes('income') || lower.includes('salary') || lower.includes('earn')) {
      return {
        text: `Your monthly income stands at **${sym}${totals.monthlyIncome.toLocaleString()}**. ${user?.isSalaried ? '✅ Your salary is locked in — steady wealth architecture.' : '📊 Income varies with your transactions. Consider locking a salary in Profile for better tracking.'}`,
        data: { type: 'income', value: totals.monthlyIncome, label: 'Monthly Income', trend: 'up' }
      };
    }

    if (lower.includes('net worth') || lower.includes('balance') || lower.includes('total')) {
      return {
        text: `Your total net worth across all connected nodes is **${sym}${totals.netWorth.toLocaleString()}**. ${totals.netWorth > 0 ? '📈 You\'re in positive territory — excellent discipline!' : '⚠️ You\'re currently at a deficit. Let\'s build a recovery plan.'}`,
        data: { type: 'networth', value: totals.netWorth, label: 'Total Net Worth', trend: totals.netWorth >= 0 ? 'up' : 'down' }
      };
    }

    if (lower.includes('categor') || lower.includes('top')) {
      if (topCategory) {
        return {
          text: `Your top spending category is **${topCategory[0]}** at **${sym}${topCategory[1].toLocaleString()}**. Consider setting a monthly budget cap for this category to reduce overspend by up to 20%.`,
          data: { type: 'category', value: topCategory[1], label: `Top Category: ${topCategory[0]}`, trend: 'down' }
        };
      }
      return { text: "I don't see enough transaction data yet. Connect a bank or add transactions to unlock category insights! 🏦" };
    }

    if (lower.includes('budget')) {
      const budget50 = totals.monthlyIncome * 0.5;
      const budget30 = totals.monthlyIncome * 0.3;
      const budget20 = totals.monthlyIncome * 0.2;
      return {
        text: `Here's your personalized budget blueprint:\n\n🏠 **Needs (50%)**: ${sym}${budget50.toLocaleString(undefined, { maximumFractionDigits: 0 })}\n🎯 **Wants (30%)**: ${sym}${budget30.toLocaleString(undefined, { maximumFractionDigits: 0 })}\n💰 **Savings (20%)**: ${sym}${budget20.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
        data: { type: 'budget', value: budget20, label: 'Recommended Savings', trend: 'up' }
      };
    }

    const fallbacks = [
      "I'm analyzing your financial patterns deeply. Could you be more specific? Try asking about your spending, savings, net worth, or budget.",
      `You currently hold **${sym}${totals.netWorth.toLocaleString()}** in your vault. Ask me anything about your wealth!`,
      "Great question! I'm cross-referencing your transaction data. Try: 'Show my spending analysis' or 'How much can I save?'"
    ];
    return { text: fallbacks[Math.floor(Math.random() * fallbacks.length)] };
  };

  const sendMessage = (text: string) => {
    if (!text.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const response = generateAIResponse(text);
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: response.text,
        data: response.data,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col font-inter">
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-xl flex items-center gap-3 px-6 h-16 shadow-sm">
        <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20">
          <Brain size={18} />
        </div>
        <div>
          <h1 className="text-base font-bold tracking-tighter text-primary uppercase leading-tight">Aeon Intelligence</h1>
          <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-widest">AI Financial Advisor</p>
        </div>
        <div className="ml-auto">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-[10px] font-bold text-green-600 uppercase tracking-widest">Online</span>
          </div>
        </div>
      </header>

      <main className="flex-grow pt-24 pb-52 px-4 max-w-2xl mx-auto w-full space-y-4 overflow-y-auto">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className={`flex items-start gap-3 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center shadow-lg ${msg.sender === 'ai' ? 'bg-primary text-white shadow-primary/20' : 'bg-surface-low text-primary border border-outline-variant/20'}`}>
                {msg.sender === 'ai' ? <Sparkles size={16} /> : <User size={16} />}
              </div>
              <div className={`space-y-2 max-w-[82%] ${msg.sender === 'user' ? 'text-right items-end flex flex-col' : ''}`}>
                <div className={`p-4 rounded-2xl text-sm leading-relaxed ${msg.sender === 'ai' ? 'bg-white border border-outline-variant/20 text-on-surface rounded-tl-none shadow-sm' : 'bg-primary text-white rounded-tr-none'}`}>
                  {/* Simple markdown-like bold rendering */}
                  {msg.text.split('**').map((part, i) =>
                    i % 2 === 1 ? <strong key={i}>{part}</strong> : <span key={i}>{part}</span>
                  )}

                  {msg.data && (
                    <div className="mt-4 p-3 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${msg.data.trend === 'up' ? 'bg-primary text-white' : 'bg-error/10 text-error'}`}>
                          {msg.data.trend === 'up' ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-primary uppercase tracking-widest leading-tight">{msg.data.label}</p>
                          <p className="text-lg font-black text-on-surface">{currency.symbol}{Math.abs(msg.data.value).toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <span className="text-[10px] font-bold text-outline uppercase tracking-tighter px-1">
                  {msg.sender === 'ai' ? 'Aeon AI' : 'You'} • {msg.timestamp}
                </span>
              </div>
            </motion.div>
          ))}

          {isTyping && (
            <motion.div
              key="typing"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-start gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20">
                <Sparkles size={16} />
              </div>
              <div className="bg-white border border-outline-variant/20 rounded-2xl rounded-tl-none p-4 shadow-sm">
                <div className="flex gap-1 items-center h-4">
                  {[0, 1, 2].map(i => (
                    <motion.div
                      key={i}
                      className="w-2 h-2 bg-primary/40 rounded-full"
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </main>

      <div className="fixed bottom-24 left-0 w-full p-4 bg-gradient-to-t from-surface via-surface/98 to-transparent z-40">
        <div className="max-w-2xl mx-auto space-y-3">
          {/* Quick chips */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {QUICK_CHIPS.map(chip => (
              <button
                key={chip.label}
                onClick={() => sendMessage(chip.prompt)}
                className="flex-shrink-0 text-[10px] font-bold text-primary bg-primary/5 border border-primary/20 px-3 py-1.5 rounded-full hover:bg-primary hover:text-white transition-all uppercase tracking-widest whitespace-nowrap"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Input bar */}
          <div className="bg-white rounded-2xl p-2 shadow-2xl shadow-primary/10 border border-outline-variant/30 flex items-center gap-2">
            <div className="w-10 h-10 flex items-center justify-center text-outline">
              <Zap size={18} className="text-primary/40" />
            </div>
            <input
              className="flex-grow bg-transparent border-none focus:ring-0 text-on-surface placeholder:text-on-surface-variant font-medium py-3 text-sm"
              placeholder="Ask Aeon anything about your finances..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
            />
            <Button
              className="h-11 px-5 rounded-xl font-bold text-sm flex items-center gap-2"
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isTyping}
            >
              <Send size={14} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
