import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { Type } from '@google/genai';
import {
  buildProviderParts,
  generateStructuredWithRetryAndFallback,
  getVerifiedProviderStatus,
  normalizeMessages,
  streamChatWithRetryAndFallback,
} from './server/aiProvider.ts';
import type { IncomingMessage } from './server/aiProvider.ts';

const SYSTEM_INSTRUCTION = `You are NEXUS AI, an intelligent, calm, and helpful conversational assistant integrated into the NEXUS platform.
Respond clearly and accurately to any user query—general questions, explanations, coding and debugging, writing, brainstorming, research synthesis, math, or planning.
Format responses cleanly with Markdown:
- Use headings, concise paragraphs, bulleted/numbered lists, and Markdown tables where helpful.
- Label code blocks with the programming language (e.g. \`\`\`typescript).
- Use LaTeX math notation ($...$ inline, $$...$$ block) when explaining mathematical expressions.
- Maintain context from earlier messages in the conversation.
- Be honest if something is uncertain or if an attached file cannot be interpreted.`;

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '16mb' }));

  // AI Service Readiness Status (never exposes API keys or internal model identifiers)
  app.get('/api/chat/status', async (req: Request, res: Response) => {
    const forceRefresh = req.query.refresh === '1';
    const status = await getVerifiedProviderStatus(forceRefresh);
    res.json(status);
  });

  // Streaming Chat Endpoint (SSE) with bounded retry & automatic internal fallback
  app.post('/api/chat/stream', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      messages?: unknown;
    };

    let normalizedMessages: IncomingMessage[];
    let contents;
    try {
      normalizedMessages = normalizeMessages(body.messages);
      contents = normalizedMessages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: buildProviderParts(m),
      }));
    } catch (err) {
      res.status(400).json({
        code: 'INVALID_REQUEST',
        error: err instanceof Error ? err.message : 'Invalid chat request payload.',
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const abortController = new AbortController();
    res.on('close', () => {
      if (!res.writableFinished) {
        abortController.abort();
      }
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!abortController.signal.aborted && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    const result = await streamChatWithRetryAndFallback({
      contents,
      systemInstruction: SYSTEM_INSTRUCTION,
      abortSignal: abortController.signal,
      onChunk: (text) => {
        sendEvent({ type: 'chunk', text });
      },
    });

    if (abortController.signal.aborted) {
      if (!res.writableEnded) res.end();
      return;
    }

    if (result.ok) {
      sendEvent({ type: 'done' });
    } else {
      sendEvent({
        type: 'error',
        code: result.error.code,
        message: result.error.message,
        allModelsFailed: result.error.allModelsFailed,
        ...(result.error.retryAfterSeconds
          ? { retryAfterSeconds: result.error.retryAfterSeconds }
          : {}),
      });
    }

    if (!res.writableEnded) {
      res.end();
    }
  });

  // Turn Conversation into a Structured NEXUS Workspace Plan
  app.post('/api/chat/to-workspace', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as {
      title?: unknown;
      messages?: unknown;
    };

    let normalizedMessages: IncomingMessage[];
    try {
      normalizedMessages = normalizeMessages(body.messages);
    } catch (err) {
      res.status(400).json({
        code: 'INVALID_REQUEST',
        error:
          err instanceof Error
            ? err.message
            : 'Conversation messages are required to build a workspace.',
      });
      return;
    }

    const safeTitle =
      typeof body.title === 'string' && body.title.trim()
        ? body.title.trim().slice(0, 140)
        : 'Untitled';

    const transcript = normalizedMessages
      .slice(-16)
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 2000)}`)
      .join('\n\n');

    const result = await generateStructuredWithRetryAndFallback({
      contents: `Convert this conversation into a structured NEXUS workspace blueprint.\n\nConversation Title: ${safeTitle}\n\nTranscript:\n${transcript}`,
      systemInstruction: `Extract the user's goal from the conversation and return a JSON workspace plan.
Choose 3 to 5 widgets from: task_board, checklist, notes, timeline, budget, research, document, table.
For each widget, provide a concise title, span ('full' or 'half'), and structured items relevant to the conversation.`,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          category: {
            type: Type.STRING,
            description:
              'One of: Productivity, Education, Business, Personal, Research, Creative, Planning',
          },
          rationale: { type: Type.STRING },
          tasks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                priority: { type: Type.STRING },
                stage: { type: Type.STRING },
              },
            },
          },
          checklistItems: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                phase: { type: Type.STRING },
                date: { type: Type.STRING },
              },
            },
          },
          notesSummary: { type: Type.STRING },
          includeBudget: { type: Type.BOOLEAN },
          budgetCap: { type: Type.NUMBER },
          budgetItems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                item: { type: Type.STRING },
                category: { type: Type.STRING },
                amount: { type: Type.NUMBER },
              },
            },
          },
        },
        required: [
          'name',
          'description',
          'category',
          'rationale',
          'tasks',
          'checklistItems',
          'notesSummary',
        ],
      },
    });

    if (!result.ok) {
      res.status(result.error.status).json({
        code: result.error.code,
        error: result.error.message,
        allModelsFailed: result.error.allModelsFailed,
      });
      return;
    }

    try {
      const parsed = JSON.parse(result.text);
      res.json({ structured: parsed });
    } catch {
      res.status(502).json({
        code: 'API_ERROR',
        error: 'NEXUS AI returned an unreadable workspace plan. Please retry.',
      });
    }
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
