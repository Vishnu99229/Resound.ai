import { auth } from '@clerk/nextjs/server';
import { initTRPC, TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import superjson from 'superjson';

import { db, withOrgContext } from '@resound/db';
import { organizations } from '@resound/db/schema';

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

const t = initTRPC.context<Context>().create({ transformer: superjson });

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
