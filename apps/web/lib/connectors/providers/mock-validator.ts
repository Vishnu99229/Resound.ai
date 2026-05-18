import type { ValidationConnector } from '../interfaces/validation';
import type { ValidationResult } from '../interfaces/validation';
import type { ConnectorConfig, TestResult } from '../interfaces/types';

export class MockValidationConnector implements ValidationConnector {
  readonly provider = 'mock-validator';
  readonly type = 'validation' as const;
  readonly capabilities = ['validate_email' as const, 'validate_bulk' as const];
  private config: ConnectorConfig | null = null;

  init(config: ConnectorConfig): void {
    this.config = config;
  }

  async testConnection(): Promise<TestResult> {
    if (!this.config?.credentials.apiKey?.trim()) {
      return { success: false, message: 'API key is required' };
    }
    return {
      success: true,
      message: 'Mock Email Validator connected successfully',
    };
  }

  async validateEmail(email: string): Promise<ValidationResult> {
    const normalized = email.toLowerCase();

    if (normalized.includes('bounce') || normalized.includes('invalid')) {
      return {
        email,
        valid: false,
        risk: 'invalid',
        reason: 'Known bad address',
        provider: this.provider,
      };
    }

    const atIndex = normalized.indexOf('@');
    const domain =
      atIndex >= 0 ? normalized.slice(atIndex + 1) : '';

    if (atIndex >= 0 && domain.includes('.')) {
      return {
        email,
        valid: true,
        risk: 'safe',
        reason: 'Valid format',
        provider: this.provider,
      };
    }

    return {
      email,
      valid: true,
      risk: 'risky',
      reason: 'Catch-all domain suspected',
      provider: this.provider,
    };
  }

  async validateBulk(emails: string[]): Promise<ValidationResult[]> {
    return Promise.all(emails.map((email) => this.validateEmail(email)));
  }
}
