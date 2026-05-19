import 'server-only';

import { eq } from 'drizzle-orm';

import { withOrgContext } from '@resound/db';
import { connections } from '@resound/db/schema';

import { decryptCredentials } from './crypto';
import { createConnector } from './providers';
import type { BaseConnector } from './interfaces/base';

export class ConnectorHub {
  static async getConnector(
    connectionId: string,
    orgId: string,
  ): Promise<{
    connector: BaseConnector;
    connection: typeof connections.$inferSelect;
  }> {
    const connection = await withOrgContext(orgId, async (tx) =>
      tx.query.connections.findFirst({
        where: eq(connections.id, connectionId),
      }),
    );

    if (!connection) {
      throw new Error('Connection not found');
    }

    const connector = createConnector(connection.provider);
    connector.init({
      credentials: decryptCredentials(connection.credentialsEnc),
      metadata: (connection.metadata as Record<string, unknown>) ?? undefined,
    });

    return { connector, connection };
  }
}
