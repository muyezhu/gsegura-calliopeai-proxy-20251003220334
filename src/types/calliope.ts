export interface CalliopeProperties {
  apiKeyLocation?: string;
  apiKey?: string;
  apiBase?: string;
  orgScopeId?: string | null;
  env?: Record<string, unknown> & {
    headers?: Record<string, string>;
    additionalHeaders?: Record<string, string>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface ProviderRequestContext {
  endpoint: 'chatCompletions' | 'completions' | 'embeddings' | 'rerank';
  modelRequestBody: Record<string, unknown>;
}
