// ── SMS PARSER UTILITY ──────────────────────────────────────────────────────
export interface ParsedTransaction {
  id: string;
  date: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  bankName: string;
  selected: boolean;
}

const SMS_PATTERNS = [
  // HDFC debit
  { regex: /(?:Rs|INR|₹)[.\s]*([0-9,]+(?:\.\d{1,2})?)\s+(?:is\s+)?debited\s+(?:from\s+)?(?:A\/c|Acct|account)?[^.]*?(?:on|dated?)?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})?/i, type: 'expense', bank: 'HDFC Bank' },
  // HDFC credit
  { regex: /(?:Rs|INR|₹)[.\s]*([0-9,]+(?:\.\d{1,2})?)\s+(?:is\s+)?credited\s+(?:to\s+)?(?:A\/c|Acct|account)?[^.]*?(?:on|dated?)?\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})?/i, type: 'income', bank: 'HDFC Bank' },
  // ICICI
  { regex: /INR\s*([0-9,]+(?:\.\d{1,2})?)\s+(?:debited|has been debited)/i, type: 'expense', bank: 'ICICI Bank' },
  { regex: /INR\s*([0-9,]+(?:\.\d{1,2})?)\s+(?:credited|has been credited)/i, type: 'income', bank: 'ICICI Bank' },
  // SBI
  { regex: /(?:debited|deducted)\s+(?:by|of)\s+(?:Rs\.?|INR|₹)\s*([0-9,]+(?:\.\d{1,2})?)/i, type: 'expense', bank: 'SBI' },
  { regex: /(?:credited|received)\s+(?:by|of|with)?\s*(?:Rs\.?|INR|₹)\s*([0-9,]+(?:\.\d{1,2})?)/i, type: 'income', bank: 'SBI' },
  // Axis Bank
  { regex: /Axis Bank A\/c .*? debited for (?:Rs|INR|₹)\s*([0-9,]+(?:\.\d{1,2})?)/i, type: 'expense', bank: 'Axis Bank' },
  { regex: /Axis Bank A\/c .*? credited for (?:Rs|INR|₹)\s*([0-9,]+(?:\.\d{1,2})?)/i, type: 'income', bank: 'Axis Bank' },
  // Indian Bank (Dynamically matching requested example)
  { regex: /Indian Bank A\/c .*? (?:debited|credited) by (?:Rs|INR|₹)\s*([0-9,]+(?:\.\d{1,2})?)/i, type: 'expense', bank: 'Indian Bank' },
  // Generic UPI/NEFT
  { regex: /(?:paid|sent|transferred)\s+(?:Rs\.?|INR|₹)?\s*([0-9,]+(?:\.\d{1,2})?)\s+(?:to|via)/i, type: 'expense', bank: 'UPI' },
  { regex: /(?:received|got)\s+(?:Rs\.?|INR|₹)?\s*([0-9,]+(?:\.\d{1,2})?)\s+(?:from|via)/i, type: 'income', bank: 'UPI' },
  // Generic amount pattern for any bank SMS
  { regex: /(?:Rs\.?|INR|₹)\s*([0-9,]+(?:\.\d{1,2})?)\s+(?:debit|debited|Dr\b)/i, type: 'expense', bank: 'Bank' },
  { regex: /(?:Rs\.?|INR|₹)\s*([0-9,]+(?:\.\d{1,2})?)\s+(?:credit|credited|Cr\b)/i, type: 'income', bank: 'Bank' },
];

const DATE_IN_SMS = /\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*\d{2,4})\b/i;
const MERCHANT_EXTRACT = /(?:at|to|from|via|UPI-|UPI )\s*([A-Z][A-Za-z0-9\s&]{2,30}?)(?:\s+on|\s+Ref|\s+A\/c|\s*\.|,|\s*$)/;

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

function parseDate(raw: string): string {
  if (!raw) return new Date().toISOString();
  try {
    const parts = raw.split(/[\/\-\s]/);
    if (parts.length >= 3) {
      const day = parseInt(parts[0]);
      const monthPart = parts[1];
      const year = parseInt(parts[2].length === 2 ? `20${parts[2]}` : parts[2]);
      const month = isNaN(parseInt(monthPart)) ? 0 : parseInt(monthPart) - 1;
      return new Date(year, month, day).toISOString();
    }
  } catch {}
  return new Date().toISOString();
}

export function parseSMS(text: string): ParsedTransaction[] {
  const messages = text.split(/\n{2,}/).map(m => m.trim()).filter(m => m.length > 5);
  const results: ParsedTransaction[] = [];

  for (const msg of messages) {
    for (const pattern of SMS_PATTERNS) {
      const match = msg.match(pattern.regex);
      if (match) {
        const amount = parseFloat(match[1].replace(/,/g, ''));
        if (!amount || amount <= 0) continue;

        const dateMatch = msg.match(DATE_IN_SMS);
        const date = dateMatch ? parseDate(dateMatch[1]) : new Date().toISOString();

        const merchantMatch = msg.match(MERCHANT_EXTRACT);
        let title = merchantMatch ? merchantMatch[1].trim() : '';
        if (!title) {
          const upiMatch = msg.match(/UPI-([A-Za-z0-9]+)/);
          title = upiMatch ? upiMatch[1] : (pattern.type === 'expense' ? 'Debit' : 'Credit');
        }

        results.push({
          id: `sms-${Date.now()}-${Math.random()}`,
          date,
          title: title.slice(0, 60),
          amount,
          type: pattern.type as 'income' | 'expense',
          category: detectCategory(title + ' ' + msg),
          bankName: pattern.bank,
          selected: true,
        });
        break;
      }
    }
  }

  // Deduplicate
  const seen = new Set<string>();
  return results.filter(t => {
    const key = `${t.amount}-${t.date.slice(0, 10)}-${t.type}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
