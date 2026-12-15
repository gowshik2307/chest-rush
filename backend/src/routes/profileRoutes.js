import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  getMyProfile,
  saveOfflineMatch,
  updateMyProfile,
} from '../controllers/profileController.js';

const router = Router();

router.get('/me', requireAuth, getMyProfile);
router.put('/me', requireAuth, updateMyProfile);
router.post('/matches', requireAuth, saveOfflineMatch);

export default router;
