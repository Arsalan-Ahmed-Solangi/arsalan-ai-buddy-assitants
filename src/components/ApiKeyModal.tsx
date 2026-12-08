import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
  X,
  AlertCircle,
} from 'lucide-react';
import { OpenAiModelId } from '../types/assistant';
import { validateApiKeyFormat, verifyOpenAiApiKey } from '../services/openaiClient';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
  hasServerKey: boolean;
  selectedModel: OpenAiModelId;
  onSaveKey: (newKey: string) => void;
  onClearKey: () => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
  isOpen,
  onClose,
  apiKey,
  hasServerKey,
  selectedModel,
  onSaveKey,
  onClearKey,
}) => {
  const [draftKey, setDraftKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraftKey(apiKey);
      setFeedback(null);
      setShowKey(false);
    }
  }, [isOpen, apiKey]);

  if (!isOpen) return null;

  const isCustomKeySaved = validateApiKeyFormat(apiKey).valid;

  const handleSaveOnly = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateApiKeyFormat(draftKey);
    if (!check.valid) {
      setFeedback({ type: 'error', message: check.reason ?? 'Invalid API key.' });
      return;
    }
    onSaveKey(draftKey.trim());
    setFeedback({ type: 'success', message: 'Your OpenAI API key is active.' });
    window.setTimeout(() => onClose(), 450);
  };

  const handleVerifyAndSave = async () => {
    const check = validateApiKeyFormat(draftKey);
    if (!check.valid) {
      setFeedback({ type: 'error', message: check.reason ?? 'Invalid API key.' });
      return;
    }
    setIsTesting(true);
    setFeedback(null);
    const result = await verifyOpenAiApiKey(draftKey.trim(), selectedModel);
    setIsTesting(false);

    if (result.ok) {
      onSaveKey(draftKey.trim());
      setFeedback({
        type: 'success',
        message: 'Key verified with OpenAI API and saved.',
      });
      window.setTimeout(() => onClose(), 700);
    } else {
      setFeedback({
        type: 'error',
        message: result.error ?? 'Could not verify API key.',
      });
    }
  };

  const handleClear = () => {
    onClearKey();
    setDraftKey('');
    setFeedback({
      type: 'success',
      message: hasServerKey
        ? 'Custom key removed. Reverted to hidden default key.'
        : 'API key removed from this browser.',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-key-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#0E1525] border border-white/10 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-cyan-400 shrink-0" />
            <h2
              id="api-key-modal-title"
              className="font-display text-lg font-semibold text-white"
            >
              Connect Your OpenAI Key
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSaveOnly} className="p-6 space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Connection Status</span>
            {isCustomKeySaved ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Connected · Your Custom Key
              </span>
            ) : hasServerKey ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Connected · Default Key Active (Hidden)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-amber-400">
                <AlertCircle className="w-3.5 h-3.5" />
                Key Missing
              </span>
            )}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="openai-api-key-input"
              className="block text-sm font-medium text-slate-200"
            >
              Personal OpenAI API Key
            </label>
            <div className="relative">
              <input
                id="openai-api-key-input"
                type={showKey ? 'text' : 'password'}
                value={draftKey}
                onChange={(e) => {
                  setDraftKey(e.target.value);
                  setFeedback(null);
                }}
                placeholder="sk-..."
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-xl bg-[#080C15] border border-white/15 px-4 py-3 pr-11 text-sm font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70 focus:ring-1 focus:ring-cyan-400/40 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
              >
                {showKey ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {hasServerKey
                ? 'A hidden default server key is active. Paste your own OpenAI key (sk-...) above anytime to use your own quota.'
                : 'Paste your OpenAI API key (sk-...) to connect. Keys are stored only in this browser.'}
            </p>
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3.5 flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-300 leading-relaxed">
              Any server default key stays strictly hidden on the backend and
              is never exposed to the browser. Any personal key you enter here
              is kept in local browser storage for your requests only.
            </p>
          </div>

          {feedback && (
            <div
              className={`rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 border ${
                feedback.type === 'error'
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              }`}
            >
              {feedback.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {isCustomKeySaved ? (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {hasServerKey ? 'Use Default Key' : 'Remove Key'}
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleVerifyAndSave}
                disabled={isTesting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium border border-cyan-400/40 text-cyan-200 hover:bg-cyan-400/10 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isTesting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isTesting ? 'Verifying...' : 'Verify & Save'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Save Key
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
