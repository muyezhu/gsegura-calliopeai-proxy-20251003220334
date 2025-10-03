export interface CalliopeProperties {
  apiKeyLocation?: string;
  apiBase?: string;
  orgScopeId?: string | null;
  env?: Record<string, any>;
}

export interface ProviderConfig {
  apiKey: string;
  apiBase?: string;
  orgScopeId?: string | null;
  env?: Record<string, any>;
}

export abstract class BaseProvider {
  protected config: ProviderConfig;

  constructor(config: ProviderConfig) {
    this.config = config;
  }

  abstract chatCompletions(body: any): Promise<any>;
  abstract completions(body: any): Promise<any>;
  abstract embeddings(body: any): Promise<any>;
  
  // Optional method for providers that support reranking
  async rerank(body: any): Promise<any> {
    throw new Error('Rerank not supported by this provider');
  }

  // Helper method to remove calliopeProperties from request body
  protected cleanRequestBody(body: any): any {
    const { calliopeProperties, ...cleanBody } = body;
    return cleanBody;
  }

  // Helper method to handle streaming responses
  protected async handleStreamingResponse(stream: any, res: any): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      for await (const chunk of stream) {
        const line = `data: ${JSON.stringify(chunk)}\n\n`;
        res.write(line);
      }
      res.write('data: [DONE]\n\n');
      res.end();
    } catch (error) {
      console.error('Streaming error:', error);
      res.end();
    }
  }
}