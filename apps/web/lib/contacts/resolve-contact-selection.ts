import { and, eq, ilike, or } from 'drizzle-orm';

import { db } from '@resound/db';
import { contacts } from '@resound/db/schema';

type OrgDb = typeof db;

export type ContactFilter = {
  search?: string;
};

export async function resolveContactIds(
  tx: OrgDb,
  orgId: string,
  contactIds?: string[],
  contactFilter?: ContactFilter,
): Promise<string[]> {
  if (contactIds && contactIds.length > 0) {
    return contactIds;
  }

  if (!contactFilter) {
    return [];
  }

  const conditions = [eq(contacts.orgId, orgId)];

  if (contactFilter.search?.trim()) {
    const term = `%${contactFilter.search.trim()}%`;
    conditions.push(
      or(
        ilike(contacts.fullName, term),
        ilike(contacts.primaryEmail, term),
        ilike(contacts.phone, term),
      )!,
    );
  }

  const rows = await tx
    .select({ id: contacts.id })
    .from(contacts)
    .where(and(...conditions));

  return rows.map((r) => r.id);
}
