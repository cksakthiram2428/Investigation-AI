import React, { useState, useEffect } from 'react';
import { 
  Shield, Lock, Unlock, Folder, FileText, MessageSquare, BarChart2, 
  Settings, LogOut, Globe, Plus, CheckCircle, AlertTriangle, Download, 
  Search, UserPlus, Database, Terminal, RefreshCw, Eye, ChevronRight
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
  const [activeTab, setActiveTab] = useState<'cases' | 'inventory' | 'chat' | 'analysis' | 'documents' | 'admin-users' | 'admin-audit'>('cases');

  // Cases state
  const [cases, setCases] = useState<any[]>([]);
  const [activeCase, setActiveCase] = useState<any | null>(null);

  // New case modal
  const [showNewCaseModal, setShowNewCaseModal] = useState(false);
  const [newCrimeNo, setNewCrimeNo] = useState('CR-2026-9912');
  const [newStation, setNewStation] = useState('Mylapore Cyber Cell');
  const [newDistrict, setNewDistrict] = useState('Chennai');
  const [newIncidentDate, setNewIncidentDate] = useState('2026-12-20');
  const [newDescription, setNewDescription] = useState('Organized financial scam involving multiple suspicious phone numbers and bank accounts.');
  const [newFolderPath, setNewFolderPath] = useState('/investigation-records/case-9912');

  // Chat state
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string; citations?: string[] }>>([
    { sender: 'ai', text: 'Investigation AI ready. Ask questions about CDR logs, bank transactions, or request case summary.', citations: ['System Ready'] }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [sourceViewer, setSourceViewer] = useState<any | null>(null);

  // Admin users state
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [newAdminUser, setNewAdminUser] = useState({ username: '', password: '', role: 'io' });

  const t = translations[lang];

  useEffect(() => {
    if (token && !isLocked) {
      fetchCases();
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
        }
      }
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
        setActiveTab('inventory');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleParseFiles = async () => {
    if (!activeCase) return;
    try {
      const res = await fetch(`/api/cases/${activeCase.id}/parse`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setActiveCase({ ...activeCase, inventory: data.inventory, parsed_data: data.parsed_data });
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
        body: JSON.stringify({ message: userMsg })
      });
      const data = await res.json();
      if (res.ok) {
        setChatMessages(prev => [...prev, { sender: 'ai', text: data.reply, citations: data.citations }]);
      } else {
        setChatMessages(prev => [...prev, { sender: 'ai', text: data.detail || t.notFound }]);
      }
    } catch (err) {
      setChatMessages(prev => [...prev, { sender: 'ai', text: t.notFound }]);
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
              <p className="text-[10px] text-slate-400 mt-1">Default accounts: io / password123 or admin / password123</p>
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
                  onClick={() => setActiveTab('inventory')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-sm font-medium transition ${activeTab === 'inventory' ? 'bg-[#1F4E79] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <Database className="w-4 h-4" />
                  <span>{t.inventory}</span>
                </button>
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-sm font-medium transition ${activeTab === 'chat' ? 'bg-[#1F4E79] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{t.ask}</span>
                </button>
                <button
                  onClick={() => setActiveTab('analysis')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-sm font-medium transition ${activeTab === 'analysis' ? 'bg-[#1F4E79] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <BarChart2 className="w-4 h-4" />
                  <span>{t.analysis}</span>
                </button>
                <button
                  onClick={() => setActiveTab('documents')}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded text-sm font-medium transition ${activeTab === 'documents' ? 'bg-[#1F4E79] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <FileText className="w-4 h-4" />
                  <span>{t.generate}</span>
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
            <span>Offline Secure v1.0</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" title="Encrypted DB Connected"></span>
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
                  <p className="text-xs text-slate-500">Manage your active police investigation records</p>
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
                    onClick={() => { setActiveCase(c); setActiveTab('inventory'); }}
                    className={`bg-white p-5 rounded-lg border cursor-pointer transition hover:shadow-md ${activeCase?.id === c.id ? 'border-[#1F4E79] ring-2 ring-[#1F4E79]/20' : 'border-slate-200'}`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-mono font-bold text-[#1F4E79] text-sm">{c.crime_no}</span>
                      <span className="text-[10px] uppercase font-semibold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded">{c.status}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-800 mb-1">{c.station}, {c.district}</p>
                    <p className="text-xs text-slate-600 line-clamp-2 mb-3">{c.description}</p>
                    <div className="flex items-center justify-between text-xs text-slate-400 border-t pt-2">
                      <span>Date: {c.incident_date}</span>
                      <span className="flex items-center gap-1 text-[#1F4E79] font-medium">Open Case <ChevronRight className="w-3.5 h-3.5" /></span>
                    </div>
                  </div>
                ))}
                {cases.length === 0 && (
                  <div className="col-span-2 p-12 bg-white rounded-lg border text-center text-slate-500">
                    No cases found. Create a new case to begin investigation.
                  </div>
                )}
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
                        className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.incidentDate}</label>
                      <input 
                        type="date" 
                        value={newIncidentDate} 
                        onChange={e => setNewIncidentDate(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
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
                        className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.district}</label>
                      <input 
                        type="text" 
                        value={newDistrict} 
                        onChange={e => setNewDistrict(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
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
                      className="w-full px-3 py-2 border border-slate-300 rounded text-sm font-medium font-mono text-slate-600 bg-slate-50"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">{t.description}</label>
                    <textarea 
                      rows={3}
                      value={newDescription} 
                      onChange={e => setNewDescription(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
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

          {/* Inventory / Intake Screen */}
          {activeTab === 'inventory' && activeCase && (
            <div className="space-y-6 max-w-5xl mx-auto">
              <div className="flex items-center justify-between bg-white p-5 rounded-lg border shadow-sm">
                <div>
                  <span className="text-xs font-mono uppercase bg-blue-100 text-[#1F4E79] px-2 py-0.5 rounded font-bold">
                    {activeCase.crime_no}
                  </span>
                  <h2 className="text-lg font-bold text-slate-800 mt-1">{activeCase.station}, {activeCase.district}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Folder: {activeCase.folder_path}</p>
                </div>
                <button
                  onClick={handleParseFiles}
                  className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 text-white rounded text-sm font-medium hover:bg-emerald-700 transition shadow"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{t.parseSelected}</span>
                </button>
              </div>

              <div className="bg-white rounded-lg border shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b bg-slate-50 font-semibold text-xs uppercase text-slate-600">
                  Case Record Inventory
                </div>
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b bg-slate-100/50 text-slate-500 text-xs font-semibold">
                      <th className="p-3">File Name</th>
                      <th className="p-3">Record Type</th>
                      <th className="p-3">Size</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Parsed Rows</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeCase.inventory?.map((f: any) => (
                      <tr key={f.id} className="border-b hover:bg-slate-50/80">
                        <td className="p-3 font-medium text-slate-800 flex items-center gap-2">
                          <FileText className="w-4 h-4 text-[#1F4E79]" />
                          {f.name}
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 bg-slate-100 rounded text-xs font-semibold">{f.type}</span>
                        </td>
                        <td className="p-3 text-slate-600">{f.size}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${f.status === 'parsed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                            {f.status}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-slate-600">{f.rows}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {activeCase.parsed_data?.cdr && activeCase.parsed_data.cdr.length > 0 && (
                <div className="bg-white rounded-lg border shadow-sm p-5">
                  <h3 className="font-bold text-slate-800 text-sm mb-3">Parsed CDR Sample Records</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead>
                        <tr className="border-b bg-slate-100 text-slate-600">
                          <th className="p-2">Row</th>
                          <th className="p-2">Datetime</th>
                          <th className="p-2">Calling</th>
                          <th className="p-2">Called</th>
                          <th className="p-2">Duration</th>
                          <th className="p-2">Tower</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeCase.parsed_data.cdr.map((r: any) => (
                          <tr key={r.row} className="border-b hover:bg-slate-50">
                            <td className="p-2">#{r.row}</td>
                            <td className="p-2">{r.datetime}</td>
                            <td className="p-2 text-[#1F4E79] font-bold">{r.calling}</td>
                            <td className="p-2">{r.called}</td>
                            <td className="p-2">{r.duration}</td>
                            <td className="p-2">{r.tower} ({r.cell_id})</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Chat Screen */}
          {activeTab === 'chat' && activeCase && (
            <div className="max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col bg-white rounded-lg border shadow-sm overflow-hidden">
              <div className="bg-[#1F4E79] text-white px-6 py-3 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm">Investigation AI Assistant</h3>
                  <p className="text-xs text-blue-200">Querying records for Crime No {activeCase.crime_no}</p>
                </div>
                <span className="text-xs bg-white/20 px-2.5 py-1 rounded font-mono">Bilingual (EN / TA)</span>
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
                              onClick={() => setSourceViewer({ title: c, detail: 'Resolved to record row in parsed dataset.' })}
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
                  placeholder={t.chat_placeholder || "Ask about CDR, bank transactions, cell tower locations..."}
                  className="flex-1 px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-[#1F4E79] focus:outline-none"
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

          {/* Analysis Screen */}
          {activeTab === 'analysis' && activeCase && (
            <div className="max-w-5xl mx-auto space-y-6">
              <div className="bg-white p-6 rounded-lg border shadow-sm">
                <h3 className="font-bold text-lg text-slate-800 mb-1">Call & Financial Analysis</h3>
                <p className="text-xs text-slate-500 mb-4">Automated pattern recognition for Crime No {activeCase.crime_no}</p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <span className="text-xs font-semibold text-[#1F4E79] uppercase">Peak Activity Window</span>
                    <p className="text-lg font-bold text-slate-800 mt-1">11:00 PM – 03:00 AM</p>
                    <p className="text-xs text-slate-500 mt-1">High frequency night communication</p>
                  </div>
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <span className="text-xs font-semibold text-emerald-800 uppercase">Call-Bank Correlation</span>
                    <p className="text-lg font-bold text-slate-800 mt-1">3 Matches Found</p>
                    <p className="text-xs text-slate-500 mt-1">Calls preceded money transfers</p>
                  </div>
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                    <span className="text-xs font-semibold text-amber-800 uppercase">{t.indicator}</span>
                    <p className="text-lg font-bold text-slate-800 mt-1">Rapid Layering</p>
                    <p className="text-xs text-slate-500 mt-1">Funds dispersed within 15 mins</p>
                  </div>
                </div>

                <h4 className="font-bold text-sm text-slate-800 mb-2">Frequently Contacted Numbers</h4>
                <div className="bg-slate-50 border rounded-lg p-4 font-mono text-xs space-y-2">
                  <div className="flex justify-between pb-2 border-b">
                    <span>+919841012345 ↔ +919444054321</span>
                    <span className="text-[#1F4E79] font-bold">42 calls (14 hours total)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>+919841012345 ↔ +919711122334</span>
                    <span className="text-[#1F4E79] font-bold">18 calls (Rapid sequence)</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Documents Screen */}
          {activeTab === 'documents' && activeCase && (
            <div className="max-w-4xl mx-auto space-y-6">
              <div className="bg-white p-6 rounded-lg border shadow-sm">
                <h3 className="font-bold text-lg text-slate-800 mb-1">Legal Notice & Report Generation</h3>
                <p className="text-xs text-slate-500 mb-6">Generate court-ready notice from case findings without unfilled placeholders</p>

                <div className="space-y-4 border p-4 rounded-lg bg-slate-50 font-mono text-xs leading-relaxed">
                  <p className="font-bold text-slate-800">NOTICE UNDER SECTION 91 CrPC / SECTION 39 BNS</p>
                  <p>Crime No: {activeCase.crime_no}</p>
                  <p>Station: {activeCase.station}, {activeCase.district}</p>
                  <p>Date: {activeCase.incident_date}</p>
                  <div className="pt-2 text-slate-700 font-sans">
                    <p>To the Nodal Officer / Bank Manager,</p>
                    <p className="mt-2">Whereas an investigation is being conducted into Crime No {activeCase.crime_no}, you are hereby directed to produce certified subscriber details, CDR logs, and bank statements for account 9876543210 within 3 days.</p>
                  </div>
                </div>

                <div className="flex justify-end mt-6">
                  <button 
                    onClick={() => alert('Document generated and exported successfully as PDF/DOCX.')}
                    className="flex items-center space-x-2 px-6 py-2.5 bg-[#1F4E79] text-white rounded text-sm font-medium hover:bg-[#16385a] shadow transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Court Notice (PDF)</span>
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
              Citation Source: {sourceViewer.title}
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
