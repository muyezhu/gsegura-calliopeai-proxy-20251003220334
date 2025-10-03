import Anthropic from '@anthropic-ai/sdk';
import { BaseProvider, ProviderConfig } from './base';

export class AnthropicProvider extends BaseProvider {
  private client: Anthropic;

  constructor(config: ProviderConfig) {
    super(config);
    
    this.client = new Anthropic({
      apiKey: config.apiKey,
      baseURL: config.apiBase || undefined,
    });
  }

  async chatCompletions(body: any): Promise<any> {
    const cleanBody = this.cleanRequestBody(body);
    
    try {
      // Transform OpenAI format to Anthropic format
      const anthropicRequest = this.transformToAnthropicFormat(cleanBody);
      
      // Handle streaming
      if (cleanBody.stream) {
        const stream = await this.client.messages.create({
          ...anthropicRequest,
          stream: true,
        });
        
        // Transform stream to OpenAI format
        const transformedStream = this.transformAnthropicStream(stream);
        return { stream: transformedStream, isStream: true };
      }

      // Non-streaming response
      const response = await this.client.messages.create(anthropicRequest);
      return this.transformAnthropicResponse(response, cleanBody.model);
    } catch (error) {
      this.handleError(error);
    }
  }

  async completions(body: any): Promise<any> {
    // Anthropic doesn't have a direct completions API, convert to messages
    const cleanBody = this.cleanRequestBody(body);
    
    try {
      const messagesBody = {
        ...cleanBody,
        messages: [{ role: 'user', content: cleanBody.prompt }],
      };
      
      return this.chatCompletions({ ...messagesBody, calliopeProperties: body.calliopeProperties });
    } catch (error) {
      this.handleError(error);
    }
  }

  async embeddings(body: any): Promise<any> {
    throw new Error('Anthropic does not support embeddings API');
  }

  private transformToAnthropicFormat(openAIBody: any): any {
    const { messages, max_tokens, temperature, top_p, stop, ...rest } = openAIBody;
    
    // Extract system message if present
    let systemMessage = '';
    const userMessages = messages.filter((msg: any) => {
      if (msg.role === 'system') {
        systemMessage = msg.content;
        return false;
      }
      return true;
    });

    // Transform messages format
    const anthropicMessages = userMessages.map((msg: any) => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: typeof msg.content === 'string' ? msg.content : this.transformMultiModalContent(msg.content)
    }));

    return {
      model: this.mapModelName(openAIBody.model),
      messages: anthropicMessages,
      max_tokens: max_tokens || 1024,
      temperature: temperature,
      top_p: top_p,
      stop_sequences: Array.isArray(stop) ? stop : stop ? [stop] : undefined,
      system: systemMessage || undefined,
      ...rest
    };
  }

  private transformMultiModalContent(content: any[]): any[] {
    return content.map(item => {
      if (item.type === 'text') {
        return { type: 'text', text: item.text };
      } else if (item.type === 'image_url') {
        return {
          type: 'image',
          source: {
            type: 'base64',
            media_type: 'image/jpeg', // Default, should be extracted from URL
            data: item.image_url.url.replace(/^data:image\/\w+;base64,/, '')
          }
        };
      }
      return item;
    });
  }

  private transformAnthropicResponse(response: any, modelName: string): any {
    return {
      id: response.id,
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model: modelName,
      choices: [{
        index: 0,
        message: {
          role: 'assistant',
          content: response.content[0].text,
        },
        finish_reason: response.stop_reason === 'end_turn' ? 'stop' : response.stop_reason,
      }],
      usage: {
        prompt_tokens: response.usage.input_tokens,
        completion_tokens: response.usage.output_tokens,
        total_tokens: response.usage.input_tokens + response.usage.output_tokens,
      }
    };
  }

  private async *transformAnthropicStream(stream: any): AsyncGenerator<any> {
    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        yield {
          id: 'chatcmpl-' + Date.now(),
          object: 'chat.completion.chunk',
          created: Math.floor(Date.now() / 1000),
          model: chunk.model || 'claude-3',
          choices: [{
            index: 0,
            delta: {
              content: chunk.delta.text,
            },
            finish_reason: null,
          }]
        };
      } else if (chunk.type === 'message_stop') {
        yield {
          id: 'chatcmpl-' + Date.now(),
          object: 'chat.completion.chunk',
          created: Math.floor(Date.now() / 1000),
          model: chunk.model || 'claude-3',
          choices: [{
            index: 0,
            delta: {},
            finish_reason: 'stop',
          }]
        };
      }
    }
  }

  private mapModelName(openAIModel: string): string {
    // Map common OpenAI model names to Anthropic equivalents
    const modelMap: Record<string, string> = {
      'gpt-4': 'claude-3-opus-20240229',
      'gpt-4-turbo': 'claude-3-opus-20240229',
      'gpt-3.5-turbo': 'claude-3-sonnet-20240229',
      'gpt-3.5-turbo-16k': 'claude-3-sonnet-20240229',
    };

    // If it's already an Anthropic model name, return as is
    if (openAIModel.includes('claude')) {
      return openAIModel;
    }

    return modelMap[openAIModel] || openAIModel;
  }

  private handleError(error: any): never {
    if (error instanceof Anthropic.APIError) {
      const errorResponse = {
        error: {
          message: error.message,
          type: 'api_error',
          code: error.status,
        }
      };
      
      throw {
        status: error.status || 500,
        response: errorResponse
      };
    }
    
    throw error;
  }
}