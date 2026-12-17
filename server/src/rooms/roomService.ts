import { randomInt, randomUUID } from 'node:crypto';
import { BOARD_SIZE } from '../engine/constants.js';
import { applyMove } from '../engine/moveValidator.js';
import { AppError } from '../types/errors.js';
import type { CellValue, PlayerSymbol, PublicRoomState, Room, RoomSummary } from '../types/game.js';
import type { IRoomStore } from './roomStore.js';
import {
  assignOrReconnectSeat,
  resolvePlayerName,
  resolvePlayerSymbol,
  toPublicState,
} from './seatAllocator.js';

const ROOM_ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_ID_ATTEMPTS = 5;

function randomSegment(length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += ROOM_ID_ALPHABET[randomInt(0, ROOM_ID_ALPHABET.length)];
  }
  return out;
}

/**
 * Normalizes a user-supplied room identifier by trimming whitespace and uppercasing.
 */
export function normalizeRoomId(roomId: string): string {
  return roomId.trim().toUpperCase();
}

/** Payload returned when a new room is created. */
export interface CreateRoomResult {
  /** Newly generated `XXX-XXX` room identifier. */
  roomId: string;
  /** Secret reconnect token for the room creator (`X`). */
  playerToken: string;
  /** Assigned symbol for the creator (`'X'`). */
  symbol: PlayerSymbol;
}

/** Payload returned when a player joins or reconnects to a room. */
export interface JoinRoomResult {
  /** Normalized `XXX-XXX` room identifier. */
  roomId: string;
  /** Assigned or recovered symbol (`'X'` or `'O'`). */
  symbol: PlayerSymbol;
  /** Secret token for this seat. */
  playerToken: string;
  /** Current client-safe room state. */
  state: PublicRoomState;
}

/**
 * Application service orchestrating room lifecycle, seat assignment, moves, and disconnects.
 */
export class RoomService {
  /**
   * @param store - Storage backend implementing {@link IRoomStore}.
   * @param roomTtlMs - Inactivity TTL in milliseconds before a room expires.
   * @param idGenerator - Optional room ID generator (defaults to `XXX-XXX` via `crypto.randomInt`).
   * @param nowFn - Optional clock function for deterministic testing.
   */
  constructor(
    private readonly store: IRoomStore,
    private readonly roomTtlMs: number,
    private readonly idGenerator: () => string = () => `${randomSegment(3)}-${randomSegment(3)}`,
    private readonly nowFn: () => number = () => Date.now(),
  ) {}

  /**
   * Creates a new game room, assigns the creator to seat `X` (generating a random name if omitted), and persists it.
   */
  createRoom(playerName?: string): CreateRoomResult {
    const now = this.nowFn();
    const cleanName = resolvePlayerName(playerName);
    const roomId = this.generateUniqueRoomId(now);
    const playerToken = randomUUID();

    const room: Room = {
      roomId,
      board: Array<CellValue>(BOARD_SIZE).fill(null),
      players: {
        X: { token: playerToken, connected: false, name: cleanName },
      },
      currentTurn: 'X',
      status: 'waiting',
      winner: null,
      createdAt: now,
      updatedAt: now,
      expiresAt: now + this.roomTtlMs,
    };

    this.store.create(room);
    return { roomId, playerToken, symbol: 'X' };
  }

  /**
   * Returns lightweight metadata for an existing room, or throws `ROOM_NOT_FOUND`.
   */
  getRoomSummary(rawRoomId: string): RoomSummary {
    const room = this.requireRoom(rawRoomId);
    return {
      roomId: room.roomId,
      status: room.status,
      isFull: Boolean(room.players.X && room.players.O),
    };
  }

  /**
   * Deletes an existing room by ID, or throws `ROOM_NOT_FOUND` if it does not exist.
   */
  deleteRoom(rawRoomId: string): void {
    const roomId = normalizeRoomId(rawRoomId);
    const deleted = this.store.delete(roomId);
    if (!deleted) {
      throw new AppError('ROOM_NOT_FOUND', `Room "${roomId}" not found`, 404);
    }
  }

  /**
   * Joins an open `O` seat or reconnects an existing `X`/`O` player using `playerToken`.
   */
  joinRoom(rawRoomId: string, playerToken?: string, playerName?: string): JoinRoomResult {
    const now = this.nowFn();
    const room = this.requireRoom(rawRoomId, now);
    const {
      room: updated,
      symbol,
      playerToken: assignedToken,
    } = assignOrReconnectSeat(room, playerToken, playerName);

    const stamped: Room = {
      ...updated,
      updatedAt: now,
      expiresAt: now + this.roomTtlMs,
    };
    this.store.update(stamped);

    return {
      roomId: stamped.roomId,
      symbol,
      playerToken: assignedToken,
      state: toPublicState(stamped),
    };
  }

  /**
   * Validates and applies a player's move, refreshing the room's activity TTL.
   */
  makeMove(rawRoomId: string, playerToken: string, index: number): PublicRoomState {
    const now = this.nowFn();
    const room = this.requireRoom(rawRoomId, now);
    const symbol = resolvePlayerSymbol(room, playerToken);
    const nextGameState = applyMove(room, symbol, index);

    const stamped: Room = {
      ...room,
      ...nextGameState,
      updatedAt: now,
      expiresAt: now + this.roomTtlMs,
    };
    this.store.update(stamped);

    return toPublicState(stamped);
  }

  /**
   * Marks a player's seat as disconnected and returns the updated public state,
   * or `null` if the room or seat no longer exists.
   */
  disconnectSeat(rawRoomId: string, symbol: PlayerSymbol): PublicRoomState | null {
    const now = this.nowFn();
    const roomId = normalizeRoomId(rawRoomId);
    const room = this.store.get(roomId, now);
    if (!room) {
      return null;
    }

    const seat = room.players[symbol];
    if (!seat) {
      return null;
    }

    const updated: Room = {
      ...room,
      players: {
        ...room.players,
        [symbol]: { ...seat, connected: false },
      },
      updatedAt: now,
      expiresAt: now + this.roomTtlMs,
    };
    this.store.update(updated);

    return toPublicState(updated);
  }

  private requireRoom(rawRoomId: string, now = this.nowFn()): Room {
    const roomId = normalizeRoomId(rawRoomId);
    const room = this.store.get(roomId, now);
    if (!room) {
      throw new AppError('ROOM_NOT_FOUND', `Room "${roomId}" not found`, 404);
    }
    return room;
  }

  private generateUniqueRoomId(now: number): string {
    for (let attempt = 0; attempt < MAX_ID_ATTEMPTS; attempt++) {
      const candidate = this.idGenerator();
      if (!this.store.get(candidate, now)) {
        return candidate;
      }
    }
    throw new Error('Failed to generate a unique room ID');
  }
}
