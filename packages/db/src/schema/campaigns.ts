import { integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { connections } from './connections';
import { organizations } from './organizations';

export type CampaignStats = {
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  replied: number;
  bounced: number;
  unsubscribed: number;
};

export const campaigns = pgTable('campaigns', {
  id: uuid('id').defaultRandom().primaryKey(),
  orgId: uuid('org_id')
    .notNull()
    .references(() => organizations.id, { onDelete: 'cascade' }),
  connectionId: uuid('connection_id').references(() => connections.id, {
    onDelete: 'set null',
  }),
  name: text('name').notNull(),
  status: text('status').notNull().default('draft'),
  subject: text('subject'),
  bodyHtml: text('body_html'),
  bodyText: text('body_text'),
  externalCampaignId: text('external_campaign_id'),
  settings: jsonb('settings'),
  stats: jsonb('stats').$type<CampaignStats>(),
  totalContacts: integer('total_contacts').default(0),
  validContacts: integer('valid_contacts').default(0),
  launchedAt: timestamp('launched_at', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});
