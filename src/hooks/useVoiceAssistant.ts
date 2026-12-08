import { useCallback, useEffect, useRef, useState } from 'react';
import { VoiceProfile } from '../types/assistant';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function cleanTextForSpeech(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' Code snippet provided in chat. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[.*?\]\(.*?\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__|\*|_|~~)/g, '')
    .replace(/\|/g, ' ')
    .replace(/[-*_]{3,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickVoice(
  voices: SpeechSynthesisVoice[],
  profile: VoiceProfile
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const englishVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('en')
  );
  const pool = englishVoices.length > 0 ? englishVoices : voices;

  // Match preferred gender hint if voice name gives a clear clue
  const femaleHints = ['samantha', 'victoria', 'karen', 'female', 'aria', 'zira', 'hazel', 'serena', 'moira', 'fiona'];
  const maleHints = ['daniel', 'alex', 'george', 'arthur', 'oliver', 'male', 'david', 'mark', 'ryan', 'guy'];

  for (const lang of profile.preferredLangs) {
    const byLang = pool.filter(
      (v) => v.lang.toLowerCase() === lang.toLowerCase()
    );
    if (byLang.length > 0) {
      if (profile.preferredGenderHint === 'female') {
        const match = byLang.find((v) =>
          femaleHints.some((h) => v.name.toLowerCase().includes(h))
        );
        if (match) return match;
      } else if (profile.preferredGenderHint === 'male') {
        const match = byLang.find((v) =>
          maleHints.some((h) => v.name.toLowerCase().includes(h))
        );
        if (match) return match;
      }
      return byLang[0];
    }
  }

  return pool[0];
}

export function useVoiceAssistant() {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const isRecognitionSupported =
    typeof window !== 'undefined' && getSpeechRecognitionCtor() !== null;
  const isSynthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!isSynthesisSupported) return;
    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSynthesisSupported]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    if (isSynthesisSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  }, [isSynthesisSupported]);

  const speak = useCallback(
    (text: string, profile: VoiceProfile, messageId?: string) => {
      if (!isSynthesisSupported) {
        setVoiceError('Speech synthesis is not supported in this browser.');
        return;
      }

      const cleaned = cleanTextForSpeech(text);
      if (!cleaned) return;

      window.speechSynthesis.cancel();
      setVoiceError(null);

      const utterance = new SpeechSynthesisUtterance(cleaned);
      const chosenVoice = pickVoice(voices, profile);
      if (chosenVoice) {
        utterance.voice = chosenVoice;
      }
      utterance.pitch = profile.pitch;
      utterance.rate = profile.rate;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setSpeakingMessageId(messageId ?? null);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setSpeakingMessageId(null);
      };

      window.speechSynthesis.speak(utterance);
    },
    [isSynthesisSupported, voices]
  );

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if already stopped
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    (
      onTranscript: (text: string, isFinal: boolean) => void,
      onComplete?: (finalText: string) => void
    ) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setVoiceError(
          'Speech recognition is unavailable in this browser. Try Chrome or Edge.'
        );
        return;
      }

      stopSpeaking();
      setVoiceError(null);

      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup errors
      }

      const recognition = new Ctor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      let accumulatedFinal = '';

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0]?.transcript ?? '';
          if (result.isFinal) {
            accumulatedFinal += transcript + ' ';
          } else {
            interim += transcript;
          }
        }
        const combined = (accumulatedFinal + interim).trim();
        onTranscript(combined, Boolean(accumulatedFinal.trim() && !interim));
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'not-allowed') {
          setVoiceError('Microphone access was denied. Enable mic permissions to use voice input.');
        } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
          setVoiceError(`Voice input error: ${event.error}`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        const trimmed = accumulatedFinal.trim();
        if (trimmed && onComplete) {
          onComplete(trimmed);
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
        setIsListening(true);
      } catch {
        setVoiceError('Could not start microphone listener.');
        setIsListening(false);
      }
    },
    [stopSpeaking]
  );

  return {
    isListening,
    isSpeaking,
    speakingMessageId,
    voiceError,
    clearVoiceError: () => setVoiceError(null),
    isRecognitionSupported,
    isSynthesisSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
