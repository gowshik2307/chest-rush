import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './src/config/env.js';
import { connectDB } from './src/config/db.js';
import { createApp } from './src/app.js';
import { registerSocketHandlers } from './src/sockets/socketHandler.js';

export async function createServerInstance() {
  const app = createApp();
  const server = http.createServer(app);
  const io = new SocketIOServer(server, {
    cors: {
      origin: env.FRONTEND_URL || '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  registerSocketHandlers(io);
  return { app, server, io };
}

// Start server when run directly
const isDirectRun = process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  await connectDB();
  const { server } = await createServerInstance();
  server.listen(env.PORT, () => {
    console.log(`[CHEST RUSH] Authoritative server listening on port ${env.PORT}`);
  });
}
