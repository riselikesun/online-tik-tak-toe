const TOKEN_PREFIX = 'ttt_token_';

function tokenKey(roomId: string): string {
  return `${TOKEN_PREFIX}${roomId.trim().toUpperCase()}`;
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
