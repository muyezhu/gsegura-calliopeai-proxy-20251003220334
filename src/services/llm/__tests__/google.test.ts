import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { GoogleProvider } from '../google';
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

describe('GoogleProvider', () => {
  let provider: GoogleProvider;
  let mock: MockAdapter;

  beforeEach(() => {
    provider = new GoogleProvider();
    mock = new MockAdapter(axios);
  });

  afterEach(() => {
    mock.reset();
  });

  const apiKey = 'test-api-key';
  const env = { projectId: 'test-project', region: 'us-central1' };
  const openAIRequestBody:ProxyRequest = {
    model: 'gemini-1.5-flash',
    messages: [
      { role: 'user', content: 'Hello' },
      { role: 'assistant', content: 'Hi there!' },
    ],
  };

  const googleResponse = {
    candidates: [
      {
        content: {
          parts: [{ text: 'This is a test response.' }],
          role: 'model',
        },
        finishReason: 'STOP',
      },
    ],
    usageMetadata: {
      promptTokenCount: 10,
      candidatesTokenCount: 5,
      totalTokenCount: 15,
    },
  };

  const expectedUrl = `https://${env.region}-aiplatform.googleapis.com/v1/projects/${env.projectId}/locations/${env.region}/publishers/google/models/${openAIRequestBody.model}:generateContent`;

  it('should proxy chat completions successfully with data transformation', async () => {
    mock.onPost(expectedUrl).reply(200, googleResponse);

    const response = await provider.proxyChatCompletions(apiKey, openAIRequestBody, undefined, env);

    expect(response.status).toBe(200);
    if (response.status !== 200) return; // type narrowing
    expect(response.choices[0].message.content).toBe('This is a test response.');
    expect(response.usage.total_tokens).toBe(15);
    expect(mock.history.post[0].headers?.Authorization).toBe(`Bearer ${apiKey}`);
    
    const requestData = JSON.parse(mock.history.post[0].data);
    expect(requestData.contents[0].role).toBe('user');
    expect(requestData.contents[1].role).toBe('model');
  });

  it('should return an error if projectId or region are missing', async () => {
    const response = await provider.proxyChatCompletions(apiKey, openAIRequestBody, undefined, {});
    expect(response.status).toBe(401);
    if (response.status !== 401) return; // type narrowing
    expect(response.error).toContain('Missing projectId or region');
  });

  it('should return 500 for other methods', async () => {
    const completionsResponse = await provider.proxyCompletions(apiKey, {} as unknown as CompletionsProxyRequest, undefined, env);
    const embeddingsResponse = await provider.proxyEmbeddings(apiKey, {} as unknown as EmbeddingsProxyRequest, undefined, env);
    const rerankResponse = await provider.proxyRerank(apiKey, {} as unknown as RerankProxyRequest, undefined, env);

    expect(completionsResponse.status).toBe(500);
    expect(embeddingsResponse.status).toBe(500);
    expect(rerankResponse.status).toBe(500);
  });
});
