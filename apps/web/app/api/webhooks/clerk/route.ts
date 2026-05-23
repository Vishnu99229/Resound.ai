import { headers } from 'next/headers';
import { type WebhookEvent } from '@clerk/nextjs/server';
import { and, eq, sql } from 'drizzle-orm';
import { Webhook } from 'svix';

import { db } from '@resound/db';
import {
  organizationMembers,
  organizations,
  users,
} from '@resound/db/schema';
import { webhookLogger } from '@/lib/logger';
import { withTiming } from '@/lib/middleware/timing';
import { rateLimiters, withRateLimitFallback } from '@/lib/rate-limit';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getString(source: Record<string, unknown>, key: string): string | null {
  const value = source[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function getPrimaryEmail(data: Record<string, unknown>): string {
  const emails = Array.isArray(data.email_addresses)
    ? data.email_addresses
    : [];
  const primaryEmailAddressId = getString(data, 'primary_email_address_id');
  const primary = emails.find(
    (email): email is Record<string, unknown> =>
      isRecord(email) && getString(email, 'id') === primaryEmailAddressId,
  );
  const fallback = emails.find(isRecord);
  const emailAddress =
    (primary && getString(primary, 'email_address')) ??
    (fallback && getString(fallback, 'email_address'));

  if (!emailAddress) {
    throw new Error('Clerk user event did not include an email address');
  }

  return emailAddress;
}

function getFullName(data: Record<string, unknown>): string | null {
  const firstName = getString(data, 'first_name');
  const lastName = getString(data, 'last_name');
  const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
  return fullName.length > 0 ? fullName : null;
}

function getMembershipRefs(data: Record<string, unknown>) {
  const organization = isRecord(data.organization) ? data.organization : null;
  const publicUserData = isRecord(data.public_user_data)
    ? data.public_user_data
    : null;

  return {
    clerkOrgId: organization ? getString(organization, 'id') : null,
    clerkUserId: publicUserData ? getString(publicUserData, 'user_id') : null,
  };
}

function normalizeRole(role: string | null): 'owner' | 'admin' | 'member' {
  if (role?.includes('owner')) return 'owner';
  if (role?.includes('admin')) return 'admin';
  return 'member';
}

async function upsertUser(data: Record<string, unknown>) {
  const clerkUserId = getString(data, 'id');
  if (!clerkUserId) throw new Error('Clerk user event missing id');

  await db
    .insert(users)
    .values({
      clerkUserId,
      email: getPrimaryEmail(data),
      fullName: getFullName(data),
      imageUrl: getString(data, 'image_url'),
    })
    .onConflictDoUpdate({
      target: users.clerkUserId,
      set: {
        email: getPrimaryEmail(data),
        fullName: getFullName(data),
        imageUrl: getString(data, 'image_url'),
        updatedAt: sql`now()`,
      },
    });
}

async function upsertOrganization(data: Record<string, unknown>) {
  const clerkOrgId = getString(data, 'id');
  const name = getString(data, 'name');
  const slug = getString(data, 'slug');

  if (!clerkOrgId || !name || !slug) {
    throw new Error('Clerk organization event missing required fields');
  }

  await db
    .insert(organizations)
    .values({ clerkOrgId, name, slug })
    .onConflictDoUpdate({
      target: organizations.clerkOrgId,
      set: {
        name,
        slug,
        updatedAt: sql`now()`,
      },
    });
}

async function createMembership(data: Record<string, unknown>) {
  const { clerkOrgId, clerkUserId } = getMembershipRefs(data);
  if (!clerkOrgId || !clerkUserId) return;

  const [org, user] = await Promise.all([
    db.query.organizations.findFirst({
      where: eq(organizations.clerkOrgId, clerkOrgId),
    }),
    db.query.users.findFirst({
      where: eq(users.clerkUserId, clerkUserId),
    }),
  ]);

  if (!org || !user) return;

  await db
    .insert(organizationMembers)
    .values({
      orgId: org.id,
      userId: user.id,
      role: normalizeRole(getString(data, 'role')),
    })
    .onConflictDoUpdate({
      target: [organizationMembers.orgId, organizationMembers.userId],
      set: {
        role: normalizeRole(getString(data, 'role')),
      },
    });
}

async function deleteMembership(data: Record<string, unknown>) {
  const { clerkOrgId, clerkUserId } = getMembershipRefs(data);
  if (!clerkOrgId || !clerkUserId) return;

  const [org, user] = await Promise.all([
    db.query.organizations.findFirst({
      where: eq(organizations.clerkOrgId, clerkOrgId),
    }),
    db.query.users.findFirst({
      where: eq(users.clerkUserId, clerkUserId),
    }),
  ]);

  if (!org || !user) return;

  await db
    .delete(organizationMembers)
    .where(
      and(
        eq(organizationMembers.orgId, org.id),
        eq(organizationMembers.userId, user.id),
      ),
    );
}

async function handler(req: Request): Promise<Response> {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    return new Response('Missing CLERK_WEBHOOK_SECRET', { status: 500 });
  }

  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';
  const allowed = await withRateLimitFallback(() =>
    rateLimiters.webhook.limit(ip),
  );
  if (!allowed) {
    return new Response('Rate limited', { status: 429 });
  }

  const payload = await req.text();
  const hdrs = await headers();
  const wh = new Webhook(webhookSecret);

  let evt: WebhookEvent;
  try {
    evt = wh.verify(payload, {
      'svix-id': hdrs.get('svix-id')!,
      'svix-timestamp': hdrs.get('svix-timestamp')!,
      'svix-signature': hdrs.get('svix-signature')!,
    }) as WebhookEvent;
  } catch {
    return new Response('Invalid signature', { status: 400 });
  }

  if (!isRecord(evt.data)) {
    return new Response('Invalid payload', { status: 400 });
  }

  try {
    switch (evt.type) {
    case 'user.created':
    case 'user.updated':
      await upsertUser(evt.data);
      break;
    case 'user.deleted': {
      const clerkUserId = getString(evt.data, 'id');
      if (clerkUserId) {
        await db.delete(users).where(eq(users.clerkUserId, clerkUserId));
      }
      break;
    }
    case 'organization.created':
    case 'organization.updated':
      await upsertOrganization(evt.data);
      break;
    case 'organization.deleted': {
      const clerkOrgId = getString(evt.data, 'id');
      if (clerkOrgId) {
        await db
          .delete(organizations)
          .where(eq(organizations.clerkOrgId, clerkOrgId));
      }
      break;
    }
    case 'organizationMembership.created':
      await createMembership(evt.data);
      break;
    case 'organizationMembership.deleted':
      await deleteMembership(evt.data);
      break;
    default:
      break;
    }
  } catch (error) {
    webhookLogger.error(
      {
        eventType: evt.type,
        error: error instanceof Error ? error.message : String(error),
      },
      'Clerk webhook handler failed',
    );
    return new Response('Webhook handler failed', { status: 500 });
  }

  webhookLogger.info({ eventType: evt.type }, 'Clerk webhook processed');
  return new Response('ok', { status: 200 });
}

export const POST = withTiming(handler);
