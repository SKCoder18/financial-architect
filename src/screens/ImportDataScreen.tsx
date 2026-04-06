import { Upload, ChevronLeft, ArrowRight, ShieldCheck, Check, History, Zap, ShoppingBag, Utensils, Wallet, Building2, Plus, ArrowUpRight, ArrowDownRight, CreditCard, Trash2, Smartphone, Sparkles, Clipboard, CheckCircle2, X, FileText, MessageSquare } from 'lucide-react';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useFinance } from '../contexts/FinanceContext';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Screen } from '../types';
import { parseSMS, ParsedTransaction } from '../utils/smsParser';

// ── CSV PARSING UTILS ───────────────────────────────────────────────────────
const BANK_FORMATS = [
  { name: 'HDFC Bank', dateFormat: 'dd/mm/yyyy', dateCol: 'Date', descCol: 'Narration', debitCol: 'Withdrawal', creditCol: 'Deposit' },
  { name: 'ICICI Bank', dateFormat: 'dd-mm-yyyy', dateCol: 'Value Date', descCol: 'Description', debitCol: 'Withdrawal', creditCol: 'Deposit' },
  { name: 'SBI', dateFormat: 'dd/mm/yyyy', dateCol: 'Date', descCol: 'Description', debitCol: 'Debit', creditCol: 'Credit' },
  { name: 'Axis Bank', dateFormat: 'dd-mm-yyyy', dateCol: 'Tran Date', descCol: 'Particulars', debitCol: 'Debit', creditCol: 'Credit' },
];

function findColIndex(headers: string[], pattern: string): number {
  return headers.findIndex(h => h.toLowerCase().includes(pattern.toLowerCase()));
}

function detectCategory(description: string): string {
  const d = description.toLowerCase();
  if (d.match(/swiggy|zomato|food|restaurant|cafe|hotel|dominos|pizza|burger|kfc|mcdonalds|blinkit|grofer/)) return 'Food';
  if (d.match(/amazon|flipkart|myntra|shopping|mart|store|shop|nykaa|meesho/)) return 'Shopping';
  if (d.match(/ola|uber|rapido|petrol|fuel|bpcl|hpcl|ioc|travel|airline|irctc|bus|metro/)) return 'Travel';
  if (d.match(/netflix|prime|spotify|hotstar|jiocinema|entertainment|movie|theatre/)) return 'Entertainment';
  if (d.match(/electricity|bescom|water|gas|broadband|jio|airtel|vi |bsnl|bill|mobile|recharge|postpaid/)) return 'Bills';
  if (d.match(/hospital|doctor|pharmacy|medical|health|apollo|manipal|medplus|medicine/)) return 'Health';
  if (d.match(/emi|loan|credit card|repayment|debt|interest/)) return 'Debt';
  if (d.match(/salary|payroll|credited|dividend|bonus|income/)) return 'Transfer';
  return 'Other';
}

function parseDate(raw: string, format: string): string {
  if (!raw) return new Date().toISOString();
  try {
    const parts = raw.split(/[\/\-\s]/);
    if (parts.length >= 3) {
      const day = parseInt(parts[0]);
      const monthStr = parts[1];
      const yearStr = parts[2];
      const year = yearStr.length === 2 ? 2000 + parseInt(yearStr) : parseInt(yearStr);
      const month = isNaN(parseInt(monthStr)) ? 0 : parseInt(monthStr) - 1;
      return new Date(year, month, day).toISOString();
    }
  } catch {}
  return new Date().toISOString();
}

function parseAmount(raw: string): number {
  if (!raw || raw.trim() === '' || raw.trim() === '-') return 0;
  return parseFloat(raw.replace(/[,\s₹Rs]/g, '')) || 0;
}

function parseCSV(content: string, selectedBank: string): ParsedTransaction[] {
  const lines = content.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  let headerIdx = 0;
  let headers: string[] = [];
  for (let i = 0; i < Math.min(10, lines.length); i++) {
    const cols = lines[i].split(',').map(c => c.replace(/"/g, '').trim());
    if (cols.some(c => /date|narration|amount|debit|credit|description|particulars/i.test(c))) {
      headers = cols;
      headerIdx = i;
      break;
    }
  }
  if (!headers.length) return [];

  const format = BANK_FORMATS.find(f => f.name === selectedBank) || BANK_FORMATS[0];
  const dateIdx = findColIndex(headers, format.dateCol);
  const descIdx = findColIndex(headers, format.descCol);
  const debitIdx = findColIndex(headers, format.debitCol);
  const creditIdx = findColIndex(headers, format.creditCol);

  if (dateIdx === -1 || descIdx === -1) return [];

  const results: ParsedTransaction[] = [];
  for (let i = headerIdx + 1; i < lines.length; i++) {
    const row = lines[i].split(',').map(c => c.replace(/"/g, '').trim());
    if (row.length < Math.max(dateIdx, descIdx) + 1) continue;

    const rawDate = row[dateIdx] || '';
    const desc = row[descIdx] || '';
    const debit = debitIdx !== -1 ? parseAmount(row[debitIdx]) : 0;
    const credit = creditIdx !== -1 ? parseAmount(row[creditIdx]) : 0;

    if (!desc || (!debit && !credit)) continue;

    results.push({
      id: `csv-${i}-${Date.now()}`,
      date: parseDate(rawDate, format.dateFormat),
      title: desc.slice(0, 80),
      amount: debit > 0 ? debit : credit,
      type: debit > 0 ? 'expense' : 'income',
      category: detectCategory(desc),
      bankName: selectedBank,
      selected: true,
    });
  }
  return results;
}

// ── Main Component ─────────────────────────────────────────────────────────
export const ImportDataScreen = ({ onBack }: { onBack: () => void }) => {
  const { addTransaction, currency } = useFinance();
  const [tab, setTab] = useState<'csv' | 'sms'>('csv');

  // CSV state
  const [csvBank, setCsvBank] = useState('HDFC Bank');
  const [csvParsed, setCsvParsed] = useState<ParsedTransaction[]>([]);
  const [csvFile, setCsvFile] = useState<string | null>(null);
  const [csvError, setCsvError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // SMS state
  const [smsText, setSmsText] = useState('');
  const [smsParsed, setSmsParsed] = useState<ParsedTransaction[]>([]);

  // Import state
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(false);
  const [importCount, setImportCount] = useState(0);

  const handleFile = (file: File) => {
    setCsvError('');
    setCsvParsed([]);
    setCsvFile(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const parsed = parseCSV(content, csvBank);
      if (parsed.length === 0) {
        setCsvError('Could not parse this file. Make sure it is a standard bank statement CSV.');
      } else {
        setCsvParsed(parsed);
      }
    };
    reader.readAsText(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [csvBank]);

  const toggleSelect = (id: string, list: ParsedTransaction[], setter: (v: ParsedTransaction[]) => void) => {
    setter(list.map(t => t.id === id ? { ...t, selected: !t.selected } : t));
  };

  const selectAll = (list: ParsedTransaction[], setter: (v: ParsedTransaction[]) => void, val: boolean) => {
    setter(list.map(t => ({ ...t, selected: val })));
  };

  const handleParseSMS = () => {
    if (!smsText.trim()) return;
    const parsed = parseSMS(smsText);
    setSmsParsed(parsed);
  };

  const handleImport = async (list: ParsedTransaction[]) => {
    const selected = list.filter(t => t.selected);
    if (!selected.length) return;
    setImporting(true);
    try {
      for (const tx of selected) {
        await addTransaction(tx);
      }
      setImportCount(selected.length);
      setImported(true);
      setTimeout(() => { setImported(false); onBack(); }, 2000);
    } finally {
      setImporting(false);
    }
  };

  const selectedCSV = csvParsed.filter(t => t.selected).length;
  const selectedSMS = smsParsed.filter(t => t.selected).length;

  if (imported) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center gap-6">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-24 h-24 bg-primary rounded-full flex items-center justify-center text-white text-5xl shadow-2xl">✓</motion.div>
        <div className="text-center">
          <h2 className="text-2xl font-black text-primary">Import Complete!</h2>
          <p className="text-on-surface-variant font-medium mt-1">{importCount} transactions added</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col font-inter">
      <header className="flex justify-between items-center px-6 h-16 border-b border-outline-variant/10 bg-white/80 backdrop-blur-xl">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-surface-low rounded-full"><X size={20} /></button>
        <h1 className="text-lg font-bold tracking-tighter text-primary uppercase">Import Data</h1>
        <div className="w-10" />
      </header>

      <main className="flex-grow overflow-y-auto p-5 max-w-2xl mx-auto w-full space-y-5 pb-10">
        <div className="bg-surface-low rounded-2xl p-1 flex gap-1">
          {[
            { id: 'csv', label: '📄 CSV Statement', icon: FileText },
            { id: 'sms', label: '💬 SMS Messages', icon: MessageSquare }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`flex-1 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${tab === t.id ? 'bg-white text-primary shadow-sm' : 'text-outline hover:text-on-surface'}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {tab === 'csv' ? (
            <motion.div key="csv" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black tracking-widest text-outline uppercase px-1">Select Bank Format</label>
                <div className="grid grid-cols-2 gap-3">
                  {BANK_FORMATS.map(bank => (
                    <button key={bank.name} onClick={() => setCsvBank(bank.name)} className={`px-4 py-3 rounded-2xl text-xs font-bold border-2 transition-all text-left flex items-center gap-3 ${csvBank === bank.name ? 'bg-primary/5 border-primary text-primary' : 'bg-white border-outline-variant/20'}`}>
                      <Building2 size={16} /> {bank.name}
                    </button>
                  ))}
                </div>
              </div>

              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-3xl p-10 text-center transition-all cursor-pointer ${isDragging ? 'border-primary bg-primary/5' : 'border-outline-variant/30 hover:border-primary/40'}`}
              >
                <input type="file" ref={fileInputRef} onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} className="hidden" accept=".csv" />
                <div className="w-16 h-16 bg-primary/5 rounded-2xl flex items-center justify-center mx-auto mb-4"><Upload size={28} className="text-primary/60" /></div>
                {csvFile ? (
                  <div>
                    <p className="font-bold text-primary">{csvFile}</p>
                    <p className="text-xs text-on-surface-variant mt-1">Click to change file</p>
                  </div>
                ) : (
                  <div>
                    <h3 className="font-bold text-on-surface">Upload CSV Statement</h3>
                    <p className="text-xs text-on-surface-variant mt-1">Drag and drop your bank CSV here</p>
                  </div>
                )}
              </div>

              {csvError && <div className="p-4 bg-error/5 border border-error/20 rounded-2xl text-error text-xs font-medium text-center">{csvError}</div>}

              {csvParsed.length > 0 && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center px-1">
                    <h3 className="text-[10px] font-black tracking-widest text-outline uppercase">Parsed Transactions ({csvParsed.length})</h3>
                    <button onClick={() => selectAll(csvParsed, setCsvParsed, selectedCSV < csvParsed.length)} className="text-[10px] font-bold text-primary uppercase">{selectedCSV === csvParsed.length ? 'Deselect All' : 'Select All'}</button>
                  </div>
                  <div className="space-y-2">
                    {csvParsed.map(tx => (
                      <TxRow key={tx.id} tx={tx} onToggle={() => toggleSelect(tx.id, csvParsed, setCsvParsed)} currencySymbol={currency.symbol} />
                    ))}
                  </div>
                  <Button fullWidth size="lg" disabled={selectedCSV === 0 || importing} onClick={() => handleImport(csvParsed)}>
                    {importing ? 'Importing...' : `Import ${selectedCSV} Transactions`}
                  </Button>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div key="sms" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black tracking-widest text-outline uppercase px-1">Paste SMS Messages</label>
                <textarea className="w-full h-48 bg-white border-2 border-outline-variant/30 rounded-3xl p-5 text-sm font-medium focus:border-primary focus:ring-0 resize-none transition-all" value={smsText} onChange={(e) => setSmsText(e.target.value)} placeholder="Paste bank SMS messages here...&#10;Example:&#10;Rs 1200.00 debited from A/c **1234 to SWIGGY on 12/03/24. -HDFC Bank" />
                <Button fullWidth variant="secondary" onClick={handleParseSMS} disabled={!smsText.trim()}>Extract Transactions</Button>
              </div>

              {smsParsed.length > 0 && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center px-1">
                    <h3 className="text-[10px] font-black tracking-widest text-outline uppercase">Extracted ({smsParsed.length})</h3>
                    <button onClick={() => selectAll(smsParsed, setSmsParsed, selectedSMS < smsParsed.length)} className="text-[10px] font-bold text-primary uppercase">{selectedSMS === smsParsed.length ? 'Deselect All' : 'Select All'}</button>
                  </div>
                  <div className="space-y-2">
                    {smsParsed.map(tx => (
                      <TxRow key={tx.id} tx={tx} onToggle={() => toggleSelect(tx.id, smsParsed, setSmsParsed)} currencySymbol={currency.symbol} />
                    ))}
                  </div>
                  <Button fullWidth size="lg" disabled={selectedSMS === 0 || importing} onClick={() => handleImport(smsParsed)}>
                    {importing ? 'Importing...' : `Import ${selectedSMS} Transactions`}
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

const TxRow = ({ tx, onToggle, currencySymbol }: { tx: ParsedTransaction; onToggle: () => void; currencySymbol: string }) => {
  return (
    <div onClick={onToggle} className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center gap-4 ${tx.selected ? 'bg-primary/5 border-primary shadow-sm' : 'bg-white border-outline-variant/10'}`}>
      <div className={`w-6 h-6 rounded-md flex items-center justify-center border-2 transition-all ${tx.selected ? 'bg-primary border-primary text-white' : 'border-outline-variant'}`}>{tx.selected && <Check size={14} />}</div>
      <div className="flex-1 min-w-0">
        <p className={`font-bold text-sm truncate ${tx.selected ? 'text-primary' : 'text-on-surface'}`}>{tx.title}</p>
        <p className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">{tx.bankName} • {new Date(tx.date).toLocaleDateString()}</p>
      </div>
      <div className="text-right">
        <p className={`font-black text-sm ${tx.type === 'income' ? 'text-green-600' : 'text-error'}`}>{tx.type === 'income' ? '+' : '-'}{currencySymbol}{tx.amount.toLocaleString()}</p>
        <p className="text-[9px] font-bold uppercase text-outline">{tx.category}</p>
      </div>
    </div>
  );
};
