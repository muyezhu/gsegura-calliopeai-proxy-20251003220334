import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { AnthropicProvider } from '../anthropic';
import type {
  ChatCompletionsProxyRequest,
  ChatCompletionsProxyResponse,
  CompletionsProxyRequest,
  CompletionsProxyResponse,
  EmbeddingsProxyRequest,
  EmbeddingsProxyResponse,
  RerankProxyRequest,
  RerankProxyResponse,
  ProxyRequest,
  ProxyResponse
} from '../proxy-types'

describe('AnthropicProvider', () => {
  let provider: AnthropicProvider;
  let mock: MockAdapter;

  beforeEach(() => {
    provider = new AnthropicProvider();
    mock = new MockAdapter(axios);
  });

  afterEach(() => {
    mock.reset();
  });

  const apiKey = 'test-api-key';
  const apiBase = 'https://api.anthropic.test.com/v1';
  const requestBody:ProxyRequest = {
    model: 'claude-3-opus-20240229',
    messages: [{ role: 'user', content: 'Hello' }],
    max_tokens: 1024,
  };

  it('should proxy chat completions successfully', async () => {
    mock.onPost(`${apiBase}/messages`).reply(200, { id: 'msg_123', content: [] });

    const response = await provider.proxyChatCompletions(apiKey, requestBody, apiBase) as ChatCompletionsProxyResponse;

    expect(response.status).toBe(200);
    if (response.status !== 200) return; // type narrowing

    expect(response).toEqual(expect.objectContaining({ id: 'msg_123', content: [] }));
    expect(mock.history.post[0].headers?.['x-api-key']).toBe(apiKey);
    expect(mock.history.post[0].headers?.['anthropic-version']).toBe('2023-06-01');
    expect(mock.history.post[0].data).toBe(JSON.stringify(requestBody));
  });

  it('should return 500 for completions, embeddings, and rerank', async () => {
    const completionsResponse = await provider.proxyCompletions(apiKey, requestBody as unknown as CompletionsProxyRequest, apiBase);
    const embeddingsResponse = await provider.proxyEmbeddings(apiKey, {} as unknown as EmbeddingsProxyRequest, apiBase);
    const rerankResponse = await provider.proxyRerank(apiKey, {} as unknown as RerankProxyRequest, apiBase);

    expect(completionsResponse.status).toBe(500);
    expect(embeddingsResponse.status).toBe(500);
    expect(rerankResponse.status).toBe(500);
  });
});
