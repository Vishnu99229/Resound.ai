import 'server-only';

import { httpLogger } from '@/lib/logger';

const SLOW_REQUEST_THRESHOLD_MS = 1000;

type Handler = (req: Request) => Promise<Response>;

export function withTiming(handler: Handler): Handler {
  return async (req: Request): Promise<Response> => {
    const start = Date.now();
    let response: Response;
    try {
      response = await handler(req);
    } catch (error) {
      const duration = Date.now() - start;
      httpLogger.error(
        {
          method: req.method,
          path: safePath(req.url),
          durationMs: duration,
          error: error instanceof Error ? error.message : String(error),
        },
        'Request handler threw',
      );
      throw error;
    }

    const duration = Date.now() - start;
    const path = safePath(req.url);
    const status = response.status;

    if (duration > SLOW_REQUEST_THRESHOLD_MS) {
      httpLogger.warn(
        { method: req.method, path, statusCode: status, durationMs: duration },
        `Slow request: ${req.method} ${path} took ${duration}ms`,
      );
    } else if (status >= 500) {
      httpLogger.error(
        { method: req.method, path, statusCode: status, durationMs: duration },
        `${req.method} ${path} ${status}`,
      );
    } else if (status >= 400) {
      httpLogger.warn(
        { method: req.method, path, statusCode: status, durationMs: duration },
        `${req.method} ${path} ${status}`,
      );
    } else {
      httpLogger.info(
        { method: req.method, path, statusCode: status, durationMs: duration },
        `${req.method} ${path} ${status}`,
      );
    }

    const headers = new Headers(response.headers);
    headers.set('X-Response-Time', `${duration}ms`);

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  };
}

function safePath(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}
