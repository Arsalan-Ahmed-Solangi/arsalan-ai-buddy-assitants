import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MODELS = new Set([
  'gpt-4o-mini',
  'gpt-4o',
  'gpt-4.1-mini',
  'gpt-4.1',
]);

const MAX_TOKENS_PER_REPLY = 50;

function getServerApiKey(): string {
  const key = (process.env.OPENAI_API_KEY ?? '').trim();
  if (!key || key === 'MY_OPENAI_API_KEY') {
    return '';
  }
  return key;
}

function resolveEffectiveApiKey(req: Request): string {
  const headerKey = req.header('x-openai-api-key');
  if (typeof headerKey === 'string' && headerKey.trim().length > 0) {
    return headerKey.trim();
  }
  return getServerApiKey();
}

function formatOpenAiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string } | null;
  const status = typeof errObj?.status === 'number' ? errObj.status : 500;
  const raw =
    error instanceof Error
      ? error.message
      : typeof errObj?.message === 'string'
        ? errObj.message
        : 'Unknown OpenAI error';
  const lower = raw.toLowerCase();

  if (
    status === 401 ||
    lower.includes('incorrect api key') ||
    lower.includes('invalid_api_key') ||
    lower.includes('unauthorized')
  ) {
    return {
      status: 401,
      message:
        'Invalid or unauthorized OpenAI API key. Please check your key in Connect Your OpenAI Key.',
    };
  }
  if (
    status === 429 ||
    lower.includes('rate limit') ||
    lower.includes('insufficient_quota') ||
    lower.includes('quota')
  ) {
    return {
      status: 429,
      message:
        'OpenAI rate limit or quota exceeded. Check your billing/credits or switch to gpt-4o-mini.',
    };
  }
  if (status === 404 || lower.includes('model_not_found')) {
    return {
      status: 404,
      message:
        'Selected OpenAI model is unavailable for this key. Try switching models in the header.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: `OpenAI API Error: ${raw}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Exposes only boolean availability — never returns or exposes the key itself
  app.get('/api/config/status', (_req: Request, res: Response) => {
    res.json({
      hasServerKey: getServerApiKey().length > 0,
    });
  });

  app.post('/api/verify-key', async (req: Request, res: Response) => {
    const body = req.body as { model?: unknown };
    const model =
      typeof body?.model === 'string' && ALLOWED_MODELS.has(body.model)
        ? body.model
        : 'gpt-4o-mini';

    const apiKey = resolveEffectiveApiKey(req);
    if (!apiKey || /\s/.test(apiKey) || apiKey.length < 20) {
      res.status(400).json({
        ok: false,
        error: 'Please enter a valid OpenAI API key with no spaces.',
      });
      return;
    }

    try {
      const client = new OpenAI({
        apiKey,
        timeout: 15000,
        maxRetries: 1,
      });
      await client.chat.completions.create({
        model,
        messages: [{ role: 'user', content: 'OK' }],
        max_completion_tokens: 5,
      });
      res.json({ ok: true });
    } catch (error) {
      const formatted = formatOpenAiError(error);
      res.status(formatted.status).json({ ok: false, error: formatted.message });
    }
  });

  app.get('/api/chat', (_req: Request, res: Response) => {
    res.status(405).json({
      error: 'Method not allowed. Send a POST request to /api/chat.',
      sdk: 'openai',
      max_completion_tokens: MAX_TOKENS_PER_REPLY,
    });
  });

  // Non-streaming single-response chat endpoint with strict 50-token cap
  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as {
      model?: unknown;
      systemInstruction?: unknown;
      history?: unknown;
      userMessage?: unknown;
    };

    const model = typeof body?.model === 'string' ? body.model : '';
    if (!ALLOWED_MODELS.has(model)) {
      res.status(400).json({ error: 'Unsupported OpenAI model selected.' });
      return;
    }

    const userMessage =
      typeof body?.userMessage === 'string' ? body.userMessage.trim() : '';
    if (!userMessage || userMessage.length > 32000) {
      res
        .status(400)
        .json({ error: 'Message must be between 1 and 32,000 characters.' });
      return;
    }

    const systemInstruction =
      typeof body?.systemInstruction === 'string'
        ? body.systemInstruction.slice(0, 8000)
        : '';

    const messages: ChatCompletionMessageParam[] = [];
    if (systemInstruction) {
      messages.push({
        role: 'system',
        content: systemInstruction,
      });
    }

    const rawHistory = Array.isArray(body?.history) ? body.history : [];
    for (const item of rawHistory.slice(-40)) {
      if (
        item &&
        typeof item === 'object' &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0
      ) {
        messages.push({
          role: item.role,
          content: item.text,
        });
      }
    }

    messages.push({
      role: 'user',
      content: userMessage,
    });

    const apiKey = resolveEffectiveApiKey(req);
    if (!apiKey) {
      res.status(401).json({
        error:
          'No OpenAI API key configured. Click "Connect Your OpenAI Key" to add your own key, or set OPENAI_API_KEY in Secrets / .env.',
      });
      return;
    }

    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        controller.abort();
      }
    });

    try {
      const client = new OpenAI({
        apiKey,
        timeout: 20000,
        maxRetries: 1,
      });
      const completion = await client.chat.completions.create(
        {
          model,
          messages,
          max_completion_tokens: MAX_TOKENS_PER_REPLY,
        },
        { signal: controller.signal }
      );

      const text = completion.choices?.[0]?.message?.content?.trim() ?? '';
      if (!text) {
        res.status(502).json({ error: 'Model returned an empty response.' });
        return;
      }

      res.json({ text });
    } catch (error) {
      if (controller.signal.aborted || res.writableEnded) {
        return;
      }
      const formatted = formatOpenAiError(error);
      res.status(formatted.status).json({ error: formatted.message });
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
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Arsalan AI Buddy server listening on port ${port}`);
  });
}

void startServer();
