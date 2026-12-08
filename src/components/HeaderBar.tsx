import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Cpu,
  KeyRound,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { OPENAI_MODELS } from '../config/models';
import { OpenAiModelId } from '../types/assistant';

interface HeaderBarProps {
  selectedModel: OpenAiModelId;
  onSelectModel: (model: OpenAiModelId) => void;
  hasCustomKey: boolean;
  hasServerKey: boolean;
  onOpenApiKeyModal: () => void;
  voiceAutoSpeak: boolean;
  onToggleVoiceAutoSpeak: () => void;
  canClearChat: boolean;
  onClearChat: () => void;
  accentHex: string;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  selectedModel,
  onSelectModel,
  hasCustomKey,
  hasServerKey,
  onOpenApiKeyModal,
  voiceAutoSpeak,
  onToggleVoiceAutoSpeak,
  canClearChat,
  onClearChat,
  accentHex,
}) => {
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const activeModel =
    OPENAI_MODELS.find((m) => m.id === selectedModel) ?? OPENAI_MODELS[0];

  const isConnected = hasCustomKey || hasServerKey;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setModelMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModelMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <header className="shrink-0 border-b border-white/[0.08] bg-[#0B101B]/95 backdrop-blur-md z-30">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            className="w-8 h-8 rounded-lg border border-white/10 bg-[#090D16] flex items-center justify-center"
            style={{ boxShadow: `0 0 16px -4px ${accentHex}66` }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
              <circle
                cx="12"
                cy="12"
                r="8.5"
                stroke={accentHex}
                strokeWidth="1.5"
                strokeDasharray="12 5"
              />
              <circle cx="12" cy="12" r="3.5" fill={accentHex} />
            </svg>
          </div>
          <span className="font-display text-base sm:text-lg font-bold tracking-wide text-white whitespace-nowrap shrink-0">
            Arsalan AI Buddy
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* Dynamic OpenAI Model Selector */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setModelMenuOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={modelMenuOpen}
              className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-[#111827] border border-white/10 hover:border-cyan-400/40 text-xs text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="font-mono font-medium truncate max-w-[120px] sm:max-w-none">
                {activeModel.label}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                  modelMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {modelMenuOpen && (
              <div
                role="listbox"
                aria-label="Select OpenAI Model"
                className="absolute right-0 mt-2 w-72 rounded-xl bg-[#0E1525] border border-white/15 shadow-2xl p-1.5 z-50"
              >
                <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-400">
                  OpenAI Model Engine (50-token cap)
                </div>
                {OPENAI_MODELS.map((model) => {
                  const isSelected = model.id === selectedModel;
                  return (
                    <button
                      key={model.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onSelectModel(model.id);
                        setModelMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start justify-between gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-cyan-400/12 text-white'
                          : 'text-slate-300 hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-medium text-white">
                            {model.label}
                          </span>
                          <span className="text-[11px] text-cyan-300/90">
                            {model.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {model.description}
                        </p>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* API Key Status / Connect Your OpenAI Key Trigger */}
          <button
            type="button"
            onClick={onOpenApiKeyModal}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/15'
                : 'bg-amber-500/10 border-amber-500/35 text-amber-300 hover:bg-amber-500/15'
            }`}
            title="Connect your own OpenAI API key"
          >
            {isConnected ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">
              {hasCustomKey ? 'Your Key Connected' : 'Connect Your OpenAI Key'}
            </span>
            <KeyRound className="w-3.5 h-3.5 sm:hidden" />
          </button>

          {/* Auto-Speak Voice Reply Toggle */}
          <button
            type="button"
            onClick={onToggleVoiceAutoSpeak}
            aria-pressed={voiceAutoSpeak}
            title={
              voiceAutoSpeak
                ? 'Voice auto-reply enabled'
                : 'Voice auto-reply muted'
            }
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              voiceAutoSpeak
                ? 'bg-cyan-400/12 border-cyan-400/40 text-cyan-200'
                : 'bg-[#111827] border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20'
            }`}
          >
            {voiceAutoSpeak ? (
              <Volume2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden md:inline">
              {voiceAutoSpeak ? 'Voice On' : 'Voice Off'}
            </span>
          </button>

          {/* Clear Chat Button */}
          <button
            type="button"
            onClick={onClearChat}
            disabled={!canClearChat}
            title="Clear current session chat"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#111827] border border-white/10 text-xs font-medium text-slate-300 hover:text-white hover:border-white/25 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">Clear Chat</span>
          </button>
        </div>
      </div>
    </header>
  );
};
