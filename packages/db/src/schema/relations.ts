import { relations } from 'drizzle-orm';

import { campaignContacts } from './campaign-contacts';
import { campaigns } from './campaigns';
import { companies } from './companies';
import { contactActivities } from './contact-activities';
import { contactIdentities } from './contact-identities';
import { connections } from './connections';
import { contacts } from './contacts';
import { messages } from './messages';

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
  campaignContacts: many(campaignContacts),
  messages: many(messages),
}));

export const campaignsRelations = relations(campaigns, ({ one, many }) => ({
  connection: one(connections, {
    fields: [campaigns.connectionId],
    references: [connections.id],
  }),
  campaignContacts: many(campaignContacts),
  messages: many(messages),
}));

export const campaignContactsRelations = relations(
  campaignContacts,
  ({ one }) => ({
    campaign: one(campaigns, {
      fields: [campaignContacts.campaignId],
      references: [campaigns.id],
    }),
    contact: one(contacts, {
      fields: [campaignContacts.contactId],
      references: [contacts.id],
    }),
  }),
);

export const messagesRelations = relations(messages, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [messages.campaignId],
    references: [campaigns.id],
  }),
  contact: one(contacts, {
    fields: [messages.contactId],
    references: [contacts.id],
  }),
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
