export type PersonaId = 'jarvis' | 'aria' | 'unit7' | 'cyberops' | 'devcore';

export type OpenAiModelId =
  | 'gpt-4o-mini'
  | 'gpt-4o'
  | 'gpt-4.1-mini'
  | 'gpt-4.1';

export interface VoiceProfile {
  pitch: number;
  rate: number;
  preferredLangs: string[];
  preferredGenderHint: 'male' | 'female' | 'neutral';
}

export interface PersonaConfig {
  id: PersonaId;
  name: string;
  role: string;
  tagline: string;
  accentHex: string;
  accentBgClass: string;
  accentTextClass: string;
  accentBorderClass: string;
  systemInstruction: string;
  voice: VoiceProfile;
  starterPrompts: string[];
}

export interface OpenAiModelOption {
  id: OpenAiModelId;
  label: string;
  badge: string;
  description: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  personaId: PersonaId;
  modelId?: OpenAiModelId;
  isError?: boolean;
}
