import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppError } from '../types/errors.js';
import type { CellValue, GameState } from '../types/game.js';
import { applyMove, validateMove } from './moveValidator.js';

function makeGameState(overrides: Partial<GameState> = {}): GameState {
  return {
    board: Array<CellValue>(9).fill(null),
    currentTurn: 'X',
    status: 'in_progress',
    winner: null,
    ...overrides,
  };
}

describe('moveValidator', () => {
  it('rejects move when game is waiting for opponent', () => {
    const game = makeGameState({ status: 'waiting' });
    assert.throws(
      () => validateMove(game, 'X', 0),
      (err: unknown) => err instanceof AppError && err.code === 'GAME_NOT_STARTED',
    );
  });

  it('rejects move when game is already finished', () => {
    const game = makeGameState({ status: 'finished', winner: 'X' });
    assert.throws(
      () => validateMove(game, 'X', 0),
      (err: unknown) => err instanceof AppError && err.code === 'GAME_FINISHED',
    );
  });

  it('rejects move when it is not the player turn', () => {
    const game = makeGameState({ currentTurn: 'X' });
    assert.throws(
      () => validateMove(game, 'O', 0),
      (err: unknown) => err instanceof AppError && err.code === 'NOT_YOUR_TURN',
    );
  });

  it('rejects invalid cell indices', () => {
    const game = makeGameState();
    for (const badIndex of [-1, 9, 1.5, Number.NaN]) {
      assert.throws(
        () => validateMove(game, 'X', badIndex),
        (err: unknown) => err instanceof AppError && err.code === 'INVALID_INDEX',
      );
    }
  });

  it('rejects move on an already occupied cell', () => {
    const board = Array<CellValue>(9).fill(null);
    board[4] = 'X';
    const game = makeGameState({ board, currentTurn: 'O' });
    assert.throws(
      () => validateMove(game, 'O', 4),
      (err: unknown) => err instanceof AppError && err.code === 'CELL_OCCUPIED',
    );
  });

  it('applies valid move and toggles turn X -> O -> X without mutating input board', () => {
    const game1 = makeGameState({ currentTurn: 'X' });
    const game2 = applyMove(game1, 'X', 0);

    assert.equal(game1.board[0], null);
    assert.equal(game2.board[0], 'X');
    assert.equal(game2.currentTurn, 'O');
    assert.equal(game2.status, 'in_progress');
    assert.equal(game2.winner, null);

    const game3 = applyMove(game2, 'O', 4);
    assert.equal(game3.board[4], 'O');
    assert.equal(game3.currentTurn, 'X');
  });

  it('marks game finished with winner when a winning move is made', () => {
    const game = makeGameState({
      board: ['X', 'X', null, 'O', 'O', null, null, null, null],
      currentTurn: 'X',
    });
    const next = applyMove(game, 'X', 2);
    assert.equal(next.status, 'finished');
    assert.equal(next.winner, 'X');
  });

  it('marks game finished with draw on 9th non-winning move', () => {
    const game = makeGameState({
      board: ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', null],
      currentTurn: 'X',
    });
    const next = applyMove(game, 'X', 8);
    assert.equal(next.status, 'finished');
    assert.equal(next.winner, 'draw');
  });
});
