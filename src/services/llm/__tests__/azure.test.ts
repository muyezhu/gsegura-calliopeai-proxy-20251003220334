import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { AzureProvider } from '../azure';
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

describe('AzureProvider', () => {
  let provider: AzureProvider;
  let mock: MockAdapter;

  beforeEach(() => {
    provider = new AzureProvider();
    mock = new MockAdapter(axios);
  });

  afterEach(() => {
    mock.reset();
  });

  const apiKey = 'test-api-key';
  const env = { resourceName: 'my-azure-resource', deploymentId: 'my-deployment' };
  const requestBody:ProxyRequest = {
    model: 'gpt-4', // This is usually ignored by the deployment endpoint
    messages: [{ role: 'user', content: 'Hello' }],
  };
  const apiVersion = '2023-07-01-preview';
  const expectedUrl = `https://${env.resourceName}.openai.azure.com/openai/deployments/${env.deploymentId}/chat/completions?api-version=${apiVersion}`;

  it('should proxy chat completions successfully', async () => {
    mock.onPost(expectedUrl).reply(200, { id: 'chatcmpl-123', choices: [] });

    const response = await provider.proxyChatCompletions(apiKey, requestBody, undefined, env);

    expect(response.status).toBe(200);
    expect(response).toEqual(expect.objectContaining({ id: 'chatcmpl-123', choices: [] }));
    expect(mock.history.post[0].headers?.['api-key']).toBe(apiKey);
    expect(mock.history.post[0].data).toBe(JSON.stringify(requestBody));
  });

  it('should return an error if resourceName or deploymentId are missing', async () => {
    const response = await provider.proxyChatCompletions(apiKey, requestBody, undefined, {});
    expect(response.status).toBe(401);
    if (response.status !== 401) return; // type narrowing
    expect(response.error).toContain('Missing resourceName or deploymentId');
  });

  it('should proxy completions and embeddings successfully', async () => {
    const completionsUrl = `https://${env.resourceName}.openai.azure.com/openai/deployments/${env.deploymentId}/completions?api-version=${apiVersion}`;
    const embeddingsUrl = `https://${env.resourceName}.openai.azure.com/openai/deployments/${env.deploymentId}/embeddings?api-version=${apiVersion}`;
    
    mock.onPost(completionsUrl).reply(200, { id: 'cmpl-123' });
    mock.onPost(embeddingsUrl).reply(200, { object: 'list' });

    const completionsResponse = await provider.proxyCompletions(apiKey, {} as unknown as CompletionsProxyRequest, undefined, env);
    const embeddingsResponse = await provider.proxyEmbeddings(apiKey, {} as unknown as EmbeddingsProxyRequest, undefined, env);

    expect(completionsResponse.status).toBe(200);
    expect(embeddingsResponse.status).toBe(200);
  });

  it('should return 500 for rerank', async () => {
    const response = await provider.proxyRerank(apiKey, {} as unknown as RerankProxyRequest, undefined, env);
    expect(response.status).toBe(500);
  });
});
