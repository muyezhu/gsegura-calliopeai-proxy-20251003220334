import axios from 'axios';
import { LLMProvider, ProxyResponse } from './provider';

const DEFAULT_API_BASE = 'https://api.anthropic.com/v1';
const ANTHROPIC_VERSION = '2023-06-01';

export class AnthropicProvider implements LLMProvider {
  private async post(endpoint: string, apiKey: string, body: any, apiBase: string = DEFAULT_API_BASE): Promise<ProxyResponse> {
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
      return { status: response.status, data: response.data };
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response) {
        return { status: error.response.status, data: error.response.data };
      }
      return { status: 500, data: { error: 'An unknown error occurred' } };
    }
  }

  async proxyChatCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    // Anthropic's equivalent of chat completions is the /messages endpoint
    return this.post('/messages', apiKey, body, apiBase);
  }

  async proxyCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    // Legacy completions are not the primary API for modern Anthropic models.
    // We can choose to map this to the /messages endpoint or return not implemented.
    // For now, we'll assume the client should use the chat completions endpoint.
    return {
        status: 501,
        data: { message: 'Completions are not implemented for Anthropic. Please use the chat completions endpoint.' }
    };
  }

  async proxyEmbeddings(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return {
        status: 501,
        data: { message: 'Embeddings are not implemented for Anthropic in this proxy.' }
    };
  }

  async proxyRerank(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return {
        status: 501,
        data: { message: 'Rerank is not implemented for Anthropic.' }
    };
  }
}