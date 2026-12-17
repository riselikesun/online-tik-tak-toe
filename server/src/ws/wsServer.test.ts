import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { WebSocket, type WebSocketServer, type RawData } from 'ws';
import { createApp } from '../app.js';
import { loadConfig } from '../config.js';
import { RoomService } from '../rooms/roomService.js';
import { InMemoryRoomStore } from '../rooms/roomStore.js';
import type { ServerMessage } from '../types/messages.js';
import { attachWebSocketServer } from './wsServer.js';

function connectWs(url: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.once('open', () => resolve(ws));
    ws.once('error', reject);
  });
}

function nextMessage(ws: WebSocket): Promise<ServerMessage> {
  return new Promise((resolve) => {
    ws.once('message', (data) => {
      resolve(JSON.parse(data.toString()) as ServerMessage);
    });
  });
}

function waitForMessage(
  ws: WebSocket,
  predicate: (msg: ServerMessage) => boolean,
): Promise<ServerMessage> {
  return new Promise((resolve) => {
    const handler = (data: RawData) => {
      const msg = JSON.parse(data.toString()) as ServerMessage;
      if (predicate(msg)) {
        ws.off('message', handler);
        resolve(msg);
      }
    };
    ws.on('message', handler);
  });
}

describe('WebSocket gameplay (wsServer + handlers)', () => {
  let server: Server;
  let wss: WebSocketServer;
  let baseUrl: string;
  let wsUrl: string;
  const openSockets: WebSocket[] = [];

  beforeEach(async () => {
    const store = new InMemoryRoomStore();
    const service = new RoomService(store, 60_000);
    const config = loadConfig({ NODE_ENV: 'test' });
    const app = createApp(service, config);
    server = createServer(app);
    wss = attachWebSocketServer(server, service);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const port = (server.address() as AddressInfo).port;
    baseUrl = `http://127.0.0.1:${port}`;
    wsUrl = `ws://127.0.0.1:${port}/ws`;
  });

  afterEach(async () => {
    for (const s of openSockets.splice(0)) {
      if (s.readyState === WebSocket.OPEN) {
        s.close();
      }
    }
    wss.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  async function createRoomViaRest(): Promise<{ roomId: string; tokenX: string }> {
    const res = await fetch(`${baseUrl}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerName: 'Suraj' }),
    });
    const data = (await res.json()) as { roomId: string; playerToken: string };
    return { roomId: data.roomId, tokenX: data.playerToken };
  }

  it('plays a full 2-player game to X win, rejects invalid moves, and supports refresh + disconnect', async () => {
    const { roomId, tokenX } = await createRoomViaRest();

    const wsX = await connectWs(wsUrl);
    openSockets.push(wsX);
    const xJoinedPromise = nextMessage(wsX);
    wsX.send(JSON.stringify({ type: 'join', roomId, playerToken: tokenX }));
    const xJoined = await xJoinedPromise;
    assert.equal(xJoined.type, 'joined');
    if (xJoined.type === 'joined') {
      assert.equal(xJoined.symbol, 'X');
      assert.equal(xJoined.state.status, 'waiting');
    }

    const wsO = await connectWs(wsUrl);
    openSockets.push(wsO);
    const xSeesStart = waitForMessage(
      wsX,
      (m) => m.type === 'state' && m.state.status === 'in_progress',
    );
    const oJoinedPromise = nextMessage(wsO);
    wsO.send(JSON.stringify({ type: 'join', roomId, playerName: 'Alex' }));
    const oJoined = await oJoinedPromise;
    assert.equal(oJoined.type, 'joined');
    let tokenO = '';
    if (oJoined.type === 'joined') {
      assert.equal(oJoined.symbol, 'O');
      tokenO = oJoined.playerToken;
      assert.equal(oJoined.state.status, 'in_progress');
      assert.equal(oJoined.state.playerNames.O, 'Alex');
    }
    await xSeesStart;

    // Invalid move: O tries to move on X's turn
    const oErrPromise = nextMessage(wsO);
    wsO.send(JSON.stringify({ type: 'move', roomId, playerToken: tokenO, index: 0 }));
    const oErr = await oErrPromise;
    assert.equal(oErr.type, 'error');
    if (oErr.type === 'error') {
      assert.equal(oErr.code, 'NOT_YOUR_TURN');
    }

    // X plays index 0
    const afterX0 = waitForMessage(wsO, (m) => m.type === 'state' && m.state.board[0] === 'X');
    wsX.send(JSON.stringify({ type: 'move', roomId, playerToken: tokenX, index: 0 }));
    await afterX0;

    // Simulate page refresh for X: close old socket and reconnect with tokenX
    const oSeesDisconnect = waitForMessage(
      wsO,
      (m) => m.type === 'state' && m.state.playersConnected.X === false,
    );
    wsX.close();
    await oSeesDisconnect;

    const wsX2 = await connectWs(wsUrl);
    openSockets.push(wsX2);
    const x2JoinedPromise = nextMessage(wsX2);
    wsX2.send(JSON.stringify({ type: 'join', roomId, playerToken: tokenX }));
    const x2Joined = await x2JoinedPromise;
    assert.equal(x2Joined.type, 'joined');
    if (x2Joined.type === 'joined') {
      assert.equal(x2Joined.symbol, 'X');
      assert.equal(x2Joined.state.board[0], 'X');
      assert.equal(x2Joined.state.currentTurn, 'O');
    }

    // Continue game: O(3), X(1), O(4), X(2) -> X wins
    const afterO3 = waitForMessage(wsX2, (m) => m.type === 'state' && m.state.board[3] === 'O');
    wsO.send(JSON.stringify({ type: 'move', roomId, playerToken: tokenO, index: 3 }));
    await afterO3;

    const afterX1 = waitForMessage(wsO, (m) => m.type === 'state' && m.state.board[1] === 'X');
    wsX2.send(JSON.stringify({ type: 'move', roomId, playerToken: tokenX, index: 1 }));
    await afterX1;

    const afterO4 = waitForMessage(wsX2, (m) => m.type === 'state' && m.state.board[4] === 'O');
    wsO.send(JSON.stringify({ type: 'move', roomId, playerToken: tokenO, index: 4 }));
    await afterO4;

    const winStatePromise = waitForMessage(
      wsO,
      (m) => m.type === 'state' && m.state.status === 'finished',
    );
    wsX2.send(JSON.stringify({ type: 'move', roomId, playerToken: tokenX, index: 2 }));
    const winState = await winStatePromise;
    if (winState.type === 'state') {
      assert.equal(winState.state.winner, 'X');
    }
  });

  it('returns INVALID_MESSAGE error on malformed WS payload and cleans up when last socket disconnects', async () => {
    const ws = await connectWs(wsUrl);
    openSockets.push(ws);
    const errPromise = nextMessage(ws);
    ws.send('not-json');
    const msg = await errPromise;
    assert.equal(msg.type, 'error');
    if (msg.type === 'error') {
      assert.equal(msg.code, 'INVALID_MESSAGE');
    }

    const { roomId, tokenX } = await createRoomViaRest();
    const joinedPromise = nextMessage(ws);
    ws.send(JSON.stringify({ type: 'join', roomId, playerToken: tokenX }));
    await joinedPromise;

    const closed = new Promise<void>((resolve) => ws.once('close', () => resolve()));
    ws.close();
    await closed;
  });
});
