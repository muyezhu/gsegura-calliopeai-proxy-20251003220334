"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProviderFactory = void 0;
const openai_1 = require("./openai");
const anthropic_1 = require("./anthropic");
const vertex_1 = require("./vertex");
const ollama_1 = require("./ollama");
const azure_1 = require("./azure");
const secretManager_1 = require("../secretManager");
class ProviderFactory {
    static async getProvider(provider, calliopeProperties) {
        // Create a unique key for caching providers
        const cacheKey = `${provider}_${calliopeProperties?.apiKeyLocation}_${calliopeProperties?.orgScopeId}`;
        // Check if we already have this provider instance
        if (this.providers.has(cacheKey)) {
            return this.providers.get(cacheKey);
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
        let providerInstance;
        switch (provider.toLowerCase()) {
            case 'openai':
                providerInstance = new openai_1.OpenAIProvider(config);
                break;
            case 'anthropic':
                providerInstance = new anthropic_1.AnthropicProvider(config);
                break;
            case 'vertex':
            case 'vertexai':
            case 'google':
                providerInstance = new vertex_1.VertexAIProvider(config);
                break;
            case 'ollama':
                providerInstance = new ollama_1.OllamaProvider(config);
                break;
            case 'azure':
            case 'azure-openai':
                providerInstance = new azure_1.AzureOpenAIProvider(config);
                break;
            default:
                throw new Error(`Unsupported provider: ${provider}`);
        }
        // Cache the provider instance
        this.providers.set(cacheKey, providerInstance);
        return providerInstance;
    }
    static async getApiKey(provider, calliopeProperties) {
        // If apiKeyLocation is provided, use it
        if (calliopeProperties?.apiKeyLocation) {
            return secretManager_1.SecretManager.getSecret(calliopeProperties.apiKeyLocation);
        }
        // Otherwise, use default environment variables based on provider
        const defaultKeyLocations = {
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
                return await secretManager_1.SecretManager.getSecret(location);
            }
            catch {
                return ''; // Ollama doesn't require an API key
            }
        }
        return secretManager_1.SecretManager.getSecret(location);
    }
    static clearCache() {
        this.providers.clear();
    }
}
exports.ProviderFactory = ProviderFactory;
ProviderFactory.providers = new Map();
