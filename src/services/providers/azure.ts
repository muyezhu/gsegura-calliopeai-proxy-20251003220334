import OpenAI from 'openai';
import { BaseProvider, ProviderConfig } from './base';

export class AzureOpenAIProvider extends BaseProvider {
  private client: OpenAI;
  private deploymentName: string;

  constructor(config: ProviderConfig) {
    super(config);
    
    const endpoint = config.apiBase || config.env?.endpoint;
    if (!endpoint) {
      throw new Error('Azure OpenAI endpoint is required');
    }

    this.deploymentName = config.env?.deploymentName || '';
    if (!this.deploymentName) {
      throw new Error('Azure OpenAI deployment name is required');
    }

    // Use OpenAI client with Azure configuration
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: `${endpoint}/openai/deployments/${this.deploymentName}`,
      defaultQuery: { 'api-version': config.env?.apiVersion || '2024-02-01' },
      defaultHeaders: {
        'api-key': config.apiKey,
      },
    });
  }

  async chatCompletions(body: any): Promise<any> {
    const cleanBody = this.cleanRequestBody(body);
    
    try {
      // Azure uses deployment name, but we keep the model in response
      const originalModel = cleanBody.model;
      
      if (cleanBody.stream) {
        const stream = await this.client.chat.completions.create({
          ...cleanBody,
          model: this.deploymentName, // Use deployment name for Azure
          stream: true,
        });
        
        return { stream, isStream: true };
      }

      const response = await this.client.chat.completions.create({
        ...cleanBody,
        model: this.deploymentName, // Use deployment name for Azure
      });
      
      // Replace deployment name with original model in response
      return {
        ...response,
        model: originalModel,
      };
    } catch (error) {
      this.handleError(error);
    }
  }

  async completions(body: any): Promise<any> {
    const cleanBody = this.cleanRequestBody(body);
    
    try {
      const originalModel = cleanBody.model;
      
      if (cleanBody.stream) {
        const stream = await this.client.completions.create({
          ...cleanBody,
          model: this.deploymentName, // Use deployment name for Azure
          stream: true,
        });
        
        return { stream, isStream: true };
      }

      const response = await this.client.completions.create({
        ...cleanBody,
        model: this.deploymentName, // Use deployment name for Azure
      });
      
      // Replace deployment name with original model in response
      return {
        ...response,
        model: originalModel,
      };
    } catch (error) {
      this.handleError(error);
    }
  }

  async embeddings(body: any): Promise<any> {
    const cleanBody = this.cleanRequestBody(body);
    
    try {
      const originalModel = cleanBody.model;
      
      const response = await this.client.embeddings.create({
        ...cleanBody,
        model: this.deploymentName, // Use deployment name for Azure
      });
      
      // Replace deployment name with original model in response
      return {
        ...response,
        model: originalModel,
      };
    } catch (error) {
      this.handleError(error);
    }
  }


  private handleError(error: any): never {
    if (error instanceof OpenAI.APIError) {
      const errorResponse = {
        error: {
          message: error.message,
          type: error.type || 'api_error',
          code: error.code,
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