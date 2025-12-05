import axios from 'axios';
import { LLMProvider } from './provider';
import type { AzureEndpointsMap } from './proxy-types.ts'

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

const API_VERSION = '2023-07-01-preview';

export class AzureProvider implements LLMProvider {
  private async post(endpoint: AzureEndpointsMap[keyof AzureEndpointsMap], apiKey: string, body: ProxyRequest, env: any = {}): Promise<ProxyResponse> {
    const { resourceName, deploymentId } = env;

    if (!resourceName || !deploymentId) {
      return { status: 401, error: 'Missing resourceName or deploymentId in calliopeProperties.env for Azure provider' };
    }

    const url = `https://${resourceName}.openai.azure.com/openai/deployments/${deploymentId}${endpoint}?api-version=${API_VERSION}`;

    try {
      const response = await axios.post(
        url,
        body,
        {
          headers: {
            'Content-Type': 'application/json',
            'api-key': apiKey,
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
    return this.post('/chat/completions', apiKey, body, env) as unknown as ChatCompletionsProxyResponse;
  }

  async proxyCompletions(apiKey: string, body: CompletionsProxyRequest, apiBase?: string, env?: any): Promise<CompletionsProxyResponse> {
    return this.post('/completions', apiKey, body, env) as unknown as CompletionsProxyResponse;
  }

  async proxyEmbeddings(apiKey: string, body: EmbeddingsProxyRequest, apiBase?: string, env?: any): Promise<EmbeddingsProxyResponse> {
    return this.post('/embeddings', apiKey, body, env) as unknown as EmbeddingsProxyResponse;
  }

  async proxyRerank(apiKey: string, body: RerankProxyRequest, apiBase?: string, env?: any): Promise<RerankProxyResponse> {
    return {
        status: 500,
        error: 'Rerank is not implemented for Azure OpenAI.' 
    };
  }
}
