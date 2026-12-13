import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { api } from '../api.js';
import type { Proposal } from '../../../shared/types.js';
import { calculateProposalTotal, formatMoney } from '../../../shared/pricing.js';
import { StatusBadge } from '../components/StatusBadge.js';

interface PublicProposalPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export function PublicProposalPage({ slug, onNavigate }: PublicProposalPageProps) {
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Interactive client selections
  const [selectedTierId, setSelectedTierId] = useState<string>('');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);

  // Comment state
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentSection, setCommentSection] = useState('General');
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  // Approval / Sign-off state
  const [signerName, setSignerName] = useState('');
  const [signerEmail, setSignerEmail] = useState('');
  const [signerTitle, setSignerTitle] = useState('');
  const [approvalNote, setApprovalNote] = useState('');
  const [submittingApproval, setSubmittingApproval] = useState(false);
  const [showChangeForm, setShowChangeForm] = useState(false);
  const [changeRequestMsg, setChangeRequestMsg] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const viewRecordedRef = useRef(false);

  useEffect(() => {
    setLoading(true);
    api
      .getPublicProposal(slug)
      .then((res) => {
        const p = res.proposal;
        setProposal(p);
        setSelectedTierId(
          p.approval?.selectedTierId || p.selectedTierId || p.tiers.find((t) => t.recommended)?.id || p.tiers[0]?.id || ''
        );
        setSelectedAddonIds(
          p.approval?.selectedAddonIds || p.addons.filter((a) => a.selected).map((a) => a.id)
        );
        setCommentAuthor(p.clientName || '');
        setSignerName(p.clientName || '');
        setSignerEmail(p.clientEmail || '');

        if (!viewRecordedRef.current) {
          viewRecordedRef.current = true;
          api.recordPublicView(slug).catch(() => {});
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Proposal unavailable'))
      .finally(() => setLoading(false));
  }, [slug]);

  const toggleAddon = (id: string) => {
    if (proposal?.status === 'approved') return;
    setSelectedAddonIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposal || !commentAuthor.trim() || !commentText.trim()) return;
    setPostingComment(true);
    try {
      const res = await api.postClientComment(proposal.slug, {
        authorName: commentAuthor.trim(),
        sectionTitle: commentSection,
        message: commentText.trim()
      });
      setProposal(res.proposal);
      setCommentText('');
    } finally {
      setPostingComment(false);
    }
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposal) return;
    setSubmittingApproval(true);
    setActionMessage('');
    try {
      const res = await api.approveProposal(proposal.slug, {
        signerName: signerName.trim(),
        signerEmail: signerEmail.trim(),
        signerTitle: signerTitle.trim(),
        selectedTierId,
        selectedAddonIds,
        note: approvalNote.trim() || undefined
      });
      setProposal(res.proposal);
      setActionMessage('Proposal signed and approved!');
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Could not submit approval');
    } finally {
      setSubmittingApproval(false);
    }
  };

  const handleRequestChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposal || !changeRequestMsg.trim()) return;
    setSubmittingApproval(true);
    try {
      const res = await api.requestChanges(proposal.slug, {
        authorName: signerName.trim() || proposal.clientName,
        message: changeRequestMsg.trim()
      });
      setProposal(res.proposal);
      setShowChangeForm(false);
      setChangeRequestMsg('');
      setActionMessage('Requested changes sent back to the founder.');
    } finally {
      setSubmittingApproval(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading proposal room...
      </div>
    );
  }

  if (!proposal) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center space-y-3">
        <h1 className="text-xl font-bold text-slate-900">Proposal Not Available</h1>
        <p className="text-sm text-slate-500 max-w-md">{error}</p>
        <button
          onClick={() => onNavigate('/')}
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
        >
          Go to CloseRoom Home
        </button>
      </div>
    );
  }

  const breakdown = calculateProposalTotal(proposal, selectedTierId, selectedAddonIds);
  const selectedTier = proposal.tiers.find((t) => t.id === selectedTierId) ?? proposal.tiers[0];
  const isApproved = proposal.status === 'approved' && Boolean(proposal.approval);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">{proposal.senderCompany}</div>
              <div className="text-[11px] text-slate-500">Interactive Client Proposal Room</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <StatusBadge status={proposal.status} />
            <button
              onClick={() => onNavigate('/dashboard')}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Founder Login →
            </button>
          </div>
        </div>
      </div>

      {/* Hero Header */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 text-white">
        <div className="max-w-5xl mx-auto px-6 py-10 space-y-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-indigo-200">
            <span>Prepared for <strong className="text-white">{proposal.clientName}</strong> · {proposal.clientCompany}</span>
            {proposal.validUntil && (
              <span className="inline-flex items-center gap-1 bg-white/10 px-2.5 py-0.5 rounded-full">
                <Calendar className="w-3.5 h-3.5" /> Valid until {proposal.validUntil}
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{proposal.title}</h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-3xl">{proposal.executiveSummary}</p>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-6 py-10 grid lg:grid-cols-12 gap-8 items-start">
        {/* Left Content: Scope, Tiers, Add-ons, Milestones, Q&A */}
        <div className="lg:col-span-8 space-y-8">
          {/* Narrative Sections */}
          {proposal.sections.length > 0 && (
            <div className="space-y-4">
              {proposal.sections.map((sec) => (
                <section key={sec.id} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2.5 shadow-2xs">
                  <h2 className="text-lg font-bold text-slate-900">{sec.heading}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{sec.body}</p>
                </section>
              ))}
            </div>
          )}

          {/* Interactive Package Selection */}
          {proposal.tiers.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Select Your Package</h2>
                <span className="text-xs text-slate-500">Click a package to update your live total</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {proposal.tiers.map((tier) => {
                  const active = tier.id === selectedTier?.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      disabled={isApproved}
                      onClick={() => setSelectedTierId(tier.id)}
                      className={`text-left rounded-2xl p-5 border-2 transition cursor-pointer ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/40 shadow-sm'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      } ${isApproved ? 'opacity-90 cursor-default' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-slate-900">{tier.name}</h3>
                            {tier.recommended && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-600 text-white">
                                <Sparkles className="w-3 h-3" /> Recommended
                              </span>
                            )}
                          </div>
                          {tier.tagline && <p className="text-xs text-slate-500 mt-1">{tier.tagline}</p>}
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            active ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300'
                          }`}
                        >
                          {active && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </div>
                      </div>

                      <div className="mt-4 flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold text-slate-900">
                          {formatMoney(tier.price, proposal.currency)}
                        </span>
                        <span className="text-xs text-slate-500">/ {tier.billingCycle}</span>
                      </div>

                      {tier.features.length > 0 && (
                        <ul className="mt-4 space-y-1.5 text-xs text-slate-700">
                          {tier.features.map((f, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Interactive Optional Add-Ons */}
          {proposal.addons.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">Optional Add-Ons</h2>
              <div className="space-y-2.5">
                {proposal.addons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex items-center justify-between gap-4 p-4 rounded-xl border transition ${
                        checked ? 'border-indigo-500 bg-indigo-50/30' : 'border-slate-200 bg-white'
                      } ${isApproved ? 'cursor-default' : 'cursor-pointer hover:border-slate-300'}`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          disabled={isApproved}
                          checked={checked}
                          onChange={() => toggleAddon(addon.id)}
                          className="mt-1 h-4 w-4 accent-indigo-600"
                        />
                        <div>
                          <div className="font-semibold text-sm text-slate-900">{addon.name}</div>
                          {addon.description && <p className="text-xs text-slate-500 mt-0.5">{addon.description}</p>}
                        </div>
                      </div>
                      <span className="font-bold text-sm text-slate-900 shrink-0">
                        +{formatMoney(addon.price, proposal.currency)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          )}

          {/* Milestones */}
          {proposal.milestones.length > 0 && (
            <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-600" /> Delivery Timeline &amp; Milestones
              </h2>
              <div className="space-y-3">
                {proposal.milestones.map((ms, idx) => (
                  <div key={ms.id} className="flex items-start gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-indigo-600">{ms.phase}</span>
                        {ms.paymentPercent ? (
                          <span className="text-[11px] font-medium text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                            {ms.paymentPercent}% milestone payment
                          </span>
                        ) : null}
                      </div>
                      <div className="font-semibold text-sm text-slate-900 mt-0.5">{ms.title}</div>
                      {ms.deliverables.length > 0 && (
                        <div className="text-xs text-slate-600 mt-1">{ms.deliverables.join(' • ')}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Client Q&A Discussion */}
          <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-600" /> Questions &amp; Alignment ({proposal.comments.length})
            </h2>

            <div className="space-y-3">
              {proposal.comments.length === 0 ? (
                <p className="text-xs text-slate-400">Have a question about scope or timeline? Ask below.</p>
              ) : (
                proposal.comments.map((c) => (
                  <div
                    key={c.id}
                    className={`p-3.5 rounded-xl text-xs space-y-1 ${
                      c.authorRole === 'vendor'
                        ? 'bg-indigo-50 border border-indigo-100'
                        : 'bg-slate-50 border border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">
                        {c.authorName}{' '}
                        <span className="font-normal text-slate-500">
                          ({c.authorRole === 'vendor' ? proposal.senderCompany : proposal.clientCompany})
                        </span>
                      </span>
                      {c.sectionTitle && <span className="text-[11px] text-slate-500">{c.sectionTitle}</span>}
                    </div>
                    <p className="text-slate-700 leading-relaxed">{c.message}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handlePostComment} className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                <input
                  required
                  value={commentAuthor}
                  onChange={(e) => setCommentAuthor(e.target.value)}
                  placeholder="Your name"
                  className="px-3 py-2 rounded-lg border border-slate-300"
                />
                <select
                  value={commentSection}
                  onChange={(e) => setCommentSection(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="General">Topic: General</option>
                  <option value="Pricing & Scope">Topic: Pricing &amp; Scope</option>
                  <option value="Timeline">Topic: Timeline</option>
                  {proposal.sections.map((s) => (
                    <option key={s.id} value={s.heading}>
                      Section: {s.heading}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  required
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Ask a question or leave feedback for the team..."
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="submit"
                  disabled={postingComment}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Post
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Sticky Right Column: Live Deterministic Quote & Digital Sign-off */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-slate-900">Investment Summary</h3>

            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>{selectedTier?.name || 'Base Package'}</span>
                <span className="font-semibold text-slate-900">
                  {formatMoney(breakdown.tierPrice, proposal.currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Selected Add-ons ({selectedAddonIds.length})</span>
                <span className="font-semibold text-slate-900">
                  {formatMoney(breakdown.addonsTotal, proposal.currency)}
                </span>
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
              <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
                <span className="font-bold text-sm text-slate-900">Total Investment</span>
                <span className="text-2xl font-extrabold text-indigo-600">
                  {formatMoney(breakdown.grandTotal, proposal.currency)}
                </span>
              </div>
            </div>

            {actionMessage && (
              <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
                {actionMessage}
              </div>
            )}

            {isApproved && proposal.approval ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-bold text-sm text-emerald-800">
                  <ShieldCheck className="w-5 h-5" /> Proposal Signed &amp; Approved
                </div>
                <div>
                  <strong>Signed by:</strong> {proposal.approval.signerName} ({proposal.approval.signerTitle})
                </div>
                <div>
                  <strong>Email:</strong> {proposal.approval.signerEmail}
                </div>
                <div>
                  <strong>Approved Total:</strong>{' '}
                  {formatMoney(proposal.approval.approvedTotal, proposal.currency)}
                </div>
                <div className="text-[11px] text-emerald-700">
                  Timestamp: {new Date(proposal.approval.approvedAt).toLocaleString()}
                </div>
              </div>
            ) : (
              <>
                <form onSubmit={handleApprove} className="space-y-3 pt-2 border-t border-slate-100 text-xs">
                  <div className="font-bold text-slate-900">Approve &amp; Sign Scope</div>
                  <input
                    required
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    placeholder="Your Full Name"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                  <input
                    required
                    type="email"
                    value={signerEmail}
                    onChange={(e) => setSignerEmail(e.target.value)}
                    placeholder="Work Email"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                  <input
                    required
                    value={signerTitle}
                    onChange={(e) => setSignerTitle(e.target.value)}
                    placeholder="Job Title (e.g., VP Operations)"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                  <textarea
                    rows={2}
                    value={approvalNote}
                    onChange={(e) => setApprovalNote(e.target.value)}
                    placeholder="Optional kickoff note..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                  <button
                    type="submit"
                    disabled={submittingApproval}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {submittingApproval ? 'Submitting...' : 'Approve & Sign Proposal'}
                  </button>
                </form>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setShowChangeForm((v) => !v)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Need scope adjustments? Request changes
                  </button>
                </div>

                {showChangeForm && (
                  <form onSubmit={handleRequestChanges} className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                    <textarea
                      required
                      rows={2}
                      value={changeRequestMsg}
                      onChange={(e) => setChangeRequestMsg(e.target.value)}
                      placeholder="Describe what you'd like adjusted..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300"
                    />
                    <button
                      type="submit"
                      className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold cursor-pointer"
                    >
                      Send Change Request
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}

