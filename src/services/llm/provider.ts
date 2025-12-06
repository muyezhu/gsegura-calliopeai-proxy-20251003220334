import type {
  ChatCompletionsProxyRequest,
  ChatCompletionsProxyResponse,
  CompletionsProxyRequest,
  CompletionsProxyResponse,
  EmbeddingsProxyRequest,
  EmbeddingsProxyResponse,
  RerankProxyRequest,
  RerankProxyResponse
} from './proxy-types.ts'

export interface LLMProvider {
  proxyChatCompletions(apiKey: string, body: ChatCompletionsProxyRequest, apiBase?: string, env?: any): Promise<ChatCompletionsProxyResponse>;
  proxyCompletions(apiKey: string, body: CompletionsProxyRequest, apiBase?: string, env?: any): Promise<CompletionsProxyResponse>;
  proxyEmbeddings(apiKey: string, body: EmbeddingsProxyRequest, apiBase?: string, env?: any): Promise<EmbeddingsProxyResponse>;
  proxyRerank(apiKey: string, body: RerankProxyRequest, apiBase?: string, env?: any): Promise<RerankProxyResponse>;
}
