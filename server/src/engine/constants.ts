/** Total number of cells on a 3×3 Tic-Tac-Toe board. */
export const BOARD_SIZE = 9;

/** All 8 winning 3-in-a-row index triplets (3 rows, 3 columns, 2 diagonals). */
export const WINNING_LINES: readonly [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];
