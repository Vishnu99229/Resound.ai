import type { ESPCampaign, ESPConnector, ESPLead } from '../interfaces/esp';
import type {
  ConnectorConfig,
  EmailMessage,
  Mailbox,
  SendResult,
  TestResult,
} from '../interfaces/types';

const SMARTLEAD_API_BASE = 'https://server.smartlead.ai/api/v1';

export class SmartleadConnector implements ESPConnector {
  readonly provider = 'smartlead';
  readonly type = 'esp' as const;
  readonly capabilities = [
    'send_email' as const,
    'get_mailboxes' as const,
    'track_events' as const,
    'manage_campaigns' as const,
  ];
  private apiKey = '';

  init(config: ConnectorConfig): void {
    this.apiKey = config.credentials.apiKey ?? '';
  }

  private async smartleadFetch(
    path: string,
    options: RequestInit = {},
  ): Promise<unknown> {
    const separator = path.includes('?') ? '&' : '?';
    const url = `${SMARTLEAD_API_BASE}${path}${separator}api_key=${this.apiKey}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Smartlead API error ${response.status}: ${errorBody}`);
    }

    return response.json();
  }

  async testConnection(): Promise<TestResult> {
    try {
      const accounts = await this.smartleadFetch('/email-accounts');
      const count = Array.isArray(accounts) ? accounts.length : 0;
      return {
        success: true,
        message: `Connected to Smartlead. ${count} email accounts found.`,
        details: { emailAccountCount: count },
      };
    } catch (error) {
      return {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to connect to Smartlead',
      };
    }
  }

  async getMailboxes(): Promise<Mailbox[]> {
    const accounts = await this.smartleadFetch('/email-accounts');
    if (!Array.isArray(accounts)) return [];

    return accounts.map((a: Record<string, unknown>) => ({
      id: String(a.id),
      email: String(a.from_email || a.email || ''),
      name: String(a.from_name || a.from_email || ''),
    }));
  }

  async sendEmail(
    message: EmailMessage,
    mailboxId: string,
  ): Promise<SendResult> {
    void message;
    void mailboxId;
    return {
      messageId: '',
      status: 'failed',
    };
  }

  async createCampaign(
    name: string,
    settings?: Record<string, unknown>,
  ): Promise<{ externalId: string }> {
    const data = (await this.smartleadFetch('/campaigns/create', {
      method: 'POST',
      body: JSON.stringify({ name, ...settings }),
    })) as { id: number | string };
    return { externalId: String(data.id) };
  }

  async addSequenceStep(
    externalCampaignId: string,
    step: {
      subject: string;
      bodyHtml: string;
      bodyText?: string;
      delayDays?: number;
      stepNumber: number;
    },
  ): Promise<void> {
    await this.smartleadFetch(`/campaigns/${externalCampaignId}/sequences`, {
      method: 'POST',
      body: JSON.stringify({
        seq_number: step.stepNumber,
        seq_delay_details: { delay_in_days: step.delayDays || 0 },
        subject: step.subject,
        email_body: step.bodyHtml,
      }),
    });
  }

  async addLeadsToCampaign(
    externalCampaignId: string,
    leads: ESPLead[],
  ): Promise<{ added: number; failed: number }> {
    const leadList = leads.map((l) => ({
      email: l.email,
      first_name: l.firstName || '',
      last_name: l.lastName || '',
      company: l.company || '',
      ...l.customFields,
    }));

    const data = (await this.smartleadFetch(
      `/campaigns/${externalCampaignId}/leads`,
      {
        method: 'POST',
        body: JSON.stringify({ lead_list: leadList }),
      },
    )) as { upload_count?: number; failed_count?: number };

    return {
      added: data?.upload_count ?? leads.length,
      failed: data?.failed_count ?? 0,
    };
  }

  async startCampaign(externalCampaignId: string): Promise<void> {
    await this.smartleadFetch(`/campaigns/${externalCampaignId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: 'START' }),
    });
  }

  async pauseCampaign(externalCampaignId: string): Promise<void> {
    await this.smartleadFetch(`/campaigns/${externalCampaignId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: 'PAUSED' }),
    });
  }

  async getCampaignStats(externalCampaignId: string): Promise<ESPCampaign> {
    const data = (await this.smartleadFetch(
      `/campaigns/${externalCampaignId}/analytics`,
    )) as Record<string, unknown>;
    return {
      externalId: externalCampaignId,
      name: String(data.name || ''),
      status: String(data.status || 'unknown'),
      stats: {
        sent: Number(data.sent_count || 0),
        delivered: Number(data.delivered_count || data.sent_count || 0),
        opened: Number(data.open_count || 0),
        clicked: Number(data.click_count || 0),
        replied: Number(data.reply_count || 0),
        bounced: Number(data.bounce_count || 0),
      },
    };
  }

  async getLeadStatuses(externalCampaignId: string): Promise<
    Array<{
      email: string;
      status: string;
      sentAt?: string;
      openedAt?: string;
      repliedAt?: string;
      bouncedAt?: string;
    }>
  > {
    const data = await this.smartleadFetch(
      `/campaigns/${externalCampaignId}/leads`,
    );
    if (!Array.isArray(data)) return [];

    return data.map((l: Record<string, unknown>) => ({
      email: String(l.email || ''),
      status: String(l.lead_status || 'unknown'),
      sentAt: l.sent_at ? String(l.sent_at) : undefined,
      openedAt: l.opened_at ? String(l.opened_at) : undefined,
      repliedAt: l.replied_at ? String(l.replied_at) : undefined,
      bouncedAt: l.bounced_at ? String(l.bounced_at) : undefined,
    }));
  }
}
