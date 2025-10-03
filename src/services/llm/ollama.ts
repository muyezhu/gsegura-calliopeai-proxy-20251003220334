import axios from 'axios';
import { LLMProvider, ProxyResponse } from './provider';

const DEFAULT_API_BASE = 'http://localhost:11434';

export class OllamaProvider implements LLMProvider {
  private async post(endpoint: string, body: any, apiBase: string = DEFAULT_API_BASE): Promise<ProxyResponse> {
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
      return { status: response.status, data: response.data };
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response) {
        return { status: error.response.status, data: error.response.data };
      }
      return { status: 500, data: { error: 'An unknown error occurred' } };
    }
  }

  async proxyChatCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    // Ollama uses the /api/chat endpoint
    return this.post('/api/chat', body, apiBase);
  }

  async proxyCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    // Ollama's equivalent is the /api/generate endpoint
    return this.post('/api/generate', body, apiBase);
  }

  async proxyEmbeddings(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    // Ollama has an /api/embeddings endpoint
    return this.post('/api/embeddings', body, apiBase);
  }

  async proxyRerank(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return {
        status: 501,
        data: { message: 'Rerank is not implemented for Ollama.' }
    };
  }
}