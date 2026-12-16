import { AppError } from '../types/errors.js';
import type { GameState, PlayerSymbol } from '../types/game.js';
import { BOARD_SIZE } from './constants.js';
import { checkWinner, isBoardFull } from './winChecker.js';

/**
 * Validates that a player's move is legal against the current {@link GameState}.
 *
 * @param game - Current Tic-Tac-Toe game state.
 * @param symbol - Symbol of the player attempting the move (`'X'` | `'O'`).
 * @param index - Target board cell index (`0`–`8`).
 * @throws {@link AppError} (`GAME_NOT_STARTED`, `GAME_FINISHED`, `NOT_YOUR_TURN`, `INVALID_INDEX`, or `CELL_OCCUPIED`).
 */
export function validateMove(game: GameState, symbol: PlayerSymbol, index: number): void {
  if (game.status === 'waiting') {
    throw new AppError('GAME_NOT_STARTED', 'Waiting for opponent to join', 400);
  }
  if (game.status === 'finished') {
    throw new AppError('GAME_FINISHED', 'Game has already finished', 400);
  }
  if (game.currentTurn !== symbol) {
    throw new AppError('NOT_YOUR_TURN', `It is ${game.currentTurn}'s turn`, 400);
  }
  if (!Number.isInteger(index) || index < 0 || index >= BOARD_SIZE) {
    throw new AppError('INVALID_INDEX', 'Cell index must be an integer between 0 and 8', 400);
  }
  if (game.board[index] !== null) {
    throw new AppError('CELL_OCCUPIED', 'Cell is already occupied', 400);
  }
}

/**
 * Validates and applies a move, returning an updated immutable {@link GameState} snapshot
 * with updated `board`, `status`, `winner`, and `currentTurn`.
 *
 * @param game - Current Tic-Tac-Toe game state.
 * @param symbol - Symbol of the player making the move.
 * @param index - Target board cell index (`0`–`8`).
 */
export function applyMove(game: GameState, symbol: PlayerSymbol, index: number): GameState {
  validateMove(game, symbol, index);

  const nextBoard = [...game.board];
  nextBoard[index] = symbol;

  const winner = checkWinner(nextBoard);
  if (winner !== null) {
    return {
      ...game,
      board: nextBoard,
      status: 'finished',
      winner,
    };
  }

  if (isBoardFull(nextBoard)) {
    return {
      ...game,
      board: nextBoard,
      status: 'finished',
      winner: 'draw',
    };
  }

  return {
    ...game,
    board: nextBoard,
    status: 'in_progress',
    currentTurn: symbol === 'X' ? 'O' : 'X',
  };
}
