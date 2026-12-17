import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppError } from '../types/errors.js';
import type { CellValue, Room } from '../types/game.js';
import { InMemoryRoomStore } from './roomStore.js';

function makeRoom(roomId: string, expiresAt: number): Room {
  return {
    roomId,
    board: Array<CellValue>(9).fill(null),
    players: { X: { token: 'tx', connected: false, name: 'Suraj' } },
    currentTurn: 'X',
    status: 'waiting',
    winner: null,
    createdAt: 0,
    updatedAt: 0,
    expiresAt,
  };
}

describe('InMemoryRoomStore', () => {
  it('creates, retrieves, updates, and deletes rooms by roomId', () => {
    const store = new InMemoryRoomStore();
    const room = makeRoom('K7M-4P9', 120_000);
    store.create(room);

    assert.deepEqual(store.get('K7M-4P9', 10_000), room);

    const updated = { ...room, status: 'in_progress' as const, expiresAt: 180_000 };
    store.update(updated);
    assert.deepEqual(store.get('K7M-4P9', 10_000), updated);

    assert.equal(store.delete('K7M-4P9'), true);
    assert.equal(store.delete('K7M-4P9'), false);
    assert.equal(store.get('K7M-4P9', 10_000), undefined);
  });

  it('throws on duplicate create() and missing update()', () => {
    const store = new InMemoryRoomStore();
    const room = makeRoom('K7M-4P9', 120_000);
    store.create(room);

    assert.throws(() => store.create(room), /already exists/);
    assert.throws(
      () => store.update(makeRoom('ZZZ-999', 120_000)),
      (err: unknown) => err instanceof AppError && err.code === 'ROOM_NOT_FOUND',
    );
  });

  it('performs lazy expiration on get() when now > expiresAt', () => {
    const store = new InMemoryRoomStore();
    store.create(makeRoom('ABC-234', 60_000));

    assert.ok(store.get('ABC-234', 60_000));
    assert.equal(store.get('ABC-234', 60_001), undefined);
    assert.equal(store.get('ABC-234', 10_000), undefined);
  });

  it('cleanupExpired() evicts only expired buckets and handles bucket moves on update()', () => {
    const store = new InMemoryRoomStore();
    const roomA = makeRoom('AAA-222', 60_000); // bucket 1
    const roomB = makeRoom('BBB-333', 90_000); // bucket 1
    const roomC = makeRoom('CCC-444', 300_000); // bucket 5

    store.create(roomA);
    store.create(roomB);
    store.create(roomC);

    // Move roomB to a later bucket (bucket 4)
    store.update({ ...roomB, expiresAt: 240_000 });
    // Re-updating in the same bucket preserves bucket entry
    store.update({ ...roomB, expiresAt: 245_000 });

    // At t = 70_000 (bucket 1), only roomA is expired; roomB (bucket 4) & roomC (bucket 5) remain
    const removed = store.cleanupExpired(70_000);
    assert.equal(removed, 1);
    assert.equal(store.get('AAA-222', 70_000), undefined);
    assert.ok(store.get('BBB-333', 70_000));
    assert.ok(store.get('CCC-444', 70_000));
  });

  it('cleanupExpired() skips rooms in currentBucket whose expiresAt >= now', () => {
    const store = new InMemoryRoomStore();
    store.create(makeRoom('AAA-222', 65_000)); // bucket 1
    store.create(makeRoom('BBB-333', 110_000)); // bucket 1

    const removed = store.cleanupExpired(80_000); // bucket 1
    assert.equal(removed, 1);
    assert.equal(store.get('AAA-222', 80_000), undefined);
    assert.ok(store.get('BBB-333', 80_000));
  });

  it('handles empty store, exact expiresAt boundary, shared-bucket delete, and idempotent cleanup', () => {
    const store = new InMemoryRoomStore();
    assert.equal(store.cleanupExpired(100_000), 0);

    // Two rooms sharing bucket 1
    store.create(makeRoom('AAA-222', 60_000));
    store.create(makeRoom('BBB-333', 75_000));

    // Deleting AAA-222 must preserve BBB-333 in the same bucket
    assert.equal(store.delete('AAA-222'), true);
    assert.ok(store.get('BBB-333', 10_000));

    // Exact boundary: now === expiresAt is NOT expired; now === expiresAt + 1 IS expired
    assert.equal(store.cleanupExpired(75_000), 0);
    assert.equal(store.cleanupExpired(75_001), 1);

    // Second sweep at same timestamp removes nothing (buckets cleaned up)
    assert.equal(store.cleanupExpired(75_001), 0);
  });
});
