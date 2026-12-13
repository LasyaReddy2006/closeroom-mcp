import type { ProposalStatus } from '../../../shared/types.js';

const STYLES: Record<ProposalStatus, { label: string; classes: string }> = {
  draft: {
    label: 'Draft',
    classes: 'bg-slate-100 text-slate-700 border-slate-200'
  },
  live: {
    label: 'Live for Client',
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200'
  },
  approved: {
    label: 'Approved & Signed',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  changes_requested: {
    label: 'Changes Requested',
    classes: 'bg-amber-50 text-amber-800 border-amber-200'
  }
};

export function StatusBadge({ status }: { status: ProposalStatus }) {
  const s = STYLES[status] || STYLES.draft;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${s.classes}`}>
      {s.label}
    </span>
  );
}

