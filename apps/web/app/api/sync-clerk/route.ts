import { clerkClient } from '@clerk/nextjs/server';
import { eq, sql } from 'drizzle-orm';

import { db } from '@resound/db';
import {
  organizationMembers,
  organizations,
  users,
} from '@resound/db/schema';
import { withTiming } from '@/lib/middleware/timing';
import { rateLimiters, withRateLimitFallback } from '@/lib/rate-limit';

function normalizeClerkRole(role: string): 'owner' | 'admin' | 'member' {
  if (role.includes('owner') || role === 'org:creator') return 'owner';
  if (role.includes('admin')) return 'admin';
  return 'member';
}

/** Dev fallback: pull users/orgs/memberships from Clerk when webhooks cannot reach localhost. */
async function handler(req: Request): Promise<Response> {
  if (process.env.NODE_ENV === 'production') {
    return new Response('Not found', { status: 404 });
  }

  const authHeader = req.headers.get('authorization');
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey || authHeader !== `Bearer ${secretKey}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';
  const allowed = await withRateLimitFallback(() =>
    rateLimiters.public.limit(ip),
  );
  if (!allowed) {
    return new Response('Rate limited', { status: 429 });
  }

  const client = await clerkClient();

  const clerkUsers = await client.users.getUserList({ limit: 100 });
  for (const u of clerkUsers.data) {
    const email = u.emailAddresses[0]?.emailAddress ?? '';
    const fullName =
      [u.firstName, u.lastName].filter(Boolean).join(' ').trim() || null;

    await db
      .insert(users)
      .values({
        clerkUserId: u.id,
        email,
        fullName,
        imageUrl: u.imageUrl ?? null,
      })
      .onConflictDoUpdate({
        target: users.clerkUserId,
        set: {
          email,
          fullName,
          imageUrl: u.imageUrl ?? null,
          updatedAt: sql`now()`,
        },
      });
  }

  const clerkOrgs = await client.organizations.getOrganizationList({ limit: 100 });
  for (const o of clerkOrgs.data) {
    const slug = o.slug ?? o.id;

    await db
      .insert(organizations)
      .values({
        clerkOrgId: o.id,
        name: o.name,
        slug,
      })
      .onConflictDoUpdate({
        target: organizations.clerkOrgId,
        set: {
          name: o.name,
          slug,
          updatedAt: sql`now()`,
        },
      });

    const memberships = await client.organizations.getOrganizationMembershipList({
      organizationId: o.id,
      limit: 100,
    });

    for (const m of memberships.data) {
      const clerkUserId = m.publicUserData?.userId;
      if (!clerkUserId) continue;

      const [dbUser, dbOrg] = await Promise.all([
        db.query.users.findFirst({
          where: eq(users.clerkUserId, clerkUserId),
        }),
        db.query.organizations.findFirst({
          where: eq(organizations.clerkOrgId, o.id),
        }),
      ]);

      if (!dbUser || !dbOrg) continue;

      const role = normalizeClerkRole(m.role);

      await db
        .insert(organizationMembers)
        .values({
          orgId: dbOrg.id,
          userId: dbUser.id,
          role,
        })
        .onConflictDoUpdate({
          target: [organizationMembers.orgId, organizationMembers.userId],
          set: { role },
        });
    }
  }

  return Response.json({ synced: true });
}

export const POST = withTiming(handler);
