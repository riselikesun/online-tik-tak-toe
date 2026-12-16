/** Machine-readable error codes returned by REST and WebSocket endpoints. */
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
 * Typed domain error carrying a machine-readable {@link ErrorCode} and HTTP status code.
 */
export class AppError extends Error {
  /** Machine-readable domain error identifier. */
  readonly code: ErrorCode;
  /** HTTP status code mapped by the Express error middleware. */
  readonly statusCode: number;

  /**
   * @param code - Machine-readable {@link ErrorCode}.
   * @param message - Human-readable error description.
   * @param statusCode - HTTP status code (defaults to `400`).
   */
  constructor(code: ErrorCode, message: string, statusCode = 400) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
  }
}
