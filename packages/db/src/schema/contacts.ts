import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

import { companies } from './companies';
import { organizations } from './organizations';

export const contacts = pgTable(
  'contacts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orgId: uuid('org_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    companyId: uuid('company_id').references(() => companies.id, {
      onDelete: 'set null',
    }),
    primaryEmail: text('primary_email'),
    fullName: text('full_name'),
    firstName: text('first_name'),
    lastName: text('last_name'),
    phone: text('phone'),
    title: text('title'),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    orgEmailIdx: index('contacts_org_email_idx').on(t.orgId, t.primaryEmail),
    orgPhoneIdx: index('contacts_org_phone_idx').on(t.orgId, t.phone),
    orgNameIdx: index('contacts_org_name_idx').on(t.orgId, t.fullName),
  }),
);
