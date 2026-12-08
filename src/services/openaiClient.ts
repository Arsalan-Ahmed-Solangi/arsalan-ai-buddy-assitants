import { ChatMessage, OpenAiModelId } from '../types/assistant';

export interface KeyValidationResult {
  valid: boolean;
  reason?: string;
}

export function validateApiKeyFormat(rawKey: string): KeyValidationResult {
  const trimmed = rawKey.trim();
  if (!trimmed) {
    return { valid: false, reason: 'API key is missing.' };
  }
  if (/\s/.test(trimmed)) {
    return { valid: false, reason: 'API key must not contain spaces.' };
  }
  if (!trimmed.startsWith('sk-') || trimmed.length < 20) {
    return {
      valid: false,
      reason: 'OpenAI API keys typically start with "sk-" and have at least 20 characters.',
    };
  }
  return { valid: true };
}

export function formatOpenAiClientError(error: unknown): string {
  const message =
    error instanceof Error ? error.message : String(error ?? 'Unknown error');
  const lower = message.toLowerCase();

  if (lower.includes('abort')) {
    return 'Request cancelled by user.';
  }
  return message;
}

export async function fetchServerKeyStatus(): Promise<{ hasServerKey: boolean }> {
  try {
    const res = await fetch('/api/config/status');
    if (!res.ok) return { hasServerKey: false };
    const data = (await res.json()) as { hasServerKey?: boolean };
    return { hasServerKey: Boolean(data.hasServerKey) };
  } catch {
    return { hasServerKey: false };
  }
}

export async function verifyOpenAiApiKey(
  apiKey: string,
  model: OpenAiModelId = 'gpt-4o-mini'
): Promise<{ ok: boolean; error?: string }> {
  const formatCheck = validateApiKeyFormat(apiKey);
  if (!formatCheck.valid) {
    return { ok: false, error: formatCheck.reason };
  }

  try {
    const res = await fetch('/api/verify-key', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-openai-api-key': apiKey.trim(),
      },
      body: JSON.stringify({ model }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    return {
      ok: Boolean(data.ok),
      error: data.error,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Verification request failed.',
    };
  }
}

export async function sendOpenAiChat(params: {
  apiKey: string;
  model: OpenAiModelId;
  systemInstruction: string;
  history: ChatMessage[];
  userMessage: string;
  signal?: AbortSignal;
}): Promise<string> {
  const { apiKey, model, systemInstruction, history, userMessage, signal } =
    params;

  const trimmedKey = apiKey.trim();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (trimmedKey) {
    headers['x-openai-api-key'] = trimmedKey;
  }

  const sanitizedHistory = history
    .filter((msg) => !msg.isError && msg.text.trim().length > 0)
    .map((msg) => ({
      role: msg.role === 'model' ? 'assistant' : 'user',
      text: msg.text,
    }));

  const response = await fetch('/api/chat', {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      model,
      systemInstruction,
      history: sanitizedHistory,
      userMessage,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    text?: string;
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error ?? `Request failed (${response.status})`);
  }

  if (!data.text || !data.text.trim()) {
    throw new Error('Model returned an empty response.');
  }

  return data.text;
}
