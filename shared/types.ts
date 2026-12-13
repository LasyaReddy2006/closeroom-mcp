export type ProposalStatus = 'draft' | 'live' | 'approved' | 'changes_requested';

export type BillingCycle = 'one-time' | 'monthly' | 'quarterly' | 'milestone';

export interface ProposalSection {
  id: string;
  heading: string;
  body: string;
}

export interface PricingTier {
  id: string;
  name: string;
  tagline: string;
  price: number;
  billingCycle: BillingCycle;
  features: string[];
  recommended?: boolean;
}

export interface ProposalAddon {
  id: string;
  name: string;
  description: string;
  price: number;
  selected: boolean;
}

export interface Milestone {
  id: string;
  phase: string;
  title: string;
  deliverables: string[];
  paymentPercent?: number;
}

export interface ProposalComment {
  id: string;
  authorName: string;
  authorRole: 'client' | 'vendor';
  sectionTitle?: string;
  message: string;
  createdAt: string;
}

export interface ApprovalRecord {
  signerName: string;
  signerEmail: string;
  signerTitle: string;
  selectedTierId?: string;
  selectedTierName?: string;
  selectedAddonIds: string[];
  approvedTotal: number;
  note?: string;
  approvedAt: string;
}

export interface Proposal {
  id: string;
  slug: string;
  title: string;
  clientName: string;
  clientCompany: string;
  clientEmail?: string;
  senderName: string;
  senderCompany: string;
  currency: string;
  validUntil?: string;
  executiveSummary: string;
  sections: ProposalSection[];
  tiers: PricingTier[];
  selectedTierId?: string;
  addons: ProposalAddon[];
  milestones: Milestone[];
  taxPercent: number;
  discountPercent: number;
  status: ProposalStatus;
  viewCount: number;
  lastViewedAt?: string;
  comments: ProposalComment[];
  approval?: ApprovalRecord;
  createdBy: 'claude_mcp' | 'human';
  createdAt: string;
  updatedAt: string;
}

export interface McpActivityEvent {
  id: string;
  toolName: string;
  summary: string;
  proposalId?: string;
  proposalSlug?: string;
  timestamp: string;
}

export interface DatabaseState {
  proposals: Proposal[];
  mcpActivity: McpActivityEvent[];
}

