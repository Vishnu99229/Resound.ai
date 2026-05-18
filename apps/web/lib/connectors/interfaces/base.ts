import type { ConnectorConfig, TestResult } from './types';

/**
 * BaseConnector — every connector in Resound implements this.
 * Specialized interfaces (CRMConnector, ESPConnector, etc.) extend it
 * with domain-specific methods. A connector that doesn't fit any
 * category just implements BaseConnector directly.
 */
export interface BaseConnector {
  readonly provider: string;
  readonly type: string;
  readonly capabilities: string[];
  init(config: ConnectorConfig): void;
  testConnection(): Promise<TestResult>;
  handleWebhook?(
    payload: unknown,
    headers: Record<string, string>,
  ): Promise<{ acknowledged: boolean }>;
}
