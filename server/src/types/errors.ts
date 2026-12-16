export type ErrorCode =
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'NOT_YOUR_TURN'
  | 'INVALID_PLAYER'
  | 'INVALID_INDEX'
  | 'CELL_OCCUPIED'
  | 'GAME_NOT_STARTED'
  | 'GAME_FINISHED'
  | 'INVALID_MESSAGE';

/**
 * Typed domain error carrying a machine-readable ErrorCode and HTTP status.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;

  constructor(code: ErrorCode, message: string, statusCode = 400) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
  }
}
