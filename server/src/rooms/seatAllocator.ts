import { randomUUID } from 'node:crypto';
import { AppError } from '../types/errors.js';
import type { PlayerSymbol, PublicRoomState, Room } from '../types/game.js';

/** Result of assigning an open seat or reconnecting an existing player. */
export interface SeatResult {
  /** Updated room with the player's seat marked connected. */
  room: Room;
  /** Assigned or recovered player symbol (`'X'` or `'O'`). */
  symbol: PlayerSymbol;
  /** Secret token associated with the assigned/recovered seat. */
  playerToken: string;
}

/**
 * Assigns an open `O` seat or reconnects an existing `X`/`O` player using their secret `playerToken`.
 *
 * @param room - Current authoritative room record.
 * @param playerToken - Optional secret token presented by the client for refresh recovery.
 * @throws {@link AppError} (`ROOM_FULL`) if both seats are occupied and `playerToken` does not match either.
 */
export function assignOrReconnectSeat(room: Room, playerToken?: string): SeatResult {
  if (playerToken && room.players.X?.token === playerToken) {
    const updated: Room = {
      ...room,
      players: {
        ...room.players,
        X: { ...room.players.X, connected: true },
      },
    };
    return { room: updated, symbol: 'X', playerToken };
  }

  if (playerToken && room.players.O?.token === playerToken) {
    const updated: Room = {
      ...room,
      players: {
        ...room.players,
        O: { ...room.players.O, connected: true },
      },
    };
    return { room: updated, symbol: 'O', playerToken };
  }

  if (!room.players.O) {
    const newToken = randomUUID();
    const updated: Room = {
      ...room,
      status: room.status === 'waiting' ? 'in_progress' : room.status,
      players: {
        ...room.players,
        O: { token: newToken, connected: true },
      },
    };
    return { room: updated, symbol: 'O', playerToken: newToken };
  }

  throw new AppError('ROOM_FULL', 'Room is full', 409);
}

/**
 * Resolves the {@link PlayerSymbol} belonging to a `playerToken` in the given room.
 *
 * @throws {@link AppError} (`INVALID_PLAYER`) if the token does not match either seat.
 */
export function resolvePlayerSymbol(room: Room, playerToken: string): PlayerSymbol {
  if (room.players.X?.token === playerToken) {
    return 'X';
  }
  if (room.players.O?.token === playerToken) {
    return 'O';
  }
  throw new AppError('INVALID_PLAYER', 'Invalid player token for this room', 403);
}

/**
 * Strips private player tokens and returns the client-safe {@link PublicRoomState}.
 */
export function toPublicState(room: Room): PublicRoomState {
  return {
    roomId: room.roomId,
    board: [...room.board],
    currentTurn: room.currentTurn,
    status: room.status,
    winner: room.winner,
    playersConnected: {
      X: Boolean(room.players.X?.connected),
      O: Boolean(room.players.O?.connected),
    },
  };
}
