import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { apiRouter } from './routes.js';
import { registerMcpEndpoints } from './mcp.js';

const PORT = Number(process.env.PORT) || 3000;

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: true,
      credentials: true,
      exposedHeaders: ['Mcp-Session-Id']
    })
  );
  app.use(express.json({ limit: '2mb' }));

  // MCP server endpoints (/mcp and legacy /sse, /messages)
  registerMcpEndpoints(app);

  // REST API routes (/api/*)
  app.use('/api', apiRouter);

  // Serve built React frontend in production (or when dist/client exists)
  const clientDistDir = path.resolve(process.cwd(), 'dist', 'client');
  if (fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/mcp') || req.path.startsWith('/sse')) {
        next();
        return;
      }
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.send(
        'CloseRoom API & MCP Server running. Build the frontend with "npm run build:client" or run Vite dev server.'
      );
    });
  }

  return app;
}

// Start server when run directly
const isMain =
  process.argv[1] &&
  (process.argv[1].endsWith('index.ts') || process.argv[1].endsWith('index.js'));

if (isMain) {
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CloseRoom server listening on http://localhost:${PORT}`);
    console.log(`Remote MCP endpoint:      http://localhost:${PORT}/mcp`);
  });
}

