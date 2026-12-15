import { SOCKET_EVENTS } from '../../../shared/constants/events.js';
import { verifyAuthToken } from '../middleware/auth.js';
import {
  createRoom,
  handleDisconnect,
  handlePlayerRollDice,
  handlePlayerSelectTarget,
  handlePlayerUseItem,
  joinRoom,
  leaveRoom,
  reconnectRoom,
  restartMatch,
  serializeRoom,
  startMatch,
  toggleReady,
  updateBots,
  updateRoomSettings,
} from '../game-engine/roomManager.js';

function emitError(socket, callback, err) {
  const message = err?.message || 'Unexpected multiplayer error';
  socket.emit(SOCKET_EVENTS.ROOM_ERROR, { error: message });
  if (typeof callback === 'function') {
    callback({ ok: false, error: message });
  }
}

export function registerSocketHandlers(io) {
  // Attach verified user info if JWT token is passed in socket handshake
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        socket.authUser = verifyAuthToken(token);
      } catch {
        socket.authUser = null;
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    socket.on(SOCKET_EVENTS.CREATE_ROOM, async (payload = {}, callback) => {
      try {
        const userId = socket.authUser?.userId || payload.userId;
        const { room, playerId } = await createRoom(socket, {
          userId,
          username: payload.username || socket.authUser?.username,
          avatar: payload.avatar || socket.authUser?.avatar,
          botCount: payload.botCount,
          botDifficulty: payload.botDifficulty,
        });

        const roomData = serializeRoom(room);
        socket.emit(SOCKET_EVENTS.ROOM_STATE, roomData);
        if (typeof callback === 'function') {
          callback({ ok: true, room: roomData, playerId });
        }
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on(SOCKET_EVENTS.JOIN_ROOM, async (payload = {}, callback) => {
      try {
        const userId = socket.authUser?.userId || payload.userId;
        const { room, playerId, reconnected } = await joinRoom(socket, {
          roomCode: payload.roomCode,
          userId,
          username: payload.username || socket.authUser?.username,
          avatar: payload.avatar || socket.authUser?.avatar,
        });

        const roomData = serializeRoom(room);
        io.to(room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, roomData);
        if (room.gameState) {
          socket.emit(SOCKET_EVENTS.GAME_STATE, room.gameState);
        }
        if (reconnected) {
          io.to(room.roomCode).emit(SOCKET_EVENTS.PLAYER_RECONNECTED, { playerId });
        }
        if (typeof callback === 'function') {
          callback({ ok: true, room: roomData, playerId, gameState: room.gameState, reconnected });
        }
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on(SOCKET_EVENTS.RECONNECT_ROOM, async (payload = {}, callback) => {
      try {
        const userId = socket.authUser?.userId || payload.userId;
        const { room, playerId } = await reconnectRoom(socket, {
          roomCode: payload.roomCode,
          playerId: payload.playerId,
          userId,
        });

        const roomData = serializeRoom(room);
        io.to(room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, roomData);
        io.to(room.roomCode).emit(SOCKET_EVENTS.PLAYER_RECONNECTED, { playerId });
        if (room.gameState) {
          io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_STATE, room.gameState);
        }
        if (typeof callback === 'function') {
          callback({ ok: true, room: roomData, playerId, gameState: room.gameState });
        }
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on(SOCKET_EVENTS.TOGGLE_READY, async (payload = {}, callback) => {
      try {
        const room = await toggleReady(socket, { ready: payload.ready });
        const roomData = serializeRoom(room);
        io.to(room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, roomData);
        if (typeof callback === 'function') callback({ ok: true, room: roomData });
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on(SOCKET_EVENTS.UPDATE_BOTS, async (payload = {}, callback) => {
      try {
        const room = await updateBots(socket, {
          botCount: payload.botCount,
          botDifficulty: payload.botDifficulty,
        });
        const roomData = serializeRoom(room);
        io.to(room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, roomData);
        if (typeof callback === 'function') callback({ ok: true, room: roomData });
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on(SOCKET_EVENTS.UPDATE_SETTINGS, (payload = {}, callback) => {
      try {
        const room = updateRoomSettings(socket, {
          chestRelocateRolls: payload.chestRelocateRolls ?? payload.chestRelocateRounds,
          mapId: payload.mapId,
        });
        const roomData = serializeRoom(room);
        io.to(room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, roomData);
        if (typeof callback === 'function') callback({ ok: true, room: roomData });
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on(SOCKET_EVENTS.START_GAME, async (_payload = {}, callback) => {
      try {
        const room = await startMatch(io, socket);
        const roomData = serializeRoom(room);
        io.to(room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, roomData);
        io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_STATE, room.gameState);
        io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_EVENT, {
          type: 'GAME_STARTED',
          chestSquare: room.gameState.chestSquare,
        });
        if (typeof callback === 'function') {
          callback({ ok: true, room: roomData, gameState: room.gameState });
        }
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on(SOCKET_EVENTS.ROLL_DICE, async (_payload = {}, callback) => {
      try {
        const { room, events } = await handlePlayerRollDice(io, socket);
        io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_STATE, room.gameState);
        for (const evt of events) {
          io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_EVENT, evt);
        }
        if (room.gameState.winnerId) {
          io.to(room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, serializeRoom(room));
        }
        if (typeof callback === 'function') {
          callback({ ok: true, gameState: room.gameState, events });
        }
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on(SOCKET_EVENTS.SELECT_TARGET, async (payload = {}, callback) => {
      try {
        const { room, events } = await handlePlayerSelectTarget(io, socket, {
          targetId: payload.targetId,
        });
        io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_STATE, room.gameState);
        for (const evt of events) {
          io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_EVENT, evt);
        }
        if (typeof callback === 'function') {
          callback({ ok: true, gameState: room.gameState, events });
        }
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on(SOCKET_EVENTS.USE_ITEM, async (payload = {}, callback) => {
      try {
        const { room, events } = await handlePlayerUseItem(io, socket, {
          itemType: payload.itemType,
        });
        io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_STATE, room.gameState);
        for (const evt of events) {
          io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_EVENT, evt);
        }
        if (typeof callback === 'function') {
          callback({ ok: true, gameState: room.gameState, events });
        }
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on(SOCKET_EVENTS.RESTART_GAME, async (_payload = {}, callback) => {
      try {
        const room = await restartMatch(io, socket);
        const roomData = serializeRoom(room);
        io.to(room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, roomData);
        io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_STATE, room.gameState);
        io.to(room.roomCode).emit(SOCKET_EVENTS.GAME_EVENT, {
          type: 'GAME_STARTED',
          chestSquare: room.gameState.chestSquare,
        });
        if (typeof callback === 'function') {
          callback({ ok: true, room: roomData, gameState: room.gameState });
        }
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on(SOCKET_EVENTS.LEAVE_ROOM, async (_payload = {}, callback) => {
      try {
        const result = await leaveRoom(io, socket);
        if (result && !result.deleted && result.room) {
          io.to(result.room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, serializeRoom(result.room));
        }
        if (typeof callback === 'function') callback({ ok: true });
      } catch (err) {
        emitError(socket, callback, err);
      }
    });

    socket.on('disconnect', () => {
      const info = handleDisconnect(io, socket);
      if (info) {
        io.to(info.room.roomCode).emit(SOCKET_EVENTS.ROOM_STATE, serializeRoom(info.room));
        io.to(info.room.roomCode).emit(SOCKET_EVENTS.PLAYER_DISCONNECTED, {
          playerId: info.playerId,
          username: info.username,
        });
      }
    });
  });
}
