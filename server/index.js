const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 5000;
const SECRET_KEY = 'aeon-finance-super-secret';
const DB_PATH = path.join(__dirname, 'database.json');

app.use(cors());
app.use(express.json());

// ── Database ────────────────────────────────────────────────────────────────
function readDB() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = {
      users: [],
      transactions: [],
      banks: [
        { id: '1', name: 'HDFC Bank', icon: '🏦' },
        { id: '2', name: 'ICICI Bank', icon: '🏛️' },
        { id: '3', name: 'State Bank of India', icon: '🇮🇳' },
        { id: '4', name: 'Axis Bank', icon: '💳' },
        { id: '5', name: 'Kotak Mahindra Bank', icon: '🏧' },
        { id: '6', name: 'Bank of Baroda', icon: '🇮🇳' },
      ]
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.userId = jwt.verify(token, SECRET_KEY).userId;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// ── Twilio Infrastructure (Placeholder) ──────────────────────────────────────
const TWILIO_CONFIG = {
  accountSid: process.env.TWILIO_ACCOUNT_SID || 'ACXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
  authToken: process.env.TWILIO_AUTH_TOKEN || 'your_auth_token',
  from: process.env.TWILIO_PHONE_NUMBER || '+1234567890'
};

async function sendRealSMS(phone, message) {
  console.log(`[REAL-SMS-SIMULATION] To: +91${phone} | Msg: ${message}`);
  // To enable real SMS: 
  // 1. npm install twilio
  // 2. Uncomment below:
  /*
  const twilio = require('twilio');
  const client = new twilio(TWILIO_CONFIG.accountSid, TWILIO_CONFIG.authToken);
  try {
    await client.messages.create({ body: message, to: `+91${phone}`, from: TWILIO_CONFIG.from });
  } catch (err) { console.error('Twilio Error:', err); }
  */
}

// ── Auth ─────────────────────────────────────────────────────────────────────
app.post('/api/auth/google', (req, res) => {
  const { email, name, picture } = req.body;
  const db = readDB();
  let user = db.users.find(u => u.email === email);

  if (!user) {
    user = { 
      id: Date.now().toString(), 
      email, 
      name, 
      picture, 
      currency: 'INR', 
      isSalaried: false, 
      salariedIncome: 0, 
      connectedBanks: [],
      bankBalances: {} // { bankId: balance }
    };
    db.users.push(user);
    writeDB(db);
  }

  const token = jwt.sign({ userId: user.id }, SECRET_KEY, { expiresIn: '30d' });
  res.json({ token, user });
});

// ── Mobile OTP ───────────────────────────────────────────────────────────────
const mobileOtpStore = {}; // { phone: { otp, expires } }

app.post('/api/auth/mobile/send-otp', async (req, res) => {
  const { phone } = req.body;
  if (!phone || phone.length !== 10) return res.status(400).json({ error: 'Invalid phone number' });

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  mobileOtpStore[phone] = { otp, expires: Date.now() + 5 * 60 * 1000 };

  console.log(`[OTP] +91${phone} → ${otp}`);
  
  // Real World Trigger
  await sendRealSMS(phone, `Your Financial Architect verification code is: ${otp}. Valid for 5 minutes.`);

  res.json({ success: true, masked: `+91 ****${phone.slice(-4)}`, otp }); 
});

app.post('/api/auth/mobile/verify-otp', (req, res) => {
  const { phone, otp } = req.body;
  const stored = mobileOtpStore[phone];

  const isValid = stored && stored.otp === otp && Date.now() < stored.expires;
  if (!isValid) return res.status(400).json({ success: false, error: 'Invalid or expired OTP' });

  delete mobileOtpStore[phone];

  const db = readDB();
  const email = `${phone}@mobile.financialarchitect.in`;
  const existingUser = db.users.find(u => u.email === email);

  res.json({ success: true, isNewUser: !existingUser });
});

// ── User Profile ─────────────────────────────────────────────────────────────
app.get('/api/user/profile', authMiddleware, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

app.put('/api/user/profile', authMiddleware, (req, res) => {
  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.userId);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });

  const allowed = ['name', 'currency', 'isSalaried', 'salariedIncome', 'connectedBanks', 'bankBalances', 'picture'];
  allowed.forEach(field => {
    if (req.body[field] !== undefined) db.users[idx][field] = req.body[field];
  });
  writeDB(db);
  res.json(db.users[idx]);
});

// ── Banks ─────────────────────────────────────────────────────────────────────
app.get('/api/banks', (req, res) => {
  const db = readDB();
  res.json(db.banks);
});

const MOCK_TRANSACTIONS = {
  '1': [
    { title: 'HDFC Salary Credit', category: 'Transfer', amount: 85000, type: 'income' },
    { title: 'Swiggy Food Order', category: 'Food', amount: 650, type: 'expense' },
  ],
  '4': [
    { title: 'Axis Bank Dividend', category: 'Transfer', amount: 8000, type: 'income' },
    { title: 'BPCL Petrol', category: 'Travel', amount: 2800, type: 'expense' },
  ],
};

app.post('/api/banks/connect', authMiddleware, (req, res) => {
  const { bankId } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  const bank = db.banks.find(b => b.id === bankId);
  if (!user || !bank) return res.status(404).json({ error: 'Not found' });

  if (!user.connectedBanks.includes(bankId)) {
    user.connectedBanks.push(bankId);
    if (!user.bankBalances) user.bankBalances = {};
    // Set initial mock balance
    user.bankBalances[bankId] = (user.bankBalances[bankId] || 0) + 50000;

    const mockTxns = MOCK_TRANSACTIONS[bankId] || [];
    const now = new Date();
    mockTxns.forEach((tx, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() - i * 2);
      db.transactions.push({
        id: `${bankId}-${Date.now()}-${i}`,
        userId: user.id,
        bankName: bank.name,
        bankId: bank.id,
        status: 'approved',
        date: d.toISOString(),
        ...tx
      });
      // Adjust balance based on mock
      if (tx.type === 'income') user.bankBalances[bankId] += tx.amount;
      else user.bankBalances[bankId] -= tx.amount;
    });
    writeDB(db);
  }
  res.json({ success: true, user });
});

app.post('/api/banks/disconnect', authMiddleware, (req, res) => {
  const { bankId } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.connectedBanks = user.connectedBanks.filter(id => id !== bankId);
  if (user.bankBalances) delete user.bankBalances[bankId];
  db.transactions = db.transactions.filter(t => !(t.userId === req.userId && (t.bankId === bankId || t.bankName === bankId)));
  writeDB(db);

  res.json({ success: true, connectedBanks: user.connectedBanks });
});

// ── Transactions ──────────────────────────────────────────────────────────────
app.get('/api/transactions', authMiddleware, (req, res) => {
  const db = readDB();
  const txns = db.transactions
    .filter(t => t.userId === req.userId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  res.json(txns);
});

app.post('/api/transactions', authMiddleware, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });

  let { bankName, amount, type } = req.body;
  if (!bankName) bankName = 'Cash';

  // 1. Find or Create Bank dynamically
  let bank = db.banks.find(b => b.name.toLowerCase() === bankName.toLowerCase());
  if (!bank && bankName !== 'Cash') {
    bank = { id: Date.now().toString(), name: bankName, icon: '🏛️' };
    db.banks.push(bank);
    console.log(`[DYNAMIC-BANK] New bank discovered: ${bankName}`);
  }

  // 2. Ensure user is "connected" to this bank
  if (bank && !user.connectedBanks.includes(bank.id)) {
    user.connectedBanks.push(bank.id);
  }

  // 3. Update Bank Balance
  if (!user.bankBalances) user.bankBalances = {};
  const bId = bank ? bank.id : 'cash';
  const currentBal = user.bankBalances[bId] || 0;
  user.bankBalances[bId] = type === 'income' ? currentBal + amount : currentBal - amount;

  const newTx = {
    ...req.body,
    id: `tx-${Date.now()}`,
    userId: req.userId,
    bankId: bank ? bank.id : 'cash',
    bankName: bank ? bank.name : 'Cash',
    date: req.body.date || new Date().toISOString(),
    status: req.body.status || 'approved'
  };

  db.transactions.unshift(newTx);
  writeDB(db);
  res.json({ success: true, transaction: newTx, user });
});

// ── QR Session ─────────────────────────────────────────────────────────────────
const qrSessions = {};

app.get('/api/qr/session', (req, res) => {
  const sessionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  qrSessions[sessionId] = { createdAt: Date.now(), expiresAt: Date.now() + 30000, userId: null };
  res.json({ sessionId, expiresAt: qrSessions[sessionId].expiresAt });
});

// ── Android Automated Ingestion ──────────────────────────────────────────────
app.post('/api/ingest', (req, res) => {
  const { deviceToken, transaction, bodyHash } = req.body;
  if (!deviceToken || !transaction) return res.status(400).json({ error: 'Missing data' });

  const db = readDB();
  const user = db.users.find(u => u.deviceToken === deviceToken);
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid Device Token' });
  }

  // Duplicate Check (by bodyHash)
  const isDuplicate = db.transactions.some(tx => tx.userId === user.id && tx.bodyHash === bodyHash);
  if (isDuplicate) {
    return res.status(200).json({ status: 'ignored', message: 'Duplicate transaction' });
  }

  // Create Transaction
  const newTx = {
    id: Date.now().toString(),
    userId: user.id,
    title: transaction.title,
    amount: parseFloat(transaction.amount),
    type: transaction.type,
    category: transaction.category || 'Other',
    bankName: transaction.bankName,
    date: transaction.date || new Date().toISOString(),
    status: 'approved',
    bodyHash: bodyHash
  };

  db.transactions.push(newTx);

  // Update Bank Balance
  if (!user.bankBalances) user.bankBalances = {};
  const currentBalance = user.bankBalances[transaction.bankName] || 0;
  
  if (transaction.type === 'income') {
    user.bankBalances[transaction.bankName] = currentBalance + newTx.amount;
  } else {
    user.bankBalances[transaction.bankName] = currentBalance - newTx.amount;
  }

  writeDB(db);
  res.json({ status: 'success', transaction: newTx });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🏗️  Financial Architect Server running on port ${PORT}`);
  console.log(`   Local API: http://localhost:${PORT}/api`);
  console.log(`   Network API: http://your-ip:${PORT}/api (for Android)`);
});
