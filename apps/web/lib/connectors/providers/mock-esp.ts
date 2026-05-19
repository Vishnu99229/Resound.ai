import type { ESPCampaign, ESPConnector, ESPLead } from '../interfaces/esp';
import type {
  ConnectorConfig,
  EmailMessage,
  Mailbox,
  SendResult,
  TestResult,
} from '../interfaces/types';

interface MockCampaignState {
  externalId: string;
  name: string;
  status: string;
  leads: ESPLead[];
  startedAt?: number;
}

const mockCampaigns = new Map<string, MockCampaignState>();

function hashEmail(email: string): number {
  let h = 0;
  for (let i = 0; i < email.length; i++) {
    h = (h + email.charCodeAt(i)) % 100;
  }
  return h;
}

export class MockEspConnector implements ESPConnector {
  readonly provider = 'mock-esp';
  readonly type = 'esp' as const;
  readonly capabilities = [
    'send_email' as const,
    'get_mailboxes' as const,
    'track_events' as const,
    'manage_campaigns' as const,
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

  async createCampaign(
    name: string,
  ): Promise<{ externalId: string }> {
    const externalId = `mock-campaign-${Date.now()}`;
    mockCampaigns.set(externalId, {
      externalId,
      name,
      status: 'draft',
      leads: [],
    });
    return { externalId };
  }

  async addSequenceStep(externalCampaignId: string): Promise<void> {
    void mockCampaigns.get(externalCampaignId);
  }

  async addLeadsToCampaign(
    externalCampaignId: string,
    leads: ESPLead[],
  ): Promise<{ added: number; failed: number }> {
    const campaign = mockCampaigns.get(externalCampaignId);
    if (!campaign) {
      throw new Error('Mock campaign not found');
    }
    campaign.leads.push(...leads);
    return { added: leads.length, failed: 0 };
  }

  async startCampaign(externalCampaignId: string): Promise<void> {
    const campaign = mockCampaigns.get(externalCampaignId);
    if (!campaign) throw new Error('Mock campaign not found');
    campaign.status = 'active';
    campaign.startedAt = Date.now();
  }

  async pauseCampaign(externalCampaignId: string): Promise<void> {
    const campaign = mockCampaigns.get(externalCampaignId);
    if (!campaign) throw new Error('Mock campaign not found');
    campaign.status = 'paused';
  }

  async getCampaignStats(externalCampaignId: string): Promise<ESPCampaign> {
    const campaign = mockCampaigns.get(externalCampaignId);
    if (!campaign) {
      throw new Error('Mock campaign not found');
    }

    const total = campaign.leads.length || 1;
    const sent = campaign.status === 'active' ? total : 0;
    const delivered = Math.floor(sent * 0.8);
    const opened = Math.floor(delivered * 0.25);
    const clicked = Math.floor(opened * 0.1);
    const replied = Math.floor(delivered * 0.05);
    const bounced = Math.floor(sent * 0.02);

    return {
      externalId: externalCampaignId,
      name: campaign.name,
      status: campaign.status,
      stats: { sent, delivered, opened, clicked, replied, bounced },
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
    const campaign = mockCampaigns.get(externalCampaignId);
    if (!campaign) return [];

    if (campaign.status !== 'active') {
      return campaign.leads.map((l) => ({
        email: l.email,
        status: 'pending',
      }));
    }

    const now = Date.now();
    return campaign.leads.map((lead) => {
      const h = hashEmail(lead.email);
      const sentAt = new Date(now - 3600000).toISOString();
      if (h < 2) {
        return {
          email: lead.email,
          status: 'bounced',
          sentAt,
          bouncedAt: new Date(now - 1800000).toISOString(),
        };
      }
      if (h < 15) {
        return {
          email: lead.email,
          status: 'replied',
          sentAt,
          openedAt: new Date(now - 3000000).toISOString(),
          repliedAt: new Date(now - 1200000).toISOString(),
        };
      }
      if (h < 40) {
        return {
          email: lead.email,
          status: 'opened',
          sentAt,
          openedAt: new Date(now - 2400000).toISOString(),
        };
      }
      return { email: lead.email, status: 'sent', sentAt };
    });
  }
}
