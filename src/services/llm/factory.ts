import { LLMProvider } from './provider';
import { OpenAIProvider } from './openai';
import { AnthropicProvider } from './anthropic';
import { GoogleProvider } from './google';
import { OllamaProvider } from './ollama';
import { AzureProvider } from './azure';

export const getProvider = (provider: string): LLMProvider | null => {
  switch (provider.toLowerCase()) {
    case 'openai':
      return new OpenAIProvider();
    case 'anthropic':
      return new AnthropicProvider();
    case 'google':
      return new GoogleProvider();
    case 'ollama':
      return new OllamaProvider();
    case 'azure':
      return new AzureProvider();
    default:
      return null;
  }
};