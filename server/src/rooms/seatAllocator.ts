import { randomInt, randomUUID } from 'node:crypto';
import { AppError } from '../types/errors.js';
import type { PlayerSymbol, PublicRoomState, Room } from '../types/game.js';

const ADJECTIVES = [
  'Swift',
  'Brave',
  'Clever',
  'Neon',
  'Lucky',
  'Cosmic',
  'Bold',
  'Pixel',
] as const;
const NOUNS = ['Fox', 'Owl', 'Tiger', 'Falcon', 'Panda', 'Lynx', 'Hawk', 'Wolf'] as const;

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
 * Generates a readable random player name (e.g. `SwiftFox42`).
 */
export function generateRandomPlayerName(): string {
  const adj = ADJECTIVES[randomInt(0, ADJECTIVES.length)]!;
  const noun = NOUNS[randomInt(0, NOUNS.length)]!;
  const num = randomInt(10, 100);
  return `${adj}${noun}${num}`;
}

/**
 * Sanitizes an optional player name (trimmed, max 24 chars),
 * falling back to a generated random name if missing or blank.
 */
export function resolvePlayerName(raw?: string): string {
  const trimmed = raw?.trim().slice(0, 24) ?? '';
  return trimmed.length > 0 ? trimmed : generateRandomPlayerName();
}

/**
 * Assigns an open `O` seat (generating a random name if omitted) or reconnects
 * an existing `X`/`O` player using their secret `playerToken`.
 *
 * @param room - Current authoritative room record.
 * @param playerToken - Optional secret token presented by the client for refresh recovery.
 * @param playerName - Optional display name for the player.
 * @throws {@link AppError} (`ROOM_FULL`) if both seats are occupied and `playerToken` does not match either.
 */
export function assignOrReconnectSeat(
  room: Room,
  playerToken?: string,
  playerName?: string,
): SeatResult {
  const trimmedName = playerName?.trim().slice(0, 24);
  const nextName = trimmedName && trimmedName.length > 0 ? trimmedName : undefined;

  if (playerToken && room.players.X?.token === playerToken) {
    const updated: Room = {
      ...room,
      players: {
        ...room.players,
        X: {
          ...room.players.X,
          connected: true,
          name: nextName ?? room.players.X.name,
        },
      },
    };
    return { room: updated, symbol: 'X', playerToken };
  }

  if (playerToken && room.players.O?.token === playerToken) {
    const updated: Room = {
      ...room,
      players: {
        ...room.players,
        O: {
          ...room.players.O,
          connected: true,
          name: nextName ?? room.players.O.name,
        },
      },
    };
    return { room: updated, symbol: 'O', playerToken };
  }

  if (!room.players.O) {
    const resolvedName = resolvePlayerName(playerName);
    const newToken = randomUUID();
    const updated: Room = {
      ...room,
      status: room.status === 'waiting' ? 'in_progress' : room.status,
      players: {
        ...room.players,
        O: {
          token: newToken,
          connected: true,
          name: resolvedName,
        },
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
    playerNames: {
      X: room.players.X!.name,
      ...(room.players.O !== undefined ? { O: room.players.O.name } : {}),
    },
  };
}
