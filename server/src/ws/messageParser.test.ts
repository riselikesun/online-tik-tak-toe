import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { AppError } from '../types/errors.js';
import { parseClientMessage } from './messageParser.js';

describe('messageParser', () => {
  it('parses valid join messages with and without playerToken', () => {
    assert.deepEqual(parseClientMessage(JSON.stringify({ type: 'join', roomId: 'K7M-4P9' })), {
      type: 'join',
      roomId: 'K7M-4P9',
    });

    assert.deepEqual(
      parseClientMessage(
        JSON.stringify({
          type: 'join',
          roomId: 'K7M-4P9',
          playerToken: 'abc',
          playerName: 'Suraj',
        }),
      ),
      {
        type: 'join',
        roomId: 'K7M-4P9',
        playerToken: 'abc',
        playerName: 'Suraj',
      },
    );
  });

  it('parses valid move messages', () => {
    assert.deepEqual(
      parseClientMessage(
        JSON.stringify({ type: 'move', roomId: 'K7M-4P9', playerToken: 'tok', index: 4 }),
      ),
      {
        type: 'move',
        roomId: 'K7M-4P9',
        playerToken: 'tok',
        index: 4,
      },
    );
  });

  it('rejects malformed JSON and non-object payloads', () => {
    for (const raw of ['{bad json', 'null', '123', '"str"', '[]']) {
      assert.throws(
        () => parseClientMessage(raw),
        (err: unknown) => err instanceof AppError && err.code === 'INVALID_MESSAGE',
      );
    }
  });

  it('rejects invalid join payloads', () => {
    const badPayloads = [
      { type: 'join', roomId: '' },
      { type: 'join', roomId: 123 },
      { type: 'join', roomId: 'K7M-4P9', playerToken: 99 },
      { type: 'join', roomId: 'K7M-4P9', playerName: 123 },
    ];
    for (const payload of badPayloads) {
      assert.throws(
        () => parseClientMessage(JSON.stringify(payload)),
        (err: unknown) => err instanceof AppError && err.code === 'INVALID_MESSAGE',
      );
    }
  });

  it('rejects invalid move payloads and unsupported types', () => {
    const badPayloads = [
      { type: 'move', roomId: '', playerToken: 'tok', index: 0 },
      { type: 'move', roomId: 'K7M-4P9', playerToken: '', index: 0 },
      { type: 'move', roomId: 'K7M-4P9', playerToken: 'tok', index: '0' },
      { type: 'unknown', roomId: 'K7M-4P9' },
    ];
    for (const payload of badPayloads) {
      assert.throws(
        () => parseClientMessage(JSON.stringify(payload)),
        (err: unknown) => err instanceof AppError && err.code === 'INVALID_MESSAGE',
      );
    }
  });
});
