import { and, eq } from 'drizzle-orm';

import { db } from '@resound/db';
import { contactIdentities, contacts } from '@resound/db/schema';

import type { Contact as SourceContact } from '../connectors/interfaces/types';

export interface ResolvedContact {
  contactId: string;
  action: 'matched' | 'created';
  matchedOn: 'email' | 'phone' | null;
}

type DbClient = typeof db;

export async function resolveContact(
  orgId: string,
  connectionId: string,
  sourceContact: SourceContact,
  tx: DbClient,
): Promise<ResolvedContact> {
  const existingIdentity = await tx.query.contactIdentities.findFirst({
    where: and(
      eq(contactIdentities.connectionId, connectionId),
      eq(contactIdentities.externalId, sourceContact.externalId),
    ),
    with: { contact: true },
  });

  if (existingIdentity) {
    await tx
      .update(contacts)
      .set({
        primaryEmail:
          sourceContact.email?.toLowerCase() ??
          existingIdentity.contact.primaryEmail,
        fullName: buildFullName(sourceContact) ?? existingIdentity.contact.fullName,
        firstName: sourceContact.firstName ?? existingIdentity.contact.firstName,
        lastName: sourceContact.lastName ?? existingIdentity.contact.lastName,
        phone: sourceContact.phone
          ? normalizePhone(sourceContact.phone)
          : existingIdentity.contact.phone,
        title: sourceContact.title ?? existingIdentity.contact.title,
        updatedAt: new Date(),
      })
      .where(eq(contacts.id, existingIdentity.contactId));

    await tx
      .update(contactIdentities)
      .set({
        sourceEmail: sourceContact.email ?? null,
        sourceData: sourceContact.sourceData ?? null,
        syncedAt: new Date(),
      })
      .where(eq(contactIdentities.id, existingIdentity.id));

    return {
      contactId: existingIdentity.contactId,
      action: 'matched',
      matchedOn: null,
    };
  }

  if (sourceContact.email) {
    const emailMatch = await tx.query.contacts.findFirst({
      where: and(
        eq(contacts.orgId, orgId),
        eq(contacts.primaryEmail, sourceContact.email.toLowerCase()),
      ),
    });

    if (emailMatch) {
      await createIdentity(tx, emailMatch.id, connectionId, sourceContact);
      return { contactId: emailMatch.id, action: 'matched', matchedOn: 'email' };
    }
  }

  if (sourceContact.phone) {
    const normalizedPhone = normalizePhone(sourceContact.phone);
    const phoneMatch = await tx.query.contacts.findFirst({
      where: and(eq(contacts.orgId, orgId), eq(contacts.phone, normalizedPhone)),
    });

    if (phoneMatch) {
      await createIdentity(tx, phoneMatch.id, connectionId, sourceContact);
      return { contactId: phoneMatch.id, action: 'matched', matchedOn: 'phone' };
    }
  }

  const [newContact] = await tx
    .insert(contacts)
    .values({
      orgId,
      primaryEmail: sourceContact.email?.toLowerCase() ?? null,
      fullName: buildFullName(sourceContact),
      firstName: sourceContact.firstName ?? null,
      lastName: sourceContact.lastName ?? null,
      phone: sourceContact.phone ? normalizePhone(sourceContact.phone) : null,
      title: sourceContact.title ?? null,
      status: 'active',
    })
    .returning();

  await createIdentity(tx, newContact.id, connectionId, sourceContact);

  return { contactId: newContact.id, action: 'created', matchedOn: null };
}

async function createIdentity(
  tx: DbClient,
  contactId: string,
  connectionId: string,
  sourceContact: SourceContact,
) {
  await tx
    .insert(contactIdentities)
    .values({
      contactId,
      connectionId,
      externalId: sourceContact.externalId,
      sourceEmail: sourceContact.email ?? null,
      sourceData: sourceContact.sourceData ?? null,
    })
    .onConflictDoUpdate({
      target: [contactIdentities.connectionId, contactIdentities.externalId],
      set: {
        sourceEmail: sourceContact.email ?? null,
        sourceData: sourceContact.sourceData ?? null,
        syncedAt: new Date(),
      },
    });
}

function buildFullName(contact: SourceContact): string | null {
  const parts = [contact.firstName, contact.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(' ') : null;
}

function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}
