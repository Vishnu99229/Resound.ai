import { eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';

import { organizations } from '@resound/db/schema';
import { rateLimitedProcedure, router } from '../init';

export const orgRouter = router({
  current: rateLimitedProcedure.query(async ({ ctx }) => {
    const org = await ctx.db.query.organizations.findFirst({
      columns: {
        id: true,
        name: true,
        slug: true,
        plan: true,
      },
      where: eq(organizations.id, ctx.orgId),
    });

    if (!org) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Current organization not found',
      });
    }

    return org;
  }),
});
