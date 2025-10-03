import axios from 'axios';
import { LLMProvider, ProxyResponse } from './provider';

const DEFAULT_API_BASE = 'https://api.openai.com/v1';

export class OpenAIProvider implements LLMProvider {
  private async post(endpoint: string, apiKey: string, body: any, apiBase: string = DEFAULT_API_BASE): Promise<ProxyResponse> {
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
      return { status: response.status, data: response.data };
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response) {
        return { status: error.response.status, data: error.response.data };
      }
      return { status: 500, data: { error: 'An unknown error occurred' } };
    }
  }

  async proxyChatCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return this.post('/chat/completions', apiKey, body, apiBase);
  }

  async proxyCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return this.post('/completions', apiKey, body, apiBase);
  }

  async proxyEmbeddings(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return this.post('/embeddings', apiKey, body, apiBase);
  }

  async proxyRerank(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return {
        status: 501,
        data: { message: 'Rerank is not a standard OpenAI endpoint and is not implemented.' }
    };
  }
}