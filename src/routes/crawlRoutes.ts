import { Router } from 'express';
import { crawlWebsite } from '../controllers/crawlController';
import { authenticateToken } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.post('/crawl', authenticateToken, asyncHandler(crawlWebsite));

export default router;
