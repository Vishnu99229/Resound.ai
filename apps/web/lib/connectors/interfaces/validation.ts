import type { BaseConnector } from './base';

export interface ValidationResult {
  email: string;
  valid: boolean;
  risk: 'safe' | 'risky' | 'invalid';
  reason: string;
  provider: string;
}

export interface ValidationConnector extends BaseConnector {
  readonly type: 'validation';
  readonly capabilities: ('validate_email' | 'validate_bulk')[];

  validateEmail(email: string): Promise<ValidationResult>;
  validateBulk(emails: string[]): Promise<ValidationResult[]>;
}
