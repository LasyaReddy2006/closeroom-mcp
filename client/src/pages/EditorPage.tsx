import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Trash2
} from 'lucide-react';
import { api } from '../api.js';
import type { BillingCycle, Milestone, PricingTier, Proposal, ProposalAddon, ProposalSection, ProposalStatus } from '../../../shared/types.js';
import { calculateProposalTotal, formatMoney } from '../../../shared/pricing.js';
import { StatusBadge } from '../components/StatusBadge.js';

interface EditorPageProps {
  proposalId: string;
  onNavigate: (path: string) => void;
}

export function EditorPage({ proposalId, onNavigate }: EditorPageProps) {
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .getProposal(proposalId)
      .then((res) => setProposal(res.proposal))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load proposal'))
      .finally(() => setLoading(false));
  }, [proposalId]);

  const handleSave = async () => {
    if (!proposal) return;
    setSaving(true);
    setError('');
    try {
      const res = await api.updateProposal(proposal.id, {
        title: proposal.title,
        clientName: proposal.clientName,
        clientCompany: proposal.clientCompany,
        clientEmail: proposal.clientEmail,
        senderName: proposal.senderName,
        senderCompany: proposal.senderCompany,
        currency: proposal.currency,
        validUntil: proposal.validUntil,
        executiveSummary: proposal.executiveSummary,
        sections: proposal.sections,
        tiers: proposal.tiers,
        selectedTierId: proposal.selectedTierId,
        addons: proposal.addons,
        milestones: proposal.milestones,
        taxPercent: Number(proposal.taxPercent) || 0,
        discountPercent: Number(proposal.discountPercent) || 0,
        status: proposal.status
      });
      setProposal(res.proposal);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyClientLink = async () => {
    if (!proposal) return;
    await navigator.clipboard.writeText(`${window.location.origin}/p/${proposal.slug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposal || !replyText.trim()) return;
    const res = await api.postVendorComment(proposal.id, {
      authorName: proposal.senderName || 'Founder',
      message: replyText.trim()
    });
    setProposal(res.proposal);
    setReplyText('');
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading editor...</div>;
  }

  if (!proposal) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6">
        <p className="text-sm text-red-600">{error || 'Proposal not found'}</p>
        <button onClick={() => onNavigate('/dashboard')} className="text-xs font-semibold text-indigo-600 cursor-pointer">
          ← Back to Dashboard
        </button>
      </div>
    );
  }

  const breakdown = calculateProposalTotal(proposal);

  const updateSection = (idx: number, patch: Partial<ProposalSection>) => {
    const next = [...proposal.sections];
    next[idx] = { ...next[idx], ...patch };
    setProposal({ ...proposal, sections: next });
  };

  const updateTier = (idx: number, patch: Partial<PricingTier>) => {
    const next = [...proposal.tiers];
    next[idx] = { ...next[idx], ...patch };
    setProposal({ ...proposal, tiers: next });
  };

  const updateAddon = (idx: number, patch: Partial<ProposalAddon>) => {
    const next = [...proposal.addons];
    next[idx] = { ...next[idx], ...patch };
    setProposal({ ...proposal, addons: next });
  };

  const updateMilestone = (idx: number, patch: Partial<Milestone>) => {
    const next = [...proposal.milestones];
    next[idx] = { ...next[idx], ...patch };
    setProposal({ ...proposal, milestones: next });
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate('/dashboard')}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-sm sm:text-base text-slate-900 truncate max-w-md">{proposal.title}</h1>
                <StatusBadge status={proposal.status} />
              </div>
              <p className="text-xs text-slate-500">
                Human Editor • Total Preview: <strong>{formatMoney(breakdown.grandTotal, proposal.currency)}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyClientLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied Link' : 'Copy Client Link'}
            </button>
            {proposal.status !== 'draft' && (
              <button
                onClick={() => onNavigate(`/p/${proposal.slug}`)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-indigo-200 bg-indigo-50 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Live Client Room
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition cursor-pointer disabled:opacity-60"
            >
              {savedToast ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving...' : savedToast ? 'Saved!' : 'Save Changes'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {error && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>}

          {proposal.approval && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-950 space-y-1">
                <div className="font-bold text-sm">Client Approved &amp; Signed</div>
                <p>
                  Signed by <strong>{proposal.approval.signerName}</strong> ({proposal.approval.signerTitle},{' '}
                  {proposal.approval.signerEmail}) on {new Date(proposal.approval.approvedAt).toLocaleString()}
                </p>
                <p>
                  Package: <strong>{proposal.approval.selectedTierName}</strong> • Final Total:{' '}
                  <strong>{formatMoney(proposal.approval.approvedTotal, proposal.currency)}</strong>
                </p>
                {proposal.approval.note && <p className="italic">&ldquo;{proposal.approval.note}&rdquo;</p>}
              </div>
            </div>
          )}

          {/* Core Details */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-bold text-sm text-slate-900">1. Deal Metadata &amp; Publish Status</h2>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Proposal Title</label>
                <input
                  value={proposal.title}
                  onChange={(e) => setProposal({ ...proposal, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Client Contact Name</label>
                <input
                  value={proposal.clientName}
                  onChange={(e) => setProposal({ ...proposal, clientName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Client Company</label>
                <input
                  value={proposal.clientCompany}
                  onChange={(e) => setProposal({ ...proposal, clientCompany: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Publish Status</label>
                <select
                  value={proposal.status}
                  onChange={(e) => setProposal({ ...proposal, status: e.target.value as ProposalStatus })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="draft">Draft (Hidden from Client)</option>
                  <option value="live">Live for Client (/p/{proposal.slug})</option>
                  <option value="changes_requested">Changes Requested</option>
                  <option value="approved">Approved</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Currency</label>
                  <select
                    value={proposal.currency}
                    onChange={(e) => setProposal({ ...proposal, currency: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="SGD">SGD (S$)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Valid Until</label>
                  <input
                    type="date"
                    value={proposal.validUntil || ''}
                    onChange={(e) => setProposal({ ...proposal, validUntil: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Executive Summary</label>
                <textarea
                  rows={3}
                  value={proposal.executiveSummary}
                  onChange={(e) => setProposal({ ...proposal, executiveSummary: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 leading-relaxed"
                />
              </div>
            </div>
          </section>

          {/* Narrative Sections */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-slate-900">2. Scope &amp; Narrative Sections</h2>
              <button
                onClick={() =>
                  setProposal({
                    ...proposal,
                    sections: [
                      ...proposal.sections,
                      { id: `sec_${Date.now()}`, heading: 'New Section', body: 'Details...' }
                    ]
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Section
              </button>
            </div>
            <div className="space-y-4">
              {proposal.sections.map((sec, idx) => (
                <div key={sec.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <input
                      value={sec.heading}
                      onChange={(e) => updateSection(idx, { heading: e.target.value })}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                    />
                    <button
                      onClick={() =>
                        setProposal({
                          ...proposal,
                          sections: proposal.sections.filter((_, i) => i !== idx)
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={sec.body}
                    onChange={(e) => updateSection(idx, { body: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs leading-relaxed"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Pricing Tiers */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-slate-900">3. Interactive Pricing Tiers</h2>
              <button
                onClick={() =>
                  setProposal({
                    ...proposal,
                    tiers: [
                      ...proposal.tiers,
                      {
                        id: `tier_${Date.now()}`,
                        name: 'New Tier',
                        tagline: 'Scope summary',
                        price: 5000,
                        billingCycle: 'one-time',
                        features: ['Deliverable 1', 'Deliverable 2']
                      }
                    ]
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Tier
              </button>
            </div>
            <div className="space-y-4">
              {proposal.tiers.map((tier, idx) => (
                <div key={tier.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Tier Name</label>
                      <input
                        value={tier.name}
                        onChange={(e) => updateTier(idx, { name: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Price ({proposal.currency})</label>
                      <input
                        type="number"
                        value={tier.price}
                        onChange={(e) => updateTier(idx, { price: Number(e.target.value) })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-600 mb-1">Billing Cycle</label>
                      <select
                        value={tier.billingCycle}
                        onChange={(e) => updateTier(idx, { billingCycle: e.target.value as BillingCycle })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="one-time">One-time</option>
                        <option value="monthly">Monthly</option>
                        <option value="quarterly">Quarterly</option>
                        <option value="milestone">Milestone</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Tagline</label>
                    <input
                      value={tier.tagline}
                      onChange={(e) => updateTier(idx, { tagline: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Features (one per line)</label>
                    <textarea
                      rows={3}
                      value={tier.features.join('\n')}
                      onChange={(e) =>
                        updateTier(idx, {
                          features: e.target.value.split('\n').filter((line) => line.trim() !== '')
                        })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(tier.recommended)}
                        onChange={(e) => updateTier(idx, { recommended: e.target.checked })}
                      />
                      Highlight as Recommended
                    </label>
                    {proposal.tiers.length > 1 && (
                      <button
                        onClick={() =>
                          setProposal({ ...proposal, tiers: proposal.tiers.filter((_, i) => i !== idx) })
                        }
                        className="text-red-600 hover:underline cursor-pointer"
                      >
                        Remove Tier
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Optional Add-ons & Adjustments */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-slate-900">4. Optional Add-Ons, Discount &amp; Tax</h2>
              <button
                onClick={() =>
                  setProposal({
                    ...proposal,
                    addons: [
                      ...proposal.addons,
                      {
                        id: `addon_${Date.now()}`,
                        name: 'Optional Add-On',
                        description: 'Extra deliverable',
                        price: 1000,
                        selected: false
                      }
                    ]
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Add-On
              </button>
            </div>

            {proposal.addons.map((addon, idx) => (
              <div key={addon.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid sm:grid-cols-12 gap-2.5 items-center text-xs">
                <div className="sm:col-span-4">
                  <input
                    value={addon.name}
                    onChange={(e) => updateAddon(idx, { name: e.target.value })}
                    placeholder="Add-on name"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-medium"
                  />
                </div>
                <div className="sm:col-span-5">
                  <input
                    value={addon.description}
                    onChange={(e) => updateAddon(idx, { description: e.target.value })}
                    placeholder="Description"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    value={addon.price}
                    onChange={(e) => updateAddon(idx, { price: Number(e.target.value) })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
                  />
                </div>
                <div className="sm:col-span-1 text-right">
                  <button
                    onClick={() => setProposal({ ...proposal, addons: proposal.addons.filter((_, i) => i !== idx) })}
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            <div className="grid grid-cols-2 gap-4 pt-2 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Discount (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={proposal.discountPercent}
                  onChange={(e) => setProposal({ ...proposal, discountPercent: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tax / GST (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={proposal.taxPercent}
                  onChange={(e) => setProposal({ ...proposal, taxPercent: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono"
                />
              </div>
            </div>
          </section>

          {/* Milestones */}
          <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-slate-900">5. Delivery Milestones</h2>
              <button
                onClick={() =>
                  setProposal({
                    ...proposal,
                    milestones: [
                      ...proposal.milestones,
                      { id: `ms_${Date.now()}`, phase: 'Week 5–6', title: 'Launch & Handoff', deliverables: [] }
                    ]
                  })
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Milestone
              </button>
            </div>
            <div className="space-y-3">
              {proposal.milestones.map((ms, idx) => (
                <div key={ms.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid sm:grid-cols-12 gap-2.5 text-xs items-center">
                  <div className="sm:col-span-3">
                    <input
                      value={ms.phase}
                      onChange={(e) => updateMilestone(idx, { phase: e.target.value })}
                      placeholder="Week 1–2"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <input
                      value={ms.title}
                      onChange={(e) => updateMilestone(idx, { title: e.target.value })}
                      placeholder="Milestone title"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-medium"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="number"
                      value={ms.paymentPercent ?? ''}
                      onChange={(e) => updateMilestone(idx, { paymentPercent: Number(e.target.value) })}
                      placeholder="% Pay"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono"
                    />
                  </div>
                  <div className="sm:col-span-1 text-right">
                    <button
                      onClick={() =>
                        setProposal({
                          ...proposal,
                          milestones: proposal.milestones.filter((_, i) => i !== idx)
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Live Deterministic Pricing & Client Thread */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-20">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-sm text-slate-900">Deterministic Quote Summary</h3>
            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Selected Tier</span>
                <span className="font-medium text-slate-900">{formatMoney(breakdown.tierPrice, proposal.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>Selected Add-ons</span>
                <span className="font-medium text-slate-900">{formatMoney(breakdown.addonsTotal, proposal.currency)}</span>
              </div>
              {breakdown.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({proposal.discountPercent}%)</span>
                  <span>-{formatMoney(breakdown.discountAmount, proposal.currency)}</span>
                </div>
              )}
              {breakdown.taxAmount > 0 && (
                <div className="flex justify-between">
                  <span>Tax ({proposal.taxPercent}%)</span>
                  <span>{formatMoney(breakdown.taxAmount, proposal.currency)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-slate-900">
                <span>Total Quote</span>
                <span>{formatMoney(breakdown.grandTotal, proposal.currency)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-bold text-sm text-slate-900">Client Q&amp;A Thread ({proposal.comments.length})</h3>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {proposal.comments.length === 0 ? (
                <p className="text-xs text-slate-400">No client comments yet.</p>
              ) : (
                proposal.comments.map((c) => (
                  <div
                    key={c.id}
                    className={`p-3 rounded-lg text-xs space-y-1 ${
                      c.authorRole === 'client'
                        ? 'bg-amber-50 border border-amber-100'
                        : 'bg-indigo-50 border border-indigo-100'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold">
                      <span>{c.authorName}</span>
                      <span className="text-[10px] uppercase tracking-wide opacity-70">{c.authorRole}</span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{c.message}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleSendReply} className="flex gap-2">
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Reply to client..."
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

