import { Router } from 'express';
import {
  getAuthConfig,
  googleAuthCallback,
  googleAuthRedirect,
  guestLogin,
  verifyGoogleIdToken,
} from '../controllers/authController.js';

const router = Router();

router.get('/config', getAuthConfig);
router.post('/guest', guestLogin);
router.get('/google', googleAuthRedirect);
router.get('/google/callback', googleAuthCallback);
router.post('/google/token', verifyGoogleIdToken);

export default router;
