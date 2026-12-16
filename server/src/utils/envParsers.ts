/** Supported Node runtime environment names. */
export type NodeEnv = 'development' | 'production' | 'test';

/**
 * Parses a positive integer environment variable, returning `fallback` when unset or blank.
 *
 * @throws Error if `raw` is provided but not a positive integer.
 */
export function parsePositiveInt(name: string, raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Invalid environment variable ${name}="${raw}": expected a positive integer`);
  }
  return value;
}

/**
 * Parses a boolean environment variable (`"true"` case-insensitive), returning `fallback` when unset or blank.
 */
export function parseBoolean(raw: string | undefined, fallback: boolean): boolean {
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  return raw.trim().toLowerCase() === 'true';
}

/**
 * Normalizes `NODE_ENV` to a {@link NodeEnv}, defaulting to `'development'` for unrecognized values.
 */
export function parseNodeEnv(raw: string | undefined): NodeEnv {
  if (raw === 'production' || raw === 'test' || raw === 'development') {
    return raw;
  }
  return 'development';
}

/**
 * Splits a comma-separated CORS origins string into a frozen array of trimmed non-empty origins.
 */
export function parseOrigins(raw: string | undefined, fallback: string): readonly string[] {
  const value = raw && raw.trim() !== '' ? raw : fallback;
  return Object.freeze(
    value
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  );
}
