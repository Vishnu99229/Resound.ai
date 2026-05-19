import { jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { campaigns } from './campaigns';
import { contacts } from './contacts';

export const messages = pgTable('messages', {
  id: uuid('id').defaultRandom().primaryKey(),
  campaignId: uuid('campaign_id')
    .notNull()
    .references(() => campaigns.id, { onDelete: 'cascade' }),
  contactId: uuid('contact_id')
    .notNull()
    .references(() => contacts.id, { onDelete: 'cascade' }),
  toEmail: text('to_email').notNull(),
  fromEmail: text('from_email'),
  subject: text('subject'),
  status: text('status').notNull().default('queued'),
  externalMessageId: text('external_message_id'),
  sentAt: timestamp('sent_at', { withTimezone: true }),
  deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  openedAt: timestamp('opened_at', { withTimezone: true }),
  repliedAt: timestamp('replied_at', { withTimezone: true }),
  bouncedAt: timestamp('bounced_at', { withTimezone: true }),
  errorMessage: text('error_message'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});
