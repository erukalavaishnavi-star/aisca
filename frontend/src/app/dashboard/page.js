'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Truck, LogOut, Send, Bot, ShieldAlert, Sparkles, Filter, 
  Search, RefreshCw, AlertTriangle, HelpCircle, CheckCircle, 
  MessageSquare, Mail, User, Clock, ChevronRight, Copy, Check 
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, 
  LineChart, Line, PieChart, Pie, Cell 
} from 'recharts';

export default function Dashboard() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  
  // Data State
  const [complaints, setComplaints] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [timelineComments, setTimelineComments] = useState([]);
  const [aiSuggestions, setAiSuggestions] = useState(null);

  // Loading/Error UI States
  const [loadingList, setLoadingList] = useState(false);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [commenting, setCommenting] = useState(false);
  const [copiedText, setCopiedText] = useState('');

  // Form Submission Inputs
  const [manualText, setManualText] = useState('');
  
  const [whatsappSender, setWhatsappSender] = useState('+1 (555) 019-2831');
  const [whatsappText, setWhatsappText] = useState('');
  
  const [emailSender, setEmailSender] = useState('operations@globalkitchens.com');
  const [emailSubject, setEmailSubject] = useState('Delayed Deliveries - Order #GK-9928');
  const [emailText, setEmailText] = useState('');

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterTeam, setFilterTeam] = useState('');

  // Active Simulator tab
  const [activeSimTab, setActiveSimTab] = useState('text');
  
  // Detail overlay inputs
  const [newComment, setNewComment] = useState('');
  const [updateStatus, setUpdateStatus] = useState('');
  const [updatePriority, setUpdatePriority] = useState('');
  const [updateTeam, setUpdateTeam] = useState('');

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  // Template banks
  const whatsappTemplates = [
    {
      title: 'Late Medical Cargo (SLA Critical)',
      text: 'We are losing thousands of dollars every hour our factory is shut. Container #H-401 was due 3 days ago. Dispatch said it was in Dallas, but nobody has updated us. Give me an answer immediately!'
    },
    {
      title: 'Spoiled Refrigerated Food (High)',
      text: 'The reefers in trailer #990 arrived warm! All the organic seafood is defrosted and ruined. This is a $45,000 shipment. The driver said the cooling unit broke near Austin. We refuse to accept this delivery.'
    },
    {
      title: 'Rude Driver & Parking Block (Medium)',
      text: 'The driver who delivered package #191 near Houston was swearing at our warehouse team because the loading dock was occupied. He dumped the pallets in the middle of our parking lot blocking traffic and sped off.'
    }
  ];

  const emailTemplates = [
    {
      title: 'Double Fuel Surcharge (Finance)',
      subject: 'Billing Error - Invoice INV-9988 - Double Fuel Charge',
      body: 'Hello support, we received invoice INV-9988 and noticed a double billing charge for fuel surcharge adjustment. The rate agreed in our contract is $200, but we were invoiced $400. We will hold our payment until you reissue the invoice.'
    },
    {
      title: 'Customs Weight Discrepancy (Docs)',
      subject: 'Shipment Held at Custom Office - Container CRG-44',
      body: 'Dear Documentation team, customs officers at the port are holding Container CRG-44 because the Bill of Lading and manifest files do not match. The weights are mismatching on the manifest. Please send correct customs files immediately.'
    }
  ];

  // Colors for Sentiment Pie Chart
  const SENTIMENT_COLORS = {
    Angry: '#ef4444',
    Frustrated: '#f97316',
    Disappointed: '#eab308',
    Neutral: '#3b82f6'
  };

  useEffect(() => {
    setMounted(true);
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (!savedToken || !savedUser) {
      router.push('/');
    } else {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
  }, [router]);

  // Load Data once Auth is validated
  useEffect(() => {
    if (token) {
      fetchComplaints();
      fetchAnalytics();
    }
  }, [token, filterStatus, filterPriority, filterTeam]);

  // Handle Search Trigger
  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      fetchComplaints();
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };

  const fetchComplaints = async () => {
    setLoadingList(true);
    try {
      let query = `${API_URL}/api/complaints?search=${encodeURIComponent(searchQuery)}`;
      if (filterStatus) query += `&status=${filterStatus}`;
      if (filterPriority) query += `&priority=${filterPriority}`;
      if (filterTeam) query += `&team=${filterTeam}`;

      const res = await fetch(query, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setComplaints(data.complaints);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingList(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await fetch(`${API_URL}/api/analytics`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setAnalytics(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const submitComplaintAnalysis = async (content, source) => {
    setLoadingAnalysis(true);
    try {
      const res = await fetch(`${API_URL}/api/complaints/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content, source })
      });
      const data = await res.json();
      if (data.success) {
        // Reset Inputs
        setManualText('');
        setWhatsappText('');
        setEmailText('');
        
        // Refresh Lists & Analytics
        await fetchComplaints();
        await fetchAnalytics();

        // Select and open the new complaint drawer automatically
        selectComplaint(data.complaint);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingAnalysis(false);
    }
  };

  const selectComplaint = async (complaint) => {
    setSelectedComplaint(complaint);
    setTimelineComments([]);
    setAiSuggestions(null);
    setUpdateStatus(complaint.status);
    setUpdatePriority(complaint.priority);
    setUpdateTeam(complaint.responsible_team);

    try {
      const res = await fetch(`${API_URL}/api/complaints/${complaint.id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setTimelineComments(data.comments);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateFields = async (field, value) => {
    if (!selectedComplaint) return;
    
    const payload = {};
    if (field === 'status') {
      payload.status = value;
      setUpdateStatus(value);
    } else if (field === 'priority') {
      payload.priority = value;
      setUpdatePriority(value);
    } else if (field === 'team') {
      payload.responsible_team = value;
      setUpdateTeam(value);
    }

    try {
      const res = await fetch(`${API_URL}/api/complaints/${selectedComplaint.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        // Update local complaint details
        setSelectedComplaint(data.complaint);
        // Refresh feeds & analytics
        fetchComplaints();
        fetchAnalytics();
        // Refresh Timeline
        selectComplaint(data.complaint);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedComplaint) return;
    setCommenting(true);

    try {
      const res = await fetch(`${API_URL}/api/complaints/${selectedComplaint.id}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ comment_text: newComment })
      });
      const data = await res.json();
      if (data.success) {
        setTimelineComments(prev => [...prev, data.comment]);
        setNewComment('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCommenting(false);
    }
  };

  const fetchSuggestions = async () => {
    if (!selectedComplaint) return;
    setLoadingSuggestions(true);
    setAiSuggestions(null);
    try {
      const res = await fetch(`${API_URL}/api/complaints/${selectedComplaint.id}/suggest-resolution`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setAiSuggestions(data.suggestions);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleCopy = (text, type) => {
    navigator.clipboard.writeText(text);
    setCopiedText(type);
    setTimeout(() => setCopiedText(''), 2000);
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100 font-sans">
      
      {/* 1. TOP NAVBAR PANEL */}
      <header className="glass-panel border-b border-slate-800/80 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg text-white">
            <Truck size={20} />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-none tracking-tight">AI COMPLAINT SUMMARY ASSISTANT</h1>
            <p className="text-[10px] text-slate-500 font-semibold tracking-wider uppercase mt-1">LOGISTICS TRIAGE CONSOLE</p>
          </div>
        </div>

        {/* User Identity and Logout */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-slate-900 border border-slate-800 rounded-lg text-xs">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-medium text-slate-300">{user?.name} ({user?.role === 'manager' ? 'Ops Manager' : 'Support Agent'})</span>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-red-400 border border-slate-800 rounded-lg text-xs font-medium transition-all"
          >
            <LogOut size={13} /> Logout
          </button>
        </div>
      </header>

      {/* Main Body Grid Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 overflow-hidden">
        
        {/* ==========================================
           2. INGESTION SIMULATORS (Col span 4)
           ========================================== */}
        <section className="lg:col-span-4 flex flex-col gap-6">
          <div className="glass-panel rounded-xl p-5 border border-slate-800 flex-1 flex flex-col min-h-[480px]">
            <div className="flex items-center gap-2 border-b border-slate-800/60 pb-3 mb-4">
              <Sparkles size={16} className="text-blue-500" />
              <h2 className="font-bold text-sm text-slate-200">Omnichannel Ingestion Sim</h2>
            </div>

            {/* Sim Tabs Selector */}
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-900 rounded-lg text-xs mb-4">
              <button 
                onClick={() => setActiveSimTab('text')}
                className={`py-1.5 rounded font-medium flex items-center justify-center gap-1.5 transition-all ${activeSimTab === 'text' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <User size={13} /> Form Text
              </button>
              <button 
                onClick={() => setActiveSimTab('whatsapp')}
                className={`py-1.5 rounded font-medium flex items-center justify-center gap-1.5 transition-all ${activeSimTab === 'whatsapp' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <MessageSquare size={13} /> WhatsApp
              </button>
              <button 
                onClick={() => setActiveSimTab('email')}
                className={`py-1.5 rounded font-medium flex items-center justify-center gap-1.5 transition-all ${activeSimTab === 'email' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
              >
                <Mail size={13} /> Email
              </button>
            </div>

            {/* Ingestion Panel Forms */}
            <div className="flex-1 flex flex-col justify-between">
              
              {/* TAB 1: Freeform text submission */}
              {activeSimTab === 'text' && (
                <div className="space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Enter manual complaint descriptions received via internal support log forms or call logs.
                    </p>
                    <textarea
                      placeholder="Paste complaint log text here..."
                      value={manualText}
                      onChange={(e) => setManualText(e.target.value)}
                      className="w-full h-48 bg-slate-900 border border-slate-800 text-slate-200 rounded-lg p-3 text-xs placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none"
                    />
                  </div>
                  <button
                    onClick={() => submitComplaintAnalysis(manualText, 'manual')}
                    disabled={loadingAnalysis || !manualText.trim()}
                    className="w-full py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5"
                  >
                    {loadingAnalysis ? <RefreshCw size={13} className="animate-spin" /> : <Send size={12} />} Run AI Summary Analysis
                  </button>
                </div>
              )}

              {/* TAB 2: WhatsApp Chat Simulator */}
              {activeSimTab === 'whatsapp' && (
                <div className="space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3 flex-1">
                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold text-slate-500 uppercase">Sender Phone</label>
                      <input 
                        type="text" 
                        value={whatsappSender} 
                        onChange={(e) => setWhatsappSender(e.target.value)} 
                        className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs" 
                      />
                    </div>

                    {/* Pre-fill Template Chips */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-semibold text-slate-500 uppercase">Template Templates:</span>
                      <div className="flex flex-col gap-1.5">
                        {whatsappTemplates.map((t, idx) => (
                          <button
                            key={idx}
                            onClick={() => setWhatsappText(t.text)}
                            className="text-left p-1.5 bg-slate-900 border border-slate-800 rounded text-[10px] hover:border-emerald-500/50 hover:bg-slate-850 text-slate-300 transition-all font-medium truncate"
                          >
                            💬 {t.title}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold text-slate-500 uppercase">Chat Message</label>
                      <textarea
                        placeholder="Type WhatsApp message..."
                        value={whatsappText}
                        onChange={(e) => setWhatsappText(e.target.value)}
                        className="w-full h-24 bg-slate-900 border border-slate-800 text-slate-200 rounded p-2 text-xs placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all resize-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => submitComplaintAnalysis(whatsappText, 'WhatsApp')}
                    disabled={loadingAnalysis || !whatsappText.trim()}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-white text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5"
                  >
                    {loadingAnalysis ? <RefreshCw size={13} className="animate-spin" /> : <Send size={12} />} Ingest WhatsApp Message
                  </button>
                </div>
              )}

              {/* TAB 3: Email Simulator */}
              {activeSimTab === 'email' && (
                <div className="space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3 flex-1">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-500 uppercase">Sender Email</label>
                        <input 
                          type="text" 
                          value={emailSender} 
                          onChange={(e) => setEmailSender(e.target.value)} 
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs" 
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-500 uppercase">Subject</label>
                        <input 
                          type="text" 
                          value={emailSubject} 
                          onChange={(e) => setEmailSubject(e.target.value)} 
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs" 
                        />
                      </div>
                    </div>

                    {/* Pre-fill Email Templates */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-semibold text-slate-500 uppercase">Email Scenario Templates:</span>
                      <div className="flex flex-col gap-1.5">
                        {emailTemplates.map((t, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              setEmailSubject(t.subject);
                              setEmailText(t.body);
                            }}
                            className="text-left p-1.5 bg-slate-900 border border-slate-800 rounded text-[10px] hover:border-amber-500/50 hover:bg-slate-850 text-slate-300 transition-all font-medium truncate"
                          >
                            ✉️ {t.title}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold text-slate-500 uppercase">Email Content Body</label>
                      <textarea
                        placeholder="Type email body content..."
                        value={emailText}
                        onChange={(e) => setEmailText(e.target.value)}
                        className="w-full h-24 bg-slate-900 border border-slate-800 text-slate-200 rounded p-2 text-xs placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all resize-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => submitComplaintAnalysis(emailText, 'email')}
                    disabled={loadingAnalysis || !emailText.trim()}
                    className="w-full py-2 bg-amber-600 hover:bg-amber-500 disabled:bg-amber-800 text-white text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5"
                  >
                    {loadingAnalysis ? <RefreshCw size={13} className="animate-spin" /> : <Send size={12} />} Ingest Email Complaint
                  </button>
                </div>
              )}

            </div>
          </div>
        </section>

        {/* ==========================================
           3. MAIN ANALYTICS & REGISTRY GRID (Col span 8 or 5)
           ========================================== */}
        <section className={`flex flex-col gap-6 transition-all duration-300 ${selectedComplaint ? 'lg:col-span-5' : 'lg:col-span-8'}`}>
          
          {/* Key Metrics Row */}
          {analytics && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="glass-card rounded-xl p-4 border border-slate-850 text-center">
                <span className="text-[10px] font-bold text-slate-500 tracking-wider uppercase block">Total Tickets</span>
                <span className="text-2xl font-bold text-white mt-1 block">{analytics.metrics.total}</span>
              </div>
              <div className="glass-card rounded-xl p-4 border border-slate-850 text-center">
                <span className="text-[10px] font-bold text-slate-500 tracking-wider uppercase block">Open Backlog</span>
                <span className="text-2xl font-bold text-blue-400 mt-1 block">{analytics.metrics.open}</span>
              </div>
              <div className="glass-card rounded-xl p-4 border border-slate-850 text-center">
                <span className="text-[10px] font-bold text-slate-500 tracking-wider uppercase block">In Progress</span>
                <span className="text-2xl font-bold text-amber-500 mt-1 block">{analytics.metrics.inProgress}</span>
              </div>
              <div className="glass-card rounded-xl p-4 border border-slate-850 text-center">
                <span className="text-[10px] font-bold text-slate-500 tracking-wider uppercase block">Resolved Rate</span>
                <span className="text-2xl font-bold text-emerald-400 mt-1 block">{analytics.metrics.resolutionRate}%</span>
              </div>
            </div>
          )}

          {/* Visual Charts Container (Only show when NO complaint is selected to maintain dashboard layouts) */}
          {!selectedComplaint && analytics && analytics.charts && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Chart 1: Issue Type Bar */}
              <div className="glass-panel rounded-xl p-4 border border-slate-800">
                <span className="text-xs font-semibold text-slate-400 mb-3 block">Intake by Issue Categories</span>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.charts.issueTypes}>
                      <XAxis dataKey="name" stroke="#475569" fontSize={8} tickLine={false} />
                      <YAxis stroke="#475569" fontSize={8} tickLine={false} />
                      <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b' }} />
                      <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 2: Sentiment Pie */}
              <div className="glass-panel rounded-xl p-4 border border-slate-800 flex items-center justify-between">
                <div className="flex-1">
                  <span className="text-xs font-semibold text-slate-400 mb-4 block">Customer Sentiments</span>
                  <div className="h-36 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.charts.sentiments}
                          cx="50%"
                          cy="50%"
                          innerRadius={25}
                          outerRadius={45}
                          paddingAngle={3}
                          dataKey="count"
                        >
                          {analytics.charts.sentiments.map((entry, idx) => (
                            <Cell key={`cell-${idx}`} fill={SENTIMENT_COLORS[entry.name] || '#3b82f6'} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #1e293b' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 pl-4 border-l border-slate-800/80 text-[10px]">
                  {analytics.charts.sentiments.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 font-medium">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: SENTIMENT_COLORS[item.name] }} />
                      <span>{item.name}: {item.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Registries Lists Table View */}
          <div className="glass-panel rounded-xl p-5 border border-slate-800 flex-1 flex flex-col min-h-[300px]">
            
            {/* Table Filters Headers */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/60 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <Filter size={14} className="text-slate-400" />
                <h3 className="font-bold text-sm text-slate-200">Complaints Registry</h3>
              </div>

              {/* Filtering Controls */}
              <div className="flex flex-wrap items-center gap-2">
                
                {/* Team Filter */}
                <select
                  value={filterTeam}
                  onChange={(e) => setFilterTeam(e.target.value)}
                  className="bg-slate-900 border border-slate-800 text-slate-300 text-xs rounded px-2.5 py-1 focus:outline-none"
                >
                  <option value="">All Teams</option>
                  <option value="Operations">Operations</option>
                  <option value="Customer Support">Customer Support</option>
                  <option value="Finance">Finance</option>
                  <option value="Fleet Management">Fleet Management</option>
                  <option value="Documentation Team">Documentation</option>
                </select>

                {/* Priority Filter */}
                <select
                  value={filterPriority}
                  onChange={(e) => setFilterPriority(e.target.value)}
                  className="bg-slate-900 border border-slate-800 text-slate-300 text-xs rounded px-2.5 py-1 focus:outline-none"
                >
                  <option value="">All Priorities</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>

                {/* Status Filter */}
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-slate-900 border border-slate-800 text-slate-300 text-xs rounded px-2.5 py-1 focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>

            {/* Keyword Search Controls */}
            <div className="relative mb-4">
              <Search size={15} className="absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search database (Press Enter to execute search)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyPress}
                className="w-full bg-slate-900 border border-slate-800 pl-10 pr-4 py-2 text-xs rounded-lg placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Registry Feed Lists */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[380px]">
              {loadingList ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-500">
                  <RefreshCw size={24} className="animate-spin text-blue-500" />
                  <span className="text-xs">Querying database registry...</span>
                </div>
              ) : complaints.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-500 text-xs">
                  <HelpCircle size={32} className="mb-2 text-slate-600" />
                  <span>No complaints found matching selected filters.</span>
                </div>
              ) : (
                complaints.map((c) => {
                  const isSelected = selectedComplaint?.id === c.id;
                  
                  // Color codes for priority tags
                  const priorityStyles = {
                    Critical: 'bg-red-500/10 border-red-500/30 text-red-400 font-extrabold animate-pulse',
                    High: 'bg-orange-500/10 border-orange-500/30 text-orange-400 font-bold',
                    Medium: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
                    Low: 'bg-blue-500/10 border-blue-500/30 text-blue-400'
                  }[c.priority] || 'bg-slate-500/10 text-slate-400';

                  const statusStyles = {
                    Open: 'bg-blue-500/15 text-blue-300 border border-blue-500/20',
                    'In Progress': 'bg-amber-500/15 text-amber-300 border border-amber-500/20',
                    Resolved: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/20'
                  }[c.status];

                  const sourceIcons = {
                    WhatsApp: '💬',
                    email: '✉️',
                    manual: '📝'
                  }[c.source] || '📄';

                  return (
                    <div
                      key={c.id}
                      onClick={() => selectComplaint(c)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2.5 ${isSelected ? 'bg-blue-900/15 border-blue-500/50 shadow-md' : 'bg-slate-900/40 border-slate-850 hover:bg-slate-900/70 hover:border-slate-800'}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs">{sourceIcons}</span>
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Ticket #{c.id}</span>
                          <span className={`text-[9px] px-2 py-0.5 rounded-full border uppercase ${priorityStyles}`}>
                            {c.priority}
                          </span>
                        </div>
                        <span className={`text-[9px] px-2 py-0.5 rounded-full uppercase ${statusStyles}`}>
                          {c.status}
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-slate-200 line-clamp-1">
                        {c.issue_type} - {c.sub_category}
                      </p>
                      
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                        {c.summary}
                      </p>

                      <div className="flex items-center justify-between border-t border-slate-850/50 pt-2 text-[10px] text-slate-500 font-medium">
                        <span className="truncate">Assigned: <strong className="text-slate-400">{c.responsible_team}</strong></span>
                        <span className="flex items-center gap-1"><Clock size={11} /> {new Date(c.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* ==========================================
           4. DETAIL CONSOLE / DRAWER PANEL (Col span 3)
           ========================================== */}
        {selectedComplaint && (
          <section className="lg:col-span-3 flex flex-col gap-6">
            <div className="glass-panel rounded-xl p-5 border border-blue-900/30 flex-1 flex flex-col overflow-y-auto max-h-[85vh]">
              
              {/* Detail Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                <h3 className="font-bold text-sm text-slate-200">Triage Drawer</h3>
                <button
                  onClick={() => setSelectedComplaint(null)}
                  className="text-xs px-2 py-1 bg-slate-900 border border-slate-800 rounded text-slate-400 hover:text-white"
                >
                  Close
                </button>
              </div>

              {/* Main Detail Panels */}
              <div className="space-y-4 text-xs">
                
                {/* 1. Original Text */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Original Ingestion Text</span>
                  <div className="bg-slate-900/80 border border-slate-800/80 rounded-lg p-3 text-[11px] text-slate-300 leading-relaxed max-h-24 overflow-y-auto">
                    {selectedComplaint.original_text}
                  </div>
                </div>

                {/* 2. AI Extraction Data */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center gap-1.5 text-blue-400 font-semibold mb-1">
                    <Bot size={14} /> <span>AI Engine Insights</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-slate-900 p-2 border border-slate-850 rounded">
                      <span className="text-[9px] text-slate-500 uppercase block">Sentiment</span>
                      <span className="font-semibold text-slate-200">{selectedComplaint.sentiment}</span>
                    </div>
                    <div className="bg-slate-900 p-2 border border-slate-850 rounded">
                      <span className="text-[9px] text-slate-500 uppercase block">Root Cause</span>
                      <span className="font-semibold text-slate-200 truncate block" title={selectedComplaint.root_cause}>
                        {selectedComplaint.root_cause || 'Analyzing...'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-900 p-2 border border-slate-850 rounded">
                    <span className="text-[9px] text-slate-500 uppercase block">Recommended Next Action</span>
                    <p className="font-medium text-[10px] text-blue-300 mt-0.5 leading-relaxed">{selectedComplaint.next_action}</p>
                  </div>
                </div>

                {/* 3. Action Management Controls */}
                <div className="space-y-3 pt-3 border-t border-slate-850/60">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Operational Action Controls</span>
                  
                  {/* Status update */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400">Resolution Status</label>
                    <select
                      value={updateStatus}
                      onChange={(e) => handleUpdateFields('status', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 text-slate-200 rounded px-2 py-1.5 focus:outline-none"
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>

                  {/* Priority Override */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400">SLA Priority Level</label>
                    <select
                      value={updatePriority}
                      onChange={(e) => handleUpdateFields('priority', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 text-slate-200 rounded px-2 py-1.5 focus:outline-none"
                    >
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>

                  {/* Team Assignment */}
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400">Responsible Department Team</label>
                    <select
                      value={updateTeam}
                      onChange={(e) => handleUpdateFields('team', e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 text-slate-200 rounded px-2 py-1.5 focus:outline-none"
                    >
                      <option value="Operations">Operations</option>
                      <option value="Customer Support">Customer Support</option>
                      <option value="Finance">Finance</option>
                      <option value="Fleet Management">Fleet Management</option>
                      <option value="Documentation Team">Documentation Team</option>
                    </select>
                  </div>
                </div>

                {/* 4. Timeline Logs Section */}
                <div className="space-y-3 pt-3 border-t border-slate-850/60">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Timeline & Notes History</span>
                  
                  {/* Timeline listing */}
                  <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                    {timelineComments.length === 0 ? (
                      <span className="text-[10px] text-slate-600 block italic">No audit trail comments registered.</span>
                    ) : (
                      timelineComments.map((c, idx) => (
                        <div key={idx} className="p-2 bg-slate-900/60 border border-slate-850 rounded text-[10px]">
                          <div className="flex items-center justify-between text-slate-500 mb-1">
                            <span className="font-semibold">{c.author_name || 'System Auto'}</span>
                            <span>{new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="text-slate-300 leading-normal">{c.comment_text}</p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Comment Input */}
                  <form onSubmit={handlePostComment} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add agent comment note..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      className="flex-1 bg-slate-900 border border-slate-800 rounded px-2 py-1.5 text-[10px] placeholder-slate-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={commenting || !newComment.trim()}
                      className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[10px] font-semibold transition-all"
                    >
                      {commenting ? 'Post' : 'Add'}
                    </button>
                  </form>
                </div>

                {/* 5. SUGGESTION MODULE (RAG-based resolution & Auto drafts) */}
                <div className="pt-3 border-t border-slate-850/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">AI Copilot Solutions (RAG)</span>
                    <button
                      onClick={fetchSuggestions}
                      disabled={loadingSuggestions}
                      className="px-2 py-1 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 rounded text-[10px] font-bold flex items-center gap-1 transition-all"
                    >
                      <Sparkles size={11} /> Generate Suggestions
                    </button>
                  </div>

                  {loadingSuggestions && (
                    <div className="flex items-center justify-center py-4 gap-2 text-slate-500">
                      <RefreshCw size={13} className="animate-spin text-blue-400" />
                      <span className="text-[10px]">Calling Gemini SOP templates...</span>
                    </div>
                  )}

                  {aiSuggestions && (
                    <div className="space-y-3 bg-blue-900/5 border border-blue-900/20 rounded-lg p-3 text-[10px] text-slate-300">
                      
                      {/* Resolution Steps List */}
                      <div>
                        <span className="font-semibold text-blue-400 block mb-1">📋 Operational SOP Steps:</span>
                        <ul className="list-decimal pl-4 space-y-1 leading-normal">
                          {aiSuggestions.resolutionSteps.map((step, idx) => (
                            <li key={idx}>{step}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Auto Drafts (WhatsApp / Email) */}
                      <div className="space-y-2 border-t border-blue-900/20 pt-2">
                        <span className="font-semibold text-blue-400 block">💬 Auto Draft Responses:</span>
                        
                        {/* 1. WhatsApp Draft Card */}
                        <div className="bg-slate-900 p-2 rounded border border-slate-850 space-y-1.5">
                          <div className="flex items-center justify-between text-[8px] text-slate-500 font-bold uppercase tracking-wider">
                            <span>WhatsApp Draft Response</span>
                            <button
                              onClick={() => handleCopy(aiSuggestions.drafts.whatsapp, 'wa')}
                              className="flex items-center gap-1 hover:text-white"
                            >
                              {copiedText === 'wa' ? <CheckCircle size={10} className="text-green-500" /> : <Copy size={10} />} Copy
                            </button>
                          </div>
                          <p className="italic text-[9px] text-slate-400 leading-normal font-sans">
                            {aiSuggestions.drafts.whatsapp}
                          </p>
                        </div>

                        {/* 2. Email Draft Card */}
                        <div className="bg-slate-900 p-2 rounded border border-slate-850 space-y-1.5">
                          <div className="flex items-center justify-between text-[8px] text-slate-500 font-bold uppercase tracking-wider">
                            <span>Email Draft Response</span>
                            <button
                              onClick={() => handleCopy(aiSuggestions.drafts.email, 'email')}
                              className="flex items-center gap-1 hover:text-white"
                            >
                              {copiedText === 'email' ? <CheckCircle size={10} className="text-green-500" /> : <Copy size={10} />} Copy
                            </button>
                          </div>
                          <p className="italic text-[9px] text-slate-400 leading-normal font-sans whitespace-pre-line">
                            {aiSuggestions.drafts.email}
                          </p>
                        </div>
                      </div>

                    </div>
                  )}
                </div>

              </div>
            </div>
          </section>
        )}

      </div>
    </div>
  );
}
