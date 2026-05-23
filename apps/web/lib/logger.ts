import 'server-only';

import pino, { type Logger } from 'pino';

const isDev = process.env.NODE_ENV !== 'production';

export const logger: Logger = pino({
  level: process.env.LOG_LEVEL || (isDev ? 'debug' : 'info'),

  transport: isDev
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
        },
      }
    : undefined,

  base: {
    service: 'resound-web',
    env: process.env.NODE_ENV || 'development',
  },

  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'credentials',
      'password',
      'apiKey',
      'accessToken',
      'CLERK_SECRET_KEY',
      'ANTHROPIC_API_KEY',
    ],
    censor: '[REDACTED]',
  },
});

export const connectorLogger = logger.child({ module: 'connectors' });
export const syncLogger = logger.child({ module: 'sync' });
export const classifierLogger = logger.child({ module: 'classifier' });
export const validationLogger = logger.child({ module: 'validation' });
export const campaignLogger = logger.child({ module: 'campaigns' });
export const webhookLogger = logger.child({ module: 'webhooks' });
export const rateLimitLogger = logger.child({ module: 'rate-limit' });
export const healthLogger = logger.child({ module: 'health' });
export const httpLogger = logger.child({ module: 'http' });
