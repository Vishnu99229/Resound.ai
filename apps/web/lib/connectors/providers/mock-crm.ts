import type { CRMConnector } from '../interfaces/crm';
import type { ConnectorConfig, Contact, ContactPage, TestResult } from '../interfaces/types';

export class MockCrmConnector implements CRMConnector {
  readonly provider = 'mock-crm';
  readonly type = 'crm' as const;
  readonly capabilities = [
    'pull_contacts' as const,
    'push_contacts' as const,
    'sync_events' as const,
  ];
  private config: ConnectorConfig | null = null;

  init(config: ConnectorConfig): void {
    this.config = config;
  }

  async testConnection(): Promise<TestResult> {
    if (!this.config?.credentials.apiKey) {
      return { success: false, message: 'API key is required' };
    }
    return {
      success: true,
      message: 'Mock CRM connected successfully',
      details: { contactCount: 42 },
    };
  }

  async pullContacts(
    cursor?: string,
    pageSize = 50,
  ): Promise<ContactPage> {
    const start = cursor ? parseInt(cursor, 10) : 0;
    const contacts: Contact[] = Array.from(
      { length: Math.min(pageSize, 10) },
      (_, i) => ({
        email: `contact${start + i + 1}@example.com`,
        firstName: `Contact`,
        lastName: `${start + i + 1}`,
        externalId: `mock-${start + i + 1}`,
      }),
    );
    const next = start + contacts.length;
    return {
      contacts,
      nextCursor: next < 42 ? String(next) : undefined,
      total: 42,
    };
  }

  async pushContact(contact: Partial<Contact>): Promise<{ externalId: string }> {
    return { externalId: contact.externalId ?? `mock-${Date.now()}` };
  }

  async getContactCount(): Promise<number> {
    return 42;
  }
}
