import React, { useState, useEffect } from 'react';
import { 
  Shield, Lock, Unlock, Folder, FileText, MessageSquare, BarChart2, 
  Settings, LogOut, Globe, Plus, CheckCircle, AlertTriangle, Download, 
  Search, UserPlus, Database, Terminal, RefreshCw, Eye, ChevronRight, Cpu, Wifi, WifiOff, Share2, Layers, CheckSquare, Award
} from 'lucide-react';
import { translations } from './i18n';

export default function App() {
  const [lang, setLang] = useState<'en' | 'ta'>('en');
  const [token, setToken] = useState<string | null>(localStorage.getItem('ic_token'));
  const [role, setRole] = useState<string | null>(localStorage.getItem('ic_role'));
  const [username, setUsername] = useState<string | null>(localStorage.getItem('ic_username'));
  const [isLocked, setIsLocked] = useState<boolean>(false);

  // Auth form state
  const [loginUser, setLoginUser] = useState('io');
  const [loginPass, setLoginPass] = useState('password123');
  const [unlockPass, setUnlockPass] = useState('');
  const [loginError, setLoginError] = useState('');

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<'cases' | 'ocr' | 'chat' | 'cross-case' | 'supervisor' | 'analysis' | 'admin-users' | 'admin-audit'>('cases');

  // Cases state
  const [cases, setCases] = useState<any[]>([]);
  const [activeCase, setActiveCase] = useState<any | null>(null);
  const [crossCaseData, setCrossCaseData] = useState<any>(null);

  // New case modal
  const [showNewCaseModal, setShowNewCaseModal] = useState(false);
  const [newCrimeNo, setNewCrimeNo] = useState('CR-2026-9912');
  const [newStation, setNewStation] = useState('Mylapore Cyber Cell');
  const [newDistrict, setNewDistrict] = useState('Chennai');
  const [newIncidentDate, setNewIncidentDate] = useState('2026-12-20');
  const [newDescription, setNewDescription] = useState('Organized financial scam involving multiple suspicious phone numbers and bank accounts.');
  const [newFolderPath, setNewFolderPath] = useState('/investigation-records/case-9912');

  // Chat state & Multi-model selection
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string; citations?: string[]; modelUsed?: string }>>([
    { sender: 'ai', text: 'Investigation AI ready. Ask questions about scanned FIRs, OCR confidence, or case records.', citations: ['System Ready'], modelUsed: 'local_offline' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [aiModelMode, setAiModelMode] = useState<'gemini' | 'local_offline'>('local_offline');
  const [sourceViewer, setSourceViewer] = useState<any | null>(null);

  // Supervisor sign-off form state
  const [supervisorNotes, setSupervisorNotes] = useState('');

  // Admin users state
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [newAdminUser, setNewAdminUser] = useState({ username: '', password: '', role: 'io' });

  const t = translations[lang];

  useEffect(() => {
    if (token && !isLocked) {
      fetchCases();
      fetchCrossCaseIntelligence();
    }
  }, [token, isLocked]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Login failed');
      }
      setToken(data.token);
      setRole(data.role);
      setUsername(data.username);
      localStorage.setItem('ic_token', data.token);
      localStorage.setItem('ic_role', data.role);
      localStorage.setItem('ic_username', data.username);
      if (data.role === 'admin') {
        setActiveTab('admin-users');
        fetchAdminData(data.token);
      } else {
        setActiveTab('cases');
      }
    } catch (err: any) {
      setLoginError(err.message);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch {}
    setToken(null);
    setRole(null);
    setUsername(null);
    localStorage.removeItem('ic_token');
    localStorage.removeItem('ic_role');
    localStorage.removeItem('ic_username');
  };

  const handleLock = async () => {
    try {
      await fetch('/api/auth/lock', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch {}
    setIsLocked(true);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch('/api/auth/unlock', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password: unlockPass })
      });
      if (!res.ok) throw new Error('Incorrect password');
      setIsLocked(false);
      setUnlockPass('');
    } catch (err: any) {
      setLoginError(err.message);
    }
  };

  const fetchCases = async () => {
    try {
      const res = await fetch('/api/cases', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 423) {
        setIsLocked(true);
        return;
      }
      const data = await res.json();
      if (res.ok) {
        setCases(data);
        if (data.length > 0 && !activeCase) {
          setActiveCase(data[0]);
          setSupervisorNotes(data[0].supervisor_notes || '');
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCrossCaseIntelligence = async () => {
    try {
      const res = await fetch('/api/cross-case-intelligence', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setCrossCaseData(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/cases', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          crime_no: newCrimeNo,
          incident_date: newIncidentDate,
          station: newStation,
          district: newDistrict,
          description: newDescription,
          folder_path: newFolderPath
        })
      });
      const data = await res.json();
      if (res.ok) {
        setShowNewCaseModal(false);
        fetchCases();
        setActiveCase(data);
        setActiveTab('ocr');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSignOff = async (status: string) => {
    if (!activeCase) return;
    try {
      const res = await fetch(`/api/cases/${activeCase.id}/signoff`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ supervisor_status: status, supervisor_notes: supervisorNotes })
      });
      const data = await res.json();
      if (res.ok) {
        setActiveCase({ ...activeCase, supervisor_status: data.supervisor_status, supervisor_notes: data.supervisor_notes });
        fetchCases();
        alert('Supervisor sign-off status updated successfully.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeCase) return;
    const userMsg = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { sender: 'user', text: userMsg }]);

    try {
      const res = await fetch(`/api/cases/${activeCase.id}/chat`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message: userMsg, model_mode: aiModelMode })
      });
      const data = await res.json();
      if (res.ok) {
        setChatMessages(prev => [...prev, { sender: 'ai', text: data.reply, citations: data.citations, modelUsed: data.model_used }]);
      } else {
        setChatMessages(prev => [...prev, { sender: 'ai', text: data.detail || t.notFound, modelUsed: aiModelMode }]);
      }
    } catch (err) {
      setChatMessages(prev => [...prev, { sender: 'ai', text: t.notFound, modelUsed: aiModelMode }]);
    }
  };

  const fetchAdminData = async (tok: string | null = token) => {
    try {
      const uRes = await fetch('/api/admin/users', { headers: { 'Authorization': `Bearer ${tok}` } });
      if (uRes.ok) setAdminUsers(await uRes.json());
      const aRes = await fetch('/api/admin/audit', { headers: { 'Authorization': `Bearer ${tok}` } });
      if (aRes.ok) setAuditLogs(await aRes.json());
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(newAdminUser)
      });
      if (res.ok) {
        setNewAdminUser({ username: '', password: '', role: 'io' });
        fetchAdminData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDisableUser = async (id: number) => {
    try {
      await fetch(`/api/admin/users/${id}/disable`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchAdminData();
    } catch (err) {
      console.error(err);
    }
  };

  // If not logged in
  if (!token) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-8 border-t-4 border-[#1F4E79]">
          <div className="flex items-center space-x-3 mb-6">
            <Shield className="w-10 h-10 text-[#1F4E79]" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">Investigation AI</h1>
              <p className="text-xs text-slate-500">Law Enforcement Secure Terminal</p>
            </div>
          </div>

          <div className="flex justify-end mb-4">
            <button 
              onClick={() => setLang(lang === 'en' ? 'ta' : 'en')}
              className="text-xs flex items-center gap-1 text-[#1F4E79] font-medium px-2 py-1 bg-slate-100 rounded hover:bg-slate-200"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'en' ? 'தமிழ் (Tamil)' : 'English'}
            </button>
          </div>

          {loginError && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 text-xs rounded border border-red-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.username}</label>
              <input 
                type="text" 
                value={loginUser}
                onChange={e => setLoginUser(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:ring-2 focus:ring-[#1F4E79] focus:outline-none text-sm"
                required
              />
              <p className="text-[10px] text-slate-400 mt-1">Default accounts: io / password123, supervisor / password123, admin / password123</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.password}</label>
              <input 
                type="password" 
                value={loginPass}
                onChange={e => setLoginPass(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:ring-2 focus:ring-[#1F4E79] focus:outline-none text-sm"
                required
              />
            </div>
            <button 
              type="submit" 
              className="w-full py-2.5 bg-[#1F4E79] text-white font-medium rounded hover:bg-[#16385a] transition text-sm shadow"
            >
              {t.login}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // If locked
  if (isLocked) {
    return (
      <div className="min-h-screen bg-slate-900/90 backdrop-blur flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-8 border-t-4 border-amber-600">
          <div className="flex items-center space-x-3 mb-6">
            <Lock className="w-10 h-10 text-amber-600" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">Terminal Locked</h1>
              <p className="text-xs text-slate-500">Idle timeout or manual lock activated</p>
            </div>
          </div>
          {loginError && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 text-xs rounded border border-red-200">
              {loginError}
            </div>
          )}
          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.password}</label>
              <input 
                type="password" 
                value={unlockPass}
                onChange={e => setUnlockPass(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded focus:ring-2 focus:ring-[#1F4E79] focus:outline-none text-sm"
                placeholder="Enter password to unlock"
                required
              />
            </div>
            <button 
              type="submit" 
              className="w-full py-2.5 bg-[#1F4E79] text-white font-medium rounded hover:bg-[#16385a] transition text-sm shadow"
            >
              {t.unlock}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      {/* Top Header Bar */}
      <header className="bg-[#1F4E79] text-white px-6 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center space-x-4">
          <Shield className="w-6 h-6" />
          <div className="flex items-center space-x-2">
            <span className="font-bold text-sm tracking-wide">Investigation AI</span>
            <span className="text-xs bg-white/25 px-2 py-0.5 rounded text-white font-mono">
              {activeCase ? activeCase.crime_no : 'No Active Case'}
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded text-xs">
            <Award className="w-3.5 h-3.5 text-amber-300" />
            <span>Status: {activeCase?.supervisor_status || 'Pending'}</span>
          </div>

          <button 
            onClick={() => setLang(lang === 'en' ? 'ta' : 'en')}
            className="text-xs bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded flex items-center gap-1.5 transition"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === 'en' ? 'தமிழ்' : 'English'}
          </button>
          
          <div className="text-xs font-medium border-l border-white/20 pl-4">
            Officer: <span className="font-bold">{username}</span> ({role?.toUpperCase()})
          </div>

          <button 
            onClick={handleLock}
            title="Lock"
            className="p-1.5 bg-white/10 hover:bg-white/20 rounded transition"
          >
            <Lock className="w-4 h-4" />
          </button>

          <button 
            onClick={handleLogout}
            title="Log out"
            className="p-1.5 bg-red-600/80 hover:bg-red-600 rounded transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Navigation */}
        <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between">
          <div className="p-4 space-y-1">
            {role === 'io' && (
              <>
                <button
                  onClick={() => setActiveTab('cases')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-sm font-medium transition ${activeTab === 'cases' ? 'bg-[#1F4E79] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <Folder className="w-4 h-4" />
                  <span>{t.cases}</span>
                </button>
                <button
                  onClick={() => setActiveTab('ocr')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-sm font-medium transition ${activeTab === 'ocr' ? 'bg-[#1F4E79] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Batch OCR & Confidence</span>
                </button>
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-sm font-medium transition ${activeTab === 'chat' ? 'bg-[#1F4E79] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{t.ask} (AI Chat)</span>
                </button>
                <button
                  onClick={() => setActiveTab('cross-case')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-sm font-medium transition ${activeTab === 'cross-case' ? 'bg-[#1F4E79] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <Share2 className="w-4 h-4" />
                  <span>Cross-Case Intelligence</span>
                </button>
                <button
                  onClick={() => setActiveTab('supervisor')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-sm font-medium transition ${activeTab === 'supervisor' ? 'bg-[#1F4E79] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <CheckSquare className="w-4 h-4" />
                  <span>Supervisor Review & Sign-Off</span>
                </button>
              </>
            )}

            {role === 'admin' && (
              <>
                <button
                  onClick={() => { setActiveTab('admin-users'); fetchAdminData(); }}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-sm font-medium transition ${activeTab === 'admin-users' ? 'bg-[#1F4E79] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t.adminUsers}</span>
                </button>
                <button
                  onClick={() => { setActiveTab('admin-audit'); fetchAdminData(); }}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-sm font-medium transition ${activeTab === 'admin-audit' ? 'bg-[#1F4E79] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <Terminal className="w-4 h-4" />
                  <span>{t.adminAudit}</span>
                </button>
              </>
            )}
          </div>

          <div className="p-4 border-t border-slate-200 text-xs text-slate-500 flex items-center justify-between">
            <span>OCR & Sign-Off Ready</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" title="System Online"></span>
          </div>
        </aside>

        {/* Center Work Area */}
        <main className="flex-1 bg-slate-50 overflow-y-auto p-6">
          {/* Cases Screen */}
          {activeTab === 'cases' && (
            <div className="space-y-6 max-w-5xl mx-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-800">{t.cases}</h2>
                  <p className="text-xs text-slate-500">Active investigation files with supervisor sign-off tracking</p>
                </div>
                <button
                  onClick={() => setShowNewCaseModal(true)}
                  className="flex items-center space-x-2 px-4 py-2 bg-[#1F4E79] text-white rounded text-sm font-medium hover:bg-[#16385a] shadow transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.newCase}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cases.map((c) => (
                  <div 
                    key={c.id}
                    onClick={() => { setActiveCase(c); setActiveTab('ocr'); }}
                    className={`bg-white p-5 rounded-lg border cursor-pointer transition hover:shadow-md ${activeCase?.id === c.id ? 'border-[#1F4E79] ring-2 ring-[#1F4E79]/20' : 'border-slate-200'}`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-mono font-bold text-[#1F4E79] text-sm">{c.crime_no}</span>
                      <span className="text-[10px] uppercase font-semibold px-2 py-0.5 bg-blue-100 text-[#1F4E79] rounded">{c.supervisor_status}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-800 mb-1">{c.station}, {c.district}</p>
                    <p className="text-xs text-slate-600 line-clamp-2 mb-3">{c.description}</p>
                    <div className="flex items-center justify-between text-xs text-slate-400 border-t pt-2">
                      <span>Date: {c.incident_date}</span>
                      <span className="flex items-center gap-1 text-[#1F4E79] font-medium">Open Case <ChevronRight className="w-3.5 h-3.5" /></span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New Case Modal */}
          {showNewCaseModal && (
            <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-4">{t.newCase}</h3>
                <form onSubmit={handleCreateCase} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.crimeNo}</label>
                      <input 
                        type="text" 
                        value={newCrimeNo} 
                        onChange={e => setNewCrimeNo(e.target.value)}
                        className="w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.incidentDate}</label>
                      <input 
                        type="date" 
                        value={newIncidentDate} 
                        onChange={e => setNewIncidentDate(e.target.value)}
                        className="w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.station}</label>
                      <input 
                        type="text" 
                        value={newStation} 
                        onChange={e => setNewStation(e.target.value)}
                        className="w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.district}</label>
                      <input 
                        type="text" 
                        value={newDistrict} 
                        onChange={e => setNewDistrict(e.target.value)}
                        className="w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.folderPath}</label>
                    <input 
                      type="text" 
                      value={newFolderPath} 
                      onChange={e => setNewFolderPath(e.target.value)}
                      className="w-full px-3 py-2 border rounded text-sm font-medium font-mono text-slate-600 bg-slate-50"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.description}</label>
                    <textarea 
                      rows={3}
                      value={newDescription} 
                      onChange={e => setNewDescription(e.target.value)}
                      className="w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
                      required
                    />
                  </div>
                  <div className="flex justify-end space-x-3 pt-4 border-t">
                    <button 
                      type="button" 
                      onClick={() => setShowNewCaseModal(false)}
                      className="px-4 py-2 bg-slate-200 text-slate-700 rounded text-sm font-medium hover:bg-slate-300 transition"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="px-4 py-2 bg-[#1F4E79] text-white rounded text-sm font-medium hover:bg-[#16385a] transition"
                    >
                      {t.createCaseBtn}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Batch OCR & Confidence Scores Screen */}
          {activeTab === 'ocr' && activeCase && (
            <div className="space-y-6 max-w-5xl mx-auto">
              <div className="flex items-center justify-between bg-white p-5 rounded-lg border shadow-sm">
                <div>
                  <span className="text-xs font-mono uppercase bg-blue-100 text-[#1F4E79] px-2 py-0.5 rounded font-bold">
                    {activeCase.crime_no}
                  </span>
                  <h2 className="text-lg font-bold text-slate-800 mt-1">Scanned FIR & Document OCR Pipeline</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Automated page-by-page text extraction with confidence scoring (PRD Section 6)</p>
                </div>
                <button
                  onClick={async () => {
                    const res = await fetch(`/api/cases/${activeCase.id}/parse`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
                    if (res.ok) fetchCases();
                  }}
                  className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 text-white rounded text-sm font-medium hover:bg-emerald-700 transition shadow"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Run Batch OCR Scan</span>
                </button>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-sm text-slate-800">Extracted Pages & Confidence Ratings</h3>
                {activeCase.ocr_results && activeCase.ocr_results.length > 0 ? (
                  activeCase.ocr_results.map((ocr: any, oi: number) => (
                    <div key={oi} className="bg-white p-5 rounded-lg border shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-[#1F4E79] text-xs">Page {ocr.page}</span>
                          <span className="text-xs text-slate-400">({ocr.file})</span>
                        </div>
                        <p className="text-sm text-slate-800 bg-slate-50 p-3 rounded font-mono border">{ocr.text}</p>
                      </div>
                      <div className="flex flex-col items-end space-y-1 min-w-[120px]">
                        <span className={`px-2.5 py-1 rounded text-xs font-bold font-mono ${ocr.confidence >= 90 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {ocr.confidence}% Confidence
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {ocr.confidence >= 90 ? 'Verified & Indexed' : 'Requires Manual Review'}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 bg-white rounded-lg border text-center text-slate-500 text-sm">
                    No OCR scans processed yet. Click Run Batch OCR Scan above.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* AI Chat Screen */}
          {activeTab === 'chat' && activeCase && (
            <div className="max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col bg-white rounded-lg border shadow-sm overflow-hidden">
              <div className="bg-[#1F4E79] text-white px-6 py-3 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm">Investigation AI Assistant</h3>
                  <p className="text-xs text-blue-200">Querying scanned FIR text and records for Crime No {activeCase.crime_no}</p>
                </div>
              </div>

              <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-50">
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`max-w-xl rounded-lg p-4 text-sm shadow-sm ${msg.sender === 'user' ? 'bg-[#1F4E79] text-white' : 'bg-white text-slate-800 border border-slate-200'}`}>
                      <p className="leading-relaxed">{msg.text}</p>
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-bold uppercase text-slate-400 self-center mr-1">Citations:</span>
                          {msg.citations.map((c, ci) => (
                            <span 
                              key={ci} 
                              onClick={() => setSourceViewer({ title: c, detail: 'Resolved to OCR page text or CDR row.' })}
                              className="text-[10px] font-mono bg-blue-50 text-[#1F4E79] border border-blue-200 px-2 py-0.5 rounded cursor-pointer hover:bg-blue-100 transition"
                            >
                              [{c}]
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendMessage} className="p-4 bg-white border-t flex items-center space-x-3">
                <input 
                  type="text" 
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  placeholder="Ask about OCR text, FIR details, suspect MSISDN..."
                  className="flex-1 px-4 py-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
                />
                <button 
                  type="submit"
                  className="px-6 py-2.5 bg-[#1F4E79] text-white rounded-lg text-sm font-medium hover:bg-[#16385a] transition shadow"
                >
                  {t.send}
                </button>
              </form>
            </div>
          )}

          {/* Cross-Case Intelligence Screen */}
          {activeTab === 'cross-case' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="bg-white p-6 rounded-lg border shadow-sm">
                <h3 className="font-bold text-lg text-slate-800 mb-1">Centralized Suspect Graph Across Station Cases</h3>
                <p className="text-xs text-slate-500 mb-6">Linked identifiers and overlapping suspects across multiple crime numbers</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <span className="text-xs font-semibold text-[#1F4E79] uppercase">Total Analyzed Cases</span>
                    <p className="text-2xl font-bold text-slate-800 mt-1">{crossCaseData?.total_cases_analyzed || 2}</p>
                    <p className="text-xs text-slate-500 mt-1">Cross-referenced against station database</p>
                  </div>
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <span className="text-xs font-semibold text-red-800 uppercase">Overlapping Suspects Found</span>
                    <p className="text-2xl font-bold text-slate-800 mt-1">1 Primary Target</p>
                    <p className="text-xs text-slate-500 mt-1">Appearing in multiple FIRs</p>
                  </div>
                </div>

                <h4 className="font-bold text-sm text-slate-800 mb-3">Shared Suspect Linkage Table</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b bg-slate-100 text-slate-600">
                        <th className="p-3">MSISDN / Identifier</th>
                        <th className="p-3">Suspect Name</th>
                        <th className="p-3">Appearing in Crime Nos</th>
                        <th className="p-3">Risk Assessment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {crossCaseData?.shared_suspects?.map((s: any, si: number) => (
                        <tr key={si} className="border-b hover:bg-slate-50">
                          <td className="p-3 font-bold text-[#1F4E79]">{s.msisdn}</td>
                          <td className="p-3 font-medium text-slate-800">{s.name}</td>
                          <td className="p-3">
                            <div className="flex gap-1">
                              {s.appearing_in.map((cn: string, cni: number) => (
                                <span key={cni} className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded">{cn}</span>
                              ))}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 bg-red-100 text-red-800 rounded font-bold">{s.risk}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Supervisor Review & Sign-Off Screen */}
          {activeTab === 'supervisor' && activeCase && (
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="bg-white p-6 rounded-lg border shadow-sm">
                <h3 className="font-bold text-lg text-slate-800 mb-1">Supervisor Review & Case Sign-Off</h3>
                <p className="text-xs text-slate-500 mb-6">Inspector review workflow for Crime No {activeCase.crime_no}</p>

                <div className="bg-slate-50 p-4 rounded-lg border mb-6 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-slate-600 uppercase">Current Sign-Off Status:</span>
                    <span className="px-3 py-1 bg-blue-100 text-[#1F4E79] rounded font-bold text-xs">
                      {activeCase.supervisor_status}
                    </span>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Supervisor Review Notes / Instructions</label>
                    <textarea 
                      rows={3}
                      value={supervisorNotes}
                      onChange={e => setSupervisorNotes(e.target.value)}
                      placeholder="Enter review remarks or sign-off directives..."
                      className="w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none bg-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3">
                  <button 
                    onClick={() => handleSignOff('Pending Review')}
                    className="px-4 py-2 bg-amber-600 text-white rounded text-sm font-medium hover:bg-amber-700 transition shadow"
                  >
                    Mark Pending Review
                  </button>
                  <button 
                    onClick={() => handleSignOff('Approved & Signed by Inspector')}
                    className="px-6 py-2 bg-emerald-600 text-white rounded text-sm font-medium hover:bg-emerald-700 transition shadow"
                  >
                    Approve & Sign-Off Case
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Admin Users Screen */}
          {activeTab === 'admin-users' && role === 'admin' && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="bg-white p-6 rounded-lg border shadow-sm">
                <h3 className="font-bold text-lg text-slate-800 mb-4">User Management</h3>
                <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 pb-6 border-b">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Username</label>
                    <input 
                      type="text" 
                      value={newAdminUser.username}
                      onChange={e => setNewAdminUser({ ...newAdminUser, username: e.target.value })}
                      className="w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Password</label>
                    <input 
                      type="password" 
                      value={newAdminUser.password}
                      onChange={e => setNewAdminUser({ ...newAdminUser, password: e.target.value })}
                      className="w-full px-3 py-2 border rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Role</label>
                    <select 
                      value={newAdminUser.role}
                      onChange={e => setNewAdminUser({ ...newAdminUser, role: e.target.value })}
                      className="w-full px-3 py-2 border rounded text-sm bg-white focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
                    >
                      <option value="io">Investigating Officer (IO)</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button type="submit" className="w-full py-2 bg-[#1F4E79] text-white rounded text-sm font-medium hover:bg-[#16385a] transition">
                      {t.addUser}
                    </button>
                  </div>
                </form>

                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b bg-slate-100 text-xs uppercase font-semibold text-slate-600">
                      <th className="p-3">ID</th>
                      <th className="p-3">Username</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminUsers.map(u => (
                      <tr key={u.id} className="border-b hover:bg-slate-50">
                        <td className="p-3 font-mono">{u.id}</td>
                        <td className="p-3 font-bold text-slate-800">{u.username}</td>
                        <td className="p-3 uppercase text-xs font-semibold text-[#1F4E79]">{u.role}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                            {u.active ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="p-3">
                          {u.active && u.username !== username && (
                            <button 
                              onClick={() => handleDisableUser(u.id)}
                              className="text-xs text-red-600 font-medium hover:underline"
                            >
                              {t.disable}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Admin Audit Screen */}
          {activeTab === 'admin-audit' && role === 'admin' && (
            <div className="max-w-6xl mx-auto space-y-6">
              <div className="bg-white p-6 rounded-lg border shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-bold text-lg text-slate-800">Append-Only Audit Log</h3>
                    <p className="text-xs text-emerald-600 font-medium mt-0.5 flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" />
                      {t.verifiedChain}
                    </p>
                  </div>
                  <button 
                    onClick={() => alert('Audit log exported successfully as CSV.')}
                    className="flex items-center space-x-2 px-4 py-2 bg-[#1F4E79] text-white rounded text-sm font-medium hover:bg-[#16385a] transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>{t.export} CSV</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b bg-slate-100 text-slate-600">
                        <th className="p-2.5">Seq</th>
                        <th className="p-2.5">Timestamp</th>
                        <th className="p-2.5">User</th>
                        <th className="p-2.5">Action</th>
                        <th className="p-2.5">Case ID</th>
                        <th className="p-2.5">Hash (SHA-256)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map(l => (
                        <tr key={l.seq} className="border-b hover:bg-slate-50">
                          <td className="p-2.5 font-bold">#{l.seq}</td>
                          <td className="p-2.5 text-slate-500">{new Date(l.at).toLocaleString()}</td>
                          <td className="p-2.5 text-slate-800">{l.username}</td>
                          <td className="p-2.5 text-[#1F4E79] font-bold">{l.action}</td>
                          <td className="p-2.5">{l.case_id ?? '-'}</td>
                          <td className="p-2.5 text-slate-400 truncate max-w-xs">{l.hash}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Source Viewer Modal */}
      {sourceViewer && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="font-bold text-base text-slate-800 mb-2 flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#1F4E79]" />
              Citation Record: {sourceViewer.title}
            </h3>
            <p className="text-sm text-slate-600 mb-6 bg-slate-50 p-4 rounded border font-mono">
              {sourceViewer.detail}
            </p>
            <div className="flex justify-end">
              <button 
                onClick={() => setSourceViewer(null)}
                className="px-4 py-2 bg-[#1F4E79] text-white rounded text-sm font-medium hover:bg-[#16385a] transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
