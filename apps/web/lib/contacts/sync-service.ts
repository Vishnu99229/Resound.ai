import 'server-only';

import { eq } from 'drizzle-orm';

import { withOrgContext } from '@resound/db';
import { connections, contactActivities, contacts } from '@resound/db/schema';

import { syncLogger } from '@/lib/logger';
import { ConnectorHub } from '../connectors/hub';
import type { CRMConnector } from '../connectors/interfaces/crm';
import { resolveCompany } from './company-resolver';
import { resolveContact } from './identity-resolution';

export interface SyncProgress {
  total: number | null;
  processed: number;
  created: number;
  updated: number;
  errors: number;
  status: 'syncing' | 'completed' | 'error';
  errorMessage?: string;
}

export async function syncContacts(
  connectionId: string,
  orgId: string,
  onProgress?: (progress: SyncProgress) => void,
): Promise<SyncProgress> {
  const progress: SyncProgress = {
    total: null,
    processed: 0,
    created: 0,
    updated: 0,
    errors: 0,
    status: 'syncing',
  };

  const startedAt = Date.now();

  try {
    const { connector, connection } = await ConnectorHub.getConnector(
      connectionId,
      orgId,
    );

    if (connection.type !== 'crm') {
      throw new Error('Connection is not a CRM connector');
    }

    const crmConnector = connector as CRMConnector;

    syncLogger.info(
      { connectionId, orgId, provider: connection.provider },
      'Starting contact sync',
    );

    try {
      progress.total = await crmConnector.getContactCount();
      onProgress?.(progress);
    } catch {
      // Optional for some connectors
    }

    let cursor: string | undefined;
    let hasMore = true;

    while (hasMore) {
      const page = await crmConnector.pullContacts(cursor, 100);

      for (const sourceContact of page.contacts) {
        if (!sourceContact.externalId) {
          progress.errors++;
          progress.processed++;
          continue;
        }

        try {
          await withOrgContext(orgId, async (tx) => {
            const resolved = await resolveContact(
              orgId,
              connectionId,
              sourceContact,
              tx,
            );

            const companyId = await resolveCompany(
              orgId,
              sourceContact.email,
              sourceContact.company,
              tx,
            );

            if (companyId) {
              await tx
                .update(contacts)
                .set({
                  companyId,
                  updatedAt: new Date(),
                })
                .where(eq(contacts.id, resolved.contactId));
            }

            await tx.insert(contactActivities).values({
              contactId: resolved.contactId,
              activityType: 'synced',
              source: connection.provider,
              payload: {
                action: resolved.action,
                matchedOn: resolved.matchedOn,
                externalId: sourceContact.externalId,
              },
            });

            if (resolved.action === 'created') {
              progress.created++;
            } else {
              progress.updated++;
            }
          });
        } catch (error) {
          progress.errors++;
          syncLogger.error(
            {
              connectionId,
              orgId,
              externalId: sourceContact.externalId,
              error: error instanceof Error ? error.message : String(error),
            },
            'Error syncing contact',
          );
        }

        progress.processed++;
        onProgress?.(progress);
      }

      cursor = page.nextCursor ?? undefined;
      hasMore = !!page.nextCursor;

      if (hasMore) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }

    await withOrgContext(orgId, async (tx) => {
      await tx
        .update(connections)
        .set({
          lastSyncAt: new Date(),
          lastError: null,
          status: 'active',
          updatedAt: new Date(),
        })
        .where(eq(connections.id, connectionId));
    });

    progress.status = 'completed';
    syncLogger.info(
      {
        connectionId,
        orgId,
        processed: progress.processed,
        created: progress.created,
        updated: progress.updated,
        errors: progress.errors,
        durationMs: Date.now() - startedAt,
      },
      'Contact sync completed',
    );
    onProgress?.(progress);
    return progress;
  } catch (error) {
    progress.status = 'error';
    progress.errorMessage =
      error instanceof Error ? error.message : 'Unknown sync error';

    syncLogger.error(
      {
        connectionId,
        orgId,
        durationMs: Date.now() - startedAt,
        error: progress.errorMessage,
      },
      'Contact sync failed',
    );

    try {
      await withOrgContext(orgId, async (tx) => {
        await tx
          .update(connections)
          .set({
            status: 'error',
            lastError: progress.errorMessage,
            updatedAt: new Date(),
          })
          .where(eq(connections.id, connectionId));
      });
    } catch {
      // Ignore cleanup failures
    }

    onProgress?.(progress);
    return progress;
  }
}
