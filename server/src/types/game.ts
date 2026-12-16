/** Player mark in Tic-Tac-Toe (`X` always moves first). */
export type PlayerSymbol = 'X' | 'O';

/** State of a single cell on the 3×3 board. */
export type CellValue = PlayerSymbol | null;

/** Lifecycle phase of a game room. */
export type GameStatus = 'waiting' | 'in_progress' | 'finished';

/** Outcome of a finished game, or `null` while still active. */
export type Winner = PlayerSymbol | 'draw' | null;

/** Server-side seat record holding a player's private reconnect token. */
export interface PlayerSeat {
  /** Secret token used to reclaim this seat on page refresh. */
  token: string;
  /** Whether the player currently has an open WebSocket connection. */
  connected: boolean;
}

/** Authoritative server-side room state. */
export interface Room {
  /** Readable `XXX-XXX` room identifier. */
  roomId: string;
  /** Flat 9-element array representing the 3×3 board. */
  board: CellValue[];
  /** Occupied seats keyed by player symbol. */
  players: {
    X?: PlayerSeat;
    O?: PlayerSeat;
  };
  /** Symbol of the player whose turn is next. */
  currentTurn: PlayerSymbol;
  /** Current lifecycle status of the match. */
  status: GameStatus;
  /** Final match outcome, or `null` if not finished. */
  winner: Winner;
  /** Unix epoch timestamp (ms) when the room was created. */
  createdAt: number;
  /** Unix epoch timestamp (ms) of the last activity in the room. */
  updatedAt: number;
  /** Unix epoch timestamp (ms) when the room expires if inactive. */
  expiresAt: number;
}

/** Client-safe room state broadcast over WebSockets (never includes `token` secrets). */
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
