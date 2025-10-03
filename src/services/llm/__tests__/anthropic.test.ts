import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { AnthropicProvider } from '../anthropic';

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
  const requestBody = {
    model: 'claude-3-opus-20240229',
    messages: [{ role: 'user', content: 'Hello' }],
    max_tokens: 1024,
  };

  it('should proxy chat completions successfully', async () => {
    mock.onPost(`${apiBase}/messages`).reply(200, { id: 'msg_123', content: [] });

    const response = await provider.proxyChatCompletions(apiKey, requestBody, apiBase);

    expect(response.status).toBe(200);
    expect(response.data).toEqual({ id: 'msg_123', content: [] });
    expect(mock.history.post[0].headers?.['x-api-key']).toBe(apiKey);
    expect(mock.history.post[0].headers?.['anthropic-version']).toBe('2023-06-01');
    expect(mock.history.post[0].data).toBe(JSON.stringify(requestBody));
  });

  it('should return 501 for completions, embeddings, and rerank', async () => {
    const completionsResponse = await provider.proxyCompletions(apiKey, requestBody, apiBase);
    const embeddingsResponse = await provider.proxyEmbeddings(apiKey, {}, apiBase);
    const rerankResponse = await provider.proxyRerank(apiKey, {}, apiBase);

    expect(completionsResponse.status).toBe(501);
    expect(embeddingsResponse.status).toBe(501);
    expect(rerankResponse.status).toBe(501);
  });
});