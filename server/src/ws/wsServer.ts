import type { Server as HttpServer } from 'node:http';
import { WebSocketServer, type WebSocket } from 'ws';
import type { RoomService } from '../rooms/roomService.js';
import { WsHandlers } from './handlers.js';
import { parseClientMessage } from './messageParser.js';

const MAX_WS_PAYLOAD_BYTES = 4096;
const HEARTBEAT_INTERVAL_MS = 30_000;

interface HeartbeatSocket extends WebSocket {
  isAlive?: boolean;
}

/**
 * Attaches a hardened `ws` WebSocketServer at `/ws` with payload size limits
 * and a periodic ping/pong heartbeat to terminate stale connections.
 */
export function attachWebSocketServer(
  httpServer: HttpServer,
  roomService: RoomService,
  heartbeatIntervalMs = HEARTBEAT_INTERVAL_MS,
): WebSocketServer {
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: MAX_WS_PAYLOAD_BYTES,
  });
  const handlers = new WsHandlers(roomService);

  wss.on('connection', (socket: HeartbeatSocket) => {
    socket.isAlive = true;
    socket.on('pong', () => {
      socket.isAlive = true;
    });

    socket.on('message', (data) => {
      try {
        const msg = parseClientMessage(data.toString());
        handlers.handleMessage(socket, msg);
      } catch (err) {
        handlers.sendError(socket, err);
      }
    });

    socket.on('close', () => {
      handlers.handleDisconnect(socket);
    });
  });

  const heartbeatTimer = setInterval(() => {
    for (const client of wss.clients as Set<HeartbeatSocket>) {
      if (client.isAlive === false) {
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, heartbeatIntervalMs);
  heartbeatTimer.unref();

  wss.on('close', () => {
    clearInterval(heartbeatTimer);
  });

  return wss;
}

