export const ROOM_STATUS = {
  LOBBY: 'lobby',
  PLAYING: 'playing',
  FINISHED: 'finished',
};

export const SOCKET_EVENTS = {
  // Client -> Server
  CREATE_ROOM: 'room:create',
  JOIN_ROOM: 'room:join',
  RECONNECT_ROOM: 'room:reconnect',
  LEAVE_ROOM: 'room:leave',
  TOGGLE_READY: 'room:toggleReady',
  UPDATE_BOTS: 'room:updateBots',
  UPDATE_SETTINGS: 'room:updateSettings',
  START_GAME: 'game:start',
  ROLL_DICE: 'game:rollDice',
  USE_ITEM: 'game:useItem',
  SELECT_TARGET: 'game:selectTarget',
  RESTART_GAME: 'game:restart',

  // Server -> Client
  ROOM_STATE: 'room:state',
  ROOM_ERROR: 'room:error',
  GAME_STATE: 'game:state',
  GAME_EVENT: 'game:event',
  PLAYER_DISCONNECTED: 'player:disconnected',
  PLAYER_RECONNECTED: 'player:reconnected',
};
