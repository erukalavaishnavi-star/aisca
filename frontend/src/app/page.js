'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Truck, ShieldAlert, KeyRound, Mail, User, Info } from 'lucide-react';

export default function AuthPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('agent');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Auto redirect if already logged in
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      router.push('/dashboard');
    }
  }, [router]);

  const handleAutofill = (type) => {
    if (type === 'agent') {
      setEmail('agent@logistics.com');
      setPassword('agent123');
    } else {
      setEmail('manager@logistics.com');
      setPassword('manager123');
    }
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
    const endpoint = isLogin ? `${apiBase}/api/auth/login` : `${apiBase}/api/auth/register`;
    const payload = isLogin ? { email, password } : { name, email, password, role };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'An authentication error occurred');
      }

      // Store Auth Details
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      setSuccess('Access granted. Authenticating...');
      setTimeout(() => {
        router.push('/dashboard');
      }, 1000);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen relative flex items-center justify-center overflow-hidden bg-slate-950 px-4">
      {/* Decorative Background Graphics */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(59,130,246,0.18),rgba(255,255,255,0))]" />
      <div className="absolute top-[20%] left-[10%] w-[350px] h-[350px] rounded-full bg-blue-600/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[20%] right-[10%] w-[350px] h-[350px] rounded-full bg-blue-500/5 blur-[120px] pointer-events-none" />

      {/* Main Layout Container */}
      <div className="w-full max-w-lg z-10">
        
        {/* Title Brand Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-4">
            <Truck size={14} /> AI Complaint Summary Assistant
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            Logistics Triage Hub
          </h1>
          <p className="mt-2 text-slate-400 text-sm">
            AI-powered complaint analysis, classification, and routing
          </p>
        </div>

        {/* Auth Box Panel */}
        <div className="glass-panel rounded-2xl shadow-2xl p-8 border border-slate-800">
          
          {/* Tabs Control */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-900/60 rounded-xl border border-slate-800 mb-6">
            <button
              onClick={() => { setIsLogin(true); setError(''); }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${isLogin ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsLogin(false); setError(''); }}
              className={`py-2 text-sm font-semibold rounded-lg transition-all ${!isLogin ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Register Account
            </button>
          </div>

          {/* Form Actions */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Name field (Register only) */}
            {!isLogin && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-400">Full Name</label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-3 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="Jane Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full glass-input pl-10"
                  />
                </div>
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-400">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-3 text-slate-500" />
                <input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full glass-input pl-10"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-400">Security Password</label>
              <div className="relative">
                <KeyRound size={16} className="absolute left-3 top-3 text-slate-500" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full glass-input pl-10"
                />
              </div>
            </div>

            {/* Role dropdown (Register only) */}
            {!isLogin && (
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-400">Enterprise Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-slate-900/80 border border-slate-800 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
                >
                  <option value="agent">Support Agent</option>
                  <option value="manager">Operations Manager</option>
                  <option value="qa">Quality Analyst</option>
                </select>
              </div>
            )}

            {/* Alerts */}
            {error && (
              <div className="flex items-center gap-2 p-3 text-xs bg-red-950/40 border border-red-500/20 text-red-400 rounded-lg">
                <ShieldAlert size={14} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="flex items-center gap-2 p-3 text-xs bg-green-950/40 border border-green-500/20 text-green-400 rounded-lg">
                <Truck size={14} className="animate-bounce shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-medium rounded-lg text-sm transition-all shadow-lg hover:shadow-blue-500/10"
            >
              {loading ? 'Authenticating Gateway...' : isLogin ? 'Access Triage Console' : 'Register New Agent'}
            </button>
          </form>

          {/* Quick Demo Credentials Access */}
          {isLogin && (
            <div className="mt-6 pt-6 border-t border-slate-800/60">
              <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-3">
                <Info size={13} className="text-blue-400" />
                <span>Quick-Access Demo Credentials:</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleAutofill('agent')}
                  className="py-1.5 px-3 bg-slate-900 border border-slate-800 text-left text-xs rounded-lg hover:bg-slate-850 hover:border-slate-700 text-slate-300 transition-all flex flex-col"
                >
                  <span className="font-semibold text-slate-200">Jane Doe (Agent)</span>
                  <span className="text-[10px] text-slate-500">agent@logistics.com</span>
                </button>
                <button
                  onClick={() => handleAutofill('manager')}
                  className="py-1.5 px-3 bg-slate-900 border border-slate-800 text-left text-xs rounded-lg hover:bg-slate-850 hover:border-slate-700 text-slate-300 transition-all flex flex-col"
                >
                  <span className="font-semibold text-slate-200">Richard Roe (Manager)</span>
                  <span className="text-[10px] text-slate-500">manager@logistics.com</span>
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </main>
  );
}
