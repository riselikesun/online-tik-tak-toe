import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseBoolean, parseNodeEnv, parseOrigins, parsePositiveInt } from './envParsers.js';

describe('envParsers', () => {
  it('parsePositiveInt returns fallback for undefined or blank strings', () => {
    assert.equal(parsePositiveInt('PORT', undefined, 4000), 4000);
    assert.equal(parsePositiveInt('PORT', '   ', 4000), 4000);
  });

  it('parsePositiveInt parses valid positive integers', () => {
    assert.equal(parsePositiveInt('PORT', '8080', 4000), 8080);
  });

  it('parsePositiveInt throws on non-integer, zero, negative, or NaN values', () => {
    for (const bad of ['abc', '0', '-5', '3.14']) {
      assert.throws(() => parsePositiveInt('PORT', bad, 4000), /Invalid environment variable PORT/);
    }
  });

  it('parseBoolean returns fallback when undefined/blank and parses true/false', () => {
    assert.equal(parseBoolean(undefined, false), false);
    assert.equal(parseBoolean('', true), true);
    assert.equal(parseBoolean(' TRUE ', true), true);
    assert.equal(parseBoolean('false', true), false);
  });

  it('parseNodeEnv returns valid environments and defaults to development', () => {
    assert.equal(parseNodeEnv('production'), 'production');
    assert.equal(parseNodeEnv('test'), 'test');
    assert.equal(parseNodeEnv('development'), 'development');
    assert.equal(parseNodeEnv('staging'), 'development');
    assert.equal(parseNodeEnv(undefined), 'development');
  });

  it('parseOrigins splits, trims, filters empty entries, and falls back when blank', () => {
    assert.deepEqual(parseOrigins(undefined, 'http://localhost:3000'), ['http://localhost:3000']);
    assert.deepEqual(parseOrigins('  ', 'http://localhost:3000'), ['http://localhost:3000']);
    assert.deepEqual(parseOrigins(' https://a.com , , https://b.com ', 'http://localhost:3000'), [
      'https://a.com',
      'https://b.com',
    ]);
  });
});
