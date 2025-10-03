import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { GoogleProvider } from '../google';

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
  const openAIRequestBody = {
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
    expect(response.data.choices[0].message.content).toBe('This is a test response.');
    expect(response.data.usage.total_tokens).toBe(15);
    expect(mock.history.post[0].headers?.Authorization).toBe(`Bearer ${apiKey}`);
    
    const requestData = JSON.parse(mock.history.post[0].data);
    expect(requestData.contents[0].role).toBe('user');
    expect(requestData.contents[1].role).toBe('model');
  });

  it('should return an error if projectId or region are missing', async () => {
    const response = await provider.proxyChatCompletions(apiKey, openAIRequestBody, undefined, {});
    expect(response.status).toBe(400);
    expect(response.data.error).toContain('Missing projectId or region');
  });

  it('should return 501 for other methods', async () => {
    const completionsResponse = await provider.proxyCompletions(apiKey, {}, undefined, env);
    const embeddingsResponse = await provider.proxyEmbeddings(apiKey, {}, undefined, env);
    const rerankResponse = await provider.proxyRerank(apiKey, {}, undefined, env);

    expect(completionsResponse.status).toBe(501);
    expect(embeddingsResponse.status).toBe(501);
    expect(rerankResponse.status).toBe(501);
  });
});