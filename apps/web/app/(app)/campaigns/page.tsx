'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { trpc } from '@/lib/trpc/client';

function statusVariant(status: string) {
  switch (status) {
    case 'active':
      return 'default' as const;
    case 'paused':
      return 'secondary' as const;
    case 'completed':
      return 'outline' as const;
    case 'error':
      return 'destructive' as const;
    default:
      return 'secondary' as const;
  }
}

export default function CampaignsPage() {
  const router = useRouter();
  const listQuery = trpc.campaigns.list.useQuery();
  const campaigns = listQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Campaigns</h1>
          <p className="text-muted-foreground">
            Create and monitor outbound email campaigns.
          </p>
        </div>
        <Button asChild>
          <Link href="/campaigns/new">Create campaign</Link>
        </Button>
      </div>

      {listQuery.isLoading && (
        <p className="text-sm text-muted-foreground">Loading...</p>
      )}

      {!listQuery.isLoading && campaigns.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No campaigns yet. Create your first campaign to start outreach.
        </p>
      )}

      {campaigns.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Contacts</TableHead>
              <TableHead>Sent</TableHead>
              <TableHead>Opened</TableHead>
              <TableHead>Replied</TableHead>
              <TableHead>Bounced</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((c) => (
              <TableRow
                key={c.id}
                className="cursor-pointer"
                onClick={() => router.push(`/campaigns/${c.id}`)}
              >
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell>
                  <Badge variant={statusVariant(c.status)}>{c.status}</Badge>
                </TableCell>
                <TableCell>{c.totalContacts ?? 0}</TableCell>
                <TableCell>{c.stats?.sent ?? 0}</TableCell>
                <TableCell>{c.stats?.opened ?? 0}</TableCell>
                <TableCell>{c.stats?.replied ?? 0}</TableCell>
                <TableCell>{c.stats?.bounced ?? 0}</TableCell>
                <TableCell>
                  {new Date(c.createdAt).toLocaleDateString()}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
