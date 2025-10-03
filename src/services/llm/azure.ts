import axios from 'axios';
import { LLMProvider, ProxyResponse } from './provider';

const API_VERSION = '2023-07-01-preview';

export class AzureProvider implements LLMProvider {
  private async post(endpoint: string, apiKey: string, body: any, env: any = {}): Promise<ProxyResponse> {
    const { resourceName, deploymentId } = env;

    if (!resourceName || !deploymentId) {
      return { status: 400, data: { error: 'Missing resourceName or deploymentId in calliopeProperties.env for Azure provider' } };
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
      return { status: response.status, data: response.data };
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response) {
        return { status: error.response.status, data: error.response.data };
      }
      return { status: 500, data: { error: 'An unknown error occurred' } };
    }
  }

  async proxyChatCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return this.post('/chat/completions', apiKey, body, env);
  }

  async proxyCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return this.post('/completions', apiKey, body, env);
  }

  async proxyEmbeddings(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return this.post('/embeddings', apiKey, body, env);
  }

  async proxyRerank(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return {
        status: 501,
        data: { message: 'Rerank is not implemented for Azure OpenAI.' }
    };
  }
}