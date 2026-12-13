import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

async function main() {
  // Isolate test DB in OS temp directory so seed data in ./data is untouched
  const tmpDataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'closeroom-e2e-'));
  process.env.DATA_DIR = tmpDataDir;

  const { createApp } = await import('../server/index.js');
  const app = createApp();
  const server = app.listen(0, '127.0.0.1');

  try {
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}`;
    console.log(`Test server started at ${baseUrl}`);

    // 1. Verify zero AI SDK dependencies in package.json
    const pkg = JSON.parse(await fs.readFile(path.join(process.cwd(), 'package.json'), 'utf-8'));
    const allDeps = Object.keys({ ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) });
    const forbidden = ['openai', '@anthropic-ai/sdk', '@google/genai', 'langchain', 'ai'];
    for (const dep of forbidden) {
      assert.equal(allDeps.includes(dep), false, `Forbidden AI package found: ${dep}`);
    }
    console.log('✓ Verified zero AI packages in package.json');

    // 2. Verify /api/health
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { ok: boolean; aiInside: boolean };
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.aiInside, false);
    console.log('✓ Verified /api/health reports aiInside=false');

    // 3. Connect real MCP Client over Streamable HTTP (/mcp)
    const transport = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`));
    const mcpClient = new Client({ name: 'volopay-verifier', version: '1.0.0' });
    await mcpClient.connect(transport);

    const toolsResult = await mcpClient.listTools();
    const toolNames = toolsResult.tools.map((t) => t.name);
    assert.ok(toolNames.includes('create_proposal'), 'create_proposal tool missing');
    assert.ok(toolNames.includes('update_proposal'), 'update_proposal tool missing');
    assert.ok(toolNames.includes('list_proposals'), 'list_proposals tool missing');
    console.log(`✓ Connected to /mcp and verified ${toolNames.length} tools: ${toolNames.join(', ')}`);

    // 4. Call create_proposal via MCP (simulating Claude)
    const createCall = await mcpClient.callTool({
      name: 'create_proposal',
      arguments: {
        title: 'Q4 Spend Controls & ERP Bridge',
        clientName: 'Vikram Rao',
        clientCompany: 'Zenith Foods',
        clientEmail: 'vikram@zenithfoods.com',
        currency: 'USD',
        executiveSummary: 'Automated PO-to-invoice matching and budget approval routing across 4 plants.',
        sections: [{ heading: 'Scope', body: 'Connect NetSuite and Slack approvals.' }],
        tiers: [
          { name: 'Core', tagline: '2 plants', price: 5000, billingCycle: 'one-time', features: ['NetSuite Sync'] },
          {
            name: 'Enterprise',
            tagline: 'All 4 plants',
            price: 9000,
            billingCycle: 'one-time',
            features: ['NetSuite Sync', 'Multi-entity'],
            recommended: true
          }
        ],
        addons: [{ name: 'Data Migration', description: '2 years history', price: 1000, selected: false }],
        milestones: [{ phase: 'Week 1-2', title: 'Kickoff', deliverables: ['Spec'], paymentPercent: 50 }],
        status: 'live'
      }
    });

    const createdText = (createCall.content[0] as { type: string; text: string }).text;
    const createdMeta = JSON.parse(createdText) as { id: string; slug: string; pricingSummary: { defaultTotal: number } };
    assert.equal(createdMeta.pricingSummary.defaultTotal, 9000);
    console.log(`✓ Claude MCP create_proposal created "${createdMeta.slug}" (default total $9,000)`);

    await mcpClient.close();

    // 5. Founder logs in and edits the proposal ("Let a person change it")
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'founder@closeroom.app', password: 'volopay2026' })
    });
    assert.equal(loginRes.status, 200);
    const { token } = (await loginRes.json()) as { token: string };

    const patchRes = await fetch(`${baseUrl}/api/proposals/${createdMeta.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ discountPercent: 10 })
    });
    assert.equal(patchRes.status, 200);
    const patchJson = (await patchRes.json()) as { breakdown: { grandTotal: number } };
    assert.equal(patchJson.breakdown.grandTotal, 8100);
    console.log('✓ Founder logged in, edited discount to 10%, verified deterministic total = $8,100');

    // 6. Client views public portal, toggles add-on, comments, and approves & signs
    const pubRes = await fetch(`${baseUrl}/api/public/proposals/${createdMeta.slug}`);
    assert.equal(pubRes.status, 200);
    const pubJson = (await pubRes.json()) as {
      proposal: { addons: Array<{ id: string }>; tiers: Array<{ id: string }> };
    };
    const addonId = pubJson.proposal.addons[0].id;
    const tierId = pubJson.proposal.tiers[1].id; // Enterprise $9,000

    await fetch(`${baseUrl}/api/public/proposals/${createdMeta.slug}/view`, { method: 'POST' });

    const approveRes = await fetch(`${baseUrl}/api/public/proposals/${createdMeta.slug}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        signerName: 'Vikram Rao',
        signerEmail: 'vikram@zenithfoods.com',
        signerTitle: 'CFO',
        selectedTierId: tierId,
        selectedAddonIds: [addonId],
        note: 'Approved for Monday kickoff'
      })
    });
    assert.equal(approveRes.status, 200);
    const approveJson = (await approveRes.json()) as {
      proposal: { status: string; approval: { approvedTotal: number } };
    };
    // ($9,000 + $1,000 addon) * 0.90 (10% discount) = $9,000
    assert.equal(approveJson.proposal.status, 'approved');
    assert.equal(approveJson.proposal.approval.approvedTotal, 9000);
    console.log('✓ Client selected add-on and signed proposal publicly; final deterministic total = $9,000');

    // 7. Verify built SPA index.html is served at /
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('<div id="root"></div>'), 'Frontend dist/client/index.html should be served at /');
    console.log('✓ Built React frontend served cleanly at /');

    console.log('\nALL E2E CHECKS PASSED!');
  } finally {
    server.close();
    await fs.rm(tmpDataDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error('E2E Verification failed:', err);
  process.exit(1);
});

