import { TRPCError } from '@trpc/server';
import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { z } from 'zod';

import {
  companies,
  contactActivities,
  contacts,
} from '@resound/db/schema';

import { syncContacts } from '@/lib/contacts/sync-service';
import { orgProcedure, router } from '../init';

export const contactsRouter = router({
  list: orgProcedure
    .input(
      z
        .object({
          search: z.string().optional(),
          page: z.number().min(1).default(1),
          pageSize: z.number().min(1).max(100).default(25),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const page = input?.page ?? 1;
      const pageSize = input?.pageSize ?? 25;
      const offset = (page - 1) * pageSize;

      return ctx.dbAsOrg(async (tx) => {
        const filters = [eq(contacts.orgId, ctx.orgId)];

        if (input?.search?.trim()) {
          const searchTerm = `%${input.search.trim()}%`;
          filters.push(
            or(
              ilike(contacts.fullName, searchTerm),
              ilike(contacts.primaryEmail, searchTerm),
              ilike(contacts.phone, searchTerm),
            )!,
          );
        }

        const whereClause = and(...filters);

        const [rows, countResult] = await Promise.all([
          tx.query.contacts.findMany({
            where: whereClause,
            with: {
              company: true,
              identities: {
                with: { connection: true },
              },
            },
            orderBy: [desc(contacts.updatedAt)],
            limit: pageSize,
            offset,
          }),
          tx
            .select({ count: sql<number>`count(*)::int` })
            .from(contacts)
            .where(whereClause),
        ]);

        const total = countResult[0]?.count ?? 0;

        return {
          contacts: rows,
          total,
          page,
          pageSize,
          totalPages: Math.ceil(total / pageSize),
        };
      });
    }),

  byId: orgProcedure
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

  stats: orgProcedure.query(async ({ ctx }) => {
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

  sync: orgProcedure
    .input(z.object({ connectionId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return syncContacts(input.connectionId, ctx.orgId);
    }),
});
