import type { CreateRoomResponse, ErrorCode, RoomSummary } from '@/types/game';

const DEFAULT_API_URL = 'http://localhost:4000';
const ROOM_ID_PATTERN = /^[A-HJ-NP-Z2-9]{3}-[A-HJ-NP-Z2-9]{3}$/;

/**
 * Returns the configured backend HTTP base URL.
 */
export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL?.trim() || DEFAULT_API_URL;
}

/**
 * Typed HTTP error returned by the Tic-Tac-Toe REST API.
 */
export class ApiError extends Error {
  /** HTTP status code returned by the server. */
  readonly status: number;
  /** Optional machine-readable backend {@link ErrorCode}. */
  readonly code?: ErrorCode;

  constructor(message: string, status: number, code?: ErrorCode) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Extracts and normalizes a `XXX-XXX` room ID from either a raw code
 * (e.g. `"k7m-4p9"`) or a full invite URL (e.g. `"https://host/room/K7M-4P9"`).
 *
 * @returns Normalized `XXX-XXX` room ID, or `null` if the input is invalid.
 */
export function extractRoomId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  let candidate = trimmed;
  if (trimmed.includes('/')) {
    try {
      const url = new URL(trimmed.startsWith('http') ? trimmed : `https://placeholder/${trimmed}`);
      const segments = url.pathname.split('/').filter(Boolean);
      candidate = segments[segments.length - 1] ?? '';
    } catch {
      return null;
    }
  }

  const normalized = candidate.trim().toUpperCase();
  return ROOM_ID_PATTERN.test(normalized) ? normalized : null;
}

/**
 * Creates a new Tic-Tac-Toe game room on the backend (`POST /api/rooms`).
 *
 * @param playerName - Optional display name for seat `X` (backend generates a random name if blank).
 * @returns Newly created `roomId`, secret `playerToken`, and assigned `symbol` (`'X'`).
 * @throws {@link ApiError} if the server responds with a non-2xx status.
 */
export async function createRoom(playerName?: string): Promise<CreateRoomResponse> {
  const trimmedName = playerName?.trim();
  const response = await fetch(`${getApiBaseUrl()}/api/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(trimmedName ? { playerName: trimmedName } : {}),
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as {
      code?: ErrorCode;
      message?: string;
    };
    throw new ApiError(
      payload.message ?? `Failed to create room (${response.status})`,
      response.status,
      payload.code,
    );
  }

  return (await response.json()) as CreateRoomResponse;
}

/**
 * Fetches lightweight room metadata (`GET /api/rooms/:roomId`) to validate
 * that a room exists and check if it is full before joining.
 *
 * @param roomId - Normalized `XXX-XXX` room identifier.
 * @throws {@link ApiError} (`404 ROOM_NOT_FOUND` or server error).
 */
export async function getRoomSummary(roomId: string): Promise<RoomSummary> {
  const normalized = roomId.trim().toUpperCase();
  const response = await fetch(`${getApiBaseUrl()}/api/rooms/${encodeURIComponent(normalized)}`);

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as {
      code?: ErrorCode;
      message?: string;
    };
    throw new ApiError(
      payload.message ?? `Failed to fetch room (${response.status})`,
      response.status,
      payload.code,
    );
  }

  return (await response.json()) as RoomSummary;
}
