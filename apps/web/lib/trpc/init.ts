import { auth } from '@clerk/nextjs/server';
import { initTRPC, TRPCError } from '@trpc/server';
import * as Sentry from '@sentry/nextjs';
import { eq } from 'drizzle-orm';
import superjson from 'superjson';

import { db, withOrgContext } from '@resound/db';
import { organizations } from '@resound/db/schema';

import { logger, rateLimitLogger } from '@/lib/logger';
import {
  rateLimiters,
  type RateLimiterKey,
} from '@/lib/rate-limit';
import { isRedisConfigured } from '@/lib/redis';

export const createTRPCContext = async () => {
  const { userId, orgId: clerkOrgId } = await auth();
  let orgId: string | null = null;

  if (clerkOrgId) {
    const org = await db.query.organizations.findFirst({
      where: eq(organizations.clerkOrgId, clerkOrgId),
    });
    orgId = org?.id ?? null;
  }

  return { userId, orgId, db };
};

type Context = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error, ctx, path }) {
    if (error.code === 'INTERNAL_SERVER_ERROR') {
      Sentry.withScope((scope) => {
        if (ctx?.userId) scope.setUser({ id: ctx.userId });
        if (ctx?.orgId) scope.setTag('orgId', ctx.orgId);
        scope.setTag('tRPC.path', path ?? 'unknown');
        Sentry.captureException(error.cause ?? error);
      });

      logger.error(
        {
          path: path ?? 'unknown',
          userId: ctx?.userId ?? null,
          orgId: ctx?.orgId ?? null,
          error: error.message,
        },
        'tRPC internal error',
      );
    }
    return shape;
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.userId) throw new TRPCError({ code: 'UNAUTHORIZED' });
  return next({ ctx: { ...ctx, userId: ctx.userId } });
});

export const orgProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (!ctx.orgId) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'No org selected' });
  }

  const orgId = ctx.orgId;
  return next({
    ctx: {
      ...ctx,
      orgId,
      dbAsOrg: <T,>(fn: Parameters<typeof withOrgContext<T>>[1]) =>
        withOrgContext(orgId, fn),
    },
  });
});

const rateLimitMiddleware = (limiterType: RateLimiterKey) =>
  t.middleware(async ({ ctx, path, next }) => {
    if (process.env.NODE_ENV !== 'production') return next();
    if (!isRedisConfigured()) return next();

    const identifier = ctx.orgId ?? ctx.userId ?? 'anonymous';
    const limiter = rateLimiters[limiterType];

    try {
      const { success, limit, reset, remaining } =
        await limiter.limit(identifier);

      if (!success) {
        const retryInSeconds = Math.max(
          1,
          Math.ceil((reset - Date.now()) / 1000),
        );
        rateLimitLogger.warn(
          { limiterType, identifier, path, limit, remaining },
          'Rate limit exceeded',
        );
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `Rate limit exceeded. Try again in ${retryInSeconds} seconds.`,
        });
      }

      return next({
        ctx: { ...ctx, rateLimit: { limit, remaining, reset } },
      });
    } catch (error) {
      if (error instanceof TRPCError) throw error;
      rateLimitLogger.warn(
        {
          limiterType,
          identifier,
          path,
          error: error instanceof Error ? error.message : String(error),
        },
        'Rate limiter unavailable, allowing request',
      );
      return next();
    }
  });

export const rateLimitedProcedure = orgProcedure.use(rateLimitMiddleware('api'));
export const heavyProcedure = orgProcedure.use(rateLimitMiddleware('heavy'));
export const llmProcedure = orgProcedure.use(rateLimitMiddleware('llm'));
