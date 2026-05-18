/** Known types get autocomplete; unknown types are still valid */
export type ConnectionType =
  | 'crm'
  | 'esp'
  | 'voice'
  | 'calendar'
  | 'validation'
  | 'enrichment'
  | 'notification'
  | 'analytics'
  | 'custom'
  | (string & {});

export type ConnectionStatus = 'active' | 'error' | 'disconnected' | (string & {});

export interface ConnectorConfig {
  credentials: Record<string, string>;
  metadata?: Record<string, unknown>;
}

export interface TestResult {
  success: boolean;
  message: string;
  details?: Record<string, unknown>;
}

export interface Contact {
  id?: string;
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  phone?: string;
  externalId?: string;
}

export interface ContactPage {
  contacts: Contact[];
  nextCursor?: string;
  total?: number;
}

export interface Mailbox {
  id: string;
  email: string;
  name?: string;
}

export interface EmailMessage {
  to: string;
  subject: string;
  body: string;
  from?: string;
}

export interface SendResult {
  messageId: string;
  status: 'sent' | 'queued' | 'failed';
}

export interface VoiceCallParams {
  to: string;
  script?: string;
  metadata?: Record<string, unknown>;
}

export interface CallResult {
  callId: string;
  status: string;
}

export interface CallOutcome {
  callId: string;
  status: 'completed' | 'failed' | 'in_progress' | 'no_answer';
  durationSeconds?: number;
  recordingUrl?: string;
  transcript?: string;
  outcome?: string;
}

export interface TimeSlot {
  start: Date;
  end: Date;
}

export interface BookingDetails {
  attendeeEmail: string;
  attendeeName?: string;
  title: string;
  description?: string;
}

export interface BookingResult {
  eventId: string;
  meetingUrl?: string;
  link?: string;
  start?: Date;
  end?: Date;
}

export type CredentialFieldType = 'text' | 'password';

export interface CredentialField {
  name: string;
  label: string;
  type: CredentialFieldType;
  required: boolean;
  placeholder?: string;
}
