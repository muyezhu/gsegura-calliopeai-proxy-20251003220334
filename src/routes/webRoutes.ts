import { Router } from 'express';
import { searchWeb } from '../controllers/webController';
import { authenticateToken } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.post('/web', authenticateToken, asyncHandler(searchWeb));

export default router;
