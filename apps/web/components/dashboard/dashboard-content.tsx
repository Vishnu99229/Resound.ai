'use client';

import Link from 'next/link';

import { StatCardsSkeleton } from '@/components/ui/loading-skeletons';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { STALE } from '@/lib/trpc/query-config';
import { trpc } from '@/lib/trpc/client';

export function DashboardContent() {
  const orgQuery = trpc.org.current.useQuery(undefined, {
    staleTime: STALE.dashboard,
  });
  const contactStatsQuery = trpc.contacts.stats.useQuery(undefined, {
    staleTime: STALE.dashboard,
  });
  const campaignStatsQuery = trpc.campaigns.stats.useQuery(undefined, {
    staleTime: STALE.dashboard,
  });

  const isLoading =
    orgQuery.isLoading ||
    contactStatsQuery.isLoading ||
    campaignStatsQuery.isLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardDescription>Loading workspace...</CardDescription>
          </CardHeader>
        </Card>
        <StatCardsSkeleton count={3} />
      </div>
    );
  }

  const orgName = orgQuery.data?.name ?? 'your team';
  const stats = [
    {
      label: 'Contacts',
      value: String(contactStatsQuery.data?.totalContacts ?? 0),
    },
    {
      label: 'Active campaigns',
      value: String(campaignStatsQuery.data?.activeCampaigns ?? 0),
    },
    { label: 'Meetings booked', value: '0' },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Welcome to Resound, {orgName}</CardTitle>
          <CardDescription>
            Connect your CRM, sync contacts, and start outbound automation.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/connections">Manage connections</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/contacts">View contacts</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/campaigns">Campaigns</Link>
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader>
              <CardDescription>{stat.label}</CardDescription>
              <CardTitle className="text-3xl">{stat.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
