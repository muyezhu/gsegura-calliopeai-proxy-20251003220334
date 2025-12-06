import axios from 'axios';
import { LLMProvider } from './provider';
import { GoogleEndpointsMap } from './proxy-types';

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

// Transforms OpenAI-style messages to Google's content format
const transformMessagesToContents = (messages: any[]) => {
    return messages.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : msg.role,
        parts: [{ text: msg.content }],
    }));
};

// Transforms Google's response back to OpenAI's format
const transformResponseToOpenAI = (googleResponse: any) => {
    const choices = googleResponse.candidates?.map((candidate: any, index: number) => ({
        index,
        message: {
            role: 'assistant',
            content: candidate.content?.parts?.[0]?.text || '',
        },
        finish_reason: candidate.finishReason,
    }));

    const usage = {
        prompt_tokens: googleResponse.usageMetadata?.promptTokenCount || 0,
        completion_tokens: googleResponse.usageMetadata?.candidatesTokenCount || 0,
        total_tokens: googleResponse.usageMetadata?.totalTokenCount || 0,
    };

    return {
        id: `chatcmpl-${Date.now()}`, // Google doesn't provide an ID in the same way
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: 'google-model', // The response doesn't include the model name
        choices,
        usage,
    };
};

export class GoogleProvider implements LLMProvider {
  private async post(apiKey: string, body: ChatCompletionsProxyRequest, apiBase?: string, env: any = {}): Promise<ProxyResponse> {
    const { model, messages, ...rest } = body;
    const { projectId, region } = env;

    if (!projectId || !region) {
      return { status: 401, error: 'Missing projectId or region in calliopeProperties.env for Google provider' };
    }

    const url = `https://${region}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${region}/publishers/google/models/${model}:generateContent`;

    const requestBody = {
        contents: transformMessagesToContents(messages),
        ...rest,
    };

    try {
      const response = await axios.post(url, requestBody, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
      });

      const transformedData = transformResponseToOpenAI(response.data);
      return { status: 200, ...transformedData } as unknown as ProxyResponse;
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response) {
        return { status: 401, error: error.response.statusText };
      }
      return { status: 500, error: 'An unknown error occurred' };
    }
  }

  async proxyChatCompletions(apiKey: string, body: ChatCompletionsProxyRequest, apiBase?: string, env?: any): Promise<ChatCompletionsProxyResponse> {
    return this.post(apiKey, body, apiBase, env) as unknown as ChatCompletionsProxyResponse;
  }

  async proxyCompletions(apiKey: string, body: CompletionsProxyRequest, apiBase?: string, env?: any): Promise<CompletionsProxyResponse> {
    return {
        status: 500,
        error: 'Completions are not implemented for Google Vertex AI. Please use the chat completions endpoint.' 
    };
  }

  async proxyEmbeddings(apiKey: string, body: EmbeddingsProxyRequest, apiBase?: string, env?: any): Promise<EmbeddingsProxyResponse> {
    return {
        status: 500,
        error: 'Embeddings are not implemented for Google Vertex AI in this proxy.' 
    };
  }

  async proxyRerank(apiKey: string, body: RerankProxyRequest, apiBase?: string, env?: any): Promise<RerankProxyResponse> {
    return {
        status: 500,
        error: 'Rerank is not implemented for Google Vertex AI.' 
    };
  }
}
