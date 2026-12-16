import { createServer } from 'node:http';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { RoomService } from './rooms/roomService.js';
import { InMemoryRoomStore } from './rooms/roomStore.js';
import { attachWebSocketServer } from './ws/wsServer.js';

const config = loadConfig();
const roomStore = new InMemoryRoomStore();
const roomService = new RoomService(roomStore, config.roomTtlMs);
const app = createApp(roomService, config);
const httpServer = createServer(app);
const wss = attachWebSocketServer(httpServer, roomService);

const cleanupTimer = setInterval(() => {
  roomStore.cleanupExpired();
}, config.cleanupIntervalMs);
cleanupTimer.unref();

httpServer.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port}`);
});

function shutdown(): void {
  clearInterval(cleanupTimer);
  wss.close();
  httpServer.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
