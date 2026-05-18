import type { BaseConnector } from './base';
import type { EmailMessage, Mailbox, SendResult } from './types';

export interface ESPConnector extends BaseConnector {
  readonly type: 'esp';
  readonly capabilities: ('send_email' | 'get_mailboxes' | 'track_events')[];

  getMailboxes(): Promise<Mailbox[]>;
  sendEmail(message: EmailMessage, mailboxId: string): Promise<SendResult>;
}
