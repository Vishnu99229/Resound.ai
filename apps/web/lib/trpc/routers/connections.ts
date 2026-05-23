import { desc, eq } from 'drizzle-orm';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';

import { connections } from '@resound/db/schema';

import { createConnector, getAllProviders, getProvider } from '@/lib/connectors/providers';
import {
  decryptCredentials,
  encryptCredentials,
} from '@/lib/connectors/crypto';
import { rateLimitedProcedure, router } from '../init';

const credentialsSchema = z.record(z.string());

export const connectionsRouter = router({
  list: rateLimitedProcedure.query(async ({ ctx }) => {
    return ctx.dbAsOrg((db) =>
      db.query.connections.findMany({
        columns: {
          id: true,
          provider: true,
          type: true,
          displayName: true,
          status: true,
          lastSyncAt: true,
          lastError: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: desc(connections.createdAt),
      }),
    );
  }),

  providers: rateLimitedProcedure.query(() => {
    return getAllProviders().map((p) => ({
      name: p.name,
      displayName: p.displayName,
      type: p.type,
      description: p.description,
      credentialFields: p.credentialFields,
    }));
  }),

  test: rateLimitedProcedure
    .input(
      z.object({
        provider: z.string(),
        credentials: credentialsSchema,
      }),
    )
    .mutation(async ({ input }) => {
      const def = getProvider(input.provider);
      if (!def) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Unknown provider: ${input.provider}`,
        });
      }

      const connector = createConnector(input.provider);
      connector.init({ credentials: input.credentials });
      return connector.testConnection();
    }),

  create: rateLimitedProcedure
    .input(
      z.object({
        provider: z.string(),
        displayName: z.string().min(1).max(200),
        credentials: credentialsSchema,
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const def = getProvider(input.provider);
      if (!def) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Unknown provider: ${input.provider}`,
        });
      }

      const connector = createConnector(input.provider);
      connector.init({ credentials: input.credentials });
      const test = await connector.testConnection();
      if (!test.success) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: test.message,
        });
      }

      const credentialsEnc = encryptCredentials(input.credentials);

      const [row] = await ctx.dbAsOrg((db) =>
        db
          .insert(connections)
          .values({
            orgId: ctx.orgId,
            provider: def.name,
            type: def.type,
            displayName: input.displayName,
            credentialsEnc,
            status: 'active',
            lastSyncAt: new Date(),
            lastError: null,
          })
          .returning({
            id: connections.id,
            provider: connections.provider,
            type: connections.type,
            displayName: connections.displayName,
            status: connections.status,
            createdAt: connections.createdAt,
          }),
      );

      return row;
    }),

  delete: rateLimitedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const deleted = await ctx.dbAsOrg((db) =>
        db
          .delete(connections)
          .where(eq(connections.id, input.id))
          .returning({ id: connections.id }),
      );

      if (deleted.length === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Connection not found',
        });
      }

      return { success: true };
    }),

  /** Server-only: load connector with decrypted credentials for an org connection */
  getConnectorForConnection: rateLimitedProcedure
    .input(z.object({ connectionId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const row = await ctx.dbAsOrg((db) =>
        db.query.connections.findFirst({
          where: eq(connections.id, input.connectionId),
        }),
      );

      if (!row) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Connection not found',
        });
      }

      const connector = createConnector(row.provider);
      connector.init({
        credentials: decryptCredentials(row.credentialsEnc),
        metadata: (row.metadata as Record<string, unknown>) ?? undefined,
      });

      return {
        connection: {
          id: row.id,
          provider: row.provider,
          type: row.type,
          displayName: row.displayName,
          status: row.status,
        },
        capabilities: connector.capabilities,
      };
    }),
});
