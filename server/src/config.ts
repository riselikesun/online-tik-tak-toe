export interface ServerConfig {
  port: number;
  corsOrigin: string;
  roomTtlMs: number;
  cleanupIntervalMs: number;
}

export function loadConfig(): ServerConfig {
  return {
    port: Number(process.env.PORT ?? 4000),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
    roomTtlMs: Number(process.env.ROOM_TTL_MS ?? 60 * 60 * 1000),
    cleanupIntervalMs: Number(process.env.CLEANUP_INTERVAL_MS ?? 5 * 60 * 1000),
  };
}

