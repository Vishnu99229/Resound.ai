import { jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { connections } from './connections';
import { contacts } from './contacts';

export const contactIdentities = pgTable(
  'contact_identities',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    contactId: uuid('contact_id')
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    connectionId: uuid('connection_id')
      .notNull()
      .references(() => connections.id, { onDelete: 'cascade' }),
    externalId: text('external_id').notNull(),
    sourceEmail: text('source_email'),
    sourceData: jsonb('source_data'),
    syncedAt: timestamp('synced_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    uniqConnectionExternal: uniqueIndex('uniq_connection_external').on(
      t.connectionId,
      t.externalId,
    ),
  }),
);
