import {
  AVATARS,
  BOT_DIFFICULTIES,
  DEFAULT_CHEST_RELOCATE_ROLLS,
  MAX_PLAYERS,
  MIN_PLAYERS,
  PLAYER_COLORS,
  TURN_PHASES,
  TURN_TIMEOUT_MS,
} from '../../../shared/constants/gameConfig.js';
import { ROOM_STATUS, SOCKET_EVENTS } from '../../../shared/constants/events.js';
import {
  autoResolveTimedOutTurn,
  createGameState,
  executeDiceRoll,
  executePowerUpTarget,
  executeUseItem,
  getCurrentPlayer,
} from '../../../shared/game-rules/engine.js';
import { chooseBotInventoryAction, chooseBotTarget } from '../../../shared/game-rules/botAI.js';
import { DEFAULT_MAP_ID, getMapMeta } from '../../../shared/constants/board.js';
import { isDbConnected } from '../config/db.js';
import { GameRoom } from '../models/GameRoom.js';
import { recordMatchResult } from '../services/userStore.js';
import { generateId, generateRoomCode } from '../utils/codeGenerator.js';

const rooms = new Map();
const socketToMember = new Map(); // socketId -> { roomCode, playerId }

const BOT_NAMES = ['Bolt-Bot', 'Pixel-Rex', 'Contra-AI', 'Tactical-X'];

function sanitizeName(name, fallback) {
  const clean = String(name || fallback || 'Player').trim().slice(0, 20);
  return clean || fallback;
}

function buildBotPlayers(count, difficulty, existingHumansCount) {
  const bots = [];
  for (let i = 0; i < count; i++) {
    const slotIdx = existingHumansCount + i;
    const avatarObj = AVATARS[slotIdx % AVATARS.length];
    bots.push({
      id: `bot_${i + 1}`,
      userId: `bot_${i + 1}`,
      username: `${BOT_NAMES[i % BOT_NAMES.length]}`,
      avatar: avatarObj.id,
      color: avatarObj.color || PLAYER_COLORS[slotIdx % PLAYER_COLORS.length],
      isBot: true,
      botDifficulty: difficulty,
      ready: true,
      connected: true,
    });
  }
  return bots;
}

function getAllParticipants(room) {
  return [...room.humans, ...room.bots];
}

export function serializeRoom(room) {
  return {
    roomCode: room.roomCode,
    hostId: room.hostId,
    gameStatus: room.gameStatus,
    botCount: room.bots.length,
    botDifficulty: room.botDifficulty,
    chestRelocateRolls: room.chestRelocateRolls,
    mapId: room.mapId || DEFAULT_MAP_ID,
    players: getAllParticipants(room).map((p) => ({
      id: p.id,
      userId: p.userId,
      username: p.username,
      avatar: p.avatar,
      color: p.color,
      isBot: p.isBot,
      botDifficulty: p.botDifficulty,
      ready: p.ready,
      connected: p.connected,
    })),
  };
}

export function getRoomSummary(roomCode) {
  const room = rooms.get(roomCode.toUpperCase());
  return room ? serializeRoom(room) : null;
}

async function persistRoomMetadata(room) {
  if (!isDbConnected()) return;
  try {
    await GameRoom.findOneAndUpdate(
      { roomCode: room.roomCode },
      {
        roomCode: room.roomCode,
        hostId: room.hostId,
        players: getAllParticipants(room).map((p) => ({
          id: p.id,
          userId: p.userId,
          username: p.username,
          avatar: p.avatar,
          isBot: p.isBot,
          ready: p.ready,
        })),
        gameStatus: room.gameStatus,
      },
      { upsert: true, new: true }
    );
  } catch (err) {
    console.error('[Room Persist Error]', err.message);
  }
}

async function finalizeFinishedMatch(room) {
  if (!room.gameState || room.matchRecorded) return;
  room.matchRecorded = true;
  room.gameStatus = ROOM_STATUS.FINISHED;
  await persistRoomMetadata(room);

  const gs = room.gameState;
  const winnerPlayer = gs.players.find((p) => p.id === gs.winnerId) || null;
  const durationSec = Math.max(1, Math.round(((gs.endedAt || Date.now()) - gs.startedAt) / 1000));

  try {
    await recordMatchResult({
      players: gs.players.map((p) => ({
        userId: p.userId,
        username: p.username,
        avatar: p.avatar,
        isBot: p.isBot,
        finalPosition: p.position,
        eliminations: p.eliminations || 0,
        damageDealt: p.damageDealt || 0,
      })),
      winner: winnerPlayer
        ? {
            userId: winnerPlayer.userId,
            username: winnerPlayer.username,
            avatar: winnerPlayer.avatar,
            isBot: winnerPlayer.isBot,
          }
        : null,
      duration: durationSec,
      gameMode: 'friends',
    });
  } catch (err) {
    console.error('[MatchHistory Error]', err.message);
  }
}

function clearRoomTimers(room) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }
}

function scheduleActiveTurnAutomation(io, room) {
  clearRoomTimers(room);
  const gs = room.gameState;
  if (!gs || gs.turnPhase === TURN_PHASES.GAME_OVER) return;

  const active = getCurrentPlayer(gs);
  if (!active) return;

  const lockWaitMs = Math.max(0, (gs.movementLockUntil || 0) - Date.now());

  // Bot turn pacing (waits for previous player's movement to complete first)
  if (active.isBot) {
    const delayMs = lockWaitMs + (gs.turnPhase === TURN_PHASES.ROLL ? 2500 : 2100);
    room.botTimer = setTimeout(async () => {
      try {
        if (!rooms.has(room.roomCode) || !room.gameState) return;
        const current = getCurrentPlayer(room.gameState);
        if (!current || !current.isBot || room.gameState.turnPhase === TURN_PHASES.GAME_OVER) return;

        let result;
        if (room.gameState.turnPhase === TURN_PHASES.ROLL) {
          const itemChoice = chooseBotInventoryAction(
            current,
            room.gameState.players,
            room.gameState.chestSquare,
            current.botDifficulty || room.botDifficulty
          );
          if (itemChoice) {
            result = executeUseItem(room.gameState, current.id, itemChoice.itemType);
          } else {
            result = executeDiceRoll(room.gameState, current.id);
          }
        } else if (room.gameState.turnPhase === TURN_PHASES.SELECT_TARGET && room.gameState.pendingPowerUp) {
          const target = chooseBotTarget(
            current,
            room.gameState.players,
            room.gameState.pendingPowerUp.type,
            room.gameState.chestSquare,
            current.botDifficulty || room.botDifficulty
          );
          if (!target) return;
          result = executePowerUpTarget(room.gameState, current.id, target.id);
        } else {
          return;
        }

        room.gameState = result.state;
        io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_STATE, room.gameState);
        for (const evt of result.events) {
          io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_EVENT, evt);
        }

        if (room.gameState.turnPhase === TURN_PHASES.GAME_OVER) {
          await finalizeFinishedMatch(room);
          io.to(room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, serializeRoom(room));
        } else {
          scheduleActiveTurnAutomation(io, room);
        }
      } catch (err) {
        console.error('[Bot Turn Error]', err);
      }
    }, delayMs);
    return;
  }

  // Human turn: enforce 5-second dice / target selection clock
  const timeoutMs = Math.max(500, (gs.turnDeadline || Date.now() + TURN_TIMEOUT_MS) - Date.now() + 150);
  room.turnTimer = setTimeout(async () => {
    try {
      if (!rooms.has(room.roomCode) || !room.gameState) return;
      const current = getCurrentPlayer(room.gameState);
      if (!current || current.id !== active.id || room.gameState.turnPhase === TURN_PHASES.GAME_OVER) return;

      const result = autoResolveTimedOutTurn(room.gameState);
      if (!result) return;

      room.gameState = result.state;
      io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_STATE, room.gameState);
      for (const evt of result.events) {
        io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_EVENT, evt);
      }

      if (room.gameState.turnPhase === TURN_PHASES.GAME_OVER) {
        await finalizeFinishedMatch(room);
        io.to(room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, serializeRoom(room));
      } else {
        scheduleActiveTurnAutomation(io, room);
      }
    } catch (err) {
      console.error('[Turn Timeout Error]', err);
    }
  }, timeoutMs);
}

export async function createRoom(socket, { userId, username, avatar, botCount = 0, botDifficulty = BOT_DIFFICULTIES.MEDIUM }) {
  const existingCodes = new Set(rooms.keys());
  const roomCode = generateRoomCode(existingCodes, 6);
  const playerId = generateId('plr');
  const avatarId = AVATARS.some((a) => a.id === avatar) ? avatar : AVATARS[0].id;
  const avatarObj = AVATARS.find((a) => a.id === avatarId);

  const clampedBots = Math.min(MAX_PLAYERS - 1, Math.max(0, Number(botCount) || 0));
  const hostPlayer = {
    id: playerId,
    userId: userId || playerId,
    socketId: socket.id,
    username: sanitizeName(username, 'Host'),
    avatar: avatarId,
    color: avatarObj.color,
    isBot: false,
    ready: true,
    connected: true,
  };

  const room = {
    roomCode,
    hostId: playerId,
    humans: [hostPlayer],
    bots: buildBotPlayers(clampedBots, botDifficulty, 1),
    botDifficulty,
    chestRelocateRolls: DEFAULT_CHEST_RELOCATE_ROLLS,
    mapId: DEFAULT_MAP_ID,
    gameStatus: ROOM_STATUS.LOBBY,
    gameState: null,
    matchRecorded: false,
    botTimer: null,
    turnTimer: null,
    createdAt: Date.now(),
  };

  rooms.set(roomCode, room);
  socketToMember.set(socket.id, { roomCode, playerId });
  socket.join(roomCode);
  await persistRoomMetadata(room);

  return { room, playerId };
}

export async function joinRoom(socket, { roomCode, userId, username, avatar }) {
  const code = String(roomCode || '').trim().toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    throw new Error(`Room "${code}" does not exist.`);
  }
  if (room.gameStatus !== ROOM_STATUS.LOBBY) {
    // Allow automatic reconnect if same userId already belongs to this room
    const existingMember = room.humans.find((h) => userId && h.userId === userId);
    if (existingMember) {
      return reconnectRoom(socket, { roomCode: code, playerId: existingMember.id, userId });
    }
    throw new Error('This match is already in progress.');
  }
  if (room.humans.length >= MAX_PLAYERS) {
    throw new Error('Room is full (maximum 4 players).');
  }

  // If bots fill the 4th slot, remove one bot to let the friend join
  if (room.humans.length + room.bots.length >= MAX_PLAYERS && room.bots.length > 0) {
    room.bots = buildBotPlayers(room.bots.length - 1, room.botDifficulty, room.humans.length + 1);
  }

  const playerId = generateId('plr');
  const slotIndex = room.humans.length;
  const usedAvatars = new Set(room.humans.map((h) => h.avatar));
  const fallbackAvatar = AVATARS.find((a) => !usedAvatars.has(a.id)) || AVATARS[slotIndex % AVATARS.length];
  const chosenAvatar = AVATARS.find((a) => a.id === avatar) || fallbackAvatar;

  const newPlayer = {
    id: playerId,
    userId: userId || playerId,
    socketId: socket.id,
    username: sanitizeName(username, `Player ${slotIndex + 1}`),
    avatar: chosenAvatar.id,
    color: chosenAvatar.color,
    isBot: false,
    ready: false,
    connected: true,
  };

  room.humans.push(newPlayer);
  // Re-index bots so colors don't collide
  room.bots = buildBotPlayers(room.bots.length, room.botDifficulty, room.humans.length);

  socketToMember.set(socket.id, { roomCode: code, playerId });
  socket.join(code);
  await persistRoomMetadata(room);

  return { room, playerId, reconnected: false };
}

export async function reconnectRoom(socket, { roomCode, playerId, userId }) {
  const code = String(roomCode || '').trim().toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    throw new Error(`Room "${code}" no longer exists.`);
  }

  const member = room.humans.find(
    (h) => (playerId && h.id === playerId) || (userId && h.userId === userId)
  );
  if (!member) {
    throw new Error('Could not find your player slot in this room.');
  }

  // Detach old socket mapping if any
  if (member.socketId && member.socketId !== socket.id) {
    socketToMember.delete(member.socketId);
  }

  member.socketId = socket.id;
  member.connected = true;
  socketToMember.set(socket.id, { roomCode: code, playerId: member.id });
  socket.join(code);

  if (room.gameState) {
    room.gameState = {
      ...room.gameState,
      players: room.gameState.players.map((p) =>
        p.id === member.id ? { ...p, connected: true } : p
      ),
    };
  }

  return { room, playerId: member.id, reconnected: true };
}

export async function toggleReady(socket, { ready }) {
  const membership = socketToMember.get(socket.id);
  if (!membership) throw new Error('You are not in a room.');

  const room = rooms.get(membership.roomCode);
  if (!room) throw new Error('Room not found.');
  if (room.gameStatus !== ROOM_STATUS.LOBBY) throw new Error('Match already started.');

  const member = room.humans.find((h) => h.id === membership.playerId);
  if (!member) throw new Error('Player not found in room.');

  member.ready = typeof ready === 'boolean' ? ready : !member.ready;
  await persistRoomMetadata(room);
  return room;
}

export async function updateBots(socket, { botCount, botDifficulty }) {
  const membership = socketToMember.get(socket.id);
  if (!membership) throw new Error('You are not in a room.');

  const room = rooms.get(membership.roomCode);
  if (!room) throw new Error('Room not found.');
  if (room.hostId !== membership.playerId) {
    throw new Error('Only the room host can configure bots.');
  }
  if (room.gameStatus !== ROOM_STATUS.LOBBY) {
    throw new Error('Cannot change bots after match starts.');
  }

  const maxAllowedBots = MAX_PLAYERS - room.humans.length;
  const clamped = Math.min(maxAllowedBots, Math.max(0, Number(botCount) || 0));
  const validDiff = Object.values(BOT_DIFFICULTIES).includes(botDifficulty)
    ? botDifficulty
    : room.botDifficulty;

  room.botDifficulty = validDiff;
  room.bots = buildBotPlayers(clamped, validDiff, room.humans.length);
  await persistRoomMetadata(room);
  return room;
}

export function updateRoomSettings(socket, { chestRelocateRolls, mapId }) {
  const membership = socketToMember.get(socket.id);
  if (!membership) throw new Error('You are not in a room.');
  const room = rooms.get(membership.roomCode);
  if (!room) throw new Error('Room not found.');
  if (room.hostId !== membership.playerId) {
    throw new Error('Only the host can update match settings.');
  }
  if (room.gameStatus !== ROOM_STATUS.LOBBY) {
    throw new Error('Cannot modify settings during an active match.');
  }
  if (chestRelocateRolls !== undefined) {
    const rolls = Number(chestRelocateRolls);
    if (!Number.isInteger(rolls) || rolls < 2 || rolls > 50) {
      throw new Error('Chest relocation rolls must be between 2 and 50.');
    }
    room.chestRelocateRolls = rolls;
  }
  if (mapId !== undefined) {
    room.mapId = getMapMeta(mapId).id;
  }
  return room;
}

export async function startMatch(io, socket) {
  const membership = socketToMember.get(socket.id);
  if (!membership) throw new Error('You are not in a room.');
  const room = rooms.get(membership.roomCode);
  if (!room) throw new Error('Room not found.');
  if (room.hostId !== membership.playerId) {
    throw new Error('Only the host can start the game.');
  }
  if (room.gameStatus === ROOM_STATUS.PLAYING) {
    throw new Error('Game is already running.');
  }

  const participants = getAllParticipants(room);
  if (participants.length < MIN_PLAYERS) {
    throw new Error('At least 2 players (friends or bots) are required to start.');
  }

  const unreadyHumans = room.humans.filter((h) => h.id !== room.hostId && !h.ready);
  if (unreadyHumans.length > 0) {
    throw new Error(`Waiting for ${unreadyHumans.map((h) => h.username).join(', ')} to ready up.`);
  }

  room.gameStatus = ROOM_STATUS.PLAYING;
  room.matchRecorded = false;
  room.gameState = createGameState({
    players: participants,
    chestRelocateRolls: room.chestRelocateRolls,
    botDifficulty: room.botDifficulty,
    gameMode: 'friends',
    mapId: room.mapId || DEFAULT_MAP_ID,
  });

  await persistRoomMetadata(room);
  scheduleActiveTurnAutomation(io, room);
  return room;
}

export async function restartMatch(io, socket) {
  const membership = socketToMember.get(socket.id);
  if (!membership) throw new Error('You are not in a room.');
  const room = rooms.get(membership.roomCode);
  if (!room) throw new Error('Room not found.');
  if (room.hostId !== membership.playerId) {
    throw new Error('Only the host can restart the match.');
  }

  clearRoomTimers(room);
  const participants = getAllParticipants(room);
  room.gameStatus = ROOM_STATUS.PLAYING;
  room.matchRecorded = false;
  room.gameState = createGameState({
    players: participants,
    chestRelocateRolls: room.chestRelocateRolls,
    botDifficulty: room.botDifficulty,
    gameMode: 'friends',
    mapId: room.mapId || DEFAULT_MAP_ID,
  });

  await persistRoomMetadata(room);
  scheduleActiveTurnAutomation(io, room);
  return room;
}

export async function handlePlayerRollDice(io, socket) {
  const membership = socketToMember.get(socket.id);
  if (!membership) throw new Error('You are not in an active room.');
  const room = rooms.get(membership.roomCode);
  if (!room || !room.gameState) throw new Error('No active match found.');
  if (room.gameState.movementLockUntil && Date.now() < room.gameState.movementLockUntil) {
    throw new Error('Wait for the current player to finish moving.');
  }

  const result = executeDiceRoll(room.gameState, membership.playerId);
  room.gameState = result.state;

  if (room.gameState.turnPhase === TURN_PHASES.GAME_OVER) {
    clearRoomTimers(room);
    await finalizeFinishedMatch(room);
  } else {
    scheduleActiveTurnAutomation(io, room);
  }

  return { room, events: result.events };
}

export async function handlePlayerSelectTarget(io, socket, { targetId }) {
  const membership = socketToMember.get(socket.id);
  if (!membership) throw new Error('You are not in an active room.');
  const room = rooms.get(membership.roomCode);
  if (!room || !room.gameState) throw new Error('No active match found.');

  const result = executePowerUpTarget(room.gameState, membership.playerId, targetId);
  room.gameState = result.state;

  if (room.gameState.turnPhase === TURN_PHASES.GAME_OVER) {
    clearRoomTimers(room);
    await finalizeFinishedMatch(room);
  } else {
    scheduleActiveTurnAutomation(io, room);
  }

  return { room, events: result.events };
}

export async function handlePlayerUseItem(io, socket, { itemType }) {
  const membership = socketToMember.get(socket.id);
  if (!membership) throw new Error('You are not in an active room.');
  const room = rooms.get(membership.roomCode);
  if (!room || !room.gameState) throw new Error('No active match found.');
  if (room.gameState.movementLockUntil && Date.now() < room.gameState.movementLockUntil) {
    throw new Error('Wait for the current player to finish moving.');
  }

  const result = executeUseItem(room.gameState, membership.playerId, itemType);
  room.gameState = result.state;
  scheduleActiveTurnAutomation(io, room);

  return { room, events: result.events };
}

export async function leaveRoom(io, socket) {
  const membership = socketToMember.get(socket.id);
  if (!membership) return null;

  socketToMember.delete(socket.id);
  socket.leave(membership.roomCode);

  const room = rooms.get(membership.roomCode);
  if (!room) return null;

  room.humans = room.humans.filter((h) => h.id !== membership.playerId);

  if (room.humans.length === 0) {
    clearRoomTimers(room);
    rooms.delete(room.roomCode);
    return { roomCode: room.roomCode, deleted: true };
  }

  if (room.hostId === membership.playerId) {
    room.hostId = room.humans[0].id;
    room.humans[0].ready = true;
  }

  if (room.gameStatus === ROOM_STATUS.LOBBY) {
    room.bots = buildBotPlayers(room.bots.length, room.botDifficulty, room.humans.length);
  }

  await persistRoomMetadata(room);
  return { room, deleted: false };
}

export function handleDisconnect(io, socket) {
  const membership = socketToMember.get(socket.id);
  if (!membership) return null;

  socketToMember.delete(socket.id);
  const room = rooms.get(membership.roomCode);
  if (!room) return null;

  const member = room.humans.find((h) => h.id === membership.playerId);
  if (!member) return null;

  member.connected = false;
  member.socketId = null;

  if (room.gameState) {
    room.gameState = {
      ...room.gameState,
      players: room.gameState.players.map((p) =>
        p.id === member.id ? { ...p, connected: false } : p
      ),
    };
  }

  // If everyone is disconnected in lobby, clean up after 60s if nobody reconnects
  const anyConnected = room.humans.some((h) => h.connected);
  if (!anyConnected) {
    setTimeout(() => {
      const current = rooms.get(room.roomCode);
      if (current && !current.humans.some((h) => h.connected)) {
        clearRoomTimers(current);
        rooms.delete(current.roomCode);
      }
    }, 60000).unref();
  }

  return { room, playerId: member.id, username: member.username };
}

export function getMemberBySocket(socketId) {
  return socketToMember.get(socketId) || null;
}

export function clearAllRoomsForTesting() {
  for (const room of rooms.values()) {
    clearRoomTimers(room);
  }
  rooms.clear();
  socketToMember.clear();
}
