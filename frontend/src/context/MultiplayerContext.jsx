import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { SOCKET_EVENTS } from '@shared/constants/events.js';
import { connectSocket, emitWithAck, getSocket } from '../services/socket';
import { useAuth } from './AuthContext';

const MultiplayerContext = createContext(null);

const SESSION_KEY = 'chest_rush_active_room';

export function MultiplayerProvider({ children }) {
  const { user, token } = useAuth();
  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState(null);
  const [playerId, setPlayerId] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [latestEvents, setLatestEvents] = useState([]);
  const [socketError, setSocketError] = useState('');
  const socketRef = useRef(null);

  const saveSession = (code, plrId) => {
    try {
      if (code && plrId) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ roomCode: code, playerId: plrId }));
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const socket = getSocket(token);
    socketRef.current = socket;

    const onConnect = () => {
      setConnected(true);
      setSocketError('');
      // Attempt seamless reconnect if user refreshed during a room/match
      try {
        const raw = sessionStorage.getItem(SESSION_KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved?.roomCode && saved?.playerId) {
            socket.emit(
              SOCKET_EVENTS.RECONNECT_ROOM,
              { roomCode: saved.roomCode, playerId: saved.playerId, userId: user?.userId },
              (res) => {
                if (res?.ok) {
                  setRoom(res.room);
                  setPlayerId(res.playerId);
                  if (res.gameState) setGameState(res.gameState);
                } else {
                  saveSession(null, null);
                }
              }
            );
          }
        }
      } catch {
        // ignore
      }
    };

    const onDisconnect = () => setConnected(false);
    const onRoomState = (nextRoom) => setRoom(nextRoom);
    const onGameState = (nextGameState) => setGameState(nextGameState);
    const onGameEvent = (evt) => setLatestEvents((prev) => [...prev.slice(-8), evt]);
    const onRoomError = (payload) => setSocketError(payload?.error || 'Multiplayer error');

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on(SOCKET_EVENTS.ROOM_STATE, onRoomState);
    socket.on(SOCKET_EVENTS.GAME_STATE, onGameState);
    socket.on(SOCKET_EVENTS.GAME_EVENT, onGameEvent);
    socket.on(SOCKET_EVENTS.ROOM_ERROR, onRoomError);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off(SOCKET_EVENTS.ROOM_STATE, onRoomState);
      socket.off(SOCKET_EVENTS.GAME_STATE, onGameState);
      socket.off(SOCKET_EVENTS.GAME_EVENT, onGameEvent);
      socket.off(SOCKET_EVENTS.ROOM_ERROR, onRoomError);
    };
  }, [token, user?.userId]);

  const ensureConnected = useCallback(() => {
    const sock = connectSocket(token);
    socketRef.current = sock;
    return sock;
  }, [token]);

  const createRoom = async ({ botCount = 0, botDifficulty = 'medium' } = {}) => {
    const sock = ensureConnected();
    setSocketError('');
    const res = await emitWithAck(sock, SOCKET_EVENTS.CREATE_ROOM, {
      userId: user?.userId,
      username: user?.username,
      avatar: user?.avatar,
      botCount,
      botDifficulty,
    });
    setRoom(res.room);
    setPlayerId(res.playerId);
    setGameState(null);
    saveSession(res.room.roomCode, res.playerId);
    return res;
  };

  const joinRoom = async (roomCode) => {
    const sock = ensureConnected();
    setSocketError('');
    const res = await emitWithAck(sock, SOCKET_EVENTS.JOIN_ROOM, {
      roomCode: String(roomCode || '').trim().toUpperCase(),
      userId: user?.userId,
      username: user?.username,
      avatar: user?.avatar,
    });
    setRoom(res.room);
    setPlayerId(res.playerId);
    if (res.gameState) setGameState(res.gameState);
    saveSession(res.room.roomCode, res.playerId);
    return res;
  };

  const toggleReady = async () => {
    const sock = ensureConnected();
    return emitWithAck(sock, SOCKET_EVENTS.TOGGLE_READY, {});
  };

  const updateBots = async ({ botCount, botDifficulty }) => {
    const sock = ensureConnected();
    return emitWithAck(sock, SOCKET_EVENTS.UPDATE_BOTS, { botCount, botDifficulty });
  };

  const updateSettings = async ({ chestRelocateRolls, mapId }) => {
    const sock = ensureConnected();
    return emitWithAck(sock, SOCKET_EVENTS.UPDATE_SETTINGS, { chestRelocateRolls, mapId });
  };

  const startGame = async () => {
    const sock = ensureConnected();
    const res = await emitWithAck(sock, SOCKET_EVENTS.START_GAME, {});
    setGameState(res.gameState);
    return res;
  };

  const rollDice = async () => {
    const sock = ensureConnected();
    return emitWithAck(sock, SOCKET_EVENTS.ROLL_DICE, {});
  };

  const selectTarget = async (targetId) => {
    const sock = ensureConnected();
    return emitWithAck(sock, SOCKET_EVENTS.SELECT_TARGET, { targetId });
  };

  const useItem = async (itemType) => {
    const sock = ensureConnected();
    return emitWithAck(sock, SOCKET_EVENTS.USE_ITEM, { itemType });
  };

  const restartGame = async () => {
    const sock = ensureConnected();
    const res = await emitWithAck(sock, SOCKET_EVENTS.RESTART_GAME, {});
    setGameState(res.gameState);
    return res;
  };

  const leaveRoom = async () => {
    const sock = socketRef.current;
    saveSession(null, null);
    if (sock && sock.connected) {
      await emitWithAck(sock, SOCKET_EVENTS.LEAVE_ROOM, {}).catch(() => {});
    }
    setRoom(null);
    setPlayerId(null);
    setGameState(null);
    setLatestEvents([]);
  };

  return (
    <MultiplayerContext.Provider
      value={{
        connected,
        room,
        playerId,
        gameState,
        latestEvents,
        socketError,
        ensureConnected,
        createRoom,
        joinRoom,
        toggleReady,
        updateBots,
        updateSettings,
        startGame,
        rollDice,
        useItem,
        selectTarget,
        restartGame,
        leaveRoom,
      }}
    >
      {children}
    </MultiplayerContext.Provider>
  );
}

export function useMultiplayer() {
  const ctx = useContext(MultiplayerContext);
  if (!ctx) throw new Error('useMultiplayer must be used inside MultiplayerProvider');
  return ctx;
}
