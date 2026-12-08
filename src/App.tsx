import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  KeyRound,
  Mic,
  MicOff,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DEFAULT_MODEL_ID, OPENAI_MODELS } from './config/models';
import { getPersonaById } from './config/personas';
import {
  fetchServerKeyStatus,
  formatOpenAiClientError,
  sendOpenAiChat,
  validateApiKeyFormat,
} from './services/openaiClient';
import { ChatMessage, OpenAiModelId, PersonaId } from './types/assistant';
import { AiCoreOrb, CoreOrbState } from './components/AiCoreOrb';
import { ApiKeyModal } from './components/ApiKeyModal';
import { HeaderBar } from './components/HeaderBar';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import { PersonaAvatar } from './components/PersonaAvatar';
import { PersonaSelector } from './components/PersonaSelector';
import { useVoiceAssistant } from './hooks/useVoiceAssistant';

const STORAGE_KEYS = {
  API_KEY: 'jarvis_openai_api_key',
  MODEL: 'jarvis_openai_model',
  PERSONA: 'jarvis_active_persona',
  VOICE_AUTO: 'jarvis_voice_auto_speak',
};

function readInitialModel(): OpenAiModelId {
  const saved = localStorage.getItem(STORAGE_KEYS.MODEL);
  if (saved && OPENAI_MODELS.some((m) => m.id === saved)) {
    return saved as OpenAiModelId;
  }
  return DEFAULT_MODEL_ID;
}

function readInitialPersona(): PersonaId {
  const saved = localStorage.getItem(STORAGE_KEYS.PERSONA);
  if (
    saved === 'jarvis' ||
    saved === 'aria' ||
    saved === 'unit7' ||
    saved === 'cyberops' ||
    saved === 'devcore'
  ) {
    return saved;
  }
  return 'jarvis';
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const [apiKey, setApiKey] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.API_KEY) ?? ''
  );
  const [hasServerKey, setHasServerKey] = useState<boolean>(false);
  const [statusLoaded, setStatusLoaded] = useState<boolean>(false);

  const [selectedModel, setSelectedModel] = useState<OpenAiModelId>(
    readInitialModel
  );
  const [selectedPersonaId, setSelectedPersonaId] = useState<PersonaId>(
    readInitialPersona
  );
  const [voiceAutoSpeak, setVoiceAutoSpeak] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.VOICE_AUTO) === 'true'
  );

  // Stateless session chat history (clears on page refresh)
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);
  const [inlineKeyDraft, setInlineKeyDraft] = useState('');
  const [inlineKeyError, setInlineKeyError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activePersona = useMemo(
    () => getPersonaById(selectedPersonaId),
    [selectedPersonaId]
  );

  const keyValidation = useMemo(() => validateApiKeyFormat(apiKey), [apiKey]);
  const hasCustomKey = keyValidation.valid;
  const isReadyToChat = hasCustomKey || hasServerKey;

  useEffect(() => {
    let active = true;
    void fetchServerKeyStatus().then(({ hasServerKey: serverReady }) => {
      if (active) {
        setHasServerKey(serverReady);
        setStatusLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const {
    isListening,
    isSpeaking,
    speakingMessageId,
    voiceError,
    clearVoiceError,
    isRecognitionSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  } = useVoiceAssistant();

  const orbState: CoreOrbState = useMemo(() => {
    if (isListening) return 'listening';
    if (isLoading) return 'thinking';
    if (isSpeaking) return 'speaking';
    return 'idle';
  }, [isListening, isLoading, isSpeaking]);

  const orbStateLabel =
    orbState === 'listening'
      ? 'Listening'
      : orbState === 'thinking'
        ? 'Processing'
        : orbState === 'speaking'
          ? 'Speaking'
          : 'Standby';

  const handleSaveKey = (newKey: string) => {
    const trimmed = newKey.trim();
    setApiKey(trimmed);
    localStorage.setItem(STORAGE_KEYS.API_KEY, trimmed);
    setInlineKeyError(null);
  };

  const handleClearKey = () => {
    setApiKey('');
    localStorage.removeItem(STORAGE_KEYS.API_KEY);
  };

  const handleSelectModel = (model: OpenAiModelId) => {
    setSelectedModel(model);
    localStorage.setItem(STORAGE_KEYS.MODEL, model);
  };

  const handleSelectPersona = (id: PersonaId) => {
    setSelectedPersonaId(id);
    localStorage.setItem(STORAGE_KEYS.PERSONA, id);
    stopSpeaking();
  };

  const handleToggleVoiceAutoSpeak = () => {
    setVoiceAutoSpeak((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEYS.VOICE_AUTO, String(next));
      if (!next) {
        stopSpeaking();
      }
      return next;
    });
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    if (!isReadyToChat && statusLoaded) {
      setIsKeyModalOpen(true);
      return;
    }

    stopSpeaking();
    clearVoiceError();

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
      personaId: activePersona.id,
    };

    const assistantMsgId = `model-${Date.now() + 1}`;
    const placeholderAssistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'model',
      text: '',
      timestamp: Date.now(),
      personaId: activePersona.id,
      modelId: selectedModel,
    };

    const historySnapshot = [...messages];
    setMessages((prev) => [...prev, userMsg, placeholderAssistantMsg]);
    setInput('');
    setIsLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const replyText = await sendOpenAiChat({
        apiKey: hasCustomKey ? apiKey : '',
        model: selectedModel,
        systemInstruction: activePersona.systemInstruction,
        history: historySnapshot,
        userMessage: trimmed,
        signal: controller.signal,
      });

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId ? { ...m, text: replyText } : m
        )
      );

      if (voiceAutoSpeak) {
        speak(replyText, activePersona.voice, assistantMsgId);
      }
    } catch (error) {
      const formatted = formatOpenAiClientError(error);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                text: formatted,
                isError: true,
              }
            : m
        )
      );
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopGenerating = () => {
    abortControllerRef.current?.abort();
  };

  const handleClearChat = () => {
    abortControllerRef.current?.abort();
    stopSpeaking();
    stopListening();
    setMessages([]);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleTextareaKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleMicToggle = () => {
    if (isListening) {
      stopListening();
      return;
    }

    startListening(
      (liveText) => {
        setInput(liveText);
      },
      (finalText) => {
        if (finalText.trim() && isReadyToChat) {
          void sendMessage(finalText);
        }
      }
    );
  };

  const handleInlineKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateApiKeyFormat(inlineKeyDraft);
    if (!check.valid) {
      setInlineKeyError(check.reason ?? 'Invalid API key.');
      return;
    }
    handleSaveKey(inlineKeyDraft);
    setInlineKeyDraft('');
  };

  return (
    <div className="h-screen w-full flex flex-col bg-[#090D16] text-slate-100 overflow-hidden">
      <HeaderBar
        selectedModel={selectedModel}
        onSelectModel={handleSelectModel}
        hasCustomKey={hasCustomKey}
        hasServerKey={hasServerKey}
        onOpenApiKeyModal={() => setIsKeyModalOpen(true)}
        voiceAutoSpeak={voiceAutoSpeak}
        onToggleVoiceAutoSpeak={handleToggleVoiceAutoSpeak}
        canClearChat={messages.length > 0}
        onClearChat={handleClearChat}
        accentHex={activePersona.accentHex}
      />

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 max-w-[1440px] w-full mx-auto">
        <PersonaSelector
          selectedPersonaId={selectedPersonaId}
          onSelectPersona={handleSelectPersona}
        />

        {/* Main Workspace Stage */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0 relative">
          {/* Active HUD Core Bar when conversation has started */}
          {messages.length > 0 && (
            <div className="shrink-0 px-4 sm:px-8 py-3 border-b border-white/[0.07] bg-[#090D16]/90 backdrop-blur-sm flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <AiCoreOrb
                  state={orbState}
                  accentHex={activePersona.accentHex}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-display font-semibold text-white truncate">
                    <span>{activePersona.name}</span>
                    <span className="text-slate-500 font-normal" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs font-sans font-normal text-slate-400">
                      {activePersona.role}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
                    <span style={{ color: activePersona.accentHex }}>
                      {orbStateLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{selectedModel}</span>
                    <span aria-hidden="true">·</span>
                    <span>Max 50 tokens</span>
                  </div>
                </div>
              </div>

              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] border border-white/10 text-xs font-medium text-slate-200 hover:bg-white/[0.1] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <VolumeX className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Stop Audio</span>
                </button>
              )}
            </div>
          )}

          {/* Conversation Viewport or Empty Welcome HUD */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
            {messages.length === 0 ? (
              <div className="h-full max-w-3xl mx-auto flex flex-col items-center justify-center text-center py-6 space-y-7">
                <div className="flex flex-col items-center space-y-4">
                  <AiCoreOrb
                    state={orbState}
                    accentHex={activePersona.accentHex}
                    size="lg"
                  />

                  <div className="space-y-1.5 max-w-xl">
                    <div className="flex items-center justify-center gap-2 text-xs font-mono text-slate-400">
                      <span style={{ color: activePersona.accentHex }}>
                        {orbStateLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activePersona.role}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedModel}</span>
                    </div>
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-white text-balance">
                      {activePersona.name} Command Interface
                    </h1>
                    <p className="text-sm text-slate-400 leading-relaxed max-w-lg mx-auto">
                      {activePersona.tagline}. Fast single-shot replies capped at
                      50 tokens.
                    </p>
                  </div>
                </div>

                {/* Inline BYOK prompt when neither server default nor custom key is available */}
                {statusLoaded && !isReadyToChat && (
                  <div className="w-full max-w-xl rounded-2xl border border-amber-400/25 bg-[#0E1525] p-5 text-left space-y-3">
                    <div className="flex items-start gap-2.5">
                      <KeyRound className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <h2 className="font-display text-sm font-semibold text-white">
                          Connect Your OpenAI Key
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                          Paste your OpenAI API key (<code className="font-mono text-amber-300">sk-...</code>) to activate fast responses. Stored only in this browser.
                        </p>
                      </div>
                    </div>

                    <form
                      onSubmit={handleInlineKeySubmit}
                      className="flex flex-col sm:flex-row gap-2"
                    >
                      <input
                        type="password"
                        value={inlineKeyDraft}
                        onChange={(e) => {
                          setInlineKeyDraft(e.target.value);
                          setInlineKeyError(null);
                        }}
                        placeholder="Paste sk-... OpenAI API key"
                        autoComplete="off"
                        className="flex-1 rounded-lg bg-[#080C15] border border-white/15 px-3.5 py-2 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg text-xs font-semibold bg-cyan-400 text-slate-950 hover:bg-cyan-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Connect Key
                      </button>
                    </form>
                    {inlineKeyError && (
                      <p className="text-xs text-rose-400 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{inlineKeyError}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* Starter Prompts */}
                <div className="w-full max-w-2xl grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                  {activePersona.starterPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="rounded-xl p-3.5 bg-[#0E1525] border border-white/[0.08] hover:border-white/20 hover:bg-[#131C2E] transition-all text-xs text-slate-300 leading-relaxed flex flex-col justify-between gap-2 cursor-pointer"
                    >
                      <span>{prompt}</span>
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: activePersona.accentHex }}
                      >
                        Ask {activePersona.name} →
                      </span>
                    </button>
                  ))}
                </div>

                {statusLoaded && hasServerKey && !hasCustomKey && (
                  <button
                    type="button"
                    onClick={() => setIsKeyModalOpen(true)}
                    className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>
                      Using hidden default engine · Connect your OpenAI key
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <div className="max-w-3xl mx-auto space-y-6 pb-4">
                {messages.map((msg) => {
                  const msgPersona = getPersonaById(msg.personaId);
                  const isUser = msg.role === 'user';
                  const isThisSpeaking = speakingMessageId === msg.id;

                  if (isUser) {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[85%] sm:max-w-[75%] space-y-1.5">
                          <div className="rounded-2xl rounded-tr-sm px-4 py-3 bg-[#131C2E] border border-white/10 text-[15px] leading-relaxed text-slate-100 whitespace-pre-wrap break-words">
                            {msg.text}
                          </div>
                          <div className="text-right text-[11px] font-mono tabular-nums text-slate-500">
                            You · {formatTime(msg.timestamp)}
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex items-start gap-3.5">
                      <PersonaAvatar
                        personaId={msgPersona.id}
                        accentHex={msgPersona.accentHex}
                        size="md"
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-xs text-slate-400 min-w-0">
                            <span className="font-display font-semibold text-slate-200">
                              {msgPersona.name}
                            </span>
                            {msg.modelId && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono text-[11px] truncate">
                                  {msg.modelId}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[11px] tabular-nums shrink-0">
                              {formatTime(msg.timestamp)}
                            </span>
                          </div>

                          {msg.text && !msg.isError && (
                            <button
                              type="button"
                              onClick={() =>
                                isThisSpeaking
                                  ? stopSpeaking()
                                  : speak(msg.text, msgPersona.voice, msg.id)
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
                              aria-label={
                                isThisSpeaking
                                  ? 'Stop reading aloud'
                                  : 'Read reply aloud'
                              }
                            >
                              {isThisSpeaking ? (
                                <>
                                  <VolumeX className="w-3.5 h-3.5 text-cyan-300" />
                                  <span className="text-cyan-300">Stop</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5" />
                                  <span>Listen</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        {msg.isError ? (
                          <div className="rounded-xl px-4 py-3 bg-rose-500/10 border border-rose-500/30 text-sm text-rose-200 flex items-start gap-2.5">
                            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                            <div className="space-y-1.5">
                              <p>{msg.text}</p>
                              <button
                                type="button"
                                onClick={() => setIsKeyModalOpen(true)}
                                className="text-xs font-medium text-rose-300 underline underline-offset-2 hover:text-white cursor-pointer"
                              >
                                Connect Your OpenAI Key
                              </button>
                            </div>
                          </div>
                        ) : msg.text ? (
                          <MarkdownRenderer content={msg.text} />
                        ) : (
                          <div className="flex items-center gap-2 py-2 text-xs font-mono text-slate-400">
                            <span
                              className="inline-block w-2 h-2 rounded-full animate-pulse"
                              style={{ backgroundColor: msgPersona.accentHex }}
                            />
                            <span>Generating response...</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input Composer Dock */}
          <div className="shrink-0 border-t border-white/[0.08] bg-[#0B101B]/95 backdrop-blur-md px-4 sm:px-8 py-3.5">
            <div className="max-w-3xl mx-auto space-y-2">
              {voiceError && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                  <span>{voiceError}</span>
                  <button
                    type="button"
                    onClick={clearVoiceError}
                    className="text-amber-300 hover:text-white font-medium cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <form
                onSubmit={handleSubmitForm}
                className="flex items-end gap-2.5 rounded-2xl bg-[#0E1525] border border-white/12 focus-within:border-cyan-400/50 p-2 transition-colors"
              >
                <button
                  type="button"
                  onClick={handleMicToggle}
                  disabled={!isRecognitionSupported}
                  title={
                    !isRecognitionSupported
                      ? 'Voice input requires Chrome or Edge'
                      : isListening
                        ? 'Stop listening'
                        : 'Speak to assistant'
                  }
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-35 disabled:pointer-events-none ${
                    isListening
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-400/50'
                      : 'text-slate-400 hover:text-cyan-300 hover:bg-white/[0.06]'
                  }`}
                  aria-label={
                    isListening ? 'Stop voice input' : 'Start voice input'
                  }
                >
                  {isListening ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </button>

                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder={
                    isListening
                      ? 'Listening... speak clearly'
                      : `Message ${activePersona.name}...`
                  }
                  className="flex-1 bg-transparent py-2.5 px-1 text-sm text-white placeholder:text-slate-500 resize-none focus:outline-none max-h-40 leading-relaxed"
                />

                {isLoading ? (
                  <button
                    type="button"
                    onClick={handleStopGenerating}
                    className="h-10 px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                    aria-label="Cancel request"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Cancel</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-35 disabled:pointer-events-none bg-cyan-400 text-slate-950 hover:bg-cyan-300"
                    aria-label="Send message"
                  >
                    <ArrowUp className="w-4 h-4 stroke-[2.25]" />
                  </button>
                )}
              </form>

              <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                <span>
                  Enter to send · Shift+Enter for newline
                </span>
                <span className="font-mono">
                  Non-streaming · Max 50 tokens
                </span>
              </div>
            </div>
          </div>
        </main>
      </div>

      <ApiKeyModal
        isOpen={isKeyModalOpen}
        onClose={() => setIsKeyModalOpen(false)}
        apiKey={apiKey}
        hasServerKey={hasServerKey}
        selectedModel={selectedModel}
        onSaveKey={handleSaveKey}
        onClearKey={handleClearKey}
      />
    </div>
  );
}
