const TOKEN_PREFIX = 'ttt_token_';
const NAME_PREFIX = 'ttt_name_';

function tokenKey(roomId: string): string {
  return `${TOKEN_PREFIX}${roomId.trim().toUpperCase()}`;
}

function nameKey(roomId: string): string {
  return `${NAME_PREFIX}${roomId.trim().toUpperCase()}`;
}

/**
 * Persists a player's secret seat token in `sessionStorage` (scoped per browser tab)
 * so refreshing the page recovers their seat without colliding with other tabs.
 *
 * @param roomId - Room identifier (`XXX-XXX`).
 * @param playerToken - Secret seat token issued by the backend.
 */
export function savePlayerToken(roomId: string, playerToken: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.sessionStorage.setItem(tokenKey(roomId), playerToken);
}

/**
 * Retrieves the stored seat token for `roomId` from `sessionStorage`, or `undefined` if absent.
 *
 * @param roomId - Room identifier (`XXX-XXX`).
 */
export function getPlayerToken(roomId: string): string | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  return window.sessionStorage.getItem(tokenKey(roomId)) ?? undefined;
}

/**
 * Removes the stored seat token for `roomId` from `sessionStorage`.
 *
 * @param roomId - Room identifier (`XXX-XXX`).
 */
export function clearPlayerToken(roomId: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  window.sessionStorage.removeItem(tokenKey(roomId));
}

/**
 * Persists an optional display name in `sessionStorage` for `roomId` so a joining
 * player's name is forwarded when opening the WebSocket connection.
 */
export function savePlayerName(roomId: string, playerName: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  const trimmed = playerName.trim();
  if (trimmed) {
    window.sessionStorage.setItem(nameKey(roomId), trimmed);
  }
}

/**
 * Retrieves the stored display name for `roomId` from `sessionStorage`, or `undefined` if absent.
 */
export function getPlayerName(roomId: string): string | undefined {
  if (typeof window === 'undefined') {
    return undefined;
  }
  return window.sessionStorage.getItem(nameKey(roomId)) ?? undefined;
}
