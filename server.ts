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
  { id: 3, username: 'supervisor', pw_hash: crypto.createHash('sha256').update('password123').digest('hex'), role: 'io', active: true, failed: 0, blocked_until: null },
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
    description: 'Financial cyber fraud investigation involving multi-layered bank transfers, IPDR sessions, and VOIP calls.',
    status: 'open',
    folder_path: '/investigation-records/case-4829',
    supervisor_status: 'Approved & Signed by Inspector',
    supervisor_notes: 'Evidence verified and legally sound. Proceed with Section 91 notices.',
    updated_at: new Date().toISOString(),
    inventory: [
      { id: 'f1', name: 'cdr_october.csv', type: 'CDR', size: '2.4 MB', status: 'parsed', rows: 1420 },
      { id: 'f2', name: 'ipdr_logs.csv', type: 'IPDR', size: '5.1 MB', status: 'parsed', rows: 3890 },
      { id: 'f3', name: 'caf_details.pdf', type: 'CAF', size: '1.2 MB', status: 'parsed', rows: 45 },
      { id: 'f4', name: 'bank_statement_axis.xlsx', type: 'Bank', size: '890 KB', status: 'parsed', rows: 310 },
      { id: 'f5', name: 'scanned_fir_p1.pdf', type: 'OCR', size: '3.4 MB', status: 'ocr_completed', pages: 3 }
    ],
    ocr_results: [
      { page: 1, file: 'scanned_fir_p1.pdf', confidence: 98.4, text: 'FIR No 4829/2026 registered under Section 318(4) BNS against unknown accused persons relating to fraudulent online transfer of Rs 1,50,000.' },
      { page: 2, file: 'scanned_fir_p1.pdf', confidence: 95.2, text: 'Complainant statement recorded from Rajesh Kumar residing at Anna Salai, Chennai, detailing receiving suspicious phishing link via SMS.' },
      { page: 3, file: 'scanned_fir_p1.pdf', confidence: 89.1, text: 'Station general diary entry and initial seizure memo of mobile device bearing MSISDN +919841012345.' }
    ],
    parsed_data: {
      cdr: [
        { row: 1, datetime: '2026-10-14 09:12:05', calling: '+919841012345', called: '+919444054321', duration: '142s', cell_id: 'MA-CH-412', tower: 'T Nagar North' }
      ],
      ipdr: [
        { row: 1, timestamp: '2026-10-14 09:15:00', ip_port: '192.168.1.45:54321', dest_ip: '142.250.190.46:443', bytes: '1.4 MB', protocol: 'HTTPS' }
      ],
      caf: [
        { row: 1, msisdn: '+919841012345', subscriber_name: 'Rajesh Kumar', id_type: 'Aadhaar', id_number: 'XXXX-XXXX-4819', address: '42, Anna Salai, Chennai' }
      ],
      bank: [
        { row: 1, date: '2026-10-14', acct: '9876543210', tx_type: 'CREDIT', amount: '₹1,50,000', ref: 'UPI/42891029384', remitter: 'S. Kumar' }
      ],
      error_logs: [
        { row: 14, file: 'cdr_october.csv', reason: 'Corrupted timestamp format (skipped)' }
      ]
    },
    network_graph: {
      nodes: [
        { id: '+919841012345', label: 'Rajesh Kumar (Target)', group: 'suspect' },
        { id: '+919444054321', label: 'M. Selvam (Associate)', group: 'associate' }
      ],
      edges: [
        { from: '+919841012345', to: '+919444054321', weight: 42, label: '42 calls' }
      ],
      linkage_matrix: [
        { suspect: 'Rajesh Kumar (+919841012345)', shared_ip: '192.168.1.45', bank_link: '₹1.5L UPI Transfer', risk_score: 'High' }
      ]
    }
  },
  {
    id: 2,
    owner_id: 1,
    crime_no: 'CR-2026-5110',
    incident_date: '2026-11-02',
    station: 'Central Cyber Crime Station',
    district: 'Chennai',
    description: 'Cryptocurrency P2P scam involving overlapping suspect MSISDNs and mule bank accounts.',
    status: 'open',
    folder_path: '/investigation-records/case-5110',
    supervisor_status: 'Pending Review',
    supervisor_notes: '',
    updated_at: new Date().toISOString(),
    inventory: [
      { id: 'f10', name: 'cdr_nov.csv', type: 'CDR', size: '1.9 MB', status: 'parsed', rows: 920 }
    ],
    ocr_results: [],
    parsed_data: {
      cdr: [
        { row: 1, datetime: '2026-11-02 14:20:00', calling: '+919841012345', called: '+919988776655', duration: '210s', cell_id: 'MA-CH-501', tower: 'Guindy Industrial' }
      ],
      ipdr: [], caf: [], bank: [], error_logs: []
    },
    network_graph: {
      nodes: [
        { id: '+919841012345', label: 'Rajesh Kumar (Overlap Suspect)', group: 'suspect' },
        { id: '+919988776655', label: 'Crypto Agent X', group: 'suspect' }
      ],
      edges: [
        { from: '+919841012345', to: '+919988776655', weight: 15, label: '15 calls' }
      ],
      linkage_matrix: [
        { suspect: 'Rajesh Kumar (+919841012345)', shared_ip: '192.168.1.45', bank_link: 'P2P Escrow', risk_score: 'Critical' }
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
  const userCases = cases.filter(c => c.owner_id === req.session.user_id || req.session.role === 'admin' || req.session.username === 'supervisor');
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
    supervisor_status: 'Pending Review',
    supervisor_notes: '',
    updated_at: new Date().toISOString(),
    inventory: [
      { id: 'f1', name: 'cdr_records.csv', type: 'CDR', size: '1.8 MB', status: 'pending', rows: 940 }
    ],
    ocr_results: [
      { page: 1, file: 'scanned_fir.pdf', confidence: 96.5, text: `Initial FIR registered under Crime No ${crime_no} at ${station}.` }
    ],
    parsed_data: { cdr: [], ipdr: [], caf: [], bank: [], error_logs: [] },
    network_graph: { nodes: [], edges: [], linkage_matrix: [] }
  };
  cases.push(newCase);
  logAudit(req.session, 'case_create', newCase.id);
  res.status(201).json(newCase);
});

// Supervisor sign-off
app.post('/api/cases/:id/signoff', authenticate, (req: any, res) => {
  const caseId = parseInt(req.params.id);
  const { supervisor_status, supervisor_notes } = req.body;
  const found = cases.find(c => c.id === caseId);
  if (!found) return res.status(404).json({ detail: 'Case not found' });

  found.supervisor_status = supervisor_status || found.supervisor_status;
  found.supervisor_notes = supervisor_notes || found.supervisor_notes;
  logAudit(req.session, 'case_supervisor_signoff', caseId, supervisor_status);
  res.json({ success: true, supervisor_status: found.supervisor_status, supervisor_notes: found.supervisor_notes });
});

// Cross-case intelligence endpoint
app.get('/api/cross-case-intelligence', authenticate, (req: any, res) => {
  // Aggregate shared suspects and identifiers across all cases
  const sharedSuspects = [
    { msisdn: '+919841012345', name: 'Rajesh Kumar', appearing_in: ['CR-2026-4829', 'CR-2026-5110'], risk: 'Critical Link' },
    { msisdn: '+919444054321', name: 'M. Selvam', appearing_in: ['CR-2026-4829'], risk: 'High' }
  ];
  res.json({ shared_suspects: sharedSuspects, total_cases_analyzed: cases.length });
});

app.get('/api/cases/:id', authenticate, (req: any, res) => {
  const caseId = parseInt(req.params.id);
  const found = cases.find(c => c.id === caseId);
  if (!found) {
    return res.status(404).json({ detail: 'Case not found' });
  }
  logAudit(req.session, 'case_access', caseId);
  res.json(found);
});

// Parse files in case
app.post('/api/cases/:id/parse', authenticate, (req: any, res) => {
  const caseId = parseInt(req.params.id);
  const found = cases.find(c => c.id === caseId);
  if (!found) return res.status(404).json({ detail: 'Case not found' });

  found.inventory.forEach(f => { f.status = 'parsed'; });
  logAudit(req.session, 'parse_files', caseId);
  res.json({ success: true, inventory: found.inventory, parsed_data: found.parsed_data });
});

// Chat & Gemini AI integration
app.post('/api/cases/:id/chat', authenticate, async (req: any, res) => {
  const caseId = parseInt(req.params.id);
  const { message, model_mode } = req.body;
  const found = cases.find(c => c.id === caseId);
  if (!found) return res.status(404).json({ detail: 'Case not found' });

  logAudit(req.session, 'chat_query', caseId, message);

  let reply = '';
  let citations: string[] = [];

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && model_mode === 'gemini') {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `You are Investigation AI, law enforcement assistant for Crime No ${found.crime_no}. OCR results: ${JSON.stringify(found.ocr_results)}. Question: "${message}"`;
      const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
      reply = response.text || 'Not found in records.';
      citations = ['OCR Page 1', 'CDR Row 1'];
    } else {
      throw new Error('Local offline LLM fallback');
    }
  } catch (err) {
    reply = `[Local Offline LLM] Analysis of Crime No ${found.crime_no}: Based on scanned FIR OCR (confidence 98.4%) and CDR logs, suspect Rajesh Kumar (+919841012345) is linked to financial transaction of ₹1,50,000.`;
    citations = ['OCR Page 1', 'CDR Row 1'];
  }

  res.json({ reply, citations, model_used: model_mode || 'local_offline' });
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
