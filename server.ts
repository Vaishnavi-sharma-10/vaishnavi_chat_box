import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { getVerifiedProviderStatus } from './server/aiProvider.ts';
import {
  handleChatStatus,
  handleChatStream,
  handleChatToWorkspace,
} from './server/chatHandlers.ts';

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '16mb' }));

  app.get('/api/chat/status', (req: Request, res: Response) => {
    void handleChatStatus(req, res);
  });

  app.post('/api/chat/stream', (req: Request, res: Response) => {
    void handleChatStream(req, res);
  });

  app.post('/api/chat/to-workspace', (req: Request, res: Response) => {
    void handleChatToWorkspace(req, res);
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`NEXUS server listening on http://0.0.0.0:${port}`);
    // Warm AI endpoint verification cache in background so the first chat prompt starts immediately
    void getVerifiedProviderStatus().catch(() => {});
  });
}

startServer();
