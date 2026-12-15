import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || undefined;

let socketInstance = null;

export function getSocket(token = null) {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      auth: token ? { token } : undefined,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  } else if (token) {
    socketInstance.auth = { token };
  }
  return socketInstance;
}

export function connectSocket(token = null) {
  const sock = getSocket(token);
  if (!sock.connected) {
    sock.connect();
  }
  return sock;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
  }
}

export function emitWithAck(socket, event, payload = {}) {
  return new Promise((resolve, reject) => {
    socket.timeout(8000).emit(event, payload, (err, response) => {
      if (err) {
        reject(new Error('Server timed out. Please check your connection.'));
        return;
      }
      if (!response || response.ok === false) {
        reject(new Error(response?.error || 'Action failed'));
        return;
      }
      resolve(response);
    });
  });
}
