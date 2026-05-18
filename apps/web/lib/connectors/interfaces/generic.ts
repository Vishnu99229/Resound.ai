import type { BaseConnector } from './base';

export interface GenericRequest {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
  body?: unknown;
}

export interface GenericResponse {
  status: number;
  headers: Record<string, string>;
  body: unknown;
}

/**
 * GenericConnector — the escape hatch for any API that doesn't fit
 * a specialized category.
 */
export interface GenericConnector extends BaseConnector {
  readonly type: 'custom';
  readonly capabilities: ('http_request' | 'webhook_receive')[];
  request(req: GenericRequest): Promise<GenericResponse>;
}
