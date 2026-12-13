import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileCheck2,
  LogOut,
  MessageSquare,
  Plug,
  Plus,
  RefreshCw,
  Trash2
} from 'lucide-react';
import { api, type AuthUser } from '../api.js';
import type { McpActivityEvent, Proposal } from '../../../shared/types.js';
import { calculateProposalTotal, formatMoney } from '../../../shared/pricing.js';
import { StatusBadge } from '../components/StatusBadge.js';
import { McpConnectModal } from '../components/McpConnectModal.js';

interface DashboardPageProps {
  user: AuthUser;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

export function DashboardPage({ user, onNavigate, onLogout }: DashboardPageProps) {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [activity, setActivity] = useState<McpActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mcpOpen, setMcpOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [pRes, aRes] = await Promise.all([api.listProposals(), api.getMcpActivity()]);
      setProposals(pRes.proposals);
      setActivity(aRes.activity);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    // Auto-refresh every 5s so incoming Claude MCP calls appear live in the dashboard
    const timer = setInterval(loadData, 5000);
    return () => clearInterval(timer);
  }, [loadData]);

  const handleCreateBlank = async () => {
    const created = await api.createProposal({
      title: 'New Custom Consulting Proposal',
      clientName: 'Jordan Lee',
      clientCompany: 'Acme Corp',
      senderName: user.name,
      senderCompany: user.company,
      currency: 'USD',
      executiveSummary: 'Outline the client challenge, implementation plan, and measurable outcomes here.',
      sections: [
        {
          id: 'sec_scope',
          heading: 'Scope & Approach',
          body: 'Describe key deliverables and project phases.'
        }
      ],
      tiers: [
        {
          id: 'tier_std',
          name: 'Standard Engagement',
          tagline: 'Complete delivery in 4 weeks',
          price: 4500,
          billingCycle: 'one-time',
          features: ['Discovery & Architecture', 'Production Implementation', 'Documentation & Training'],
          recommended: true
        }
      ],
      addons: [],
      milestones: [
        {
          id: 'ms_kickoff',
          phase: 'Week 1–2',
          title: 'Kickoff & Delivery',
          deliverables: ['Architecture sign-off', 'Initial build'],
          paymentPercent: 50
        }
      ],
      status: 'draft'
    });
    onNavigate(`/edit/${created.proposal.id}`);
  };

  const handleDelete = async (proposal: Proposal) => {
    if (!window.confirm(`Delete "${proposal.title}"?`)) return;
    await api.deleteProposal(proposal.id);
    loadData();
  };

  const copyClientLink = async (proposal: Proposal) => {
    const url = `${window.location.origin}/p/${proposal.slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(proposal.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const filtered = filter === 'all' ? proposals : proposals.filter((p) => p.status === filter);

  const totalPipeline = proposals.reduce((sum, p) => sum + calculateProposalTotal(p).grandTotal, 0);
  const approvedValue = proposals
    .filter((p) => p.status === 'approved')
    .reduce((sum, p) => sum + (p.approval?.approvedTotal ?? calculateProposalTotal(p).grandTotal), 0);
  const totalViews = proposals.reduce((sum, p) => sum + p.viewCount, 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900">CloseRoom</span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Zero AI Inside
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {user.company} • Signed in as {user.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setMcpOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
            >
              <Plug className="w-3.5 h-3.5 text-emerald-400" />
              Connect Claude MCP
            </button>
            <button
              onClick={handleCreateBlank}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Proposal
            </button>
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-medium transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-7">
        {/* KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Active Pipeline</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{formatMoney(totalPipeline, 'USD')}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Approved &amp; Signed</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">{formatMoney(approvedValue, 'USD')}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Total Proposals</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{proposals.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-medium text-slate-500">Client Portal Views</div>
            <div className="text-2xl font-bold text-indigo-600 mt-1">{totalViews}</div>
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Proposals Table / Cards */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-slate-200">
                {(['all', 'live', 'approved', 'changes_requested', 'draft'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilter(tab)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
                      filter === tab ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {tab === 'all' ? 'All' : tab.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                  </button>
                ))}
              </div>
              <button
                onClick={loadData}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Live Sync (5s)
              </button>
            </div>

            {loading ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                Loading proposals...
              </div>
            ) : filtered.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
                <p className="text-sm text-slate-600">No proposals match this filter yet.</p>
                <button
                  onClick={() => setMcpOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plug className="w-3.5 h-3.5" />
                  Create one from Claude via MCP
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((p) => {
                  const total = p.approval?.approvedTotal ?? calculateProposalTotal(p).grandTotal;
                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-xl border border-slate-200 p-5 hover:border-indigo-200 transition shadow-2xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge status={p.status} />
                            <span
                              className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                                p.createdBy === 'claude_mcp'
                                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {p.createdBy === 'claude_mcp' ? 'Created via Claude MCP' : 'Created Manually'}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                          <p className="text-xs text-slate-500">
                            Prepared for <strong className="text-slate-700">{p.clientName}</strong> ({p.clientCompany})
                          </p>
                        </div>

                        <div className="text-right">
                          <div className="text-lg font-bold text-slate-900">{formatMoney(total, p.currency)}</div>
                          <div className="flex items-center justify-end gap-3 text-xs text-slate-500 mt-1">
                            <span className="inline-flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" /> {p.viewCount} views
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5" /> {p.comments.length}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <code className="text-[11px] text-slate-500 bg-slate-50 px-2 py-1 rounded border border-slate-200">
                          /p/{p.slug}
                        </code>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => copyClientLink(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            {copiedId === p.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            {copiedId === p.id ? 'Copied!' : 'Copy Client Link'}
                          </button>
                          <button
                            onClick={() => onNavigate(`/p/${p.slug}`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Client Room
                          </button>
                          <button
                            onClick={() => onNavigate(`/edit/${p.id}`)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(p)}
                            title="Delete proposal"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Sidebar: Live Claude MCP Activity Feed */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-purple-600" />
                <h2 className="font-bold text-sm text-slate-900">Live Claude MCP Feed</h2>
              </div>
              <span className="text-[11px] text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded-full">
                Listening on /mcp
              </span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Every time a customer asks Claude to create or update a proposal, the MCP call logs here and updates the
              workspace automatically.
            </p>

            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {activity.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">No MCP calls recorded yet.</div>
              ) : (
                activity.map((ev) => (
                  <div key={ev.id} className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <code className="text-[11px] font-semibold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded">
                        {ev.toolName}
                      </code>
                      <span className="text-[10px] text-slate-400">
                        {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-snug">{ev.summary}</p>
                    {ev.proposalSlug && (
                      <button
                        onClick={() => onNavigate(`/edit/${ev.proposalId || ev.proposalSlug}`)}
                        className="text-[11px] font-medium text-indigo-600 hover:underline cursor-pointer"
                      >
                        Open in editor →
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </main>

      <McpConnectModal open={mcpOpen} onClose={() => setMcpOpen(false)} />
    </div>
  );
}

