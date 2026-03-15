export type Provider = 'openai' | 'claude' | 'openrouter' | 'aisa' | 'ollama';

export interface Settings {
  provider: Provider;
  apiKey: string;
  model: string;
  enabled: boolean;
  refreshOnSave: boolean;
}

export interface DetectionResult {
  percentage: number;
  isAI: boolean;
  reason?: string;
}

export const DEFAULT_SETTINGS: Settings = {
  provider: 'ollama',
  apiKey: '',
  model: 'gemma3:4b',
  enabled: true,
  refreshOnSave: true,
};
