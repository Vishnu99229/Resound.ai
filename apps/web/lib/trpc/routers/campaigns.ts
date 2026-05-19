import { TRPCError } from '@trpc/server';
import { desc, eq } from 'drizzle-orm';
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
import { orgProcedure, router } from '../init';

export const campaignsRouter = router({
  list: orgProcedure.query(async ({ ctx }) => {
    return ctx.dbAsOrg((tx) =>
      tx.query.campaigns.findMany({
        where: eq(campaigns.orgId, ctx.orgId),
        orderBy: [desc(campaigns.createdAt)],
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
      }),
    );
  }),

  byId: orgProcedure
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

  create: orgProcedure
    .input(
      z.object({
        name: z.string().min(1).max(200),
        connectionId: z.string().uuid(),
        subject: z.string().min(1),
        bodyHtml: z.string().min(1),
        bodyText: z.string().optional(),
        contactIds: z.array(z.string().uuid()).min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return createCampaign(ctx.orgId, input);
    }),

  validateContacts: orgProcedure
    .input(z.object({ campaignId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return validateCampaignContacts(input.campaignId, ctx.orgId);
    }),

  launch: orgProcedure
    .input(z.object({ campaignId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return launchCampaign(input.campaignId, ctx.orgId);
    }),

  refreshStats: orgProcedure
    .input(z.object({ campaignId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return refreshCampaignStats(input.campaignId, ctx.orgId);
    }),

  pause: orgProcedure
    .input(z.object({ campaignId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await pauseCampaign(input.campaignId, ctx.orgId);
      return { success: true };
    }),

  delete: orgProcedure
    .input(z.object({ campaignId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await deleteCampaign(input.campaignId, ctx.orgId);
      return { success: true };
    }),

  stats: orgProcedure.query(async ({ ctx }) => {
    const activeCampaigns = await getActiveCampaignCount(ctx.orgId);
    return { activeCampaigns };
  }),
});
