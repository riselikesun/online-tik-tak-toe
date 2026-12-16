import type { CellValue, PlayerSymbol } from '../types/game.js';
import { WINNING_LINES } from './constants.js';

/**
 * Evaluates all 8 {@link WINNING_LINES} and returns the winning {@link PlayerSymbol},
 * or `null` if neither player has three in a row.
 *
 * @param board - Current 9-cell board array.
 */
export function checkWinner(board: readonly CellValue[]): PlayerSymbol | null {
  for (const [a, b, c] of WINNING_LINES) {
    const first = board[a];
    if (first !== undefined && first !== null && first === board[b] && first === board[c]) {
      return first;
    }
  }
  return null;
}

/**
 * Returns `true` when all cells on the board are occupied (non-null).
 *
 * @param board - Current 9-cell board array.
 */
export function isBoardFull(board: readonly CellValue[]): boolean {
  return board.every((cell) => cell !== null);
}
