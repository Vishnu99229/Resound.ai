import 'server-only';

import { and, eq, inArray, sql } from 'drizzle-orm';

import { withOrgContext } from '@resound/db';
import type { CampaignStats } from '@resound/db/schema';
import {
  campaignContacts,
  campaigns,
  contacts,
  messages,
} from '@resound/db/schema';

import { ConnectorHub } from '../connectors/hub';
import {
  hasCampaignSupport,
  type ESPConnector,
} from '../connectors/interfaces/esp';
import { validateEmails } from '../validation/pipeline';
import { renderTemplate } from './template-engine';

function emptyStats(): CampaignStats {
  return {
    sent: 0,
    delivered: 0,
    opened: 0,
    clicked: 0,
    replied: 0,
    bounced: 0,
    unsubscribed: 0,
  };
}

async function getCampaignOrThrow(campaignId: string, orgId: string) {
  const campaign = await withOrgContext(orgId, async (tx) =>
    tx.query.campaigns.findFirst({
      where: and(eq(campaigns.id, campaignId), eq(campaigns.orgId, orgId)),
    }),
  );
  if (!campaign) throw new Error('Campaign not found');
  return campaign;
}

function getESPConnector(connector: Awaited<
  ReturnType<typeof ConnectorHub.getConnector>
>['connector']): ESPConnector {
  if (!hasCampaignSupport(connector)) {
    throw new Error('Connection does not support campaign management');
  }
  return connector;
}

export async function createCampaign(
  orgId: string,
  input: {
    name: string;
    connectionId: string;
    subject: string;
    bodyHtml: string;
    bodyText?: string;
    contactIds: string[];
  },
) {
  return withOrgContext(orgId, async (tx) => {
    const [campaign] = await tx
      .insert(campaigns)
      .values({
        orgId,
        connectionId: input.connectionId,
        name: input.name,
        subject: input.subject,
        bodyHtml: input.bodyHtml,
        bodyText: input.bodyText,
        status: 'draft',
        totalContacts: input.contactIds.length,
        validContacts: 0,
      })
      .returning();

    if (input.contactIds.length > 0) {
      await tx.insert(campaignContacts).values(
        input.contactIds.map((contactId) => ({
          campaignId: campaign.id,
          contactId,
          status: 'pending',
        })),
      );
    }

    return campaign;
  });
}

export async function validateCampaignContacts(
  campaignId: string,
  orgId: string,
) {
  await withOrgContext(orgId, async (tx) => {
    await tx
      .update(campaigns)
      .set({ status: 'validating', updatedAt: new Date() })
      .where(eq(campaigns.id, campaignId));
  });

  const rows = await withOrgContext(orgId, async (tx) =>
    tx.query.campaignContacts.findMany({
      where: eq(campaignContacts.campaignId, campaignId),
      with: { contact: true },
    }),
  );

  const emails = rows
    .map((r) => r.contact.primaryEmail)
    .filter((e): e is string => Boolean(e));

  const results = await validateEmails(emails, orgId);

  const emailToResult = new Map(results.map((r) => [r.email, r]));

  let valid = 0;
  let invalid = 0;
  let risky = 0;

  await withOrgContext(orgId, async (tx) => {
    for (const row of rows) {
      const email = row.contact.primaryEmail?.toLowerCase();
      if (!email) {
        invalid++;
        await tx
          .update(campaignContacts)
          .set({
            validationResult: 'invalid',
            validationReason: 'No email address',
            status: 'skipped',
          })
          .where(eq(campaignContacts.id, row.id));
        continue;
      }

      const result = emailToResult.get(email);
      if (!result) continue;

      if (result.result === 'valid') valid++;
      else if (result.result === 'risky') risky++;
      else invalid++;

      await tx
        .update(campaignContacts)
        .set({
          validationResult: result.result,
          validationReason: result.reason,
          status: result.result === 'invalid' ? 'skipped' : 'validated',
        })
        .where(eq(campaignContacts.id, row.id));
    }

    await tx
      .update(campaigns)
      .set({
        status: 'ready',
        validContacts: valid,
        updatedAt: new Date(),
      })
      .where(eq(campaigns.id, campaignId));
  });

  return { valid, invalid, risky, total: rows.length };
}

export async function launchCampaign(campaignId: string, orgId: string) {
  const campaign = await getCampaignOrThrow(campaignId, orgId);
  if (!campaign.connectionId) {
    throw new Error('Campaign has no ESP connection');
  }

  await withOrgContext(orgId, async (tx) => {
    await tx
      .update(campaigns)
      .set({ status: 'launching', updatedAt: new Date() })
      .where(eq(campaigns.id, campaignId));
  });

  const { connector } = await ConnectorHub.getConnector(
    campaign.connectionId,
    orgId,
  );
  const esp = getESPConnector(connector);

  const rows = await withOrgContext(orgId, async (tx) =>
    tx.query.campaignContacts.findMany({
      where: and(
        eq(campaignContacts.campaignId, campaignId),
        inArray(campaignContacts.validationResult, ['valid', 'risky']),
      ),
      with: { contact: { with: { company: true } } },
    }),
  );

  const leads = rows
    .filter((r) => r.contact.primaryEmail)
    .map((r) => ({
      email: r.contact.primaryEmail!,
      firstName: r.contact.firstName || undefined,
      lastName: r.contact.lastName || undefined,
      company: r.contact.company?.name || undefined,
      customFields: {
        subject: renderTemplate(campaign.subject || '', r.contact),
        body: renderTemplate(campaign.bodyHtml || '', r.contact),
      },
    }));

  const { externalId } = await esp.createCampaign!(campaign.name);
  await esp.addSequenceStep!(externalId, {
    subject: campaign.subject || '',
    bodyHtml: campaign.bodyHtml || '',
    bodyText: campaign.bodyText || undefined,
    stepNumber: 1,
    delayDays: 0,
  });
  await esp.addLeadsToCampaign!(externalId, leads);
  await esp.startCampaign!(externalId);

  const initialStats = emptyStats();
  initialStats.sent = leads.length;
  initialStats.delivered = leads.length;

  await withOrgContext(orgId, async (tx) => {
    await tx
      .update(campaigns)
      .set({
        externalCampaignId: externalId,
        status: 'active',
        launchedAt: new Date(),
        stats: initialStats,
        updatedAt: new Date(),
      })
      .where(eq(campaigns.id, campaignId));

    for (const row of rows) {
      const subject = renderTemplate(campaign.subject || '', row.contact);
      await tx.insert(messages).values({
        campaignId,
        contactId: row.contactId,
        toEmail: row.contact.primaryEmail!,
        subject,
        status: 'sent',
        sentAt: new Date(),
      });

      await tx
        .update(campaignContacts)
        .set({
          status: 'sent',
          sentAt: new Date(),
        })
        .where(eq(campaignContacts.id, row.id));
    }
  });

  return { externalCampaignId: externalId, leadsPushed: leads.length };
}

export async function refreshCampaignStats(campaignId: string, orgId: string) {
  const campaign = await getCampaignOrThrow(campaignId, orgId);
  if (!campaign.connectionId || !campaign.externalCampaignId) {
    throw new Error('Campaign is not linked to an ESP campaign');
  }

  const { connector } = await ConnectorHub.getConnector(
    campaign.connectionId,
    orgId,
  );
  const esp = getESPConnector(connector);

  const espStats = await esp.getCampaignStats!(campaign.externalCampaignId);
  const leadStatuses = await esp.getLeadStatuses!(
    campaign.externalCampaignId,
  );

  const stats: CampaignStats = {
    sent: espStats.stats?.sent ?? 0,
    delivered: espStats.stats?.delivered ?? 0,
    opened: espStats.stats?.opened ?? 0,
    clicked: espStats.stats?.clicked ?? 0,
    replied: espStats.stats?.replied ?? 0,
    bounced: espStats.stats?.bounced ?? 0,
    unsubscribed: 0,
  };

  await withOrgContext(orgId, async (tx) => {
    const ccRows = await tx.query.campaignContacts.findMany({
      where: eq(campaignContacts.campaignId, campaignId),
      with: { contact: true },
    });

    const emailToCc = new Map(
      ccRows
        .filter((r) => r.contact.primaryEmail)
        .map((r) => [r.contact.primaryEmail!.toLowerCase(), r]),
    );

    for (const lead of leadStatuses) {
      const cc = emailToCc.get(lead.email.toLowerCase());
      if (!cc) continue;

      const updates: Partial<typeof campaignContacts.$inferInsert> = {};
      let contactStatus: string | null = null;

      if (lead.bouncedAt || lead.status === 'bounced') {
        updates.status = 'bounced';
        updates.bouncedAt = lead.bouncedAt
          ? new Date(lead.bouncedAt)
          : new Date();
        contactStatus = 'bounced';
      } else if (lead.repliedAt || lead.status === 'replied') {
        updates.status = 'replied';
        updates.repliedAt = lead.repliedAt
          ? new Date(lead.repliedAt)
          : new Date();
      } else if (lead.openedAt || lead.status === 'opened') {
        updates.status = 'opened';
        updates.openedAt = lead.openedAt ? new Date(lead.openedAt) : new Date();
      } else if (lead.sentAt || lead.status === 'sent') {
        updates.status = 'sent';
        updates.sentAt = lead.sentAt ? new Date(lead.sentAt) : new Date();
      }

      if (Object.keys(updates).length > 0) {
        await tx
          .update(campaignContacts)
          .set(updates)
          .where(eq(campaignContacts.id, cc.id));
      }

      if (contactStatus === 'bounced') {
        await tx
          .update(contacts)
          .set({ status: 'bounced', updatedAt: new Date() })
          .where(eq(contacts.id, cc.contactId));
      }
    }

    await tx
      .update(campaigns)
      .set({
        stats,
        status: espStats.status === 'paused' ? 'paused' : campaign.status,
        updatedAt: new Date(),
      })
      .where(eq(campaigns.id, campaignId));
  });

  return stats;
}

export async function pauseCampaign(campaignId: string, orgId: string) {
  const campaign = await getCampaignOrThrow(campaignId, orgId);
  if (!campaign.connectionId || !campaign.externalCampaignId) {
    throw new Error('Campaign is not active in ESP');
  }

  const { connector } = await ConnectorHub.getConnector(
    campaign.connectionId,
    orgId,
  );
  const esp = getESPConnector(connector);
  await esp.pauseCampaign!(campaign.externalCampaignId);

  await withOrgContext(orgId, async (tx) => {
    await tx
      .update(campaigns)
      .set({ status: 'paused', updatedAt: new Date() })
      .where(eq(campaigns.id, campaignId));
  });
}

export async function deleteCampaign(campaignId: string, orgId: string) {
  const campaign = await getCampaignOrThrow(campaignId, orgId);
  if (campaign.status !== 'draft') {
    throw new Error('Only draft campaigns can be deleted');
  }

  await withOrgContext(orgId, async (tx) => {
    await tx.delete(campaigns).where(eq(campaigns.id, campaignId));
  });
}

export async function getActiveCampaignCount(orgId: string): Promise<number> {
  const result = await withOrgContext(orgId, async (tx) => {
    const [row] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(campaigns)
      .where(and(eq(campaigns.orgId, orgId), eq(campaigns.status, 'active')));
    return row?.count ?? 0;
  });
  return result;
}
