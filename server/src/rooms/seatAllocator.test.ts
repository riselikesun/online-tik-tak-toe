import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppError } from '../types/errors.js';
import type { CellValue, Room } from '../types/game.js';
import { assignOrReconnectSeat, resolvePlayerSymbol, toPublicState } from './seatAllocator.js';

function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    roomId: 'K7M-4P9',
    board: Array<CellValue>(9).fill(null),
    players: {
      X: { token: 'token-x', connected: false },
    },
    currentTurn: 'X',
    status: 'waiting',
    winner: null,
    createdAt: 1000,
    updatedAt: 1000,
    expiresAt: 5000,
    ...overrides,
  };
}

describe('seatAllocator', () => {
  it('assigns O to open seat and transitions waiting -> in_progress', () => {
    const room = makeRoom();
    const res = assignOrReconnectSeat(room);

    assert.equal(res.symbol, 'O');
    assert.ok(res.playerToken.length > 0);
    assert.equal(res.room.status, 'in_progress');
    assert.equal(res.room.players.O?.connected, true);
  });

  it('keeps non-waiting status when assigning O if status is already in_progress', () => {
    const room = makeRoom({ status: 'in_progress' });
    const res = assignOrReconnectSeat(room);
    assert.equal(res.symbol, 'O');
    assert.equal(res.room.status, 'in_progress');
  });

  it('reconnects X and O when valid playerToken is provided', () => {
    const room = makeRoom({
      players: {
        X: { token: 'token-x', connected: false },
        O: { token: 'token-o', connected: false },
      },
      status: 'in_progress',
    });

    const resX = assignOrReconnectSeat(room, 'token-x');
    assert.equal(resX.symbol, 'X');
    assert.equal(resX.room.players.X?.connected, true);

    const resO = assignOrReconnectSeat(room, 'token-o');
    assert.equal(resO.symbol, 'O');
    assert.equal(resO.room.players.O?.connected, true);
  });

  it('throws ROOM_FULL when both seats are taken and token does not match', () => {
    const room = makeRoom({
      players: {
        X: { token: 'token-x', connected: true },
        O: { token: 'token-o', connected: true },
      },
      status: 'in_progress',
    });

    assert.throws(
      () => assignOrReconnectSeat(room, 'unknown-token'),
      (err: unknown) => err instanceof AppError && err.code === 'ROOM_FULL',
    );
  });

  it('resolvePlayerSymbol identifies X, O, and rejects invalid tokens', () => {
    const room = makeRoom({
      players: {
        X: { token: 'token-x', connected: true },
        O: { token: 'token-o', connected: true },
      },
    });

    assert.equal(resolvePlayerSymbol(room, 'token-x'), 'X');
    assert.equal(resolvePlayerSymbol(room, 'token-o'), 'O');
    assert.throws(
      () => resolvePlayerSymbol(room, 'bad'),
      (err: unknown) => err instanceof AppError && err.code === 'INVALID_PLAYER',
    );
  });

  it('toPublicState strips private tokens and reports connection flags', () => {
    const room = makeRoom({
      players: {
        X: { token: 'secret-x', connected: true },
      },
    });
    const pub = toPublicState(room);
    assert.equal('players' in pub, false);
    assert.deepEqual(pub.playersConnected, { X: true, O: false });
  });
});
