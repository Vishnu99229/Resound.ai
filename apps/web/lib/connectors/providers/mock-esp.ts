import type { ESPConnector } from '../interfaces/esp';
import type {
  ConnectorConfig,
  EmailMessage,
  Mailbox,
  SendResult,
  TestResult,
} from '../interfaces/types';

export class MockEspConnector implements ESPConnector {
  readonly provider = 'mock-esp';
  readonly type = 'esp' as const;
  readonly capabilities = [
    'send_email' as const,
    'get_mailboxes' as const,
    'track_events' as const,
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
      message: 'Mock email sender connected successfully',
      details: { mailboxCount: 2 },
    };
  }

  async getMailboxes(): Promise<Mailbox[]> {
    return [
      { id: 'mailbox-1', email: 'outreach@example.com', name: 'Outreach' },
      { id: 'mailbox-2', email: 'sales@example.com', name: 'Sales' },
    ];
  }

  async sendEmail(
    message: EmailMessage,
    mailboxId: string,
  ): Promise<SendResult> {
    return {
      messageId: `mock-${mailboxId}-${Date.now()}`,
      status: 'queued',
    };
  }
}
