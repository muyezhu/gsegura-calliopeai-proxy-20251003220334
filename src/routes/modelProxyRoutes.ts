import { Router } from 'express';
import {
  proxyChatCompletions,
  proxyCompletions,
  proxyEmbeddings,
  proxyRerank,
} from '../controllers/modelProxyController';
import { authenticateBearerToken } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

// All routes under /model-proxy/v1 will use Bearer token authentication
router.use(authenticateBearerToken);

router.post('/chat/completions', asyncHandler(proxyChatCompletions));
router.post('/completions', asyncHandler(proxyCompletions));
router.post('/embeddings', asyncHandler(proxyEmbeddings));
router.post('/rerank', asyncHandler(proxyRerank));

export default router;
