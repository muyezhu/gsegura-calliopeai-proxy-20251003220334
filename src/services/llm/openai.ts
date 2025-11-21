import axios from 'axios';
import type { LLMProvider } from './provider';
import type { OpenAIEndpointsMap } from './proxy-types.ts'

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

const DEFAULT_API_BASE = 'https://api.openai.com/v1';

export class OpenAIProvider implements LLMProvider {
  private async post(endpoint: OpenAIEndpointsMap[keyof OpenAIEndpointsMap], apiKey: string, body: ProxyRequest, apiBase: string = DEFAULT_API_BASE): Promise<ProxyResponse> {
    try {
      const response = await axios.post(
        `${apiBase}${endpoint}`,
        body,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
        }
      );
      return {
        status: 200,
        ...response.data
      } as ProxyResponse
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response) {
        return { status: 401, error: error.response.statusText };
      }
      return { status: 500,  error: 'An unknown error occurred' };
    }
  }

  async proxyChatCompletions(apiKey: string, body: ChatCompletionsProxyRequest, apiBase?: string, env?: any): Promise<ChatCompletionsProxyResponse> {
    return this.post("/chat/completions", apiKey, body, apiBase) as unknown as ChatCompletionsProxyResponse;
  }

  async proxyCompletions(apiKey: string, body: CompletionsProxyRequest, apiBase?: string, env?: any): Promise<CompletionsProxyResponse> {
    return this.post('/completions', apiKey, body, apiBase) as unknown as CompletionsProxyResponse;
  }

  async proxyEmbeddings(apiKey: string, body: EmbeddingsProxyRequest, apiBase?: string, env?: any): Promise<EmbeddingsProxyResponse> {
    return this.post('/embeddings', apiKey, body, apiBase) as unknown as EmbeddingsProxyResponse;
  }

  async proxyRerank(apiKey: string, body: RerankProxyRequest, apiBase?: string, env?: any): Promise<RerankProxyResponse> {
    return {
        status: 500,
        error: 'Rerank is not a standard OpenAI endpoint and is not implemented.'
    };
  }
}
