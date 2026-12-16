import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loadConfig } from './config.js';

describe('loadConfig', () => {
  it('loads defaults when env is empty', () => {
    const cfg = loadConfig({});
    assert.equal(cfg.nodeEnv, 'development');
    assert.equal(cfg.port, 4000);
    assert.deepEqual(cfg.corsOrigins, ['http://localhost:3000']);
    assert.equal(cfg.trustProxy, false);
    assert.equal(cfg.enableSwagger, true);
    assert.equal(cfg.jsonBodyLimit, '16kb');
    assert.equal(cfg.rateLimitWindowMs, 900_000);
    assert.equal(cfg.rateLimitMax, 100);
    assert.equal(cfg.roomTtlMs, 3_600_000);
    assert.equal(cfg.cleanupIntervalMs, 300_000);
    assert.equal(Object.isFrozen(cfg), true);
  });

  it('disables swagger in production unless ENABLE_SWAGGER=true', () => {
    const prodDefault = loadConfig({ NODE_ENV: 'production' });
    assert.equal(prodDefault.enableSwagger, false);

    const prodEnabled = loadConfig({ NODE_ENV: 'production', ENABLE_SWAGGER: 'true' });
    assert.equal(prodEnabled.enableSwagger, true);
  });

  it('applies custom values and fails fast on invalid numeric values', () => {
    const cfg = loadConfig({
      PORT: '5000',
      CORS_ORIGIN: 'https://app.example.com',
      TRUST_PROXY: 'true',
      JSON_BODY_LIMIT: '32kb',
      RATE_LIMIT_WINDOW_MS: '60000',
      RATE_LIMIT_MAX: '50',
      ROOM_TTL_MS: '120000',
      CLEANUP_INTERVAL_MS: '30000',
    });
    assert.equal(cfg.port, 5000);
    assert.equal(cfg.trustProxy, true);
    assert.equal(cfg.jsonBodyLimit, '32kb');

    assert.throws(() => loadConfig({ PORT: 'invalid' }), /Invalid environment variable PORT/);
  });
});
