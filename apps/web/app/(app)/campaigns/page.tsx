'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useRouter } from 'next/navigation';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableSkeleton } from '@/components/ui/loading-skeletons';
import { STALE } from '@/lib/trpc/query-config';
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
  const listQuery = trpc.campaigns.list.useInfiniteQuery(
    { pageSize: 25 },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      staleTime: STALE.campaigns,
    },
  );

  const campaigns = useMemo(
    () => listQuery.data?.pages.flatMap((p) => p.campaigns) ?? [],
    [listQuery.data],
  );
  const total = listQuery.data?.pages[0]?.total ?? 0;

  if (listQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Campaigns</h1>
            <p className="text-muted-foreground">
              Create and monitor outbound email campaigns.
            </p>
          </div>
        </div>
        <TableSkeleton rows={6} columns={8} />
      </div>
    );
  }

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

      {campaigns.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No campaigns yet. Create your first campaign to start outreach.
        </p>
      )}

      {campaigns.length > 0 && (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left">
                <th className="p-3 font-medium">Name</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Contacts</th>
                <th className="p-3 font-medium">Sent</th>
                <th className="p-3 font-medium">Opened</th>
                <th className="p-3 font-medium">Replied</th>
                <th className="p-3 font-medium">Bounced</th>
                <th className="p-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr
                  key={c.id}
                  className="cursor-pointer border-b transition-colors hover:bg-muted/50"
                  onClick={() => router.push(`/campaigns/${c.id}`)}
                >
                  <td className="p-3 font-medium">{c.name}</td>
                  <td className="p-3">
                    <Badge variant={statusVariant(c.status)}>{c.status}</Badge>
                  </td>
                  <td className="p-3">{c.totalContacts ?? 0}</td>
                  <td className="p-3">{c.stats?.sent ?? 0}</td>
                  <td className="p-3">{c.stats?.opened ?? 0}</td>
                  <td className="p-3">{c.stats?.replied ?? 0}</td>
                  <td className="p-3">{c.stats?.bounced ?? 0}</td>
                  <td className="p-3">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {listQuery.hasNextPage && (
        <Button
          variant="outline"
          onClick={() => listQuery.fetchNextPage()}
          disabled={listQuery.isFetchingNextPage}
        >
          {listQuery.isFetchingNextPage
            ? 'Loading...'
            : `Load more (showing ${campaigns.length} of ${total})`}
        </Button>
      )}
    </div>
  );
}
