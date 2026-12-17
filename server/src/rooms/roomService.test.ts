import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppError } from '../types/errors.js';
import { RoomService, normalizeRoomId } from './roomService.js';
import { InMemoryRoomStore } from './roomStore.js';

describe('RoomService', () => {
  it('normalizes roomId by trimming and uppercasing', () => {
    assert.equal(normalizeRoomId('  k7m-4p9 '), 'K7M-4P9');
  });

  it('createRoom generates XXX-XXX roomId and random name when playerName is omitted', () => {
    const store = new InMemoryRoomStore();
    const service = new RoomService(store, 60_000);

    const created = service.createRoom();
    assert.match(created.roomId, /^[A-HJ-NP-Z2-9]{3}-[A-HJ-NP-Z2-9]{3}$/);
    assert.equal(created.symbol, 'X');
    assert.ok(created.playerToken.length > 0);
  });

  it('retries roomId generation on collision and throws after max attempts', () => {
    const store = new InMemoryRoomStore();
    let seq = 0;
    const ids = ['AAA-222', 'AAA-222', 'BBB-333'];
    const service = new RoomService(store, 60_000, () => ids[seq++] ?? 'AAA-222');

    const first = service.createRoom('Suraj');
    assert.equal(first.roomId, 'AAA-222');

    const second = service.createRoom('Alex');
    assert.equal(second.roomId, 'BBB-333');

    const collidingService = new RoomService(store, 60_000, () => 'AAA-222');
    assert.throws(() => collidingService.createRoom('Sam'), /Failed to generate a unique room ID/);
  });

  it('getRoomSummary normalizes ID, reports isFull, and throws ROOM_NOT_FOUND', () => {
    const store = new InMemoryRoomStore();
    const service = new RoomService(store, 60_000);
    const { roomId } = service.createRoom('Suraj');

    assert.deepEqual(service.getRoomSummary(` ${roomId.toLowerCase()} `), {
      roomId,
      status: 'waiting',
      isFull: false,
    });

    service.joinRoom(roomId, undefined, 'Alex'); // O joins
    assert.deepEqual(service.getRoomSummary(roomId), {
      roomId,
      status: 'in_progress',
      isFull: true,
    });

    assert.throws(
      () => service.getRoomSummary('ZZZ-999'),
      (err: unknown) => err instanceof AppError && err.code === 'ROOM_NOT_FOUND',
    );
  });

  it('deleteRoom deletes an existing room and throws ROOM_NOT_FOUND if missing', () => {
    const store = new InMemoryRoomStore();
    const service = new RoomService(store, 60_000);
    const { roomId } = service.createRoom('Suraj');

    service.deleteRoom(roomId.toLowerCase());
    assert.throws(
      () => service.getRoomSummary(roomId),
      (err: unknown) => err instanceof AppError && err.code === 'ROOM_NOT_FOUND',
    );
    assert.throws(
      () => service.deleteRoom(roomId),
      (err: unknown) => err instanceof AppError && err.code === 'ROOM_NOT_FOUND',
    );
  });

  it('makeMove advances game and disconnectSeat marks seat disconnected', () => {
    let now = 1000;
    const store = new InMemoryRoomStore();
    const service = new RoomService(store, 60_000, undefined, () => now);

    const { roomId, playerToken: tokenX } = service.createRoom('Suraj');
    service.joinRoom(roomId, tokenX);
    const { playerToken: tokenO } = service.joinRoom(roomId, undefined, 'Alex');

    now = 5000;
    const afterMove = service.makeMove(roomId, tokenX, 0);
    assert.equal(afterMove.board[0], 'X');
    assert.equal(afterMove.currentTurn, 'O');

    const afterDisconnect = service.disconnectSeat(roomId, 'O');
    assert.deepEqual(afterDisconnect?.playersConnected, { X: true, O: false });

    assert.equal(service.disconnectSeat('ZZZ-999', 'X'), null);

    const { roomId: emptyRoomId } = service.createRoom('Suraj');
    assert.equal(service.disconnectSeat(emptyRoomId, 'O'), null);
    assert.ok(tokenO);
  });
});
