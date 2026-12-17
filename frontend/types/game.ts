/** Player mark in Tic-Tac-Toe (`X` always moves first). */
export type PlayerSymbol = 'X' | 'O';

/** State of a single cell on the 3×3 board. */
export type CellValue = PlayerSymbol | null;

/** Lifecycle phase of a game room. */
export type GameStatus = 'waiting' | 'in_progress' | 'finished';

/** Outcome of a finished game, or `null` while active. */
export type Winner = PlayerSymbol | 'draw' | null;

/** Machine-readable error codes returned by the backend REST and WebSocket APIs. */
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

/** Authoritative client-safe room state pushed by the backend. */
export interface PublicRoomState {
  /** Readable `XXX-XXX` room identifier. */
  roomId: string;
  /** Flat 9-element array representing the 3×3 board. */
  board: CellValue[];
  /** Symbol of the player whose turn is next. */
  currentTurn: PlayerSymbol;
  /** Current lifecycle status of the match. */
  status: GameStatus;
  /** Final match outcome, or `null` if not finished. */
  winner: Winner;
  /** Live WebSocket connection status for each seat. */
  playersConnected: {
    X: boolean;
    O: boolean;
  };
  /** Display names for each seat (`O` is present once second player joins). */
  playerNames: {
    X: string;
    O?: string;
  };
}

/** Lightweight room metadata returned by `GET /api/rooms/:roomId`. */
export interface RoomSummary {
  /** Normalized `XXX-XXX` room identifier. */
  roomId: string;
  /** Current lifecycle status of the match. */
  status: GameStatus;
  /** True when both `X` and `O` seats are occupied. */
  isFull: boolean;
}

/** Payload returned by `POST /api/rooms`. */
export interface CreateRoomResponse {
  /** Newly generated `XXX-XXX` room identifier. */
  roomId: string;
  /** Secret reconnect token for seat `X`. */
  playerToken: string;
  /** Assigned symbol for the creator (`'X'`). */
  symbol: PlayerSymbol;
}

/** WebSocket messages sent from the browser client to the server. */
export type ClientMessage =
  | {
      type: 'join';
      roomId: string;
      playerToken?: string;
      playerName?: string;
    }
  | {
      type: 'move';
      roomId: string;
      playerToken: string;
      index: number;
    };

/** WebSocket messages pushed from the server to connected clients. */
export type ServerMessage =
  | {
      type: 'joined';
      symbol: PlayerSymbol;
      playerToken: string;
      state: PublicRoomState;
    }
  | {
      type: 'state';
      state: PublicRoomState;
    }
  | {
      type: 'error';
      code: ErrorCode;
      message: string;
    };
