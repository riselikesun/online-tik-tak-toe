import { AppError } from '../types/errors.js';
import type { ClientMessage } from '../types/messages.js';

/**
 * Parses and validates an incoming raw WebSocket text payload into a typed {@link ClientMessage}.
 *
 * @param raw - Raw UTF-8 WebSocket frame text.
 * @throws {@link AppError} (`INVALID_MESSAGE`) on malformed JSON or invalid field types.
 */
export function parseClientMessage(raw: string): ClientMessage {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new AppError('INVALID_MESSAGE', 'Malformed JSON payload', 400);
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new AppError('INVALID_MESSAGE', 'Message must be a JSON object', 400);
  }

  const record = parsed as Record<string, unknown>;

  if (record.type === 'join') {
    if (typeof record.roomId !== 'string' || record.roomId.trim().length === 0) {
      throw new AppError('INVALID_MESSAGE', 'join requires a non-empty string roomId', 400);
    }
    if (record.playerToken !== undefined && typeof record.playerToken !== 'string') {
      throw new AppError('INVALID_MESSAGE', 'playerToken must be a string when provided', 400);
    }
    if (record.playerName !== undefined && typeof record.playerName !== 'string') {
      throw new AppError('INVALID_MESSAGE', 'playerName must be a string when provided', 400);
    }
    return {
      type: 'join',
      roomId: record.roomId,
      ...(record.playerToken !== undefined ? { playerToken: record.playerToken } : {}),
      ...(record.playerName !== undefined ? { playerName: record.playerName } : {}),
    };
  }

  if (record.type === 'move') {
    if (typeof record.roomId !== 'string' || record.roomId.trim().length === 0) {
      throw new AppError('INVALID_MESSAGE', 'move requires a non-empty string roomId', 400);
    }
    if (typeof record.playerToken !== 'string' || record.playerToken.length === 0) {
      throw new AppError('INVALID_MESSAGE', 'move requires a non-empty string playerToken', 400);
    }
    if (typeof record.index !== 'number') {
      throw new AppError('INVALID_MESSAGE', 'move requires a numeric index', 400);
    }
    return {
      type: 'move',
      roomId: record.roomId,
      playerToken: record.playerToken,
      index: record.index,
    };
  }

  throw new AppError('INVALID_MESSAGE', 'Unsupported message type', 400);
}
