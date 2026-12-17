import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createRoom, getApiBaseUrl } from './api';

describe('api (createRoom)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('uses NEXT_PUBLIC_API_URL when set and falls back to localhost:4000', () => {
    expect(getApiBaseUrl()).toBe('http://localhost:4000');

    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example.com');
    expect(getApiBaseUrl()).toBe('https://api.example.com');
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
});
