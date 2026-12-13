import { Router } from 'express';
import { z } from 'zod';
import { store } from './store.js';
import {
  extractToken,
  getDemoCredentials,
  requireAuth,
  signToken,
  verifyCredentials,
  verifyToken
} from './auth.js';
import { calculateProposalTotal } from '../shared/pricing.js';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'CloseRoom',
    aiInside: false,
    timestamp: new Date().toISOString()
  });
});

apiRouter.get('/auth/demo-hint', (_req, res) => {
  res.json(getDemoCredentials());
});

apiRouter.get('/auth/me', (req, res) => {
  const token = extractToken(req);
  const user = token ? verifyToken(token) : null;
  res.json({ user });
});

apiRouter.post('/auth/login', (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(1)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password are required.' });
    return;
  }
  const user = verifyCredentials(parsed.data.email, parsed.data.password);
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  const token = signToken(user);
  res.cookie('closeroom_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
  res.json({ user, token });
});

apiRouter.post('/auth/logout', (_req, res) => {
  res.clearCookie('closeroom_token', { path: '/' });
  res.json({ ok: true });
});

// ---------------- Authenticated Founder Dashboard Routes ----------------

apiRouter.get('/proposals', requireAuth, async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const proposals = await store.listProposals(status as never);
  res.json({ proposals });
});

apiRouter.get('/proposals/:idOrSlug', requireAuth, async (req, res) => {
  const proposal = await store.getProposal(req.params.idOrSlug);
  if (!proposal) {
    res.status(404).json({ error: 'Proposal not found' });
    return;
  }
  res.json({ proposal, breakdown: calculateProposalTotal(proposal) });
});

apiRouter.post('/proposals', requireAuth, async (req, res) => {
  const schema = z.object({
    title: z.string().min(2),
    clientName: z.string().min(1),
    clientCompany: z.string().min(1),
    clientEmail: z.string().optional(),
    senderName: z.string().optional(),
    senderCompany: z.string().optional(),
    currency: z.string().optional(),
    validUntil: z.string().optional(),
    executiveSummary: z.string().min(1),
    sections: z.array(z.object({ id: z.string().optional(), heading: z.string(), body: z.string() })).optional(),
    tiers: z
      .array(
        z.object({
          id: z.string().optional(),
          name: z.string(),
          tagline: z.string().optional(),
          price: z.number(),
          billingCycle: z.enum(['one-time', 'monthly', 'quarterly', 'milestone']).optional(),
          features: z.array(z.string()).optional(),
          recommended: z.boolean().optional()
        })
      )
      .optional(),
    addons: z
      .array(
        z.object({
          id: z.string().optional(),
          name: z.string(),
          description: z.string().optional(),
          price: z.number(),
          selected: z.boolean().optional()
        })
      )
      .optional(),
    milestones: z
      .array(
        z.object({
          id: z.string().optional(),
          phase: z.string(),
          title: z.string(),
          deliverables: z.array(z.string()).optional(),
          paymentPercent: z.number().optional()
        })
      )
      .optional(),
    taxPercent: z.number().optional(),
    discountPercent: z.number().optional(),
    status: z.enum(['draft', 'live', 'approved', 'changes_requested']).optional()
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid proposal payload', details: parsed.error.flatten() });
    return;
  }

  const proposal = await store.createProposal({ ...parsed.data, createdBy: 'human' });
  res.status(201).json({ proposal });
});

apiRouter.patch('/proposals/:idOrSlug', requireAuth, async (req, res) => {
  const updated = await store.updateProposal(req.params.idOrSlug, req.body);
  if (!updated) {
    res.status(404).json({ error: 'Proposal not found' });
    return;
  }
  res.json({ proposal: updated, breakdown: calculateProposalTotal(updated) });
});

apiRouter.delete('/proposals/:idOrSlug', requireAuth, async (req, res) => {
  const ok = await store.deleteProposal(req.params.idOrSlug);
  if (!ok) {
    res.status(404).json({ error: 'Proposal not found' });
    return;
  }
  res.json({ ok: true });
});

apiRouter.post('/proposals/:idOrSlug/comments', requireAuth, async (req, res) => {
  const schema = z.object({
    authorName: z.string().min(1),
    sectionTitle: z.string().optional(),
    message: z.string().min(1)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Message and authorName are required.' });
    return;
  }
  const result = await store.addComment(req.params.idOrSlug, {
    ...parsed.data,
    authorRole: 'vendor'
  });
  if (!result) {
    res.status(404).json({ error: 'Proposal not found' });
    return;
  }
  res.status(201).json(result);
});

apiRouter.get('/mcp-activity', requireAuth, async (_req, res) => {
  const activity = await store.getMcpActivity(25);
  res.json({ activity });
});

// ---------------- Public Client Portal Routes (No Login Required) ----------------

apiRouter.get('/public/proposals/:slug', async (req, res) => {
  const proposal = await store.getProposal(req.params.slug);
  if (!proposal || proposal.status === 'draft') {
    res.status(404).json({ error: 'This proposal is unavailable or still in draft.' });
    return;
  }
  res.json({ proposal, breakdown: calculateProposalTotal(proposal) });
});

apiRouter.post('/public/proposals/:slug/view', async (req, res) => {
  const existing = await store.getProposal(req.params.slug);
  if (!existing || existing.status === 'draft') {
    res.status(404).json({ error: 'Proposal not found' });
    return;
  }
  const updated = await store.recordView(req.params.slug);
  res.json({ viewCount: updated?.viewCount ?? existing.viewCount });
});

apiRouter.post('/public/proposals/:slug/comments', async (req, res) => {
  const existing = await store.getProposal(req.params.slug);
  if (!existing || existing.status === 'draft') {
    res.status(404).json({ error: 'Proposal not found' });
    return;
  }
  const schema = z.object({
    authorName: z.string().min(1),
    sectionTitle: z.string().optional(),
    message: z.string().min(1)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Your name and question/comment are required.' });
    return;
  }
  const result = await store.addComment(req.params.slug, {
    ...parsed.data,
    authorRole: 'client'
  });
  res.status(201).json(result);
});

apiRouter.post('/public/proposals/:slug/approve', async (req, res) => {
  const existing = await store.getProposal(req.params.slug);
  if (!existing || existing.status === 'draft') {
    res.status(404).json({ error: 'Proposal not found' });
    return;
  }
  const schema = z.object({
    signerName: z.string().min(2),
    signerEmail: z.string().email(),
    signerTitle: z.string().min(1),
    selectedTierId: z.string().optional(),
    selectedAddonIds: z.array(z.string()).optional(),
    note: z.string().optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Signer name, valid email, and title are required.' });
    return;
  }
  const proposal = await store.approveProposal(req.params.slug, parsed.data);
  res.json({ proposal });
});

apiRouter.post('/public/proposals/:slug/request-changes', async (req, res) => {
  const existing = await store.getProposal(req.params.slug);
  if (!existing || existing.status === 'draft') {
    res.status(404).json({ error: 'Proposal not found' });
    return;
  }
  const schema = z.object({
    authorName: z.string().min(1),
    message: z.string().min(1)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Name and requested changes are required.' });
    return;
  }
  const proposal = await store.requestChanges(req.params.slug, parsed.data);
  res.json({ proposal });
});

