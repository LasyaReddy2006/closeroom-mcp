import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import type { Express, Request, Response } from 'express';
import { z } from 'zod';
import { store } from './store.js';
import { calculateProposalTotal, formatMoney } from '../shared/pricing.js';

function getBaseUrl(req: Request): string {
  if (process.env.PUBLIC_URL) {
    return process.env.PUBLIC_URL.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000';
  return `${proto}://${host}`;
}

export function createCloseRoomMcpServer(baseUrl: string): McpServer {
  const server = new McpServer({
    name: 'closeroom-mcp',
    version: '1.0.0'
  });

  server.registerTool(
    'create_proposal',
    {
      title: 'Create Interactive Client Proposal',
      description:
        'Create a live interactive B2B client proposal, pricing quote, milestone plan, and digital sign-off room in CloseRoom. Returns the live client link and founder editor link.',
      inputSchema: {
        title: z.string().min(2).describe('Proposal title (e.g., "Q3 RevOps Automation Rollout")'),
        clientName: z.string().min(1).describe('Client contact person full name'),
        clientCompany: z.string().min(1).describe('Client company or organization name'),
        clientEmail: z.string().optional().describe('Optional client email address'),
        senderName: z.string().optional().describe('Your name / consultant name'),
        senderCompany: z.string().optional().describe('Your company / agency name'),
        currency: z.string().optional().describe('3-letter currency code such as USD, INR, EUR, GBP, SGD (default USD)'),
        validUntil: z.string().optional().describe('Expiration date in YYYY-MM-DD format'),
        executiveSummary: z.string().min(10).describe('Concise executive summary tailored to the client'),
        sections: z
          .array(
            z.object({
              heading: z.string().describe('Section heading (e.g., "Problem & Goals", "Scope of Work")'),
              body: z.string().describe('Detailed section body text')
            })
          )
          .optional()
          .describe('Structured narrative sections for the proposal'),
        tiers: z
          .array(
            z.object({
              name: z.string().describe('Package/tier name (e.g., "Core Sprint", "Enterprise Scale")'),
              tagline: z.string().optional().describe('Short 1-line value proposition'),
              price: z.number().nonnegative().describe('Numeric price in the selected currency'),
              billingCycle: z
                .enum(['one-time', 'monthly', 'quarterly', 'milestone'])
                .optional()
                .describe('Billing cadence'),
              features: z.array(z.string()).optional().describe('Included deliverables / features'),
              recommended: z.boolean().optional().describe('Whether this tier is highlighted as recommended')
            })
          )
          .min(1)
          .describe('One or more selectable pricing tiers'),
        addons: z
          .array(
            z.object({
              name: z.string().describe('Optional add-on name'),
              description: z.string().optional().describe('Short description'),
              price: z.number().nonnegative().describe('Numeric add-on price'),
              selected: z.boolean().optional().describe('Pre-selected by default')
            })
          )
          .optional()
          .describe('Optional interactive add-ons the client can toggle on/off'),
        milestones: z
          .array(
            z.object({
              phase: z.string().describe('Timeline phase (e.g., "Week 1-2")'),
              title: z.string().describe('Milestone name'),
              deliverables: z.array(z.string()).optional().describe('Deliverables for this phase'),
              paymentPercent: z.number().optional().describe('Percentage of payment due at milestone')
            })
          )
          .optional()
          .describe('Project delivery timeline & payment milestones'),
        discountPercent: z.number().min(0).max(100).optional().describe('Optional discount percentage (0-100)'),
        taxPercent: z.number().min(0).max(100).optional().describe('Optional tax percentage (0-100)'),
        status: z
          .enum(['draft', 'live'])
          .optional()
          .describe('Set "live" (default) so the client link works immediately, or "draft" for internal review first')
      }
    },
    async (args) => {
      const proposal = await store.createProposal({
        ...args,
        createdBy: 'claude_mcp'
      });
      const breakdown = calculateProposalTotal(proposal);
      const clientUrl = `${baseUrl}/p/${proposal.slug}`;
      const editorUrl = `${baseUrl}/edit/${proposal.id}`;

      await store.logMcpActivity(
        'create_proposal',
        `Claude created "${proposal.title}" for ${proposal.clientCompany} (${formatMoney(breakdown.grandTotal, proposal.currency)})`,
        proposal
      );

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                message: 'Proposal created in CloseRoom!',
                id: proposal.id,
                slug: proposal.slug,
                status: proposal.status,
                clientShareUrl: clientUrl,
                founderEditorUrl: editorUrl,
                pricingSummary: {
                  currency: proposal.currency,
                  defaultTotal: breakdown.grandTotal,
                  formattedTotal: formatMoney(breakdown.grandTotal, proposal.currency)
                }
              },
              null,
              2
            )
          }
        ]
      };
    }
  );

  server.registerTool(
    'list_proposals',
    {
      title: 'List Proposals',
      description: 'List all proposals in CloseRoom with status, view count, total value, and share links.',
      inputSchema: {
        status: z
          .enum(['draft', 'live', 'approved', 'changes_requested'])
          .optional()
          .describe('Optional filter by proposal status')
      }
    },
    async ({ status }) => {
      const proposals = await store.listProposals(status);
      await store.logMcpActivity('list_proposals', `Claude listed ${proposals.length} proposals`);

      const summary = proposals.map((p) => {
        const total = calculateProposalTotal(p).grandTotal;
        return {
          id: p.id,
          slug: p.slug,
          title: p.title,
          clientName: p.clientName,
          clientCompany: p.clientCompany,
          status: p.status,
          viewCount: p.viewCount,
          commentCount: p.comments.length,
          total: formatMoney(total, p.currency),
          clientShareUrl: `${baseUrl}/p/${p.slug}`,
          founderEditorUrl: `${baseUrl}/edit/${p.id}`,
          updatedAt: p.updatedAt
        };
      });

      return {
        content: [{ type: 'text', text: JSON.stringify({ count: summary.length, proposals: summary }, null, 2) }]
      };
    }
  );

  server.registerTool(
    'get_proposal',
    {
      title: 'Get Proposal Details',
      description:
        'Retrieve full details of a proposal by ID or slug, including tiers, add-ons, client comments, views, and approval receipt.',
      inputSchema: {
        idOrSlug: z.string().min(1).describe('Proposal ID (e.g., prop_...) or URL slug')
      }
    },
    async ({ idOrSlug }) => {
      const proposal = await store.getProposal(idOrSlug);
      if (!proposal) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Proposal "${idOrSlug}" not found.` }]
        };
      }
      await store.logMcpActivity('get_proposal', `Claude inspected "${proposal.title}"`, proposal);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                proposal,
                breakdown: calculateProposalTotal(proposal),
                clientShareUrl: `${baseUrl}/p/${proposal.slug}`,
                founderEditorUrl: `${baseUrl}/edit/${proposal.id}`
              },
              null,
              2
            )
          }
        ]
      };
    }
  );

  server.registerTool(
    'update_proposal',
    {
      title: 'Update Proposal',
      description:
        'Update an existing proposal by ID or slug (change title, summary, sections, pricing tiers, add-ons, milestones, discount, tax, or publish status).',
      inputSchema: {
        idOrSlug: z.string().min(1).describe('Proposal ID or slug to update'),
        title: z.string().optional(),
        executiveSummary: z.string().optional(),
        validUntil: z.string().optional(),
        discountPercent: z.number().min(0).max(100).optional(),
        taxPercent: z.number().min(0).max(100).optional(),
        status: z.enum(['draft', 'live', 'approved', 'changes_requested']).optional(),
        sections: z
          .array(
            z.object({
              id: z.string().optional(),
              heading: z.string(),
              body: z.string()
            })
          )
          .optional(),
        tiers: z
          .array(
            z.object({
              id: z.string().optional(),
              name: z.string(),
              tagline: z.string().optional(),
              price: z.number().nonnegative(),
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
              price: z.number().nonnegative(),
              selected: z.boolean().optional()
            })
          )
          .optional()
      }
    },
    async ({ idOrSlug, ...patch }) => {
      const normalizedPatch = {
        ...patch,
        sections: patch.sections?.map((s) => ({ id: s.id || '', heading: s.heading, body: s.body })),
        tiers: patch.tiers?.map((t) => ({
          id: t.id || '',
          name: t.name,
          tagline: t.tagline ?? '',
          price: t.price,
          billingCycle: t.billingCycle ?? 'one-time',
          features: t.features ?? [],
          recommended: t.recommended
        })),
        addons: patch.addons?.map((a) => ({
          id: a.id || '',
          name: a.name,
          description: a.description ?? '',
          price: a.price,
          selected: Boolean(a.selected)
        }))
      };

      const updated = await store.updateProposal(idOrSlug, normalizedPatch);
      if (!updated) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Proposal "${idOrSlug}" not found.` }]
        };
      }
      const breakdown = calculateProposalTotal(updated);
      await store.logMcpActivity('update_proposal', `Claude updated "${updated.title}"`, updated);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                message: 'Proposal updated successfully.',
                id: updated.id,
                slug: updated.slug,
                status: updated.status,
                formattedTotal: formatMoney(breakdown.grandTotal, updated.currency),
                clientShareUrl: `${baseUrl}/p/${updated.slug}`,
                founderEditorUrl: `${baseUrl}/edit/${updated.id}`
              },
              null,
              2
            )
          }
        ]
      };
    }
  );

  server.registerTool(
    'reply_to_client_comment',
    {
      title: 'Reply to Client Comment',
      description: 'Post a vendor/consultant response to a question or comment on a live proposal.',
      inputSchema: {
        idOrSlug: z.string().min(1).describe('Proposal ID or slug'),
        authorName: z.string().min(1).describe('Name shown on the reply (e.g., "Riya Sharma")'),
        sectionTitle: z.string().optional().describe('Optional section heading this reply refers to'),
        message: z.string().min(1).describe('Reply message text')
      }
    },
    async ({ idOrSlug, authorName, sectionTitle, message }) => {
      const result = await store.addComment(idOrSlug, {
        authorName,
        authorRole: 'vendor',
        sectionTitle,
        message
      });
      if (!result) {
        return {
          isError: true,
          content: [{ type: 'text', text: `Proposal "${idOrSlug}" not found.` }]
        };
      }
      await store.logMcpActivity(
        'reply_to_client_comment',
        `Claude posted vendor reply on "${result.proposal.title}"`,
        result.proposal
      );
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                message: 'Reply posted to proposal.',
                comment: result.comment,
                clientShareUrl: `${baseUrl}/p/${result.proposal.slug}`
              },
              null,
              2
            )
          }
        ]
      };
    }
  );

  return server;
}

export function registerMcpEndpoints(app: Express): void {
  const sseTransports = new Map<string, SSEServerTransport>();

  // Streamable HTTP MCP endpoint (Claude.ai Custom Connectors & modern MCP clients)
  app.post('/mcp', async (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const mcpServer = createCloseRoomMcpServer(baseUrl);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined
    });

    res.on('close', () => {
      transport.close().catch(() => {});
      mcpServer.close().catch(() => {});
    });

    try {
      await mcpServer.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error('MCP POST /mcp error:', error);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal MCP server error' },
          id: null
        });
      }
    }
  });

  app.get('/mcp', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    if (req.headers.accept?.includes('text/html')) {
      res.status(200).json({
        name: 'CloseRoom MCP Server',
        protocol: 'Model Context Protocol (Streamable HTTP + Legacy SSE)',
        aiInside: false,
        endpoints: {
          streamableHttp: `${baseUrl}/mcp`,
          legacySse: `${baseUrl}/sse`
        },
        tools: ['create_proposal', 'list_proposals', 'get_proposal', 'update_proposal', 'reply_to_client_comment'],
        connectInstructions:
          'In Claude.ai -> Settings -> Connectors -> Add Custom Connector, paste this URL. Or in Claude Desktop, use npx mcp-remote with this URL.'
      });
      return;
    }
    res.status(405).json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Method not allowed on stateless Streamable HTTP MCP endpoint.' },
      id: null
    });
  });

  app.delete('/mcp', (_req: Request, res: Response) => {
    res.status(405).json({
      jsonrpc: '2.0',
      error: { code: -32000, message: 'Stateless MCP server does not maintain deletable sessions.' },
      id: null
    });
  });

  // Legacy HTTP+SSE MCP endpoints (for backwards compatibility with older MCP clients)
  app.get('/sse', async (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const transport = new SSEServerTransport('/messages', res);
    sseTransports.set(transport.sessionId, transport);
    const mcpServer = createCloseRoomMcpServer(baseUrl);

    res.on('close', () => {
      sseTransports.delete(transport.sessionId);
      mcpServer.close().catch(() => {});
    });

    await mcpServer.connect(transport);
  });

  app.post('/messages', async (req: Request, res: Response) => {
    const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : '';
    const transport = sseTransports.get(sessionId);
    if (!transport) {
      res.status(400).json({ error: 'Unknown or expired SSE sessionId' });
      return;
    }
    await transport.handlePostMessage(req, res, req.body);
  });
}

