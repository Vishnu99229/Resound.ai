import { jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { contacts } from './contacts';

export const contactActivities = pgTable('contact_activities', {
  id: uuid('id').defaultRandom().primaryKey(),
  contactId: uuid('contact_id')
    .notNull()
    .references(() => contacts.id, { onDelete: 'cascade' }),
  activityType: text('activity_type').notNull(),
  source: text('source'),
  payload: jsonb('payload'),
  occurredAt: timestamp('occurred_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});
