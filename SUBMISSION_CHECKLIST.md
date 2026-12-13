# Volopay Submission Checklist & Quick-Deploy Guide

## Step 1: Put CloseRoom Live on the Internet (3 Minutes, Free)
1. Upload/push this entire folder (`Volopay_Assignment_AP23110011611`) to a GitHub repository.
2. Go to [render.com](https://render.com) → **New +** → **Web Service** (or **Blueprint**, since `render.yaml` is already included).
3. Connect your GitHub repo. Render automatically reads `render.yaml`:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
4. Copy your live Render URL, e.g. `https://closeroom-mcp.onrender.com`.
5. *(Optional)* Add env var `PUBLIC_URL=https://closeroom-mcp.onrender.com` in Render so MCP tool responses always show your exact HTTPS domain.

*(Alternative: Deploy in 2 minutes on Railway using the included `railway.json`, or any Docker host using `Dockerfile`.)*

---

## Step 2: What to Paste into the Volopay Submission Form

1. **Your Video Link (5 min max):**
   - Record using `PITCH_VIDEO_SCRIPT.md` and upload as Unlisted YouTube / Loom / Google Drive link.

2. **Your Live App Link + Test Login:**
   - **URL:** `https://<your-live-domain>/`
   - **Test Email:** `founder@closeroom.app`
   - **Test Password:** `volopay2026`
   - **Direct Live Sample Client Room (no login needed):** `https://<your-live-domain>/p/northstar-q3-revops-automation`

3. **Your MCP Link + Simple Steps to Connect to Claude:**
   - **MCP URL:** `https://<your-live-domain>/mcp`
   - **Steps for Claude Web (claude.ai):**
     1. Open `claude.ai` → **Settings** → **Connectors** → **Add custom connector**.
     2. Name: `CloseRoom`, URL: `https://<your-live-domain>/mcp`.
     3. Click **Connect**, then ask Claude: *"Create a live proposal in CloseRoom for Volopay's Q4 Partner Portal with 2 pricing tiers and 3 milestones."*
   - **Steps for Claude Desktop (`claude_desktop_config.json`):**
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

