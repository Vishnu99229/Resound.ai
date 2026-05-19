import type { BaseConnector } from './base';
import type { EmailMessage, Mailbox, SendResult } from './types';

export interface ESPCampaign {
  externalId: string;
  name: string;
  status: string;
  stats?: {
    sent: number;
    delivered: number;
    opened: number;
    clicked: number;
    replied: number;
    bounced: number;
  };
}

export interface ESPLead {
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  customFields?: Record<string, string>;
}

export interface ESPConnector extends BaseConnector {
  readonly type: 'esp';
  readonly capabilities: (
    | 'send_email'
    | 'get_mailboxes'
    | 'track_events'
    | 'manage_campaigns'
  )[];

  getMailboxes(): Promise<Mailbox[]>;
  sendEmail(message: EmailMessage, mailboxId: string): Promise<SendResult>;

  createCampaign?(
    name: string,
    settings?: Record<string, unknown>,
  ): Promise<{ externalId: string }>;
  addSequenceStep?(
    externalCampaignId: string,
    step: {
      subject: string;
      bodyHtml: string;
      bodyText?: string;
      delayDays?: number;
      stepNumber: number;
    },
  ): Promise<void>;
  addLeadsToCampaign?(
    externalCampaignId: string,
    leads: ESPLead[],
  ): Promise<{ added: number; failed: number }>;
  startCampaign?(externalCampaignId: string): Promise<void>;
  pauseCampaign?(externalCampaignId: string): Promise<void>;
  getCampaignStats?(externalCampaignId: string): Promise<ESPCampaign>;
  getLeadStatuses?(externalCampaignId: string): Promise<
    Array<{
      email: string;
      status: string;
      sentAt?: string;
      openedAt?: string;
      repliedAt?: string;
      bouncedAt?: string;
    }>
  >;
}

export function hasCampaignSupport(
  connector: BaseConnector,
): connector is ESPConnector {
  return (
    connector.type === 'esp' &&
    connector.capabilities.includes('manage_campaigns')
  );
}
