import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  ApprovalRecord,
  DatabaseState,
  McpActivityEvent,
  Milestone,
  PricingTier,
  Proposal,
  ProposalAddon,
  ProposalComment,
  ProposalSection,
  ProposalStatus
} from '../shared/types.js';
import { calculateProposalTotal } from '../shared/pricing.js';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'closeroom-db.json');

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 56) || `proposal-${crypto.randomBytes(3).toString('hex')}`
  );
}

function createSeedData(): DatabaseState {
  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000).toISOString();
  const daysAhead = (d: number) => new Date(now.getTime() + d * 86400000).toISOString().slice(0, 10);

  const p1: Proposal = {
    id: 'prop_northstar01',
    slug: 'northstar-q3-revops-automation',
    title: 'Q3 Revenue Operations & Billing Automation Rollout',
    clientName: 'Arjun Mehta',
    clientCompany: 'Northstar Logistics',
    clientEmail: 'arjun.mehta@northstarlogistics.io',
    senderName: 'Riya Sharma',
    senderCompany: 'Kinetix Ops Studio',
    currency: 'USD',
    validUntil: daysAhead(21),
    executiveSummary:
      'Following our discovery workshop, this proposal outlines a 6-week implementation to unify Northstar Logistics’ quote-to-cash pipeline, automate regional invoice reconciliation, and cut manual finance close time by 65%.',
    sections: [
      {
        id: 'sec_1',
        heading: 'The Bottleneck We Observed',
        body: 'Your operations team currently reconciles shipment manifests across three regional spreadsheets before issuing invoices. This introduces a 5-day billing lag and roughly 4% variance in fuel surcharge pass-throughs.'
      },
      {
        id: 'sec_2',
        heading: 'Proposed Architecture & Rollout',
        body: 'We will deploy a deterministic webhook bridge between your TMS and ERP, standardize approval thresholds for freight adjustments, and train your 12-person finance ops squad with live runbooks.'
      },
      {
        id: 'sec_3',
        heading: 'Success Metrics (90-Day Target)',
        body: '• Reduce invoice issuance lag from 5 business days to under 4 hours\n• Eliminate manual CSV re-entry across Mumbai, Singapore, and Dubai hubs\n• Achieve 99.8% automated line-item match rate'
      }
    ],
    tiers: [
      {
        id: 'tier_core',
        name: 'Core Automation Sprint',
        tagline: 'Single-region TMS-to-ERP pipeline & finance playbooks',
        price: 6500,
        billingCycle: 'one-time',
        features: [
          '1 regional hub integration (India or APAC)',
          'Automated invoice generation & exception alerts',
          '2 live team training workshops',
          '30 days post-launch Slack support'
        ]
      },
      {
        id: 'tier_scale',
        name: 'Multi-Hub Scale',
        tagline: 'All 3 hubs + multi-currency reconciliation & SLA dashboard',
        price: 11800,
        billingCycle: 'one-time',
        recommended: true,
        features: [
          'All 3 regional hubs (India, Singapore, Dubai)',
          'Multi-currency FX & fuel surcharge rule engine',
          'Executive close-readiness audit dashboard',
          '60 days priority engineering & ops support'
        ]
      }
    ],
    selectedTierId: 'tier_scale',
    addons: [
      {
        id: 'addon_1',
        name: 'Historical 12-Month Data Backfill',
        description: 'Clean and migrate prior 12 months of freight invoices for audit parity.',
        price: 1800,
        selected: true
      },
      {
        id: 'addon_2',
        name: 'Dedicated CFO Weekly Digest Setup',
        description: 'Automated Monday morning cash-collection & variance summary.',
        price: 950,
        selected: false
      }
    ],
    milestones: [
      {
        id: 'ms_1',
        phase: 'Week 1–2',
        title: 'Discovery, Schema Mapping & Sandbox',
        deliverables: ['ERP & TMS field mapping spec', 'Staging environment live'],
        paymentPercent: 40
      },
      {
        id: 'ms_2',
        phase: 'Week 3–4',
        title: 'Rule Engine & Exception Workflows',
        deliverables: ['Fuel surcharge & tax rules', 'Finance approval queue'],
        paymentPercent: 30
      },
      {
        id: 'ms_3',
        phase: 'Week 5–6',
        title: 'UAT, Team Training & Go-Live',
        deliverables: ['Parallel close dry-run', 'Production cutover & SOPs'],
        paymentPercent: 30
      }
    ],
    taxPercent: 0,
    discountPercent: 0,
    status: 'live',
    viewCount: 4,
    lastViewedAt: daysAgo(0),
    comments: [
      {
        id: 'cmt_1',
        authorName: 'Arjun Mehta',
        authorRole: 'client',
        sectionTitle: 'Proposed Architecture & Rollout',
        message: 'Can we confirm whether our Singapore GST codes are mapped inside Multi-Hub Scale?',
        createdAt: daysAgo(1)
      },
      {
        id: 'cmt_2',
        authorName: 'Riya Sharma',
        authorRole: 'vendor',
        sectionTitle: 'Proposed Architecture & Rollout',
        message: 'Yes! Singapore GST + UAE VAT codes are included in the Multi-Hub Scale rule engine.',
        createdAt: daysAgo(0)
      }
    ],
    createdBy: 'claude_mcp',
    createdAt: daysAgo(2),
    updatedAt: daysAgo(0)
  };

  const p2: Proposal = {
    id: 'prop_apex02',
    slug: 'apex-fintech-design-system',
    title: 'Design System & Checkout Flow Modernization',
    clientName: 'Maya Nair',
    clientCompany: 'ApexPay Technologies',
    clientEmail: 'maya@apexpay.dev',
    senderName: 'Riya Sharma',
    senderCompany: 'Kinetix Ops Studio',
    currency: 'USD',
    validUntil: daysAhead(14),
    executiveSummary:
      'A focused 4-week product design engagement to unify ApexPay’s B2B merchant portal into a tokenized component library and raise onboarding completion.',
    sections: [
      {
        id: 'sec_a1',
        heading: 'Scope of Work',
        body: 'Audit existing 42 merchant screens, consolidate into 24 accessible Figma + React components, and redesign the 3-step KYB verification flow.'
      }
    ],
    tiers: [
      {
        id: 'tier_ds',
        name: 'Complete Design System Package',
        tagline: 'Figma tokens + React Tailwind component kit',
        price: 8400,
        billingCycle: 'one-time',
        recommended: true,
        features: [
          'Tokenized Figma library (light/dark)',
          '24 production React components',
          'Redesigned KYB onboarding flow'
        ]
      }
    ],
    selectedTierId: 'tier_ds',
    addons: [
      {
        id: 'addon_a1',
        name: 'Interactive Storybook Documentation',
        description: 'Hosted component playground for your engineering team.',
        price: 1200,
        selected: true
      }
    ],
    milestones: [
      {
        id: 'ms_a1',
        phase: 'Week 1–2',
        title: 'UI Audit & Token Architecture',
        deliverables: ['Component inventory', 'Color/type/spacing tokens'],
        paymentPercent: 50
      },
      {
        id: 'ms_a2',
        phase: 'Week 3–4',
        title: 'React Component Delivery & Handoff',
        deliverables: ['24 coded components', 'KYB prototype'],
        paymentPercent: 50
      }
    ],
    taxPercent: 0,
    discountPercent: 5,
    status: 'approved',
    viewCount: 9,
    lastViewedAt: daysAgo(1),
    comments: [],
    approval: {
      signerName: 'Maya Nair',
      signerEmail: 'maya@apexpay.dev',
      signerTitle: 'VP of Product',
      selectedTierId: 'tier_ds',
      selectedTierName: 'Complete Design System Package',
      selectedAddonIds: ['addon_a1'],
      approvedTotal: 9120,
      note: 'Approved for Monday kickoff. Please send invoice #1 to ap@apexpay.dev.',
      approvedAt: daysAgo(1)
    },
    createdBy: 'claude_mcp',
    createdAt: daysAgo(5),
    updatedAt: daysAgo(1)
  };

  const activity: McpActivityEvent[] = [
    {
      id: makeId('mcp'),
      toolName: 'create_proposal',
      summary: 'Claude created "Q3 Revenue Operations & Billing Automation Rollout" for Northstar Logistics',
      proposalId: p1.id,
      proposalSlug: p1.slug,
      timestamp: daysAgo(2)
    },
    {
      id: makeId('mcp'),
      toolName: 'create_proposal',
      summary: 'Claude created "Design System & Checkout Flow Modernization" for ApexPay Technologies',
      proposalId: p2.id,
      proposalSlug: p2.slug,
      timestamp: daysAgo(5)
    }
  ];

  return { proposals: [p1, p2], mcpActivity: activity };
}

export interface CreateProposalInput {
  title: string;
  clientName: string;
  clientCompany: string;
  clientEmail?: string;
  senderName?: string;
  senderCompany?: string;
  currency?: string;
  validUntil?: string;
  executiveSummary: string;
  sections?: Array<{ id?: string; heading: string; body: string }>;
  tiers?: Array<{
    id?: string;
    name: string;
    tagline?: string;
    price: number;
    billingCycle?: PricingTier['billingCycle'];
    features?: string[];
    recommended?: boolean;
  }>;
  addons?: Array<{
    id?: string;
    name: string;
    description?: string;
    price: number;
    selected?: boolean;
  }>;
  milestones?: Array<{
    id?: string;
    phase: string;
    title: string;
    deliverables?: string[];
    paymentPercent?: number;
  }>;
  taxPercent?: number;
  discountPercent?: number;
  status?: ProposalStatus;
  createdBy?: 'claude_mcp' | 'human';
}

export interface UpdateProposalInput {
  title?: string;
  clientName?: string;
  clientCompany?: string;
  clientEmail?: string;
  senderName?: string;
  senderCompany?: string;
  currency?: string;
  validUntil?: string;
  executiveSummary?: string;
  sections?: ProposalSection[];
  tiers?: PricingTier[];
  selectedTierId?: string;
  addons?: ProposalAddon[];
  milestones?: Milestone[];
  taxPercent?: number;
  discountPercent?: number;
  status?: ProposalStatus;
}

class ProposalStore {
  private state: DatabaseState | null = null;
  private writeQueue: Promise<void> = Promise.resolve();

  private async ensureLoaded(): Promise<DatabaseState> {
    if (this.state) return this.state;
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
      const raw = await fs.readFile(DB_FILE, 'utf-8');
      this.state = JSON.parse(raw) as DatabaseState;
    } catch {
      this.state = createSeedData();
      await this.persist();
    }
    return this.state;
  }

  private async persist(): Promise<void> {
    const snapshot = JSON.stringify(this.state, null, 2);
    this.writeQueue = this.writeQueue.then(async () => {
      await fs.mkdir(DATA_DIR, { recursive: true });
      const tmpPath = `${DB_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
      await fs.writeFile(tmpPath, snapshot, 'utf-8');
      await fs.rename(tmpPath, DB_FILE);
    });
    await this.writeQueue;
  }

  private uniqueSlug(base: string, proposals: Proposal[]): string {
    const candidate = slugify(base);
    if (!proposals.some((p) => p.slug === candidate)) return candidate;
    let counter = 2;
    while (proposals.some((p) => p.slug === `${candidate}-${counter}`)) {
      counter += 1;
    }
    return `${candidate}-${counter}`;
  }

  async listProposals(status?: ProposalStatus): Promise<Proposal[]> {
    const db = await this.ensureLoaded();
    const list = status ? db.proposals.filter((p) => p.status === status) : db.proposals;
    return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getProposal(idOrSlug: string): Promise<Proposal | undefined> {
    const db = await this.ensureLoaded();
    return db.proposals.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
  }

  async createProposal(input: CreateProposalInput): Promise<Proposal> {
    const db = await this.ensureLoaded();
    const now = new Date().toISOString();

    const hasExplicitRecommended = (input.tiers ?? []).some((t) => Boolean(t.recommended));
    const tiers: PricingTier[] = (input.tiers ?? []).map((t, idx) => ({
      id: t.id || makeId('tier'),
      name: t.name,
      tagline: t.tagline ?? '',
      price: Number(t.price) || 0,
      billingCycle: t.billingCycle ?? 'one-time',
      features: t.features ?? [],
      recommended: hasExplicitRecommended ? Boolean(t.recommended) : idx === 0
    }));

    const recommendedTier = tiers.find((t) => t.recommended) ?? tiers[0];

    const proposal: Proposal = {
      id: makeId('prop'),
      slug: this.uniqueSlug(`${input.clientCompany}-${input.title}`, db.proposals),
      title: input.title,
      clientName: input.clientName,
      clientCompany: input.clientCompany,
      clientEmail: input.clientEmail,
      senderName: input.senderName || 'Alex Rivera',
      senderCompany: input.senderCompany || 'Studio Partner',
      currency: (input.currency || 'USD').toUpperCase(),
      validUntil: input.validUntil || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      executiveSummary: input.executiveSummary,
      sections: (input.sections ?? []).map((s) => ({
        id: s.id || makeId('sec'),
        heading: s.heading,
        body: s.body
      })),
      tiers,
      selectedTierId: recommendedTier?.id,
      addons: (input.addons ?? []).map((a) => ({
        id: a.id || makeId('addon'),
        name: a.name,
        description: a.description ?? '',
        price: Number(a.price) || 0,
        selected: Boolean(a.selected)
      })),
      milestones: (input.milestones ?? []).map((m) => ({
        id: m.id || makeId('ms'),
        phase: m.phase,
        title: m.title,
        deliverables: m.deliverables ?? [],
        paymentPercent: m.paymentPercent
      })),
      taxPercent: Number(input.taxPercent) || 0,
      discountPercent: Number(input.discountPercent) || 0,
      status: input.status ?? 'live',
      viewCount: 0,
      comments: [],
      createdBy: input.createdBy ?? 'claude_mcp',
      createdAt: now,
      updatedAt: now
    };

    db.proposals.unshift(proposal);
    await this.persist();
    return proposal;
  }

  async updateProposal(idOrSlug: string, patch: UpdateProposalInput): Promise<Proposal | undefined> {
    const db = await this.ensureLoaded();
    const idx = db.proposals.findIndex((p) => p.id === idOrSlug || p.slug === idOrSlug);
    if (idx === -1) return undefined;

    const current = db.proposals[idx];
    const updated: Proposal = {
      ...current,
      ...patch,
      sections: patch.sections
        ? patch.sections.map((s) => ({ ...s, id: s.id || makeId('sec') }))
        : current.sections,
      tiers: patch.tiers
        ? patch.tiers.map((t) => ({ ...t, id: t.id || makeId('tier'), price: Number(t.price) || 0 }))
        : current.tiers,
      addons: patch.addons
        ? patch.addons.map((a) => ({ ...a, id: a.id || makeId('addon'), price: Number(a.price) || 0 }))
        : current.addons,
      milestones: patch.milestones
        ? patch.milestones.map((m) => ({ ...m, id: m.id || makeId('ms') }))
        : current.milestones,
      updatedAt: new Date().toISOString()
    };

    if (updated.tiers.length > 0 && !updated.tiers.some((t) => t.id === updated.selectedTierId)) {
      updated.selectedTierId = (updated.tiers.find((t) => t.recommended) ?? updated.tiers[0]).id;
    }

    db.proposals[idx] = updated;
    await this.persist();
    return updated;
  }

  async deleteProposal(idOrSlug: string): Promise<boolean> {
    const db = await this.ensureLoaded();
    const before = db.proposals.length;
    db.proposals = db.proposals.filter((p) => p.id !== idOrSlug && p.slug !== idOrSlug);
    if (db.proposals.length === before) return false;
    await this.persist();
    return true;
  }

  async recordView(idOrSlug: string): Promise<Proposal | undefined> {
    const db = await this.ensureLoaded();
    const proposal = db.proposals.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
    if (!proposal) return undefined;
    proposal.viewCount += 1;
    proposal.lastViewedAt = new Date().toISOString();
    await this.persist();
    return proposal;
  }

  async addComment(
    idOrSlug: string,
    input: { authorName: string; authorRole: 'client' | 'vendor'; sectionTitle?: string; message: string }
  ): Promise<{ proposal: Proposal; comment: ProposalComment } | undefined> {
    const db = await this.ensureLoaded();
    const proposal = db.proposals.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
    if (!proposal) return undefined;

    const comment: ProposalComment = {
      id: makeId('cmt'),
      authorName: input.authorName,
      authorRole: input.authorRole,
      sectionTitle: input.sectionTitle,
      message: input.message,
      createdAt: new Date().toISOString()
    };
    proposal.comments.push(comment);
    proposal.updatedAt = new Date().toISOString();
    await this.persist();
    return { proposal, comment };
  }

  async approveProposal(
    idOrSlug: string,
    input: {
      signerName: string;
      signerEmail: string;
      signerTitle: string;
      selectedTierId?: string;
      selectedAddonIds?: string[];
      note?: string;
    }
  ): Promise<Proposal | undefined> {
    const db = await this.ensureLoaded();
    const proposal = db.proposals.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
    if (!proposal) return undefined;

    const tierId = input.selectedTierId || proposal.selectedTierId || proposal.tiers[0]?.id;
    const tier = proposal.tiers.find((t) => t.id === tierId) ?? proposal.tiers[0];
    const selectedAddonIds =
      input.selectedAddonIds ?? proposal.addons.filter((a) => a.selected).map((a) => a.id);

    proposal.selectedTierId = tier?.id;
    proposal.addons = proposal.addons.map((a) => ({
      ...a,
      selected: selectedAddonIds.includes(a.id)
    }));

    const breakdown = calculateProposalTotal(proposal, tier?.id, selectedAddonIds);
    const now = new Date().toISOString();
    const approval: ApprovalRecord = {
      signerName: input.signerName,
      signerEmail: input.signerEmail,
      signerTitle: input.signerTitle,
      selectedTierId: tier?.id,
      selectedTierName: tier?.name,
      selectedAddonIds,
      approvedTotal: breakdown.grandTotal,
      note: input.note,
      approvedAt: now
    };

    proposal.approval = approval;
    proposal.status = 'approved';
    proposal.updatedAt = now;
    await this.persist();
    return proposal;
  }

  async requestChanges(
    idOrSlug: string,
    input: { authorName: string; message: string }
  ): Promise<Proposal | undefined> {
    const db = await this.ensureLoaded();
    const proposal = db.proposals.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
    if (!proposal) return undefined;

    proposal.status = 'changes_requested';
    proposal.comments.push({
      id: makeId('cmt'),
      authorName: input.authorName,
      authorRole: 'client',
      sectionTitle: 'Change Request',
      message: input.message,
      createdAt: new Date().toISOString()
    });
    proposal.updatedAt = new Date().toISOString();
    await this.persist();
    return proposal;
  }

  async logMcpActivity(toolName: string, summary: string, proposal?: Proposal): Promise<void> {
    const db = await this.ensureLoaded();
    db.mcpActivity.unshift({
      id: makeId('mcp'),
      toolName,
      summary,
      proposalId: proposal?.id,
      proposalSlug: proposal?.slug,
      timestamp: new Date().toISOString()
    });
    db.mcpActivity = db.mcpActivity.slice(0, 50);
    await this.persist();
  }

  async getMcpActivity(limit = 20): Promise<McpActivityEvent[]> {
    const db = await this.ensureLoaded();
    return db.mcpActivity.slice(0, limit);
  }
}

export const store = new ProposalStore();

