import { Request, Response } from 'express';
import { proxyModelRequest, ProviderProxyError, ProxyEndpoint } from '../services/modelProxyService';
import { parseModelString } from '../utils/proxyUtils';

const handleProxyRequest = async (
  req: Request,
  res: Response,
  endpoint: ProxyEndpoint,
  errorContext: string
): Promise<void> => {
  const { model } = req.body;

  if (!model) {
    res.status(400).json({ error: 'Missing required parameter: model' });
    return;
  }

  const parsedModel = parseModelString(model as string);

  if (!parsedModel.isValid) {
    res.status(400).json({
      error: 'Invalid model string format.',
      details: parsedModel.error,
      receivedModelString: model,
    });
    return;
  }

  try {
    const result = await proxyModelRequest(endpoint, req.body, parsedModel);
    res.status(result.status).json(result.data);
  } catch (error) {
    if (error instanceof ProviderProxyError) {
      res.status(error.status).json({
        error: error.message,
        details: error.details,
        provider: parsedModel.provider,
        model: parsedModel.modelName,
      });
      return;
    }

    console.error(`${errorContext} proxy error`, error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      error: `${errorContext} proxy failed.`,
      details: message,
      provider: parsedModel.provider,
      model: parsedModel.modelName,
    });
  }
};

export const proxyChatCompletions = async (req: Request, res: Response): Promise<void> => {
  await handleProxyRequest(req, res, 'chatCompletions', 'Chat completions');
};

export const proxyCompletions = async (req: Request, res: Response): Promise<void> => {
  await handleProxyRequest(req, res, 'completions', 'Completions');
};

export const proxyEmbeddings = async (req: Request, res: Response): Promise<void> => {
  await handleProxyRequest(req, res, 'embeddings', 'Embeddings');
};

export const proxyRerank = async (req: Request, res: Response): Promise<void> => {
  await handleProxyRequest(req, res, 'rerank', 'Rerank');
};
