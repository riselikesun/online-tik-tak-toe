import { WebSocket } from 'ws';
import { normalizeRoomId, type RoomService } from '../rooms/roomService.js';
import { AppError } from '../types/errors.js';
import type { PlayerSymbol, PublicRoomState } from '../types/game.js';
import type { ClientMessage, ServerMessage } from '../types/messages.js';

interface SocketBinding {
  roomId: string;
  symbol: PlayerSymbol;
}

/**
 * Coordinates WebSocket room bindings, message dispatch, state broadcasts,
 * and disconnect notifications.
 */
export class WsHandlers {
  private readonly bindings = new Map<WebSocket, SocketBinding>();
  private readonly roomSockets = new Map<string, Set<WebSocket>>();

  constructor(private readonly roomService: RoomService) {}

  /** Routes a validated {@link ClientMessage} to the appropriate handler. */
  handleMessage(ws: WebSocket, msg: ClientMessage): void {
    if (msg.type === 'join') {
      this.handleJoin(ws, msg.roomId, msg.playerToken, msg.playerName);
      return;
    }
    this.handleMove(msg.roomId, msg.playerToken, msg.index);
  }

  /**
   * Cleans up socket bindings on close, marks the seat disconnected,
   * and broadcasts the updated state to any remaining player.
   */
  handleDisconnect(ws: WebSocket): void {
    const binding = this.bindings.get(ws);
    if (!binding) {
      return;
    }
    this.bindings.delete(ws);

    const sockets = this.roomSockets.get(binding.roomId);
    if (sockets) {
      sockets.delete(ws);
      if (sockets.size === 0) {
        this.roomSockets.delete(binding.roomId);
      }
    }

    const updatedState = this.roomService.disconnectSeat(binding.roomId, binding.symbol);
    if (updatedState) {
      this.broadcastState(binding.roomId, updatedState);
    }
  }

  /** Sends a structured error frame only to the offending socket. */
  sendError(ws: WebSocket, err: unknown): void {
    const payload: ServerMessage =
      err instanceof AppError
        ? { type: 'error', code: err.code, message: err.message }
        : { type: 'error', code: 'INVALID_MESSAGE', message: 'Unexpected server error' };

    this.send(ws, payload);
  }

  private handleJoin(
    ws: WebSocket,
    rawRoomId: string,
    playerToken?: string,
    playerName?: string,
  ): void {
    const result = this.roomService.joinRoom(rawRoomId, playerToken, playerName);

    this.bindings.set(ws, { roomId: result.roomId, symbol: result.symbol });
    let sockets = this.roomSockets.get(result.roomId);
    if (!sockets) {
      sockets = new Set<WebSocket>();
      this.roomSockets.set(result.roomId, sockets);
    }
    sockets.add(ws);

    this.send(ws, {
      type: 'joined',
      symbol: result.symbol,
      playerToken: result.playerToken,
      state: result.state,
    });
    this.broadcastState(result.roomId, result.state);
  }

  private handleMove(rawRoomId: string, playerToken: string, index: number): void {
    const roomId = normalizeRoomId(rawRoomId);
    const state = this.roomService.makeMove(roomId, playerToken, index);
    this.broadcastState(roomId, state);
  }

  private broadcastState(roomId: string, state: PublicRoomState): void {
    const sockets = this.roomSockets.get(roomId);
    if (!sockets) {
      return;
    }
    const message: ServerMessage = { type: 'state', state };
    for (const client of sockets) {
      this.send(client, message);
    }
  }

  private send(ws: WebSocket, message: ServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }
}
