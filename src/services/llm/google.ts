import axios from 'axios';
import { LLMProvider, ProxyResponse } from './provider';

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
  private async post(apiKey: string, body: any, apiBase?: string, env: any = {}): Promise<ProxyResponse> {
    const { model, messages, ...rest } = body;
    const { projectId, region } = env;

    if (!projectId || !region) {
      return { status: 400, data: { error: 'Missing projectId or region in calliopeProperties.env for Google provider' } };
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
      return { status: 200, data: transformedData };
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response) {
        return { status: error.response.status, data: error.response.data };
      }
      return { status: 500, data: { error: 'An unknown error occurred' } };
    }
  }

  async proxyChatCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return this.post(apiKey, body, apiBase, env);
  }

  async proxyCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return {
        status: 501,
        data: { message: 'Completions are not implemented for Google Vertex AI. Please use the chat completions endpoint.' }
    };
  }

  async proxyEmbeddings(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return {
        status: 501,
        data: { message: 'Embeddings are not implemented for Google Vertex AI in this proxy.' }
    };
  }

  async proxyRerank(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse> {
    return {
        status: 501,
        data: { message: 'Rerank is not implemented for Google Vertex AI.' }
    };
  }
}