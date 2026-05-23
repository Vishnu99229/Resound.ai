import 'server-only';

import { Ratelimit } from '@upstash/ratelimit';

import { rateLimitLogger } from './logger';
import { getRedis, isRedisConfigured } from './redis';

const redis = getRedis();

function makeLimiter(
  prefix: string,
  count: number,
  window: `${number} ${'s' | 'm' | 'h'}`,
) {
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(count, window),
    prefix,
    analytics: true,
  });
}

export const rateLimiters = {
  api: makeLimiter('rl:api', 100, '1 m'),
  webhook: makeLimiter('rl:webhook', 50, '1 m'),
  public: makeLimiter('rl:public', 30, '1 m'),
  heavy: makeLimiter('rl:heavy', 5, '1 m'),
  llm: makeLimiter('rl:llm', 30, '1 m'),
} as const;

export type RateLimiterKey = keyof typeof rateLimiters;

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Run a rate-limit check that fails open when Upstash is unreachable
 * or unconfigured. Returns true if the request should proceed.
 */
export async function withRateLimitFallback(
  check: () => Promise<RateLimitResult>,
): Promise<boolean> {
  if (!isRedisConfigured()) return true;

  try {
    const { success } = await check();
    return success;
  } catch (error) {
    rateLimitLogger.warn(
      { error: error instanceof Error ? error.message : String(error) },
      'Rate limiter unavailable, allowing request',
    );
    return true;
  }
}

export { redis };
