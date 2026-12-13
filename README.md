# CloseRoom — Interactive Client Proposals Powered by Claude (MCP)

> **Volopay Product & Tech Assignment** — *Build a business that runs on Claude, with **no AI inside it**.*

CloseRoom is an **AI-free B2B Interactive Proposal, Quote & Digital Sign-Off Platform** for consultants, agencies, and service businesses.

- **Customer's Claude does the AI thinking & writing:** Users paste messy discovery-call transcripts, RFPs, or emails into their own Claude chat. Claude extracts scope, writes tailored narrative sections, structures pricing tiers, and calls CloseRoom's **MCP server**.
- **CloseRoom does everything Claude can't do on its own:** Hosts interactive client proposal rooms on the open web 24/7, lets the founder inspect and edit every line item in a web editor, tracks client views, supports deterministic package/add-on price math, collects client Q&A comments, and captures timestamped digital sign-off receipts—all with **zero AI SDKs or LLM API keys inside the app**.

---

## Architecture (Zero AI Inside)

| Layer | Technology | AI Inside? |
| :--- | :--- | :--- |
| **MCP Server** | `@modelcontextprotocol/sdk` (`StreamableHTTPServerTransport` at `/mcp` + legacy `/sse`) | **None** |
| **REST API & Auth** | Express + Zod + HMAC cookie auth (`server/routes.ts`, `server/auth.ts`) | **None** |
| **Deterministic Pricing** | Pure arithmetic calculator (`shared/pricing.ts`) | **None** |
| **Persistence** | Atomic JSON file store (`server/store.ts` -> `data/closeroom-db.json`) | **None** |
| **Frontend UI** | React 19 + Vite + Tailwind CSS v4 (`client/`) | **None** |

### Exposed MCP Tools
1. `create_proposal` — Creates a live interactive proposal with narrative sections, selectable pricing tiers, optional add-ons, and delivery milestones; returns the public Client Share URL (`/p/:slug`) and Founder Editor URL (`/edit/:id`).
2. `list_proposals` — Lists proposals with status, view count, comment count, and total quote value.
3. `get_proposal` — Retrieves full proposal details, client comments, and approval status.
4. `update_proposal` — Updates pricing, sections, discounts, taxes, or publish status.
5. `reply_to_client_comment` — Posts a vendor reply onto a live proposal's Q&A thread.

---

## Quick Start (Local)

```bash
npm install
npm run build
npm start
```

Open `http://localhost:3000`:
- **Founder Dashboard Test Login:** `founder@closeroom.app` / `volopay2026`
- **Live Pre-Seeded Client Proposal:** `http://localhost:3000/p/northstar-q3-revops-automation`
- **Remote MCP Endpoint:** `http://localhost:3000/mcp`

Run the automated end-to-end verification suite (tests real MCP protocol calls, founder login + edit, public client views, comments, and digital approval):

```bash
npm run test:mcp
```

---

## Connect to Claude (MCP)

### Option 1: Claude Web (claude.ai Pro / Max / Team)
1. Deploy CloseRoom (see below) so you have an `https://` URL.
2. Open **claude.ai** → **Settings** → **Connectors** → **Add custom connector**.
3. Enter Name: `CloseRoom` and URL: `https://<your-live-domain>/mcp`.
4. Click **Connect**.

### Option 2: Claude Desktop (`claude_desktop_config.json`)
Add this entry (replace with your live URL):
```json
{
  "mcpServers": {
    "closeroom": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "https://<your-live-domain>/mcp"]
    }
  }
}
```

### Sample Prompt to Test in Claude
> "Create a live proposal in CloseRoom for Apex Manufacturing (contact: Priya Verma, priya@apexmfg.com) for a Supply Chain ERP Migration. Include 2 pricing tiers (Foundation $7,500 one-time and Full Plant Rollout $14,500 one-time marked recommended), 2 optional add-ons (Warehouse Barcode Kit $1,400 and 60-Day On-Site Support $2,200), and 3 delivery milestones."

---

## One-Click Cloud Deployment (Free Tier Ready)

Included in this repository:
- `render.yaml` — Deploy directly on **Render.com** (Blueprint / Web Service, Node 20+, `npm install && npm run build`, `npm start`).
- `railway.json` — Deploy directly on **Railway**.
- `Dockerfile` — Deploy to **Fly.io**, **Cloud Run**, or any container host.

