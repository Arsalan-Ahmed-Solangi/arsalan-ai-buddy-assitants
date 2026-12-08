import { OpenAiModelId, OpenAiModelOption } from '../types/assistant';

export const OPENAI_MODELS: OpenAiModelOption[] = [
  {
    id: 'gpt-4o-mini',
    label: 'gpt-4o-mini',
    badge: 'Fast · Default',
    description: 'Rapid, lightweight responses ideal for everyday tasks',
  },
  {
    id: 'gpt-4o',
    label: 'gpt-4o',
    badge: 'Flagship',
    description: 'High-accuracy general intelligence and versatile reasoning',
  },
  {
    id: 'gpt-4.1-mini',
    label: 'gpt-4.1-mini',
    badge: 'Low Latency',
    description: 'Crisp instruction following with low response time',
  },
  {
    id: 'gpt-4.1',
    label: 'gpt-4.1',
    badge: 'Coding & Logic',
    description: 'Strongest model for technical architecture and coding',
  },
];

export const DEFAULT_MODEL_ID: OpenAiModelId = 'gpt-4o-mini';
