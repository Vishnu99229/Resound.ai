'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DetailSkeleton } from '@/components/ui/loading-skeletons';
import { STALE } from '@/lib/trpc/query-config';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { trpc } from '@/lib/trpc/client';

export function ContactDetail({ contactId }: { contactId: string }) {
  const contactQuery = trpc.contacts.byId.useQuery(
    { id: contactId },
    { staleTime: STALE.contactDetail },
  );

  if (contactQuery.isLoading) {
    return <DetailSkeleton />;
  }

  if (contactQuery.error || !contactQuery.data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/contacts">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to contacts
          </Link>
        </Button>
        <p className="text-sm text-destructive">Contact not found.</p>
      </div>
    );
  }

  const contact = contactQuery.data;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/contacts">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to contacts
        </Link>
      </Button>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {contact.fullName || 'Unnamed contact'}
        </h1>
        {contact.title && (
          <p className="text-muted-foreground">{contact.title}</p>
        )}
        {contact.company && (
          <p className="text-sm text-muted-foreground">{contact.company.name}</p>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Contact info</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            <span className="text-muted-foreground">Email: </span>
            {contact.primaryEmail || '—'}
          </p>
          <p>
            <span className="text-muted-foreground">Phone: </span>
            {contact.phone || '—'}
          </p>
          <p>
            <span className="text-muted-foreground">Status: </span>
            <Badge variant="secondary">{contact.status}</Badge>
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Source identities</CardTitle>
          <CardDescription>
            CRMs and systems this contact is linked to
          </CardDescription>
        </CardHeader>
        <CardContent>
          {contact.identities.length === 0 ? (
            <p className="text-sm text-muted-foreground">No linked sources.</p>
          ) : (
            <ul className="divide-y">
              {contact.identities.map((identity) => (
                <li key={identity.id} className="flex justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium">
                      {identity.connection?.displayName ??
                        identity.connection?.provider}
                    </p>
                    <p className="text-muted-foreground">
                      External ID: {identity.externalId}
                    </p>
                    {identity.sourceEmail && (
                      <p className="text-muted-foreground">
                        {identity.sourceEmail}
                      </p>
                    )}
                  </div>
                  <p className="text-muted-foreground">
                    {new Date(identity.syncedAt).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Activity</CardTitle>
          <CardDescription>Recent events for this contact</CardDescription>
        </CardHeader>
        <CardContent>
          {contact.activities.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activity yet.</p>
          ) : (
            <ul className="space-y-3">
              {contact.activities.map((activity) => (
                <li key={activity.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{activity.activityType}</span>
                    <span className="text-muted-foreground">
                      {new Date(activity.occurredAt).toLocaleString()}
                    </span>
                  </div>
                  {activity.source && (
                    <p className="text-muted-foreground">via {activity.source}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
