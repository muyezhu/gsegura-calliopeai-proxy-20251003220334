export interface ProxyResponse {
  status: number;
  data: any;
}

export interface LLMProvider {
  proxyChatCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse>;
  proxyCompletions(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse>;
  proxyEmbeddings(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse>;
  proxyRerank(apiKey: string, body: any, apiBase?: string, env?: any): Promise<ProxyResponse>;
}