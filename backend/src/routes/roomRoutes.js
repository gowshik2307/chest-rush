import { Router } from 'express';
import { checkRoomCode } from '../controllers/roomController.js';

const router = Router();

router.get('/:roomCode', checkRoomCode);

export default router;
