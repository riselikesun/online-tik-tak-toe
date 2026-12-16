import {
  parseBoolean,
  parseNodeEnv,
  parseOrigins,
  parsePositiveInt,
  type NodeEnv,
} from './utils/envParsers.js';

/**
 * Validated, immutable runtime configuration for the backend server.
 */
export interface ServerConfig {
  /** Active Node runtime environment (`development` | `production` | `test`). */
  readonly nodeEnv: NodeEnv;
  /** TCP port the HTTP and WebSocket server listens on. */
  readonly port: number;
  /** Allowed browser origins for CORS requests. */
  readonly corsOrigins: readonly string[];
  /** Whether Express trusts `X-Forwarded-*` headers from a reverse proxy. */
  readonly trustProxy: boolean;
  /** Whether Swagger UI is mounted at `/api/docs`. */
  readonly enableSwagger: boolean;
  /** Maximum accepted JSON request body size (e.g., `16kb`). */
  readonly jsonBodyLimit: string;
  /** Rate-limit sliding window duration in milliseconds. */
  readonly rateLimitWindowMs: number;
  /** Maximum HTTP requests allowed per IP within `rateLimitWindowMs`. */
  readonly rateLimitMax: number;
  /** Inactivity duration (ms) after which a room expires. */
  readonly roomTtlMs: number;
  /** Interval (ms) between periodic expired-room sweeps. */
  readonly cleanupIntervalMs: number;
}

/**
 * Loads and validates all backend environment variables into an immutable {@link ServerConfig}.
 * Fails fast if any numeric environment variable is not a valid positive integer.
 *
 * @param env - Environment variable map (defaults to `process.env`).
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const nodeEnv = parseNodeEnv(env.NODE_ENV);

  return Object.freeze({
    nodeEnv,
    port: parsePositiveInt('PORT', env.PORT, 4000),
    corsOrigins: parseOrigins(env.CORS_ORIGIN, 'http://localhost:3000'),
    trustProxy: parseBoolean(env.TRUST_PROXY, false),
    enableSwagger: nodeEnv !== 'production' || parseBoolean(env.ENABLE_SWAGGER, false),
    jsonBodyLimit: env.JSON_BODY_LIMIT?.trim() || '16kb',
    rateLimitWindowMs: parsePositiveInt('RATE_LIMIT_WINDOW_MS', env.RATE_LIMIT_WINDOW_MS, 900_000),
    rateLimitMax: parsePositiveInt('RATE_LIMIT_MAX', env.RATE_LIMIT_MAX, 100),
    roomTtlMs: parsePositiveInt('ROOM_TTL_MS', env.ROOM_TTL_MS, 3_600_000),
    cleanupIntervalMs: parsePositiveInt('CLEANUP_INTERVAL_MS', env.CLEANUP_INTERVAL_MS, 300_000),
  });
}
