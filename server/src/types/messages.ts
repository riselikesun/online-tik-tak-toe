import type { ErrorCode } from './errors.js';
import type { PlayerSymbol, PublicRoomState } from './game.js';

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
