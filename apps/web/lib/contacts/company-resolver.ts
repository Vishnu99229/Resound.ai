import { and, eq } from 'drizzle-orm';

import { db } from '@resound/db';
import { companies } from '@resound/db/schema';

type DbClient = typeof db;

export async function resolveCompany(
  orgId: string,
  email: string | null | undefined,
  companyName: string | null | undefined,
  tx: DbClient,
): Promise<string | null> {
  const domain = extractDomain(email ?? null);

  if (!domain && !companyName) return null;

  if (domain) {
    const existing = await tx.query.companies.findFirst({
      where: and(eq(companies.orgId, orgId), eq(companies.domain, domain)),
    });

    if (existing) {
      if (companyName && (!existing.name || existing.name === domain)) {
        await tx
          .update(companies)
          .set({
            name: companyName,
            updatedAt: new Date(),
          })
          .where(eq(companies.id, existing.id));
      }
      return existing.id;
    }

    const [newCompany] = await tx
      .insert(companies)
      .values({
        orgId,
        name: companyName || domain,
        domain,
      })
      .onConflictDoNothing()
      .returning();

    if (!newCompany) {
      const refetched = await tx.query.companies.findFirst({
        where: and(eq(companies.orgId, orgId), eq(companies.domain, domain)),
      });
      return refetched?.id ?? null;
    }

    return newCompany.id;
  }

  if (companyName) {
    const existing = await tx.query.companies.findFirst({
      where: and(eq(companies.orgId, orgId), eq(companies.name, companyName)),
    });

    if (existing) return existing.id;

    const [newCompany] = await tx
      .insert(companies)
      .values({
        orgId,
        name: companyName,
      })
      .returning();

    return newCompany.id;
  }

  return null;
}

function extractDomain(email: string | null): string | null {
  if (!email || !email.includes('@')) return null;
  const domain = email.split('@')[1].toLowerCase();

  const freeEmailDomains = [
    'gmail.com',
    'yahoo.com',
    'hotmail.com',
    'outlook.com',
    'aol.com',
    'icloud.com',
    'mail.com',
    'protonmail.com',
    'zoho.com',
    'yandex.com',
    'rediffmail.com',
  ];

  if (freeEmailDomains.includes(domain)) return null;

  return domain;
}
