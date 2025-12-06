import axios from 'axios';
import { LLMProvider } from './provider';
import type { OllamaEndpointsMap } from './proxy-types.ts'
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

const DEFAULT_API_BASE = 'http://localhost:11434';

export class OllamaProvider implements LLMProvider {
  private async post(endpoint: OllamaEndpointsMap[keyof OllamaEndpointsMap], body: ProxyRequest, apiBase: string = DEFAULT_API_BASE): Promise<ProxyResponse> {
    try {
      const response = await axios.post(
        `${apiBase}${endpoint}`,
        body,
        {
          headers: {
            'Content-Type': 'application/json',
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
    // Ollama uses the /api/chat endpoint
    return this.post('/api/chat', body, apiBase) as unknown as ChatCompletionsProxyResponse;
  }

  async proxyCompletions(apiKey: string, body: CompletionsProxyRequest, apiBase?: string, env?: any): Promise<CompletionsProxyResponse> {
    // Ollama's equivalent is the /api/generate endpoint
    return this.post('/api/generate', body, apiBase) as unknown as CompletionsProxyResponse;
  }

  async proxyEmbeddings(apiKey: string, body: EmbeddingsProxyRequest, apiBase?: string, env?: any): Promise<EmbeddingsProxyResponse> {
    // Ollama has an /api/embeddings endpoint
    return this.post('/api/embeddings', body, apiBase) as unknown as EmbeddingsProxyResponse;
  }

  async proxyRerank(apiKey: string, body: RerankProxyRequest, apiBase?: string, env?: any): Promise<RerankProxyResponse> {
    return {
        status: 500,
        error: 'Rerank is not implemented for Ollama.'
    };
  }
}
