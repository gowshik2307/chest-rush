import test from 'node:test';
import assert from 'node:assert/strict';
import { io as createClient } from 'socket.io-client';
import { createServerInstance } from '../server.js';
import { clearAllRoomsForTesting } from '../src/game-engine/roomManager.js';
import { SOCKET_EVENTS } from '../../shared/constants/events.js';

function emitAck(socket, event, payload = {}) {
  return new Promise((resolve, reject) => {
    socket.timeout(4000).emit(event, payload, (err, res) => {
      if (err) return reject(err);
      resolve(res);
    });
  });
}

function waitForEvent(socket, event) {
  return new Promise((resolve) => {
    socket.once(event, resolve);
  });
}

test('Authoritative Socket.IO multiplayer: rooms, bots, turn sync, and reconnection', async () => {
  clearAllRoomsForTesting();
  const { server, io } = await createServerInstance();

  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Test REST health, guest auth, and profile update
  const healthRes = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
  assert.equal(healthRes.status, 'ok');

  const guestAuth = await fetch(`${baseUrl}/api/auth/guest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'HostHero', avatar: 'cyber-knight' }),
  }).then((r) => r.json());
  assert.ok(guestAuth.token);
  assert.equal(guestAuth.user.username, 'HostHero');

  const updatedProfile = await fetch(`${baseUrl}/api/profile/me`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${guestAuth.token}`,
    },
    body: JSON.stringify({ username: 'CaptainHost' }),
  }).then((r) => r.json());
  assert.equal(updatedProfile.user.username, 'CaptainHost');

  // 2. Connect Host and Friend Socket.IO clients
  const hostSocket = createClient(baseUrl, { auth: { token: updatedProfile.token } });
  const friendSocket = createClient(baseUrl);
  await Promise.all([waitForEvent(hostSocket, 'connect'), waitForEvent(friendSocket, 'connect')]);

  // 3. Host creates room
  const createRes = await emitAck(hostSocket, SOCKET_EVENTS.CREATE_ROOM, {
    username: 'CaptainHost',
    avatar: 'cyber-knight',
  });
  assert.equal(createRes.ok, true);
  assert.match(createRes.room.roomCode, /^[A-Z0-9]{6}$/);
  const roomCode = createRes.room.roomCode;
  const hostPlayerId = createRes.playerId;

  // Verify REST room check works
  const roomCheck = await fetch(`${baseUrl}/api/rooms/${roomCode}`).then((r) => r.json());
  assert.equal(roomCheck.room.roomCode, roomCode);

  // 4. Friend joins room & readies up; Host adds 1 bot
  const joinRes = await emitAck(friendSocket, SOCKET_EVENTS.JOIN_ROOM, {
    roomCode,
    userId: 'friend_user_1',
    username: 'FriendOne',
    avatar: 'crimson-commando',
  });
  assert.equal(joinRes.ok, true);
  const friendPlayerId = joinRes.playerId;

  // Cannot start before Friend is ready
  const earlyStart = await emitAck(hostSocket, SOCKET_EVENTS.START_GAME);
  assert.equal(earlyStart.ok, false);
  assert.match(earlyStart.error, /ready/i);

  const readyRes = await emitAck(friendSocket, SOCKET_EVENTS.TOGGLE_READY, { ready: true });
  assert.equal(readyRes.ok, true);

  const botRes = await emitAck(hostSocket, SOCKET_EVENTS.UPDATE_BOTS, {
    botCount: 1,
    botDifficulty: 'hard',
  });
  assert.equal(botRes.ok, true);
  assert.equal(botRes.room.players.length, 3);

  // 5. Start game & verify synchronization
  const friendGamePromise = waitForEvent(friendSocket, SOCKET_EVENTS.GAME_STATE);
  const startRes = await emitAck(hostSocket, SOCKET_EVENTS.START_GAME);
  assert.equal(startRes.ok, true);
  const friendGameState = await friendGamePromise;
  assert.equal(friendGameState.players.length, 3);
  assert.equal(friendGameState.players[0].id, hostPlayerId);

  // 6. Server authority: Friend cannot roll on Host's turn, Host cannot spoof empty inventory item
  const invalidRoll = await emitAck(friendSocket, SOCKET_EVENTS.ROLL_DICE);
  assert.equal(invalidRoll.ok, false);
  assert.match(invalidRoll.error, /not your turn/i);

  const emptyItemUse = await emitAck(hostSocket, SOCKET_EVENTS.USE_ITEM, { itemType: 'CANNON' });
  assert.equal(emptyItemUse.ok, false);
  assert.match(emptyItemUse.error, /do not have any/i);

  // 7. Host rolls dice & Friend receives updated synchronized state
  const syncAfterRoll = waitForEvent(friendSocket, SOCKET_EVENTS.GAME_STATE);
  const rollRes = await emitAck(hostSocket, SOCKET_EVENTS.ROLL_DICE);
  assert.equal(rollRes.ok, true);
  const syncedState = await syncAfterRoll;
  assert.ok(syncedState.lastDiceRoll >= 1 && syncedState.lastDiceRoll <= 6);

  // 8. Reconnection handling: Friend disconnects and reconnects with a new socket
  const disconnectNotice = waitForEvent(hostSocket, SOCKET_EVENTS.PLAYER_DISCONNECTED);
  friendSocket.disconnect();
  const disconnectedPayload = await disconnectNotice;
  assert.equal(disconnectedPayload.playerId, friendPlayerId);

  const friendSocket2 = createClient(baseUrl);
  await waitForEvent(friendSocket2, 'connect');
  const reconRes = await emitAck(friendSocket2, SOCKET_EVENTS.RECONNECT_ROOM, {
    roomCode,
    playerId: friendPlayerId,
    userId: 'friend_user_1',
  });
  assert.equal(reconRes.ok, true);
  assert.equal(reconRes.playerId, friendPlayerId);
  assert.ok(reconRes.gameState);

  // Cleanup
  hostSocket.disconnect();
  friendSocket2.disconnect();
  clearAllRoomsForTesting();
  await new Promise((resolve) => io.close(() => resolve()));
  server.close();
});
