import { sql } from 'drizzle-orm';

import { db } from '@resound/db';

import { healthLogger } from '@/lib/logger';
import { getRedis, isRedisConfigured } from '@/lib/redis';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type CheckResult = {
  status: 'healthy' | 'unhealthy' | 'skipped';
  latencyMs?: number;
  error?: string;
};

export async function GET() {
  const startTime = Date.now();
  const checks: Record<string, CheckResult> = {};

  try {
    const dbStart = Date.now();
    await db.execute(sql`SELECT 1`);
    checks.database = { status: 'healthy', latencyMs: Date.now() - dbStart };
  } catch (error) {
    checks.database = {
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'Unknown DB error',
    };
  }

  if (isRedisConfigured()) {
    try {
      const redisStart = Date.now();
      await getRedis().ping();
      checks.redis = {
        status: 'healthy',
        latencyMs: Date.now() - redisStart,
      };
    } catch (error) {
      checks.redis = {
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown Redis error',
      };
    }
  } else {
    checks.redis = { status: 'skipped' };
  }

  const allHealthy = Object.values(checks).every(
    (c) => c.status === 'healthy' || c.status === 'skipped',
  );
  const overallStatus = allHealthy ? 'healthy' : 'degraded';
  const totalLatency = Date.now() - startTime;

  const response = {
    status: overallStatus,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) || 'dev',
    checks,
    totalLatencyMs: totalLatency,
  };

  if (!allHealthy) {
    healthLogger.warn(response, 'Health check returned degraded status');
  }

  return new Response(JSON.stringify(response), {
    status: allHealthy ? 200 : 503,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}
