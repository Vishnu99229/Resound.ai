import { relations } from 'drizzle-orm';

import { companies } from './companies';
import { contactActivities } from './contact-activities';
import { contactIdentities } from './contact-identities';
import { connections } from './connections';
import { contacts } from './contacts';

export const companiesRelations = relations(companies, ({ many }) => ({
  contacts: many(contacts),
}));

export const contactsRelations = relations(contacts, ({ one, many }) => ({
  company: one(companies, {
    fields: [contacts.companyId],
    references: [companies.id],
  }),
  identities: many(contactIdentities),
  activities: many(contactActivities),
}));

export const contactIdentitiesRelations = relations(
  contactIdentities,
  ({ one }) => ({
    contact: one(contacts, {
      fields: [contactIdentities.contactId],
      references: [contacts.id],
    }),
    connection: one(connections, {
      fields: [contactIdentities.connectionId],
      references: [connections.id],
    }),
  }),
);

export const contactActivitiesRelations = relations(
  contactActivities,
  ({ one }) => ({
    contact: one(contacts, {
      fields: [contactActivities.contactId],
      references: [contacts.id],
    }),
  }),
);

export const connectionsRelations = relations(connections, ({ many }) => ({
  contactIdentities: many(contactIdentities),
}));
