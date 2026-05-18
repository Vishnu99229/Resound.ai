import type { GenericConnector } from '../interfaces/generic';
import type { GenericRequest, GenericResponse } from '../interfaces/generic';
import type { ConnectorConfig, TestResult } from '../interfaces/types';

export class MockGenericConnector implements GenericConnector {
  readonly provider = 'mock-generic';
  readonly type = 'custom' as const;
  readonly capabilities = ['http_request' as const, 'webhook_receive' as const];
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
      message: 'Custom API connected successfully',
      details: {
        baseUrl:
          this.config.credentials.baseUrl || 'https://mock-api.example.com',
      },
    };
  }

  async request(req: GenericRequest): Promise<GenericResponse> {
    return {
      status: 200,
      headers: { 'content-type': 'application/json' },
      body: {
        echo: true,
        method: req.method,
        path: req.path,
        message: 'Mock generic connector echoed your request',
      },
    };
  }
}
