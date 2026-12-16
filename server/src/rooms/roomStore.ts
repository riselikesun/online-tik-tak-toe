import { AppError } from '../types/errors.js';
import type { Room } from '../types/game.js';

const BUCKET_MS = 60_000;

/**
 * Storage abstraction for persisting, updating, and expiring game rooms.
 * Allows swapping the in-memory store for Redis or SQL without changing service logic.
 */
export interface IRoomStore {
  /** Retrieves a non-expired room by ID, or `undefined` if missing or expired. */
  get(roomId: string, now?: number): Room | undefined;
  /** Inserts a new room, throwing if `room.roomId` already exists. */
  create(room: Room): void;
  /** Updates an existing room and refreshes its expiration index. */
  update(room: Room): void;
  /** Deletes a room by ID, returning `true` if it existed. */
  delete(roomId: string): boolean;
  /** Evicts expired rooms as of `now` and returns the count removed. */
  cleanupExpired(now?: number): number;
}

function toMinuteBucket(timestampMs: number): number {
  return Math.floor(timestampMs / BUCKET_MS);
}

/**
 * In-memory {@link IRoomStore} using an explicit `expiresAt` 1-minute time-bucket index
 * for `O(k)` expiration sweeps (never scanning active future-bucket rooms) and `O(1)` lazy expiration.
 */
export class InMemoryRoomStore implements IRoomStore {
  private readonly rooms = new Map<string, Room>();
  private readonly buckets = new Map<number, Set<string>>();
  private readonly roomBucket = new Map<string, number>();

  /**
   * Returns the room if present and not expired as of `now`; otherwise deletes it lazily and returns `undefined`.
   */
  get(roomId: string, now = Date.now()): Room | undefined {
    const room = this.rooms.get(roomId);
    if (!room) {
      return undefined;
    }
    if (now > room.expiresAt) {
      this.delete(roomId);
      return undefined;
    }
    return room;
  }

  /**
   * Inserts a brand-new {@link Room} and indexes its expiration bucket.
   *
   * @throws Error if a room with `room.roomId` already exists.
   */
  create(room: Room): void {
    if (this.rooms.has(room.roomId)) {
      throw new Error(`Room "${room.roomId}" already exists`);
    }
    this.upsert(room);
  }

  /**
   * Updates an existing {@link Room} (e.g. on join, move, or disconnect) and refreshes its expiration bucket.
   *
   * @throws {@link AppError} (`ROOM_NOT_FOUND`) if the room does not exist.
   */
  update(room: Room): void {
    if (!this.rooms.has(room.roomId)) {
      throw new AppError('ROOM_NOT_FOUND', `Room "${room.roomId}" not found`, 404);
    }
    this.upsert(room);
  }

  /**
   * Removes a room and its expiration-bucket index entry.
   */
  delete(roomId: string): boolean {
    const existed = this.rooms.delete(roomId);
    const bucket = this.roomBucket.get(roomId);
    if (bucket !== undefined) {
      this.removeFromBucket(bucket, roomId);
      this.roomBucket.delete(roomId);
    }
    return existed;
  }

  /**
   * Sweeps only buckets up to `now`'s minute bucket and deletes rooms whose `expiresAt < now`.
   */
  cleanupExpired(now = Date.now()): number {
    const currentBucket = toMinuteBucket(now);
    let removed = 0;

    for (const [bucket, roomIds] of this.buckets.entries()) {
      if (bucket > currentBucket) {
        continue;
      }
      for (const roomId of [...roomIds]) {
        const room = this.rooms.get(roomId)!;
        if (now > room.expiresAt) {
          this.delete(roomId);
          removed++;
        }
      }
    }

    return removed;
  }

  private upsert(room: Room): void {
    this.rooms.set(room.roomId, room);

    const newBucket = toMinuteBucket(room.expiresAt);
    const oldBucket = this.roomBucket.get(room.roomId);

    if (oldBucket !== newBucket) {
      if (oldBucket !== undefined) {
        this.removeFromBucket(oldBucket, room.roomId);
      }
      this.addToBucket(newBucket, room.roomId);
      this.roomBucket.set(room.roomId, newBucket);
    }
  }

  private addToBucket(bucket: number, roomId: string): void {
    let set = this.buckets.get(bucket);
    if (!set) {
      set = new Set<string>();
      this.buckets.set(bucket, set);
    }
    set.add(roomId);
  }

  private removeFromBucket(bucket: number, roomId: string): void {
    const set = this.buckets.get(bucket)!;
    set.delete(roomId);
    if (set.size === 0) {
      this.buckets.delete(bucket);
    }
  }
}
