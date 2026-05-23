import 'server-only';

import { Redis } from '@upstash/redis';

import { logger } from './logger';

let redisInstance: Redis | null = null;
let warnedMissing = false;

function makeNoopRedis(): Redis {
  return new Proxy({} as Redis, {
    get() {
      return () => Promise.resolve(null);
    },
  });
}

export function getRedis(): Redis {
  if (redisInstance) return redisInstance;

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (!url || !token) {
    if (!warnedMissing) {
      logger.warn(
        'Upstash Redis not configured — rate limiting and caching are disabled',
      );
      warnedMissing = true;
    }
    return makeNoopRedis();
  }

  redisInstance = new Redis({ url, token });
  return redisInstance;
}

export function isRedisConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim(),
  );
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  if (!isRedisConfigured()) return null;
  try {
    const redis = getRedis();
    const value = await redis.get<T>(key);
    return value;
  } catch (error) {
    logger.warn(
      { key, error: error instanceof Error ? error.message : String(error) },
      'Redis cache get failed',
    );
    return null;
  }
}

export async function cacheSet(
  key: string,
  value: unknown,
  ttlSeconds: number,
): Promise<void> {
  if (!isRedisConfigured()) return;
  try {
    const redis = getRedis();
    await redis.set(key, value, { ex: ttlSeconds });
  } catch (error) {
    logger.warn(
      { key, error: error instanceof Error ? error.message : String(error) },
      'Redis cache set failed',
    );
  }
}

export async function cacheDelete(key: string): Promise<void> {
  if (!isRedisConfigured()) return;
  try {
    const redis = getRedis();
    await redis.del(key);
  } catch (error) {
    logger.warn(
      { key, error: error instanceof Error ? error.message : String(error) },
      'Redis cache delete failed',
    );
  }
}
