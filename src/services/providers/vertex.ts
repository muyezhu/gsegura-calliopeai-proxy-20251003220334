import { VertexAI, HarmCategory, HarmBlockThreshold } from '@google-cloud/vertexai';
import { BaseProvider, ProviderConfig } from './base';

export class VertexAIProvider extends BaseProvider {
  private vertexAI: VertexAI;
  private projectId: string;
  private location: string;

  constructor(config: ProviderConfig) {
    super(config);
    
    // Extract project ID and location from config
    this.projectId = config.env?.projectId || process.env.GOOGLE_CLOUD_PROJECT || '';
    this.location = config.env?.location || 'us-central1';
    
    if (!this.projectId) {
      throw new Error('Google Cloud project ID is required');
    }

    this.vertexAI = new VertexAI({
      project: this.projectId,
      location: this.location,
      googleAuthOptions: {
        keyFilename: config.env?.keyFilePath,
        credentials: config.env?.credentials ? JSON.parse(config.env.credentials) : undefined,
      }
    });
  }

  async chatCompletions(body: any): Promise<any> {
    const cleanBody = this.cleanRequestBody(body);
    
    try {
      const modelName = this.extractModelName(cleanBody.model);
      const generativeModel = this.vertexAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          temperature: cleanBody.temperature,
          topP: cleanBody.top_p,
          maxOutputTokens: cleanBody.max_tokens,
          stopSequences: Array.isArray(cleanBody.stop) ? cleanBody.stop : cleanBody.stop ? [cleanBody.stop] : undefined,
        },
        safetySettings: [
          {
            category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
            threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
          },
        ],
      });

      // Transform OpenAI messages to Vertex AI format
      const vertexMessages = this.transformToVertexFormat(cleanBody.messages);
      
      if (cleanBody.stream) {
        const result = await generativeModel.generateContentStream(vertexMessages);
        const transformedStream = this.transformVertexStream(result.stream, cleanBody.model);
        return { stream: transformedStream, isStream: true };
      }

      const result = await generativeModel.generateContent(vertexMessages);
      const response = result.response;
      
      return this.transformVertexResponse(response, cleanBody.model);
    } catch (error) {
      this.handleError(error);
    }
  }

  async completions(body: any): Promise<any> {
    // Vertex AI doesn't have a direct completions API, convert to chat
    const cleanBody = this.cleanRequestBody(body);
    
    try {
      const chatBody = {
        ...cleanBody,
        messages: [{ role: 'user', content: cleanBody.prompt }],
      };
      
      const response = await this.chatCompletions({ ...chatBody, calliopeProperties: body.calliopeProperties });
      
      // Transform chat response to completions format
      if (response.isStream) {
        return response;
      }
      
      return {
        id: response.id,
        object: 'text_completion',
        created: response.created,
        model: response.model,
        choices: response.choices.map((choice: any) => ({
          text: choice.message.content,
          index: choice.index,
          logprobs: null,
          finish_reason: choice.finish_reason,
        })),
        usage: response.usage,
      };
    } catch (error) {
      this.handleError(error);
    }
  }

  async embeddings(body: any): Promise<any> {
    // Vertex AI doesn't have a direct embeddings API in the same way
    // For now, we'll throw a not supported error
    throw new Error('Embeddings are not currently supported for Vertex AI through this proxy. Please use the Vertex AI Embeddings API directly.');
  }

  private transformToVertexFormat(messages: any[]): any {
    const parts: any[] = [];
    let currentRole = '';
    
    for (const message of messages) {
      if (message.role === 'system') {
        parts.push({ text: `System: ${message.content}\n\n` });
      } else if (message.role === 'user') {
        if (currentRole === 'assistant') parts.push({ text: '\n\n' });
        parts.push({ text: `User: ${message.content}` });
        currentRole = 'user';
      } else if (message.role === 'assistant') {
        if (currentRole === 'user') parts.push({ text: '\n\n' });
        parts.push({ text: `Assistant: ${message.content}` });
        currentRole = 'assistant';
      }
    }
    
    return { parts };
  }

  private transformVertexResponse(response: any, modelName: string): any {
    const content = response.candidates?.[0]?.content?.parts?.[0]?.text || '';
    
    return {
      id: 'chatcmpl-' + Date.now(),
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model: modelName,
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: content,
        },
        finish_reason: this.mapFinishReason(response.candidates?.[0]?.finishReason),
      }],
      usage: {
        prompt_tokens: response.usageMetadata?.promptTokenCount || 0,
        completion_tokens: response.usageMetadata?.candidatesTokenCount || 0,
        total_tokens: response.usageMetadata?.totalTokenCount || 0,
      }
    };
  }

  private async *transformVertexStream(stream: any, modelName: string): AsyncGenerator<any> {
    for await (const chunk of stream) {
      const content = chunk.candidates?.[0]?.content?.parts?.[0]?.text || '';
      
      if (content) {
        yield {
          id: 'chatcmpl-' + Date.now(),
          object: 'chat.completion.chunk',
          created: Math.floor(Date.now() / 1000),
          model: modelName,
          choices: [{
            index: 0,
            delta: {
              content: content,
            },
            finish_reason: null,
          }]
        };
      }
    }
    
    // Send final chunk
    yield {
      id: 'chatcmpl-' + Date.now(),
      object: 'chat.completion.chunk',
      created: Math.floor(Date.now() / 1000),
      model: modelName,
      choices: [{
        index: 0,
        delta: {},
        finish_reason: 'stop',
      }]
    };
  }

  private extractModelName(fullModel: string): string {
    // Extract the actual model name from the full model string
    // E.g., "gemini-pro" from "owner/package/vertex/gemini-pro"
    const parts = fullModel.split('/');
    return parts[parts.length - 1];
  }

  private mapFinishReason(vertexReason: string): string {
    const reasonMap: Record<string, string> = {
      'STOP': 'stop',
      'MAX_TOKENS': 'length',
      'SAFETY': 'content_filter',
      'RECITATION': 'content_filter',
      'OTHER': 'stop',
    };
    
    return reasonMap[vertexReason] || 'stop';
  }

  private handleError(error: any): never {
    const errorResponse = {
      error: {
        message: error.message || 'Vertex AI API error',
        type: 'api_error',
        code: error.code || 'vertex_error',
      }
    };
    
    throw {
      status: error.status || 500,
      response: errorResponse
    };
  }
}