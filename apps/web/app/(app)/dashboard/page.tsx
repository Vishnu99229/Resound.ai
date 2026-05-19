import Link from 'next/link';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { createCaller } from '@/lib/trpc/server';

export default async function DashboardPage() {
  const caller = await createCaller();
  const [org, contactStats, campaignStats] = await Promise.all([
    caller.org.current(),
    caller.contacts.stats(),
    caller.campaigns.stats(),
  ]);

  const stats = [
    { label: 'Contacts', value: String(contactStats.totalContacts) },
    { label: 'Active campaigns', value: String(campaignStats.activeCampaigns) },
    { label: 'Meetings booked', value: '0' },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Welcome to Resound, {org.name}</CardTitle>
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
