import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createRoom, extractRoomId, getApiBaseUrl, getRoomSummary } from './api';

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('uses NEXT_PUBLIC_API_URL when set and falls back to localhost:4000', () => {
    expect(getApiBaseUrl()).toBe('http://localhost:4000');

    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.com');
    expect(getApiBaseUrl()).toBe('https://api.example.com');
  });

  it('extractRoomId parses direct codes and invite URLs, and rejects invalid inputs', () => {
    expect(extractRoomId('  k7m-4p9  ')).toBe('K7M-4P9');
    expect(extractRoomId('http://localhost:3000/room/k7m-4p9')).toBe('K7M-4P9');
    expect(extractRoomId('https://ttt.example.com/room/K7M-4P9?ref=1')).toBe('K7M-4P9');
    expect(extractRoomId('/room/k7m-4p9')).toBe('K7M-4P9');

    expect(extractRoomId('')).toBeNull();
    expect(extractRoomId('   ')).toBeNull();
    expect(extractRoomId('invalid')).toBeNull();
    expect(extractRoomId('http://[bad-url]/room/K7M-4P9')).toBeNull();
  });

  it('createRoom posts optional trimmed playerName and returns room payload', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        roomId: 'K7M-4P9',
        playerToken: 'tok-x',
        symbol: 'X',
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const result = await createRoom('  Suraj  ');
    expect(result).toEqual({
      roomId: 'K7M-4P9',
      playerToken: 'tok-x',
      symbol: 'X',
    });
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:4000/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName: 'Suraj' }),
    });
  });

  it('createRoom sends empty object when playerName is blank or omitted', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        roomId: 'K7M-4P9',
        playerToken: 'tok-x',
        symbol: 'X',
      }),
    });
    vi.stubGlobal('fetch', mockFetch);

    await createRoom('   ');
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:4000/api/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
  });

  it('createRoom throws ApiError with server message or fallback on non-ok response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({ message: 'Too many requests' }),
      }),
    );

    await expect(createRoom('Suraj')).rejects.toMatchObject({
      name: 'ApiError',
      status: 429,
      message: 'Too many requests',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error('not json');
        },
      }),
    );

    await expect(createRoom()).rejects.toBeInstanceOf(ApiError);
  });

  it('getRoomSummary returns summary on 200 and throws ApiError on 404', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ roomId: 'K7M-4P9', status: 'waiting', isFull: false }),
    });
    vi.stubGlobal('fetch', mockFetch);

    const summary = await getRoomSummary('k7m-4p9');
    expect(summary).toEqual({ roomId: 'K7M-4P9', status: 'waiting', isFull: false });
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:4000/api/rooms/K7M-4P9');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ code: 'ROOM_NOT_FOUND', message: 'Room "ZZZ-999" not found' }),
      }),
    );

    await expect(getRoomSummary('ZZZ-999')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      code: 'ROOM_NOT_FOUND',
    });
  });
});
