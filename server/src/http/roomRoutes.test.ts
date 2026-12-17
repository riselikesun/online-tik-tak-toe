import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createApp } from '../app.js';
import { loadConfig } from '../config.js';
import { RoomService } from '../rooms/roomService.js';
import { InMemoryRoomStore } from '../rooms/roomStore.js';

describe('REST API (roomRoutes + systemRoutes)', () => {
  let server: Server;
  let baseUrl: string;

  beforeEach(async () => {
    const store = new InMemoryRoomStore();
    const service = new RoomService(store, 60_000);
    const config = loadConfig({ NODE_ENV: 'test', ENABLE_SWAGGER: 'true' });
    const app = createApp(service, config);
    server = createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const port = (server.address() as AddressInfo).port;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('GET /api/health returns ok: true and GET /api/docs/ returns 200', async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true });

    const docs = await fetch(`${baseUrl}/api/docs/`);
    assert.equal(docs.status, 200);
  });

  it('POST /api/rooms works without playerName (uses random name)', async () => {
    const res = await fetch(`${baseUrl}/api/rooms`, { method: 'POST' });
    assert.equal(res.status, 201);
    const body = (await res.json()) as { roomId: string; symbol: string };
    assert.match(body.roomId, /^[A-HJ-NP-Z2-9]{3}-[A-HJ-NP-Z2-9]{3}$/);
    assert.equal(body.symbol, 'X');
  });

  it('POST, GET, and DELETE /api/rooms manage room lifecycle', async () => {
    const createRes = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName: 'Suraj' }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      roomId: string;
      playerToken: string;
      symbol: string;
    };
    assert.match(created.roomId, /^[A-HJ-NP-Z2-9]{3}-[A-HJ-NP-Z2-9]{3}$/);
    assert.equal(created.symbol, 'X');
    assert.ok(created.playerToken);

    const getRes = await fetch(`${baseUrl}/api/rooms/${created.roomId.toLowerCase()}`);
    assert.equal(getRes.status, 200);
    assert.deepEqual(await getRes.json(), {
      roomId: created.roomId,
      status: 'waiting',
      isFull: false,
    });

    const delRes = await fetch(`${baseUrl}/api/rooms/${created.roomId}`, { method: 'DELETE' });
    assert.equal(delRes.status, 204);

    const missingRes = await fetch(`${baseUrl}/api/rooms/${created.roomId}`);
    assert.equal(missingRes.status, 404);
    const body = (await missingRes.json()) as { code: string };
    assert.equal(body.code, 'ROOM_NOT_FOUND');
  });

  it('returns 500 INTERNAL_ERROR when an unexpected error occurs', async () => {
    const throwingService = {
      createRoom: () => {
        throw new Error('boom');
      },
      getRoomSummary: () => {
        throw new Error('boom');
      },
      deleteRoom: () => {
        throw new Error('boom');
      },
    } as unknown as RoomService;
    const config = loadConfig({ NODE_ENV: 'production' });
    const errServer = createServer(createApp(throwingService, config));
    await new Promise<void>((resolve) => errServer.listen(0, resolve));
    const port = (errServer.address() as AddressInfo).port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/rooms`, { method: 'POST' });
      assert.equal(res.status, 500);
      const body = (await res.json()) as { code: string };
      assert.equal(body.code, 'INTERNAL_ERROR');
    } finally {
      await new Promise<void>((resolve) => errServer.close(() => resolve()));
    }
  });
});
