import { jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

import { organizations } from './organizations';

export type ValidationChecks = {
  syntax: boolean;
  disposable: boolean;
  mxExists: boolean;
  isRoleBased: boolean;
};

export const emailValidations = pgTable(
  'email_validations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orgId: uuid('org_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    result: text('result').notNull(),
    risk: text('risk'),
    reason: text('reason'),
    checks: jsonb('checks').$type<ValidationChecks>(),
    provider: text('provider').default('built-in'),
    validatedAt: timestamp('validated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => ({
    orgEmailIdx: uniqueIndex('email_validations_org_email_idx').on(
      t.orgId,
      t.email,
    ),
  }),
);
