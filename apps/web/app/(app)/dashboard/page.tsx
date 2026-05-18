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

const stats = [
  { label: 'Contacts', value: '0' },
  { label: 'Active campaigns', value: '0' },
  { label: 'Meetings booked', value: '0' },
];

export default async function DashboardPage() {
  const caller = await createCaller();
  const org = await caller.org.current();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Welcome to Resound, {org.name}</CardTitle>
          <CardDescription>
            Connect your CRM, email sender, or custom API to get started.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/settings/connections">Manage connections</Link>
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
