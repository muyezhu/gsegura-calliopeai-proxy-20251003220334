import { BaseProvider, CalliopeProperties } from './base';
import { OpenAIProvider } from './openai';
import { AnthropicProvider } from './anthropic';
import { VertexAIProvider } from './vertex';
import { OllamaProvider } from './ollama';
import { AzureOpenAIProvider } from './azure';
import { SecretManager } from '../secretManager';

export class ProviderFactory {
  private static providers: Map<string, BaseProvider> = new Map();

  static async getProvider(
    provider: string,
    calliopeProperties?: CalliopeProperties
  ): Promise<BaseProvider> {
    // Create a unique key for caching providers
    const cacheKey = `${provider}_${calliopeProperties?.apiKeyLocation}_${calliopeProperties?.orgScopeId}`;
    
    // Check if we already have this provider instance
    if (this.providers.has(cacheKey)) {
      return this.providers.get(cacheKey)!;
    }

    // Get API key from secret manager
    const apiKey = await this.getApiKey(provider, calliopeProperties);
    
    // Create provider config
    const config = {
      apiKey,
      apiBase: calliopeProperties?.apiBase,
      orgScopeId: calliopeProperties?.orgScopeId,
      env: calliopeProperties?.env,
    };

    // Create the appropriate provider
    let providerInstance: BaseProvider;
    
    switch (provider.toLowerCase()) {
      case 'openai':
        providerInstance = new OpenAIProvider(config);
        break;
      
      case 'anthropic':
        providerInstance = new AnthropicProvider(config);
        break;
      
      case 'vertex':
      case 'vertexai':
      case 'google':
        providerInstance = new VertexAIProvider(config);
        break;
      
      case 'ollama':
        providerInstance = new OllamaProvider(config);
        break;
      
      case 'azure':
      case 'azure-openai':
        providerInstance = new AzureOpenAIProvider(config);
        break;
      
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }

    // Cache the provider instance
    this.providers.set(cacheKey, providerInstance);
    
    return providerInstance;
  }

  private static async getApiKey(
    provider: string,
    calliopeProperties?: CalliopeProperties
  ): Promise<string> {
    // If apiKeyLocation is provided, use it
    if (calliopeProperties?.apiKeyLocation) {
      return SecretManager.getSecret(calliopeProperties.apiKeyLocation);
    }

    // Otherwise, use default environment variables based on provider
    const defaultKeyLocations: Record<string, string> = {
      'openai': 'env:OPENAI_API_KEY',
      'anthropic': 'env:ANTHROPIC_API_KEY',
      'vertex': 'env:GOOGLE_APPLICATION_CREDENTIALS',
      'vertexai': 'env:GOOGLE_APPLICATION_CREDENTIALS',
      'google': 'env:GOOGLE_APPLICATION_CREDENTIALS',
      'ollama': 'env:OLLAMA_API_KEY',
      'azure': 'env:AZURE_OPENAI_API_KEY',
      'azure-openai': 'env:AZURE_OPENAI_API_KEY',
    };

    const location = defaultKeyLocations[provider.toLowerCase()];
    if (!location) {
      throw new Error(`No default API key location for provider: ${provider}`);
    }

    // For Ollama, API key is optional
    if (provider.toLowerCase() === 'ollama') {
      try {
        return await SecretManager.getSecret(location);
      } catch {
        return ''; // Ollama doesn't require an API key
      }
    }

    return SecretManager.getSecret(location);
  }

  static clearCache(): void {
    this.providers.clear();
  }
}