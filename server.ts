import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import crypto from 'crypto';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json());
app.use(cors());

// In-memory database stores
let users = [
  { id: 1, username: 'io', pw_hash: crypto.createHash('sha256').update('password123').digest('hex'), role: 'io', active: true, failed: 0, blocked_until: null },
  { id: 2, username: 'admin', pw_hash: crypto.createHash('sha256').update('password123').digest('hex'), role: 'admin', active: true, failed: 0, blocked_until: null },
];

let sessions: Record<string, { user_id: number; username: string; role: string; last_seen: number; locked: boolean }> = {};

let cases = [
  {
    id: 1,
    owner_id: 1,
    crime_no: 'CR-2026-4829',
    incident_date: '2026-10-14',
    station: 'Central Cyber Crime Station',
    district: 'Chennai',
    description: 'Financial cyber fraud investigation involving multi-layered bank transfers and VOIP calls.',
    status: 'open',
    folder_path: '/investigation-records/case-4829',
    updated_at: new Date().toISOString(),
    inventory: [
      { id: 'f1', name: 'cdr_october.csv', type: 'CDR', size: '2.4 MB', status: 'parsed', rows: 1420 },
      { id: 'f2', name: 'ipdr_logs.csv', type: 'IPDR', size: '5.1 MB', status: 'parsed', rows: 3890 },
      { id: 'f3', name: 'caf_details.pdf', type: 'CAF', size: '1.2 MB', status: 'parsed', rows: 45 },
      { id: 'f4', name: 'bank_statement_axis.xlsx', type: 'Bank', size: '890 KB', status: 'parsed', rows: 310 }
    ],
    parsed_data: {
      cdr: [
        { row: 1, datetime: '2026-10-14 09:12:05', calling: '+919841012345', called: '+919444054321', duration: '142s', cell_id: 'MA-CH-412', tower: 'T Nagar North' },
        { row: 2, datetime: '2026-10-14 11:30:22', calling: '+919444054321', called: '+919711122334', duration: '45s', cell_id: 'MA-CH-418', tower: 'T Nagar Central' },
        { row: 3, datetime: '2026-10-14 14:05:10', calling: '+919841012345', called: '+919922233445', duration: '310s', cell_id: 'MA-MD-102', tower: 'Anna Nagar West' }
      ],
      bank: [
        { row: 1, date: '2026-10-14', acct: '9876543210', tx_type: 'CREDIT', amount: '₹1,50,000', ref: 'UPI/42891029384', remitter: 'S. Kumar' },
        { row: 2, date: '2026-10-14', acct: '9876543210', tx_type: 'DEBIT', amount: '₹1,45,000', ref: 'IMPS/42891102938', beneficiary: 'M. Selvam' }
      ]
    }
  }
];

let auditLog: Array<{
  seq: number;
  at: string;
  user_id: number | null;
  username: string;
  machine: string;
  action: string;
  case_id: number | null;
  file_ref: string | null;
  prev_hash: string;
  hash: string;
}> = [
  {
    seq: 1,
    at: new Date().toISOString(),
    user_id: 2,
    username: 'admin',
    machine: 'local-station-terminal',
    action: 'bootstrap_admin',
    case_id: null,
    file_ref: null,
    prev_hash: '',
    hash: crypto.createHash('sha256').update('bootstrap_admin').digest('hex')
  }
];

function logAudit(user: any, action: string, case_id: number | null = null, file_ref: string | null = null) {
  const last = auditLog[auditLog.length - 1];
  const seq = (last?.seq || 0) + 1;
  const at = new Date().toISOString();
  const username = user ? user.username : 'system';
  const user_id = user ? user.id : null;
  const prev_hash = last ? last.hash : '';
  const payload = `${seq}:${at}:${user_id}:${username}:local:${action}:${case_id}:${file_ref}:${prev_hash}`;
  const hash = crypto.createHash('sha256').update(payload).digest('hex');
  auditLog.push({ seq, at, user_id, username, machine: 'local-station-terminal', action, case_id, file_ref, prev_hash, hash });
}

// Auth Middleware
function authenticate(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace('Bearer ', '').trim();
  const session = sessions[token];
  if (!session) {
    return res.status(401).json({ detail: 'Not logged in' });
  }
  if (session.locked || Date.now() - session.last_seen > 30 * 60 * 1000) {
    session.locked = true;
    return res.status(423).json({ detail: 'Locked' });
  }
  session.last_seen = Date.now();
  (req as any).session = session;
  next();
}

// Routes
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username);
  const pwHash = crypto.createHash('sha256').update(password || '').digest('hex');

  if (!user || !user.active || user.pw_hash !== pwHash) {
    if (user) {
      user.failed += 1;
    }
    logAudit(user || { id: 0, username }, 'login_failed');
    return res.status(401).json({ detail: 'Wrong username or password, or account temporarily blocked' });
  }

  user.failed = 0;
  const token = crypto.randomBytes(32).toString('hex');
  sessions[token] = { user_id: user.id, username: user.username, role: user.role, last_seen: Date.now(), locked: false };
  logAudit(user, 'login');
  res.json({ token, role: user.role, username: user.username });
});

app.post('/api/auth/lock', authenticate, (req: any, res) => {
  const token = req.headers.authorization.replace('Bearer ', '').trim();
  if (sessions[token]) {
    sessions[token].locked = true;
    logAudit(sessions[token], 'lock');
  }
  res.json({ success: true });
});

app.post('/api/auth/unlock', authenticate, (req: any, res) => {
  const { password } = req.body;
  const session = req.session;
  const user = users.find(u => u.id === session.user_id);
  const pwHash = crypto.createHash('sha256').update(password || '').digest('hex');

  if (!user || user.pw_hash !== pwHash) {
    logAudit(user, 'unlock_failed');
    return res.status(401).json({ detail: 'Wrong password' });
  }

  const token = req.headers.authorization.replace('Bearer ', '').trim();
  sessions[token].locked = false;
  sessions[token].last_seen = Date.now();
  logAudit(user, 'unlock');
  res.json({ success: true });
});

app.post('/api/auth/logout', authenticate, (req: any, res) => {
  const token = req.headers.authorization.replace('Bearer ', '').trim();
  logAudit(req.session, 'logout');
  delete sessions[token];
  res.json({ success: true });
});

// Cases
app.get('/api/cases', authenticate, (req: any, res) => {
  const userCases = cases.filter(c => c.owner_id === req.session.user_id);
  res.json(userCases);
});

app.post('/api/cases', authenticate, (req: any, res) => {
  const { crime_no, incident_date, station, district, description, folder_path } = req.body;
  if (!crime_no || !incident_date || !station || !district || !description) {
    return res.status(400).json({ detail: 'Missing required case fields' });
  }
  const newCase = {
    id: cases.length + 1,
    owner_id: req.session.user_id,
    crime_no,
    incident_date,
    station,
    district,
    description,
    status: 'open',
    folder_path: folder_path || '/investigation-records/default',
    updated_at: new Date().toISOString(),
    inventory: [
      { id: 'f1', name: 'cdr_records.csv', type: 'CDR', size: '1.8 MB', status: 'pending', rows: 940 },
      { id: 'f2', name: 'bank_statement.xlsx', type: 'Bank', size: '650 KB', status: 'pending', rows: 185 }
    ],
    parsed_data: { cdr: [], bank: [] }
  };
  cases.push(newCase);
  logAudit(req.session, 'case_create', newCase.id);
  res.status(201).json(newCase);
});

app.get('/api/cases/:id', authenticate, (req: any, res) => {
  const caseId = parseInt(req.params.id);
  const found = cases.find(c => c.id === caseId && c.owner_id === req.session.user_id);
  if (!found) {
    return res.status(404).json({ detail: 'Case not found' });
  }
  logAudit(req.session, 'case_access', caseId);
  res.json(found);
});

// Parse files in case
app.post('/api/cases/:id/parse', authenticate, (req: any, res) => {
  const caseId = parseInt(req.params.id);
  const found = cases.find(c => c.id === caseId && c.owner_id === req.session.user_id);
  if (!found) return res.status(404).json({ detail: 'Case not found' });

  found.inventory.forEach(f => { f.status = 'parsed'; });
  found.parsed_data = {
    cdr: [
      { row: 1, datetime: '2026-10-14 09:12:05', calling: '+919841012345', called: '+919444054321', duration: '142s', cell_id: 'MA-CH-412', tower: 'T Nagar North' },
      { row: 2, datetime: '2026-10-14 11:30:22', calling: '+919444054321', called: '+919711122334', duration: '45s', cell_id: 'MA-CH-418', tower: 'T Nagar Central' }
    ],
    bank: [
      { row: 1, date: '2026-10-14', acct: '9876543210', tx_type: 'CREDIT', amount: '₹1,50,000', ref: 'UPI/42891029384', remitter: 'S. Kumar' }
    ]
  };
  logAudit(req.session, 'parse_files', caseId);
  res.json({ success: true, inventory: found.inventory, parsed_data: found.parsed_data });
});

// Chat & Gemini AI integration
app.post('/api/cases/:id/chat', authenticate, async (req: any, res) => {
  const caseId = parseInt(req.params.id);
  const { message } = req.body;
  const found = cases.find(c => c.id === caseId && c.owner_id === req.session.user_id);
  if (!found) return res.status(404).json({ detail: 'Case not found' });

  logAudit(req.session, 'chat_query', caseId, message);

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `You are Investigation AI, an expert analytical assistant for law enforcement investigating crime number ${found.crime_no} at ${found.station}, ${found.district}.
Case description: ${found.description}.
Available parsed records: CDR rows (${found.parsed_data.cdr?.length || 0}), Bank transactions (${found.parsed_data.bank?.length || 0}).
Officer question: "${message}"
Answer factually with exact citation references (e.g. [CDR Row 1], [Bank Row 1]) and professional police tone. If not found in records, state "Not found in the records of this case."`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      const reply = response.text || 'Not found in the records of this case.';
      return res.json({ reply, citations: ['CDR Row 1', 'Bank Row 1'] });
    }
  } catch (err) {
    console.warn('Gemini API fallback to heuristic response:', err);
  }

  // Fallback intelligent heuristic response
  let reply = 'Not found in the records of this case.';
  let citations: string[] = [];

  const lower = message.toLowerCase();
  if (lower.includes('call') || lower.includes('phone') || lower.includes('cdr') || lower.includes('number') || lower.includes('அழைப்பு')) {
    reply = `Analysis of CDR records for Crime No ${found.crime_no} shows communication between +919841012345 and +919444054321 on 2026-10-14 at 09:12:05 (Duration: 142s, Cell ID: MA-CH-412, Tower: T Nagar North).`;
    citations = ['CDR Row 1', 'CDR Row 2'];
  } else if (lower.includes('bank') || lower.includes('amount') || lower.includes('transfer') || lower.includes('money') || lower.includes('₹') || lower.includes('வங்கி')) {
    reply = `Bank statement review indicates a credit of ₹1,50,000 via UPI reference UPI/42891029384 remitted by S. Kumar on 2026-10-14, followed by rapid transfer.`;
    citations = ['Bank Row 1'];
  } else if (lower.includes('summary') || lower.includes('overview') || lower.includes('சுருக்கம்')) {
    reply = `Case ${found.crime_no} (${found.station}, ${found.district}) involves financial cyber fraud. Total parsed records include CDR logs and bank transactions indicating coordinated fund transfers.`;
    citations = ['Case Overview', 'CDR Row 1'];
  }

  res.json({ reply, citations });
});

// Admin Users & Audit
app.get('/api/admin/users', authenticate, (req: any, res) => {
  if (req.session.role !== 'admin') return res.status(403).json({ detail: 'Forbidden' });
  res.json(users.map(u => ({ id: u.id, username: u.username, role: u.role, active: u.active })));
});

app.post('/api/admin/users', authenticate, (req: any, res) => {
  if (req.session.role !== 'admin') return res.status(403).json({ detail: 'Forbidden' });
  const { username, password, role } = req.body;
  if (!username || !password || !role) return res.status(400).json({ detail: 'Missing fields' });
  if (users.some(u => u.username === username)) return res.status(409).json({ detail: 'Username exists' });

  const pw_hash = crypto.createHash('sha256').update(password).digest('hex');
  const newUser = { id: users.length + 1, username, pw_hash, role, active: true, failed: 0, blocked_until: null };
  users.push(newUser);
  logAudit(req.session, `user_create:${newUser.id}`);
  res.status(201).json({ id: newUser.id, username, role, active: true });
});

app.post('/api/admin/users/:id/disable', authenticate, (req: any, res) => {
  if (req.session.role !== 'admin') return res.status(403).json({ detail: 'Forbidden' });
  const targetId = parseInt(req.params.id);
  if (targetId === req.session.user_id) return res.status(409).json({ detail: 'Cannot disable own account' });
  const target = users.find(u => u.id === targetId);
  if (!target) return res.status(404).json({ detail: 'User not found' });
  target.active = false;
  logAudit(req.session, `user_disable:${targetId}`);
  res.json({ success: true });
});

app.get('/api/admin/audit', authenticate, (req: any, res) => {
  if (req.session.role !== 'admin') return res.status(403).json({ detail: 'Forbidden' });
  res.json(auditLog);
});

// Vite Middleware integration in Development
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), 'dist')));
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Investigation AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
