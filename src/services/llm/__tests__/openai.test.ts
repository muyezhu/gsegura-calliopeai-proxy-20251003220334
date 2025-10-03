import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { OpenAIProvider } from '../openai';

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
  const requestBody = {
    model: 'gpt-4',
    messages: [{ role: 'user', content: 'Hello' }],
  };

  it('should proxy chat completions successfully', async () => {
    mock.onPost(`${apiBase}/chat/completions`).reply(200, { id: 'chatcmpl-123', choices: [] });

    const response = await provider.proxyChatCompletions(apiKey, requestBody, apiBase);

    expect(response.status).toBe(200);
    expect(response.data).toEqual({ id: 'chatcmpl-123', choices: [] });
    expect(mock.history.post[0].headers?.Authorization).toBe(`Bearer ${apiKey}`);
    expect(mock.history.post[0].data).toBe(JSON.stringify(requestBody));
  });

  it('should proxy completions successfully', async () => {
    mock.onPost(`${apiBase}/completions`).reply(200, { id: 'cmpl-123', choices: [] });

    const response = await provider.proxyCompletions(apiKey, requestBody, apiBase);

    expect(response.status).toBe(200);
    expect(response.data).toEqual({ id: 'cmpl-123', choices: [] });
    expect(mock.history.post[0].headers?.Authorization).toBe(`Bearer ${apiKey}`);
    expect(mock.history.post[0].data).toBe(JSON.stringify(requestBody));
  });

  it('should proxy embeddings successfully', async () => {
    mock.onPost(`${apiBase}/embeddings`).reply(200, { object: 'list', data: [] });

    const response = await provider.proxyEmbeddings(apiKey, { model: 'text-embedding-ada-002', input: 'test' }, apiBase);

    expect(response.status).toBe(200);
    expect(response.data).toEqual({ object: 'list', data: [] });
    expect(mock.history.post[0].headers?.Authorization).toBe(`Bearer ${apiKey}`);
  });

  it('should handle API errors gracefully', async () => {
    mock.onPost(`${apiBase}/chat/completions`).reply(401, { error: { message: 'Unauthorized' } });

    const response = await provider.proxyChatCompletions(apiKey, requestBody, apiBase);

    expect(response.status).toBe(401);
    expect(response.data).toEqual({ error: { message: 'Unauthorized' } });
  });

  it('should return 501 for rerank', async () => {
    const response = await provider.proxyRerank(apiKey, {});
    expect(response.status).toBe(501);
    expect(response.data.message).toContain('not implemented');
  });
});