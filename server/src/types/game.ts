export type PlayerSymbol = 'X' | 'O';
export type CellValue = PlayerSymbol | null;
export type GameStatus = 'waiting' | 'in_progress' | 'finished';
export type Winner = PlayerSymbol | 'draw' | null;

export interface PlayerSeat {
  token: string;
  connected: boolean;
}

export interface Room {
  roomId: string;
  board: CellValue[];
  players: {
    X?: PlayerSeat;
    O?: PlayerSeat;
  };
  currentTurn: PlayerSymbol;
  status: GameStatus;
  winner: Winner;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

export interface PublicRoomState {
  roomId: string;
  board: CellValue[];
  currentTurn: PlayerSymbol;
  status: GameStatus;
  winner: Winner;
  playersConnected: {
    X: boolean;
    O: boolean;
  };
}

export interface RoomSummary {
  roomId: string;
  status: GameStatus;
  isFull: boolean;
}

