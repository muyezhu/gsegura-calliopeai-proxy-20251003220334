import axios from 'axios';
import { LLMProvider } from './provider';
import type { AnthropicEndpointsMap } from './proxy-types.ts'
import type {
  ChatCompletionsProxyRequest,
  ChatCompletionsProxyResponse,
  CompletionsProxyRequest,
  CompletionsProxyResponse,
  EmbeddingsProxyRequest,
  EmbeddingsProxyResponse,
  RerankProxyRequest,
  RerankProxyResponse,
  ProxyRequest,
  ProxyResponse
} from './proxy-types.ts'

const DEFAULT_API_BASE = 'https://api.anthropic.com/v1';
const ANTHROPIC_VERSION = '2023-06-01';

export class AnthropicProvider implements LLMProvider {
  private async post(endpoint: string, apiKey: string, body: ChatCompletionsProxyRequest, apiBase: string = DEFAULT_API_BASE): Promise<ProxyResponse> {
    try {
      // Anthropic uses a different header for the API key
      const response = await axios.post(
        `${apiBase}${endpoint}`,
        body,
        {
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': ANTHROPIC_VERSION,
          },
        }
      );
      return { status: 200, ...response.data };
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response) {
        return { status: 401, error: error.response.statusText };
      }
      return { status: 500, error: 'An unknown error occurred' };
    }
  }

  async proxyChatCompletions(apiKey: string, body: ChatCompletionsProxyRequest, apiBase?: string, env?: any): Promise<ChatCompletionsProxyResponse> {
    // Anthropic's equivalent of chat completions is the /messages endpoint
    return this.post('/messages', apiKey, body, apiBase) as unknown as ChatCompletionsProxyResponse;
  }

  async proxyCompletions(apiKey: string, body: CompletionsProxyRequest, apiBase?: string, env?: any): Promise<CompletionsProxyResponse> {
    // Legacy completions are not the primary API for modern Anthropic models.
    // We can choose to map this to the /messages endpoint or return not implemented.
    // For now, we'll assume the client should use the chat completions endpoint.
    return {
        status: 500,
        error: 'Completions are not implemented for Anthropic. Please use the chat completions endpoint.' 
    };
  }

  async proxyEmbeddings(apiKey: string, body: EmbeddingsProxyRequest, apiBase?: string, env?: any): Promise<EmbeddingsProxyResponse> {
    return {
        status: 500,
        error: 'Embeddings are not implemented for Anthropic in this proxy.' 
    };
  }

  async proxyRerank(apiKey: string, body: RerankProxyRequest, apiBase?: string, env?: any): Promise<RerankProxyResponse> {
    return {
        status: 500,
        error: 'Rerank is not implemented for Anthropic.' 
    };
  }
}
