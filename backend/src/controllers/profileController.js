import { signAuthToken } from '../middleware/auth.js';
import {
  getUserById,
  getUserMatches,
  recordMatchResult,
  updateUserProfile,
} from '../services/userStore.js';

export async function getMyProfile(req, res, next) {
  try {
    const user = await getUserById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'Player profile not found.' });
    }
    const matches = await getUserMatches(user.userId, 20);
    res.json({ user, matches });
  } catch (err) {
    next(err);
  }
}

export async function updateMyProfile(req, res, next) {
  try {
    const { username, avatar, preferences } = req.body || {};
    const updated = await updateUserProfile(req.user.userId, { username, avatar, preferences });
    if (!updated) {
      return res.status(404).json({ error: 'Player profile not found.' });
    }

    const token = signAuthToken({
      userId: updated.userId,
      username: updated.username,
      avatar: updated.avatar,
      isGuest: Boolean(updated.isGuest),
    });

    res.json({ user: updated, token });
  } catch (err) {
    next(err);
  }
}

export async function saveOfflineMatch(req, res, next) {
  try {
    const { players, winner, duration, gameMode } = req.body || {};
    if (!Array.isArray(players) || players.length < 2) {
      return res.status(400).json({ error: 'Valid players array is required.' });
    }
    const record = await recordMatchResult({
      players,
      winner,
      duration: Number(duration) || 0,
      gameMode: gameMode || 'bots',
    });
    const updatedUser = await getUserById(req.user.userId);
    res.status(201).json({ match: record, user: updatedUser });
  } catch (err) {
    next(err);
  }
}
