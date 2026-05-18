import type { BaseConnector } from './base';
import type { Contact, ContactPage } from './types';

export interface CRMConnector extends BaseConnector {
  readonly type: 'crm';
  readonly capabilities: ('pull_contacts' | 'push_contacts' | 'sync_events')[];

  pullContacts(cursor?: string, pageSize?: number): Promise<ContactPage>;
  pushContact(contact: Partial<Contact>): Promise<{ externalId: string }>;
  getContactCount(): Promise<number>;
}
