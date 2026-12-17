import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearPlayerToken,
  getPlayerName,
  getPlayerToken,
  savePlayerName,
  savePlayerToken,
} from './tokenStorage';

describe('tokenStorage', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('saves, retrieves, and clears player tokens normalized by roomId', () => {
    expect(getPlayerToken('k7m-4p9')).toBeUndefined();

    savePlayerToken(' k7m-4p9 ', 'secret-token-x');
    expect(getPlayerToken('K7M-4P9')).toBe('secret-token-x');
    expect(window.sessionStorage.getItem('ttt_token_K7M-4P9')).toBe('secret-token-x');

    clearPlayerToken('k7m-4p9');
    expect(getPlayerToken('K7M-4P9')).toBeUndefined();
  });

  it('saves and retrieves trimmed player names normalized by roomId', () => {
    expect(getPlayerName('k7m-4p9')).toBeUndefined();

    savePlayerName('k7m-4p9', '   ');
    expect(getPlayerName('K7M-4P9')).toBeUndefined();

    savePlayerName(' k7m-4p9 ', '  Alex  ');
    expect(getPlayerName('K7M-4P9')).toBe('Alex');
  });
});
