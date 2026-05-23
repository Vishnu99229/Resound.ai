import { TRPCError } from '@trpc/server';
import { and, asc, desc, eq, gt, ilike, lt, or, sql } from 'drizzle-orm';
import { z } from 'zod';

import {
  companies,
  contactActivities,
  contacts,
} from '@resound/db/schema';

import { syncContacts } from '@/lib/contacts/sync-service';
import { heavyProcedure, rateLimitedProcedure, router } from '../init';

const listInputSchema = z.object({
  cursor: z.string().uuid().optional(),
  pageSize: z.number().min(1).max(100).default(25),
  search: z.string().optional(),
});

export const contactsRouter = router({
  list: rateLimitedProcedure
    .input(listInputSchema.optional())
    .query(async ({ ctx, input }) => {
    const pageSize = input?.pageSize ?? 25;

    return ctx.dbAsOrg(async (tx) => {
      const conditions = [eq(contacts.orgId, ctx.orgId)];

      if (input?.search?.trim()) {
        const searchTerm = `%${input.search.trim()}%`;
        conditions.push(
          or(
            ilike(contacts.fullName, searchTerm),
            ilike(contacts.primaryEmail, searchTerm),
            ilike(contacts.phone, searchTerm),
          )!,
        );
      }

      if (input?.cursor) {
        const cursorRow = await tx.query.contacts.findFirst({
          where: eq(contacts.id, input.cursor),
          columns: { updatedAt: true, id: true },
        });
        if (cursorRow) {
          conditions.push(
            or(
              lt(contacts.updatedAt, cursorRow.updatedAt),
              and(
                eq(contacts.updatedAt, cursorRow.updatedAt),
                gt(contacts.id, cursorRow.id),
              ),
            )!,
          );
        }
      }

      const whereClause = and(...conditions);

      const rows = await tx.query.contacts.findMany({
        where: whereClause,
        with: {
          company: {
            columns: { id: true, name: true },
          },
          identities: {
            columns: { id: true, connectionId: true },
            with: {
              connection: {
                columns: { provider: true },
              },
            },
          },
        },
        orderBy: [desc(contacts.updatedAt), asc(contacts.id)],
        limit: pageSize + 1,
        columns: {
          id: true,
          fullName: true,
          firstName: true,
          lastName: true,
          primaryEmail: true,
          phone: true,
          title: true,
          status: true,
          updatedAt: true,
          companyId: true,
        },
      });

      const hasMore = rows.length > pageSize;
      const items = hasMore ? rows.slice(0, pageSize) : rows;
      const nextCursor = hasMore ? items[items.length - 1]?.id : null;

      const [countResult] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(contacts)
        .where(whereClause);

      return {
        contacts: items,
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
        const contact = await tx.query.contacts.findFirst({
          where: and(eq(contacts.id, input.id), eq(contacts.orgId, ctx.orgId)),
          with: {
            company: true,
            identities: {
              with: { connection: true },
            },
            activities: {
              orderBy: [desc(contactActivities.occurredAt)],
              limit: 50,
            },
          },
        });

        if (!contact) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Contact not found',
          });
        }

        return contact;
      });
    }),

  stats: rateLimitedProcedure.query(async ({ ctx }) => {
    return ctx.dbAsOrg(async (tx) => {
      const [contactCount] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(contacts)
        .where(eq(contacts.orgId, ctx.orgId));

      const [companyCount] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(companies)
        .where(eq(companies.orgId, ctx.orgId));

      return {
        totalContacts: contactCount?.count ?? 0,
        totalCompanies: companyCount?.count ?? 0,
      };
    });
  }),

  sync: heavyProcedure
    .input(z.object({ connectionId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return syncContacts(input.connectionId, ctx.orgId);
    }),
});
