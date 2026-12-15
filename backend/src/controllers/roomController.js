import { getRoomSummary } from '../game-engine/roomManager.js';

export function checkRoomCode(req, res) {
  const code = String(req.params.roomCode || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{6,8}$/.test(code)) {
    return res.status(400).json({ error: 'Invalid room code format.' });
  }

  const summary = getRoomSummary(code);
  if (!summary) {
    return res.status(404).json({ error: `Room ${code} was not found.` });
  }

  res.json({ room: summary });
}
