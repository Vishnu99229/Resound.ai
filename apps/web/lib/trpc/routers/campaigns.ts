import { TRPCError } from '@trpc/server';
import { and, asc, desc, eq, gt, lt, or, sql } from 'drizzle-orm';
import { z } from 'zod';

import { campaigns } from '@resound/db/schema';

import {
  createCampaign,
  deleteCampaign,
  getActiveCampaignCount,
  launchCampaign,
  pauseCampaign,
  refreshCampaignStats,
  validateCampaignContacts,
} from '@/lib/campaigns/campaign-service';
import { resolveContactIds } from '@/lib/contacts/resolve-contact-selection';
import { heavyProcedure, rateLimitedProcedure, router } from '../init';

const listInputSchema = z.object({
  cursor: z.string().uuid().optional(),
  pageSize: z.number().min(1).max(100).default(25),
});

export const campaignsRouter = router({
  list: rateLimitedProcedure
    .input(listInputSchema.optional())
    .query(async ({ ctx, input }) => {
    const pageSize = input?.pageSize ?? 25;

    return ctx.dbAsOrg(async (tx) => {
      const conditions = [eq(campaigns.orgId, ctx.orgId)];

      if (input?.cursor) {
        const cursorRow = await tx.query.campaigns.findFirst({
          where: eq(campaigns.id, input.cursor),
          columns: { createdAt: true, id: true },
        });
        if (cursorRow) {
          conditions.push(
            or(
              lt(campaigns.createdAt, cursorRow.createdAt),
              and(
                eq(campaigns.createdAt, cursorRow.createdAt),
                gt(campaigns.id, cursorRow.id),
              ),
            )!,
          );
        }
      }

      const whereClause = and(...conditions);

      const rows = await tx.query.campaigns.findMany({
        where: whereClause,
        orderBy: [desc(campaigns.createdAt), asc(campaigns.id)],
        limit: pageSize + 1,
        columns: {
          id: true,
          name: true,
          status: true,
          stats: true,
          totalContacts: true,
          validContacts: true,
          launchedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      const hasMore = rows.length > pageSize;
      const items = hasMore ? rows.slice(0, pageSize) : rows;
      const nextCursor = hasMore ? items[items.length - 1]?.id : null;

      const [countResult] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(campaigns)
        .where(eq(campaigns.orgId, ctx.orgId));

      return {
        campaigns: items,
        nextCursor,
        hasMore,
        total: countResult?.count ?? 0,
      };
    });
  }),

  byId: rateLimitedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return ctx.dbAsOrg(async (tx) => {
        const campaign = await tx.query.campaigns.findFirst({
          where: eq(campaigns.id, input.id),
          with: {
            connection: true,
            campaignContacts: {
              with: {
                contact: { with: { company: true } },
              },
            },
          },
        });

        if (!campaign || campaign.orgId !== ctx.orgId) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Campaign not found',
          });
        }

        return campaign;
      });
    }),

  create: rateLimitedProcedure
    .input(
      z
        .object({
          name: z.string().min(1).max(200),
          connectionId: z.string().uuid(),
          subject: z.string().min(1),
          bodyHtml: z.string().min(1),
          bodyText: z.string().optional(),
          contactIds: z.array(z.string().uuid()).optional(),
          contactFilter: z
            .object({
              search: z.string().optional(),
            })
            .optional(),
        })
        .refine(
          (v) =>
            (v.contactIds?.length ?? 0) > 0 ||
            v.contactFilter !== undefined,
          { message: 'Select contacts or use a bulk filter' },
        ),
    )
    .mutation(async ({ ctx, input }) => {
      const resolvedContactIds = await ctx.dbAsOrg((tx) =>
        resolveContactIds(
          tx,
          ctx.orgId,
          input.contactIds,
          input.contactFilter,
        ),
      );

      if (resolvedContactIds.length === 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'No contacts match the selection',
        });
      }

      return createCampaign(ctx.orgId, {
        name: input.name,
        connectionId: input.connectionId,
        subject: input.subject,
        bodyHtml: input.bodyHtml,
        bodyText: input.bodyText,
        contactIds: resolvedContactIds,
      });
    }),

  validateContacts: heavyProcedure
    .input(z.object({ campaignId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return validateCampaignContacts(input.campaignId, ctx.orgId);
    }),

  launch: heavyProcedure
    .input(z.object({ campaignId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return launchCampaign(input.campaignId, ctx.orgId);
    }),

  refreshStats: rateLimitedProcedure
    .input(z.object({ campaignId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return refreshCampaignStats(input.campaignId, ctx.orgId);
    }),

  pause: rateLimitedProcedure
    .input(z.object({ campaignId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await pauseCampaign(input.campaignId, ctx.orgId);
      return { success: true };
    }),

  delete: rateLimitedProcedure
    .input(z.object({ campaignId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await deleteCampaign(input.campaignId, ctx.orgId);
      return { success: true };
    }),

  stats: rateLimitedProcedure.query(async ({ ctx }) => {
    const activeCampaigns = await getActiveCampaignCount(ctx.orgId);
    return { activeCampaigns };
  }),
});
