import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { OpenAIProvider } from '../openai';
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

describe('OpenAIProvider', () => {
  let provider: OpenAIProvider;
  let mock: MockAdapter;

  beforeEach(() => {
    provider = new OpenAIProvider();
    mock = new MockAdapter(axios);
  });

  afterEach(() => {
    mock.reset();
  });

  const apiKey = 'test-api-key';
  const apiBase = 'https://api.test.com/v1';
  const requestBody: ProxyRequest = {
    model: 'gpt-4',
    messages: [{ role: 'user', content: 'Hello' }],
  };

  it('should proxy chat completions successfully', async () => {
    mock.onPost(`${apiBase}/chat/completions`).reply(200, { id: 'chatcmpl-123', choices: [] });

    const response = await provider.proxyChatCompletions(apiKey, requestBody, apiBase);

    expect(response.status).toBe(200);
    expect(response).toEqual(expect.objectContaining({ id: 'chatcmpl-123', choices: [] }));
    expect(mock.history.post[0].headers?.Authorization).toBe(`Bearer ${apiKey}`);
    expect(mock.history.post[0].data).toBe(JSON.stringify(requestBody));
  });

  it('should proxy completions successfully', async () => {
    mock.onPost(`${apiBase}/completions`).reply(200, { id: 'cmpl-123', choices: [] });

    const response = await provider.proxyCompletions(apiKey, requestBody as unknown as CompletionsProxyRequest, apiBase);

    expect(response.status).toBe(200);
    expect(response).toEqual(expect.objectContaining({ id: 'cmpl-123', choices: [] }));
    expect(mock.history.post[0].headers?.Authorization).toBe(`Bearer ${apiKey}`);
    expect(mock.history.post[0].data).toBe(JSON.stringify(requestBody));
  });

  it('should proxy embeddings successfully', async () => {
    mock.onPost(`${apiBase}/embeddings`).reply(200, { object: 'list', data: [] });

    const response = await provider.proxyEmbeddings(apiKey, { model: 'text-embedding-ada-002', input: 'test' }, apiBase);

    expect(response.status).toBe(200);
    expect(response).toEqual(expect.objectContaining({ object: 'list', data: [] }));
    expect(mock.history.post[0].headers?.Authorization).toBe(`Bearer ${apiKey}`);
  });

  it('should return 501 for rerank', async () => {
    const response = await provider.proxyRerank(apiKey, {} as unknown as RerankProxyRequest);
    expect(response.status).toBe(500);
    if (response.status !== 500) return; // type narrowing
    expect(response.error).toContain('not implemented');
  });
});
