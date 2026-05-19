import type { CRMConnector } from '../interfaces/crm';
import type {
  ConnectorConfig,
  Contact,
  ContactPage,
  TestResult,
} from '../interfaces/types';

const HUBSPOT_API_BASE = 'https://api.hubapi.com';
const CONTACT_PROPERTIES = [
  'email',
  'firstname',
  'lastname',
  'phone',
  'company',
  'jobtitle',
  'lifecyclestage',
  'createdate',
  'lastmodifieddate',
].join(',');

interface HubSpotContactResult {
  id: string;
  properties: Record<string, string | null | undefined>;
}

interface HubSpotListResponse {
  results: HubSpotContactResult[];
  paging?: { next?: { after?: string } };
}

interface HubSpotSearchResponse {
  total?: number;
}

interface HubSpotAccountDetails {
  portalId?: number;
  accountType?: string;
  timeZone?: string;
}

export class HubSpotConnector implements CRMConnector {
  readonly provider = 'hubspot';
  readonly type = 'crm' as const;
  readonly capabilities = [
    'pull_contacts' as const,
    'push_contacts' as const,
    'sync_events' as const,
  ];
  private accessToken = '';

  init(config: ConnectorConfig): void {
    this.accessToken = config.credentials.accessToken ?? '';
  }

  private async hubspotFetch(
    path: string,
    options: RequestInit = {},
  ): Promise<Response> {
    const response = await fetch(`${HUBSPOT_API_BASE}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`HubSpot API error ${response.status}: ${errorBody}`);
    }

    return response;
  }

  async testConnection(): Promise<TestResult> {
    try {
      const response = await this.hubspotFetch('/account-info/v3/details');
      const data = (await response.json()) as HubSpotAccountDetails;
      return {
        success: true,
        message: `Connected to HubSpot portal: ${data.portalId}`,
        details: {
          portalId: data.portalId,
          accountType: data.accountType,
          timeZone: data.timeZone,
        },
      };
    } catch (error) {
      return {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to connect to HubSpot',
      };
    }
  }

  async pullContacts(cursor?: string, pageSize = 100): Promise<ContactPage> {
    let url = `/crm/v3/objects/contacts?limit=${pageSize}&properties=${CONTACT_PROPERTIES}`;
    if (cursor) {
      url += `&after=${cursor}`;
    }

    const response = await this.hubspotFetch(url);
    const data = (await response.json()) as HubSpotListResponse;

    const contacts: Contact[] = data.results.map((r) => ({
      externalId: r.id,
      email: r.properties.email ?? null,
      firstName: r.properties.firstname ?? null,
      lastName: r.properties.lastname ?? null,
      company: r.properties.company ?? null,
      phone: r.properties.phone ?? null,
      title: r.properties.jobtitle ?? null,
      sourceData: r.properties as Record<string, unknown>,
    }));

    return {
      contacts,
      nextCursor: data.paging?.next?.after ?? null,
      total: null,
    };
  }

  async pushContact(contact: Partial<Contact>): Promise<{ externalId: string }> {
    const properties: Record<string, string> = {};
    if (contact.email) properties.email = contact.email;
    if (contact.firstName) properties.firstname = contact.firstName;
    if (contact.lastName) properties.lastname = contact.lastName;
    if (contact.phone) properties.phone = contact.phone;
    if (contact.company) properties.company = contact.company;
    if (contact.title) properties.jobtitle = contact.title;

    const response = await this.hubspotFetch('/crm/v3/objects/contacts', {
      method: 'POST',
      body: JSON.stringify({ properties }),
    });

    const data = (await response.json()) as { id: string };
    return { externalId: data.id };
  }

  async getContactCount(): Promise<number> {
    try {
      const response = await this.hubspotFetch('/crm/v3/objects/contacts/search', {
        method: 'POST',
        body: JSON.stringify({
          filterGroups: [],
          limit: 1,
        }),
      });
      const data = (await response.json()) as HubSpotSearchResponse;
      return data.total ?? 0;
    } catch {
      return 0;
    }
  }
}
