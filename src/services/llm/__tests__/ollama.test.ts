import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { OllamaProvider } from '../ollama';

describe('OllamaProvider', () => {
  let provider: OllamaProvider;
  let mock: MockAdapter;

  beforeEach(() => {
    provider = new OllamaProvider();
    mock = new MockAdapter(axios);
  });

  afterEach(() => {
    mock.reset();
  });

  const apiKey = ''; // Ollama doesn't use an API key
  const apiBase = 'http://localhost:11434';

  it('should proxy chat completions successfully', async () => {
    const requestBody = { model: 'llama3', messages: [] };
    mock.onPost(`${apiBase}/api/chat`).reply(200, { response: 'hello' });

    const response = await provider.proxyChatCompletions(apiKey, requestBody, apiBase);

    expect(response.status).toBe(200);
    expect(response.data).toEqual({ response: 'hello' });
    expect(mock.history.post[0].data).toBe(JSON.stringify(requestBody));
  });

  it('should proxy completions successfully', async () => {
    const requestBody = { model: 'llama3', prompt: 'why is the sky blue?' };
    mock.onPost(`${apiBase}/api/generate`).reply(200, { response: 'because of science' });

    const response = await provider.proxyCompletions(apiKey, requestBody, apiBase);

    expect(response.status).toBe(200);
    expect(response.data).toEqual({ response: 'because of science' });
    expect(mock.history.post[0].data).toBe(JSON.stringify(requestBody));
  });

  it('should proxy embeddings successfully', async () => {
    const requestBody = { model: 'llama3', prompt: 'embedding this' };
    mock.onPost(`${apiBase}/api/embeddings`).reply(200, { embedding: [0.1, 0.2] });

    const response = await provider.proxyEmbeddings(apiKey, requestBody, apiBase);

    expect(response.status).toBe(200);
    expect(response.data).toEqual({ embedding: [0.1, 0.2] });
    expect(mock.history.post[0].data).toBe(JSON.stringify(requestBody));
  });

  it('should return 501 for rerank', async () => {
    const response = await provider.proxyRerank(apiKey, {}, apiBase);
    expect(response.status).toBe(501);
  });
});