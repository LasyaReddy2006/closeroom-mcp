import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, FileCheck2, Lock, Plug, ShieldCheck, Sparkles, SlidersHorizontal } from 'lucide-react';
import { api, type AuthUser } from '../api.js';
import { McpConnectModal } from '../components/McpConnectModal.js';

interface LandingLoginPageProps {
  onLoginSuccess: (user: AuthUser) => void;
  onNavigate: (path: string) => void;
}

export function LandingLoginPage({ onLoginSuccess, onNavigate }: LandingLoginPageProps) {
  const [email, setEmail] = useState('founder@closeroom.app');
  const [password, setPassword] = useState('volopay2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mcpModalOpen, setMcpModalOpen] = useState(false);

  useEffect(() => {
    api
      .getDemoHint()
      .then((hint) => {
        setEmail(hint.email);
        setPassword(hint.password);
      })
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { user } = await api.login(email, password);
      onLoginSuccess(user);
      onNavigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
      <header className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <FileCheck2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight">CloseRoom</span>
            <span className="ml-2 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              0% AI Inside • 100% MCP-Powered
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMcpModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium border border-white/15 transition cursor-pointer"
          >
            <Plug className="w-3.5 h-3.5 text-emerald-300" />
            MCP Setup Link
          </button>
          <button
            onClick={() => onNavigate('/p/northstar-q3-revops-automation')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 text-xs font-medium border border-indigo-400/30 transition cursor-pointer"
          >
            Live Client Sample
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-indigo-200 text-xs font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Built for B2B Consultants, Agencies & Service Founders
          </div>

          <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            Claude writes the proposal.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-emerald-300">
              CloseRoom closes the deal.
            </span>
          </h1>

          <p className="text-slate-300 text-base lg:text-lg leading-relaxed max-w-2xl">
            Paste messy discovery call notes or an RFP into your own Claude chat. Claude sends a structured, interactive
            proposal into CloseRoom via MCP—you fine-tune prices in seconds, and your client selects packages, asks
            questions, and signs online.
          </p>

          <div className="grid sm:grid-cols-3 gap-4 pt-2">
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-indigo-300 font-semibold text-sm">
                <Sparkles className="w-4 h-4" />
                1. Claude Thinks
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Customer&apos;s own Claude plan reads call transcripts & writes scope via MCP. Zero AI API cost to us.
              </p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
                <SlidersHorizontal className="w-4 h-4" />
                2. Founder Edits
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Adjust tier prices, add-ons, milestones, or text in a clean editor before sending.
              </p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-sky-300 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                3. Client Signs
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Stays live on the web 24/7 with deterministic math, Q&amp;A thread, view tracking &amp; digital sign-off.
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white text-slate-900 rounded-2xl shadow-2xl p-7 border border-slate-200">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Founder Deal Room</h2>
                <p className="text-xs text-slate-500 mt-0.5">Sign in to inspect, edit &amp; share proposals</p>
              </div>
              <div className="p-2 rounded-lg bg-slate-100 text-slate-600">
                <Lock className="w-4 h-4" />
              </div>
            </div>

            <div className="mb-5 p-3.5 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-950 space-y-1">
              <div className="font-semibold">Reviewer Test Credentials (Pre-filled)</div>
              <div className="font-mono text-[11px] text-indigo-800">
                Email: {email} &nbsp;|&nbsp; Password: {password}
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition shadow-sm cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Open Founder Dashboard'}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Want to see what clients see?</span>
              <button
                onClick={() => onNavigate('/p/northstar-q3-revops-automation')}
                className="font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                Open Live Client Proposal →
              </button>
            </div>
          </div>
        </div>
      </main>

      <McpConnectModal open={mcpModalOpen} onClose={() => setMcpModalOpen(false)} />
    </div>
  );
}

