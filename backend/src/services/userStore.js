import { isDbConnected } from '../config/db.js';
import { User } from '../models/User.js';
import { MatchHistory } from '../models/MatchHistory.js';
import { generateId } from '../utils/codeGenerator.js';

// Fallback in-memory stores when MongoDB is not configured locally
const memoryUsers = new Map();
const memoryMatches = [];

export async function findOrCreateGuestUser({ userId, username, avatar }) {
  const cleanName = (username || `Player_${Math.floor(1000 + Math.random() * 9000)}`).trim().slice(0, 20);
  const cleanAvatar = avatar || 'cyber-knight';

  if (isDbConnected()) {
    if (userId) {
      const existing = await User.findOne({ userId }).lean();
      if (existing) return existing;
    }
    const newId = userId || generateId('guest');
    const created = await User.create({
      userId: newId,
      isGuest: true,
      username: cleanName,
      avatar: cleanAvatar,
    });
    return created.toObject();
  }

  if (userId && memoryUsers.has(userId)) {
    return memoryUsers.get(userId);
  }

  const newUser = {
    userId: userId || generateId('guest'),
    isGuest: true,
    username: cleanName,
    avatar: cleanAvatar,
    totalGames: 0,
    totalWins: 0,
    preferences: {
      masterVolume: 0.8,
      musicVolume: 0.45,
      sfxVolume: 0.85,
      muted: false,
    },
    createdAt: new Date().toISOString(),
  };
  memoryUsers.set(newUser.userId, newUser);
  return newUser;
}

export async function upsertGoogleUser({ googleId, email, name, avatar }) {
  const defaultUsername = (name || 'ArcadeHero').replace(/[^a-zA-Z0-9_ -]/g, '').trim().slice(0, 20) || 'ArcadeHero';

  if (isDbConnected()) {
    let user = await User.findOne({ googleId });
    if (!user) {
      user = await User.create({
        userId: generateId('usr'),
        googleId,
        email,
        isGuest: false,
        username: defaultUsername,
        avatar: avatar || 'cyber-knight',
      });
    } else if (email && !user.email) {
      user.email = email;
      await user.save();
    }
    return user.toObject();
  }

  for (const user of memoryUsers.values()) {
    if (user.googleId === googleId) return user;
  }

  const newUser = {
    userId: generateId('usr'),
    googleId,
    email,
    isGuest: false,
    username: defaultUsername,
    avatar: avatar || 'cyber-knight',
    totalGames: 0,
    totalWins: 0,
    preferences: {
      masterVolume: 0.8,
      musicVolume: 0.45,
      sfxVolume: 0.85,
      muted: false,
    },
    createdAt: new Date().toISOString(),
  };
  memoryUsers.set(newUser.userId, newUser);
  return newUser;
}

export async function getUserById(userId) {
  if (isDbConnected()) {
    return User.findOne({ userId }).lean();
  }
  return memoryUsers.get(userId) || null;
}

export async function updateUserProfile(userId, updates) {
  const allowed = {};
  if (typeof updates.username === 'string') {
    const trimmed = updates.username.trim();
    if (trimmed.length < 2 || trimmed.length > 20) {
      const err = new Error('Username must be between 2 and 20 characters.');
      err.statusCode = 400;
      throw err;
    }
    allowed.username = trimmed;
  }
  if (typeof updates.avatar === 'string' && updates.avatar.trim()) {
    allowed.avatar = updates.avatar.trim();
  }
  if (updates.preferences && typeof updates.preferences === 'object') {
    allowed.preferences = {
      masterVolume: clamp01(updates.preferences.masterVolume, 0.8),
      musicVolume: clamp01(updates.preferences.musicVolume, 0.45),
      sfxVolume: clamp01(updates.preferences.sfxVolume, 0.85),
      muted: Boolean(updates.preferences.muted),
    };
  }

  if (isDbConnected()) {
    const updated = await User.findOneAndUpdate(
      { userId },
      { $set: allowed },
      { new: true, runValidators: true }
    ).lean();
    return updated;
  }

  const existing = memoryUsers.get(userId);
  if (!existing) return null;
  const merged = {
    ...existing,
    ...allowed,
    preferences: allowed.preferences ? { ...existing.preferences, ...allowed.preferences } : existing.preferences,
  };
  memoryUsers.set(userId, merged);
  return merged;
}

export async function recordMatchResult({ matchId, players, winner, duration, gameMode }) {
  const id = matchId || generateId('match');

  if (isDbConnected()) {
    const doc = await MatchHistory.create({
      matchId: id,
      players,
      winner,
      duration,
      gameMode,
    });

    // Update user totals for all non-bot participants
    for (const p of players) {
      if (!p.isBot && p.userId) {
        const isWinner = winner && winner.userId === p.userId;
        await User.updateOne(
          { userId: p.userId },
          {
            $inc: {
              totalGames: 1,
              totalWins: isWinner ? 1 : 0,
            },
          }
        );
      }
    }
    return doc.toObject();
  }

  const record = {
    matchId: id,
    players,
    winner,
    duration,
    gameMode,
    createdAt: new Date().toISOString(),
  };
  memoryMatches.unshift(record);
  if (memoryMatches.length > 100) memoryMatches.pop();

  for (const p of players) {
    if (!p.isBot && p.userId && memoryUsers.has(p.userId)) {
      const u = memoryUsers.get(p.userId);
      u.totalGames += 1;
      if (winner && winner.userId === p.userId) {
        u.totalWins += 1;
      }
    }
  }
  return record;
}

export async function getUserMatches(userId, limit = 15) {
  if (isDbConnected()) {
    return MatchHistory.find({ 'players.userId': userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }
  return memoryMatches
    .filter((m) => m.players.some((p) => p.userId === userId))
    .slice(0, limit);
}

function clamp01(val, fallback) {
  const num = Number(val);
  if (Number.isNaN(num)) return fallback;
  return Math.min(1, Math.max(0, num));
}
