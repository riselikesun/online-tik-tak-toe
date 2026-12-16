import type { ErrorCode } from './errors.js';
import type { PlayerSymbol, PublicRoomState } from './game.js';

export type ClientMessage =
  | {
      type: 'join';
      roomId: string;
      playerToken?: string;
    }
  | {
      type: 'move';
      roomId: string;
      playerToken: string;
      index: number;
    };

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
