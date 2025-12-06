import { Request, Response } from 'express';
import { getProvider } from '../services/llm/factory';
import { parseModelString } from '../utils/proxyUtils';
import { LLMProvider } from '../services/llm/provider';
import type { ProxyResponse } from '../services/llm/proxy-types'

type ProxyMethod = (
  provider: LLMProvider,
  apiKey: string,
  body: any,
  apiBase?: string,
  env?: any
) => Promise<ProxyResponse>;

const handleProxyRequest = async (req: Request, res: Response, method: ProxyMethod) => {
  const { model, calliopeProperties, ...rest } = req.body;
  const apiKey = req.headers.authorization?.split(' ')[1];

  if (!apiKey) {
    return res.status(401).json({ error: 'Missing Bearer token' });
  }

  if (!model) {
    return res.status(400).json({ error: 'Missing required parameter: model' });
  }

  const parsedModel = parseModelString(model as string);

  if (!parsedModel.isValid || !parsedModel.provider) {
    return res.status(400).json({
      error: 'Invalid model string format.',
      details: parsedModel.error,
      receivedModelString: model,
    });
  }

  const provider = getProvider(parsedModel.provider);

  if (!provider) {
    return res.status(400).json({ error: `Provider '${parsedModel.provider}' is not supported.` });
  }

  const body = { model: parsedModel.modelName, ...rest };
  const env = calliopeProperties?.env;
  const apiBase = calliopeProperties?.apiBase;

  const result = await method(provider, apiKey, body, apiBase, env);
  return res.status(result.status).json(result);
};

export const proxyChatCompletions = async (req: Request, res: Response) => {
  await handleProxyRequest(req, res, (provider, apiKey, body, apiBase, env) =>
    provider.proxyChatCompletions(apiKey, body, apiBase, env)
  );
};

export const proxyCompletions = async (req: Request, res: Response) => {
  await handleProxyRequest(req, res, (provider, apiKey, body, apiBase, env) =>
    provider.proxyCompletions(apiKey, body, apiBase, env)
  );
};

export const proxyEmbeddings = async (req: Request, res: Response) => {
  await handleProxyRequest(req, res, (provider, apiKey, body, apiBase, env) =>
    provider.proxyEmbeddings(apiKey, body, apiBase, env)
  );
};

export const proxyRerank = async (req: Request, res: Response) => {
    await handleProxyRequest(req, res, (provider, apiKey, body, apiBase, env) =>
        provider.proxyRerank(apiKey, body, apiBase, env)
    );
};
