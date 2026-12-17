import type { CreateRoomResponse, ErrorCode } from '@/types/game';

const DEFAULT_API_URL = 'http://localhost:4000';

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
