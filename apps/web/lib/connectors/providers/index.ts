import type { BaseConnector } from '../interfaces/base';
import type { ConnectionType, CredentialField } from '../interfaces/types';
import { HubSpotConnector } from './hubspot';
import { SmartleadConnector } from './smartlead';
import { MockCalendarConnector } from './mock-calendar';
import { MockCrmConnector } from './mock-crm';
import { MockEspConnector } from './mock-esp';
import { MockGenericConnector } from './mock-generic';
import { MockValidationConnector } from './mock-validator';
import { MockVoiceConnector } from './mock-voice';

export interface ProviderDefinition {
  name: string;
  displayName: string;
  type: ConnectionType;
  description: string;
  credentialFields: CredentialField[];
  factory: () => BaseConnector;
}

export const PROVIDER_REGISTRY: Record<string, ProviderDefinition> = {
  'mock-crm': {
    name: 'mock-crm',
    displayName: 'Mock CRM',
    type: 'crm',
    description: 'Test CRM connector for development.',
    credentialFields: [
      {
        name: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'Your CRM API key',
      },
    ],
    factory: () => new MockCrmConnector(),
  },
  hubspot: {
    name: 'hubspot',
    displayName: 'HubSpot',
    type: 'crm',
    description:
      'Connect your HubSpot CRM to sync contacts, companies, and deals.',
    credentialFields: [
      {
        name: 'accessToken',
        label: 'Private App Access Token',
        type: 'password',
        required: true,
        placeholder: 'pat-na1-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
      },
    ],
    factory: () => new HubSpotConnector(),
  },
  smartlead: {
    name: 'smartlead',
    displayName: 'Smartlead',
    type: 'esp',
    description:
      'Connect your Smartlead account to send cold email campaigns at scale.',
    credentialFields: [
      {
        name: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'Your Smartlead API key',
      },
    ],
    factory: () => new SmartleadConnector(),
  },
  'mock-esp': {
    name: 'mock-esp',
    displayName: 'Mock Email Sender',
    type: 'esp',
    description: 'Test email sender connector for development.',
    credentialFields: [
      {
        name: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'Your ESP API key',
      },
    ],
    factory: () => new MockEspConnector(),
  },
  'mock-voice': {
    name: 'mock-voice',
    displayName: 'Mock Voice AI',
    type: 'voice',
    description: 'Test voice AI connector for development.',
    credentialFields: [
      {
        name: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'Enter any string',
      },
    ],
    factory: () => new MockVoiceConnector(),
  },
  'mock-calendar': {
    name: 'mock-calendar',
    displayName: 'Mock Calendar',
    type: 'calendar',
    description: 'Test calendar connector for development.',
    credentialFields: [
      {
        name: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'Enter any string',
      },
    ],
    factory: () => new MockCalendarConnector(),
  },
  'mock-validator': {
    name: 'mock-validator',
    displayName: 'Mock Email Validator',
    type: 'validation',
    description: 'Test email validation connector for development.',
    credentialFields: [
      {
        name: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'Enter any string',
      },
    ],
    factory: () => new MockValidationConnector(),
  },
  'mock-generic': {
    name: 'mock-generic',
    displayName: 'Custom API',
    type: 'custom',
    description: 'Connect any REST API. Provide a base URL and API key.',
    credentialFields: [
      {
        name: 'baseUrl',
        label: 'Base URL',
        type: 'text',
        required: true,
        placeholder: 'https://api.example.com',
      },
      {
        name: 'apiKey',
        label: 'API Key',
        type: 'password',
        required: true,
        placeholder: 'Your API key',
      },
    ],
    factory: () => new MockGenericConnector(),
  },
};

export function getProvider(name: string): ProviderDefinition | undefined {
  return PROVIDER_REGISTRY[name];
}

export function getAllProviders(): ProviderDefinition[] {
  return Object.values(PROVIDER_REGISTRY);
}

export function createConnector(providerName: string): BaseConnector {
  const def = getProvider(providerName);
  if (!def) {
    throw new Error(`Unknown provider: ${providerName}`);
  }
  return def.factory();
}
