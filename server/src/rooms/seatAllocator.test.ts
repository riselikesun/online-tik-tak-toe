import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppError } from '../types/errors.js';
import type { CellValue, Room } from '../types/game.js';
import {
  assignOrReconnectSeat,
  generateRandomPlayerName,
  resolvePlayerName,
  resolvePlayerSymbol,
  toPublicState,
} from './seatAllocator.js';

function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    roomId: 'K7M-4P9',
    board: Array<CellValue>(9).fill(null),
    players: {
      X: { token: 'token-x', connected: false, name: 'Suraj' },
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
  it('resolvePlayerName trims, truncates to 24 chars, and generates random name when blank', () => {
    assert.equal(resolvePlayerName('  Suraj  '), 'Suraj');
    assert.equal(resolvePlayerName('A'.repeat(30)).length, 24);
    assert.match(generateRandomPlayerName(), /^[A-Z][a-z]+[A-Z][a-z]+\d{2}$/);
    assert.match(resolvePlayerName('   '), /^[A-Z][a-z]+[A-Z][a-z]+\d{2}$/);
    assert.match(resolvePlayerName(undefined), /^[A-Z][a-z]+[A-Z][a-z]+\d{2}$/);
  });

  it('assigns O to open seat with provided or random name and transitions waiting -> in_progress', () => {
    const room = makeRoom();
    const res = assignOrReconnectSeat(room, undefined, 'Alex');

    assert.equal(res.symbol, 'O');
    assert.ok(res.playerToken.length > 0);
    assert.equal(res.room.status, 'in_progress');
    assert.equal(res.room.players.O?.connected, true);
    assert.equal(res.room.players.O?.name, 'Alex');

    const resRandom = assignOrReconnectSeat(room);
    assert.match(resRandom.room.players.O!.name, /^[A-Z][a-z]+[A-Z][a-z]+\d{2}$/);
  });

  it('keeps non-waiting status when assigning O if status is already in_progress', () => {
    const room = makeRoom({ status: 'in_progress' });
    const res = assignOrReconnectSeat(room, undefined, 'Alex');
    assert.equal(res.symbol, 'O');
    assert.equal(res.room.status, 'in_progress');
  });

  it('reconnects X and O when valid playerToken is provided', () => {
    const room = makeRoom({
      players: {
        X: { token: 'token-x', connected: false, name: 'Suraj' },
        O: { token: 'token-o', connected: false, name: 'Alex' },
      },
      status: 'in_progress',
    });

    const resX = assignOrReconnectSeat(room, 'token-x');
    assert.equal(resX.symbol, 'X');
    assert.equal(resX.room.players.X?.connected, true);
    assert.equal(resX.room.players.X?.name, 'Suraj');

    const resO = assignOrReconnectSeat(room, 'token-o', 'Alex Updated');
    assert.equal(resO.symbol, 'O');
    assert.equal(resO.room.players.O?.connected, true);
    assert.equal(resO.room.players.O?.name, 'Alex Updated');
  });

  it('throws ROOM_FULL when both seats are taken and token does not match', () => {
    const room = makeRoom({
      players: {
        X: { token: 'token-x', connected: true, name: 'Suraj' },
        O: { token: 'token-o', connected: true, name: 'Alex' },
      },
      status: 'in_progress',
    });

    assert.throws(
      () => assignOrReconnectSeat(room, 'unknown-token', 'Guest'),
      (err: unknown) => err instanceof AppError && err.code === 'ROOM_FULL',
    );
  });

  it('resolvePlayerSymbol identifies X, O, and rejects invalid tokens', () => {
    const room = makeRoom({
      players: {
        X: { token: 'token-x', connected: true, name: 'Suraj' },
        O: { token: 'token-o', connected: true, name: 'Alex' },
      },
    });

    assert.equal(resolvePlayerSymbol(room, 'token-x'), 'X');
    assert.equal(resolvePlayerSymbol(room, 'token-o'), 'O');
    assert.throws(
      () => resolvePlayerSymbol(room, 'bad'),
      (err: unknown) => err instanceof AppError && err.code === 'INVALID_PLAYER',
    );
  });

  it('toPublicState strips private tokens and reports connection flags and names', () => {
    const room = makeRoom({
      players: {
        X: { token: 'secret-x', connected: true, name: 'Suraj' },
      },
    });
    const pub = toPublicState(room);
    assert.equal('players' in pub, false);
    assert.deepEqual(pub.playersConnected, { X: true, O: false });
    assert.deepEqual(pub.playerNames, { X: 'Suraj' });

    const both = toPublicState({
      ...room,
      players: {
        X: { token: 'secret-x', connected: true, name: 'Suraj' },
        O: { token: 'secret-o', connected: true, name: 'Alex' },
      },
    });
    assert.deepEqual(both.playerNames, { X: 'Suraj', O: 'Alex' });
  });
});
