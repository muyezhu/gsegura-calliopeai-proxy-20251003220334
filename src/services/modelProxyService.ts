import { ParsedModel } from '../utils/proxyUtils';
import { CalliopeProperties } from '../types/calliope';

export type ProxyEndpoint = 'chatCompletions' | 'completions' | 'embeddings' | 'rerank';

interface ProxyResult {
  status: number;
  data: unknown;
}

class ProviderProxyError extends Error {
  public status: number;
  public details?: unknown;

  constructor(message: string, status = 500, details?: unknown) {
    super(message);
    this.name = 'ProviderProxyError';
    this.status = status;
    this.details = details;
  }
}

const defaultProviderBases: Record<string, string> = {
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1',
  ollama: 'http://localhost:11434',
};

const providerEnvKeys: Record<string, string[]> = {
  openai: ['OPENAI_API_KEY'],
  anthropic: ['ANTHROPIC_API_KEY'],
  'google-vertex': ['GOOGLE_API_KEY', 'VERTEX_API_KEY'],
  google: ['GOOGLE_API_KEY', 'VERTEX_API_KEY'],
  ollama: ['OLLAMA_API_KEY'],
  azure: ['AZURE_OPENAI_API_KEY'],
  'azure-openai': ['AZURE_OPENAI_API_KEY'],
};

const getAdditionalHeaders = (properties?: CalliopeProperties) => {
  const envHeaders = properties?.env?.headers as Record<string, string> | undefined;
  const additionalHeaders = properties?.env?.additionalHeaders as Record<string, string> | undefined;
  return {
    ...(envHeaders || {}),
    ...(additionalHeaders || {}),
  };
};

const resolveEnvValue = (key?: string): string | undefined => {
  if (!key) {
    return undefined;
  }

  if (key.startsWith('env:')) {
    const envKey = key.substring(4).trim();
    return process.env[envKey];
  }

  return process.env[key];
};

const resolveApiKey = (provider: string, properties?: CalliopeProperties): string | undefined => {
  if (properties?.apiKey && typeof properties.apiKey === 'string') {
    return properties.apiKey;
  }

  const envApiKey = properties?.env?.apiKey;
  if (typeof envApiKey === 'string' && envApiKey.length > 0) {
    return envApiKey;
  }

  const locationKey = properties?.apiKeyLocation;
  const locatedKey = resolveEnvValue(typeof locationKey === 'string' ? locationKey : undefined);
  if (locatedKey) {
    return locatedKey;
  }

  const fallbackKeys = providerEnvKeys[provider] || [];
  for (const fallbackKey of fallbackKeys) {
    const value = process.env[fallbackKey];
    if (value) {
      return value;
    }
  }

  return undefined;
};

const cloneAndSanitizeBody = (
  body: Record<string, unknown>,
  parsedModel: ParsedModel
): Record<string, unknown> => {
  const cloned = JSON.parse(JSON.stringify(body ?? {}));
  delete cloned.calliopeProperties;

  if (parsedModel.modelName) {
    cloned.model = parsedModel.modelName;
  }

  return cloned;
};

const parseProviderFromModel = (parsedModel: ParsedModel): string => {
  return parsedModel.provider.toLowerCase();
};

const sendJsonRequest = async (url: string, init: RequestInit): Promise<ProxyResult> => {
  const response = await fetch(url, init);
  const text = await response.text();

  let data: unknown;
  try {
    data = text ? JSON.parse(text) : {};
  } catch (error) {
    data = text;
  }

  if (!response.ok) {
    throw new ProviderProxyError(
      `Provider request failed with status ${response.status}`,
      response.status,
      data
    );
  }

  return {
    status: response.status,
    data,
  };
};

const proxyOpenAI = async (
  endpoint: ProxyEndpoint,
  body: Record<string, unknown>,
  parsedModel: ParsedModel,
  properties?: CalliopeProperties
): Promise<ProxyResult> => {
  const apiKey = resolveApiKey('openai', properties);
  if (!apiKey) {
    throw new ProviderProxyError('Missing OpenAI API key for request.', 400);
  }

  const baseUrl = (properties?.apiBase || defaultProviderBases.openai).replace(/\/$/, '');

  const pathMap: Record<ProxyEndpoint, string | null> = {
    chatCompletions: '/chat/completions',
    completions: '/completions',
    embeddings: '/embeddings',
    rerank: null,
  };

  const path = pathMap[endpoint];
  if (!path) {
    throw new ProviderProxyError('OpenAI provider does not support rerank via this endpoint.', 400);
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
    ...getAdditionalHeaders(properties),
  };

  if (properties?.orgScopeId) {
    headers['OpenAI-Organization'] = properties.orgScopeId;
  }

  const sanitizedBody = cloneAndSanitizeBody(body, parsedModel);

  return sendJsonRequest(`${baseUrl}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(sanitizedBody),
  });
};

const extractSystemPrompt = (messages: any[]): string | undefined => {
  const systemPrompts = messages
    .filter((message) => message?.role === 'system')
    .map((message) => {
      const content = message?.content;
      if (Array.isArray(content)) {
        return content
          .map((part) => (typeof part?.text === 'string' ? part.text : ''))
          .filter(Boolean)
          .join('\n');
      }

      if (typeof content === 'string') {
        return content;
      }

      return '';
    })
    .filter(Boolean);

  if (systemPrompts.length === 0) {
    return undefined;
  }

  return systemPrompts.join('\n');
};

const sanitizeAnthropicMessages = (body: Record<string, unknown>) => {
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const nonSystemMessages = messages.filter((message) => message?.role !== 'system');

  return {
    messages: nonSystemMessages,
    system: extractSystemPrompt(messages),
  };
};

const proxyAnthropic = async (
  endpoint: ProxyEndpoint,
  body: Record<string, unknown>,
  parsedModel: ParsedModel,
  properties?: CalliopeProperties
): Promise<ProxyResult> => {
  const apiKey = resolveApiKey('anthropic', properties);
  if (!apiKey) {
    throw new ProviderProxyError('Missing Anthropic API key for request.', 400);
  }

  const baseUrl = (properties?.apiBase || defaultProviderBases.anthropic).replace(/\/$/, '');
  const version = (properties?.env?.anthropicVersion as string) || '2023-06-01';

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': version,
    ...getAdditionalHeaders(properties),
  };

  if (properties?.env?.anthropicBeta) {
    headers['anthropic-beta'] = String(properties.env.anthropicBeta);
  }

  const sanitizedBody = cloneAndSanitizeBody(body, parsedModel);

  if (endpoint === 'chatCompletions') {
    const { messages, system } = sanitizeAnthropicMessages(sanitizedBody);
    sanitizedBody.messages = messages;
    if (system) {
      sanitizedBody.system = system;
    }
    if (!sanitizedBody.max_tokens && sanitizedBody.max_tokens === undefined) {
      sanitizedBody.max_tokens = 1024;
    }

    return sendJsonRequest(`${baseUrl}/messages`, {
      method: 'POST',
      headers,
      body: JSON.stringify(sanitizedBody),
    });
  }

  if (endpoint === 'completions') {
    if (!sanitizedBody.max_tokens && sanitizedBody.max_tokens === undefined) {
      sanitizedBody.max_tokens = 1024;
    }
    return sendJsonRequest(`${baseUrl}/complete`, {
      method: 'POST',
      headers,
      body: JSON.stringify(sanitizedBody),
    });
  }

  throw new ProviderProxyError('Anthropic provider does not support this endpoint.', 400);
};

const mapMessageToVertexContent = (message: any) => {
  const role = message?.role === 'assistant' ? 'model' : 'user';
  const content = message?.content;

  if (Array.isArray(content)) {
    const parts = content.map((part) => {
      if (part?.type === 'text' && typeof part?.text === 'string') {
        return { text: part.text };
      }
      if (part?.type === 'image_url') {
        return { fileData: { mimeType: 'image/*', fileUri: part?.image_url?.url || part?.image_url } };
      }
      if (typeof part === 'string') {
        return { text: part };
      }
      if (typeof part?.text === 'string') {
        return { text: part.text };
      }
      return { text: '' };
    });
    return {
      role,
      parts,
    };
  }

  if (typeof content === 'string') {
    return {
      role,
      parts: [{ text: content }],
    };
  }

  return {
    role,
    parts: [{ text: '' }],
  };
};

const buildVertexChatBody = (body: Record<string, unknown>) => {
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const contents = messages.map(mapMessageToVertexContent);

  const systemPrompt = extractSystemPrompt(messages);

  const generationConfig: Record<string, unknown> = {};
  if (typeof body.max_tokens === 'number') {
    generationConfig.maxOutputTokens = body.max_tokens;
  }
  if (typeof body.temperature === 'number') {
    generationConfig.temperature = body.temperature;
  }
  if (typeof body.top_p === 'number') {
    generationConfig.topP = body.top_p;
  }
  if (typeof body.top_k === 'number') {
    generationConfig.topK = body.top_k;
  }

  const request: Record<string, unknown> = {
    contents,
  };

  if (systemPrompt) {
    request.systemInstruction = {
      role: 'system',
      parts: [{ text: systemPrompt }],
    };
  }

  if (Object.keys(generationConfig).length > 0) {
    request.generationConfig = generationConfig;
  }

  if (Array.isArray(body.safetySettings)) {
    request.safetySettings = body.safetySettings;
  }

  if (Array.isArray(body.tools)) {
    request.tools = body.tools;
  }

  if (body.toolConfig) {
    request.toolConfig = body.toolConfig;
  }

  return request;
};

const buildVertexEmbeddingBody = (body: Record<string, unknown>) => {
  const input = body.input;

  if (Array.isArray(input)) {
    return {
      requests: input.map((entry) => ({
        content: {
          parts: [{ text: typeof entry === 'string' ? entry : JSON.stringify(entry) }],
        },
      })),
    };
  }

  return {
    content: {
      parts: [{ text: typeof input === 'string' ? input : JSON.stringify(input) }],
    },
  };
};

const proxyGoogleVertex = async (
  endpoint: ProxyEndpoint,
  body: Record<string, unknown>,
  parsedModel: ParsedModel,
  properties?: CalliopeProperties
): Promise<ProxyResult> => {
  const apiKey = resolveApiKey('google-vertex', properties);
  if (!apiKey) {
    throw new ProviderProxyError('Missing Google Vertex AI API key or access token.', 400);
  }

  const env = properties?.env || {};
  const projectId = (env.projectId as string) || (env.project_id as string) || (env.PROJECT_ID as string);
  const location = (env.location as string) || (env.region as string) || 'us-central1';
  const publisher = (env.publisher as string) || 'google';
  const modelId = (env.modelId as string) || parsedModel.modelName;

  if (!projectId) {
    throw new ProviderProxyError('Google Vertex AI requests require projectId in calliopeProperties.env.projectId.', 400);
  }

  const baseUrl = (properties?.apiBase as string) || `https://${location}-aiplatform.googleapis.com/v1`;
  const normalizedBase = baseUrl.replace(/\/$/, '');
  const modelPath = `${normalizedBase}/projects/${projectId}/locations/${location}/publishers/${publisher}/models/${modelId}`;

  let url = modelPath;
  let payload: Record<string, unknown>;

  if (endpoint === 'chatCompletions' || endpoint === 'completions') {
    url = `${modelPath}:generateContent`;
    payload = buildVertexChatBody(body);
  } else if (endpoint === 'embeddings') {
    url = `${modelPath}:embedContent`;
    payload = buildVertexEmbeddingBody(body);
  } else {
    throw new ProviderProxyError('Google Vertex AI provider does not support rerank endpoint.', 400);
  }

  const useApiKeyQuery = Boolean(env.useApiKeyQueryParameter || env.useApiKeyQuery);
  if (useApiKeyQuery) {
    const separator = url.includes('?') ? '&' : '?';
    url = `${url}${separator}key=${encodeURIComponent(apiKey)}`;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...getAdditionalHeaders(properties),
  };

  if (!useApiKeyQuery) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  return sendJsonRequest(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
};

const proxyOllama = async (
  endpoint: ProxyEndpoint,
  body: Record<string, unknown>,
  parsedModel: ParsedModel,
  properties?: CalliopeProperties
): Promise<ProxyResult> => {
  const baseUrl = (properties?.apiBase || defaultProviderBases.ollama).replace(/\/$/, '');
  const model = parsedModel.modelName;

  let url: string;
  let payload: Record<string, unknown>;

  if (endpoint === 'chatCompletions') {
    url = `${baseUrl}/api/chat`;
    const messages = Array.isArray(body.messages) ? body.messages : [];
    payload = {
      model,
      messages,
      stream: body.stream ?? false,
      options: body.options ?? undefined,
    };
  } else if (endpoint === 'completions') {
    url = `${baseUrl}/api/generate`;
    payload = {
      model,
      prompt: body.prompt,
      stream: body.stream ?? false,
      options: body.options ?? undefined,
    };
  } else if (endpoint === 'embeddings') {
    url = `${baseUrl}/api/embeddings`;
    payload = {
      model,
      input: body.input,
    };
  } else {
    throw new ProviderProxyError('Ollama provider does not support rerank endpoint.', 400);
  }

  return sendJsonRequest(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAdditionalHeaders(properties),
    },
    body: JSON.stringify(payload),
  });
};

const proxyAzureOpenAI = async (
  endpoint: ProxyEndpoint,
  body: Record<string, unknown>,
  parsedModel: ParsedModel,
  properties?: CalliopeProperties
): Promise<ProxyResult> => {
  const providerKey = parseProviderFromModel(parsedModel);
  const apiKey = resolveApiKey(providerKey, properties);
  if (!apiKey) {
    throw new ProviderProxyError('Missing Azure OpenAI API key for request.', 400);
  }

  const base = (properties?.apiBase as string) || process.env.AZURE_OPENAI_API_BASE;
  if (!base) {
    throw new ProviderProxyError('Azure OpenAI requests require calliopeProperties.apiBase or AZURE_OPENAI_API_BASE.', 400);
  }

  const env = properties?.env || {};
  const deployment = (env.deploymentId as string) || (env.deployment as string) || parsedModel.modelName;
  const apiVersion = (env.apiVersion as string) || process.env.AZURE_OPENAI_API_VERSION || '2024-02-15-preview';

  const normalizedBase = base.replace(/\/$/, '');

  const pathMap: Record<ProxyEndpoint, string | null> = {
    chatCompletions: 'chat/completions',
    completions: 'completions',
    embeddings: 'embeddings',
    rerank: null,
  };

  const relativePath = pathMap[endpoint];
  if (!relativePath) {
    throw new ProviderProxyError('Azure OpenAI provider does not support rerank endpoint.', 400);
  }

  const url = `${normalizedBase}/openai/deployments/${deployment}/${relativePath}?api-version=${encodeURIComponent(apiVersion)}`;
  const sanitizedBody = cloneAndSanitizeBody(body, parsedModel);

  return sendJsonRequest(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': apiKey,
      ...getAdditionalHeaders(properties),
    },
    body: JSON.stringify(sanitizedBody),
  });
};

export const proxyModelRequest = async (
  endpoint: ProxyEndpoint,
  body: Record<string, unknown>,
  parsedModel: ParsedModel
): Promise<ProxyResult> => {
  const properties = body.calliopeProperties as CalliopeProperties | undefined;
  const provider = parseProviderFromModel(parsedModel);

  switch (provider) {
    case 'openai':
      return proxyOpenAI(endpoint, body, parsedModel, properties);
    case 'anthropic':
      return proxyAnthropic(endpoint, body, parsedModel, properties);
    case 'google-vertex':
    case 'vertex':
    case 'google':
      return proxyGoogleVertex(endpoint, body, parsedModel, properties);
    case 'ollama':
      return proxyOllama(endpoint, body, parsedModel, properties);
    case 'azure':
    case 'azure-openai':
      return proxyAzureOpenAI(endpoint, body, parsedModel, properties);
    default:
      throw new ProviderProxyError(`Unsupported provider: ${parsedModel.provider}`, 400);
  }
};

export { ProviderProxyError };
