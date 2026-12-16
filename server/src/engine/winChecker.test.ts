import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { CellValue } from '../types/game.js';
import { WINNING_LINES } from './constants.js';
import { checkWinner, isBoardFull } from './winChecker.js';

describe('winChecker', () => {
  it('detects all 8 winning lines for both X and O', () => {
    for (const symbol of ['X', 'O'] as const) {
      for (const [a, b, c] of WINNING_LINES) {
        const board: CellValue[] = Array<CellValue>(9).fill(null);
        board[a] = symbol;
        board[b] = symbol;
        board[c] = symbol;
        assert.equal(checkWinner(board), symbol);
      }
    }
  });

  it('returns null when no winning line is present', () => {
    const board: CellValue[] = ['X', 'O', 'X', 'O', 'X', 'O', 'O', 'X', null];
    assert.equal(checkWinner(board), null);
  });

  it('isBoardFull returns false when empty or partially filled', () => {
    assert.equal(isBoardFull(Array<CellValue>(9).fill(null)), false);
    assert.equal(isBoardFull(['X', 'O', null, 'X', 'O', 'X', 'O', 'X', 'O']), false);
  });

  it('isBoardFull returns true when all 9 cells are occupied', () => {
    assert.equal(isBoardFull(['X', 'O', 'X', 'O', 'X', 'O', 'O', 'X', 'O']), true);
  });
});
