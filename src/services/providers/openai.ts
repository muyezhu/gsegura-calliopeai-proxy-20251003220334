import OpenAI from 'openai';
import { BaseProvider, ProviderConfig } from './base';

export class OpenAIProvider extends BaseProvider {
  private client: OpenAI;

  constructor(config: ProviderConfig) {
    super(config);
    
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.apiBase || 'https://api.openai.com/v1',
      organization: config.orgScopeId || undefined,
    });
  }

  async chatCompletions(body: any): Promise<any> {
    const cleanBody = this.cleanRequestBody(body);
    
    try {
      // Handle streaming
      if (cleanBody.stream) {
        const stream = await this.client.chat.completions.create({
          ...cleanBody,
          stream: true,
        });
        
        return { stream, isStream: true };
      }

      // Non-streaming response
      const response = await this.client.chat.completions.create(cleanBody);
      return response;
    } catch (error) {
      this.handleError(error);
    }
  }

  async completions(body: any): Promise<any> {
    const cleanBody = this.cleanRequestBody(body);
    
    try {
      // Handle streaming
      if (cleanBody.stream) {
        const stream = await this.client.completions.create({
          ...cleanBody,
          stream: true,
        });
        
        return { stream, isStream: true };
      }

      // Non-streaming response
      const response = await this.client.completions.create(cleanBody);
      return response;
    } catch (error) {
      this.handleError(error);
    }
  }

  async embeddings(body: any): Promise<any> {
    const cleanBody = this.cleanRequestBody(body);
    
    try {
      const response = await this.client.embeddings.create(cleanBody);
      return response;
    } catch (error) {
      this.handleError(error);
    }
  }

  private handleError(error: any): never {
    if (error instanceof OpenAI.APIError) {
      const errorResponse = {
        error: {
          message: error.message,
          type: error.type,
          code: error.code,
          param: error.param,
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