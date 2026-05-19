'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';

import { CampaignStatsBar } from '@/components/campaigns/campaign-stats';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DetailSkeleton } from '@/components/ui/loading-skeletons';
import { VirtualList } from '@/components/ui/virtual-list';
import { STALE } from '@/lib/trpc/query-config';
import { trpc } from '@/lib/trpc/client';

const ROW_HEIGHT = 52;

export function CampaignDetail({ campaignId }: { campaignId: string }) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const utils = trpc.useUtils();

  const query = trpc.campaigns.byId.useQuery(
    { id: campaignId },
    {
      staleTime: STALE.campaignDetail,
      refetchInterval: (q) =>
        q.state.data?.status === 'active' ? 10_000 : false,
    },
  );

  const refreshMutation = trpc.campaigns.refreshStats.useMutation({
    onSuccess: (_data, variables) => {
      void utils.campaigns.byId.invalidate({ id: variables.campaignId });
      void utils.campaigns.list.invalidate();
      void utils.contacts.list.invalidate();
    },
  });

  const pauseMutation = trpc.campaigns.pause.useMutation({
    onSuccess: (_data, variables) => {
      void utils.campaigns.byId.invalidate({ id: variables.campaignId });
      void utils.campaigns.list.invalidate();
      void utils.campaigns.stats.invalidate();
    },
  });

  const contacts = useMemo(() => {
    const all = query.data?.campaignContacts ?? [];
    if (statusFilter === 'all') return all;
    return all.filter((cc) => cc.status === statusFilter);
  }, [query.data?.campaignContacts, statusFilter]);

  if (query.isLoading) {
    return <DetailSkeleton />;
  }

  if (!query.data) {
    return <p className="text-destructive">Campaign not found.</p>;
  }

  const campaign = query.data;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/campaigns">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to campaigns
        </Link>
      </Button>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{campaign.name}</h1>
          <p className="text-muted-foreground">
            {campaign.connection?.displayName ?? 'No connection'} ·{' '}
            <Badge variant="secondary">{campaign.status}</Badge>
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => refreshMutation.mutate({ campaignId })}
            disabled={refreshMutation.isPending}
          >
            {refreshMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Refresh stats
          </Button>
          {campaign.status === 'active' && (
            <Button
              variant="outline"
              onClick={() => pauseMutation.mutate({ campaignId })}
              disabled={pauseMutation.isPending}
            >
              Pause
            </Button>
          )}
        </div>
      </div>

      <CampaignStatsBar stats={campaign.stats ?? undefined} />

      <div className="flex flex-wrap gap-2">
        {['all', 'sent', 'opened', 'replied', 'bounced', 'failed'].map((s) => (
          <Button
            key={s}
            size="sm"
            variant={statusFilter === s ? 'default' : 'outline'}
            onClick={() => setStatusFilter(s)}
          >
            {s}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-[1fr_1.5fr_0.75fr_0.75fr] gap-2 border-b pb-2 text-sm font-medium text-muted-foreground">
        <span>Name</span>
        <span>Email</span>
        <span>Status</span>
        <span>Validation</span>
      </div>

      {contacts.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No contacts match this filter.
        </p>
      ) : (
        <VirtualList
          items={contacts}
          estimateSize={ROW_HEIGHT}
          maxHeight="60vh"
          renderItem={(cc) => (
            <div className="grid grid-cols-[1fr_1.5fr_0.75fr_0.75fr] items-center gap-2 border-b py-3 text-sm">
              <span>{cc.contact.fullName || '—'}</span>
              <span className="truncate text-muted-foreground">
                {cc.contact.primaryEmail || '—'}
              </span>
              <span>
                <Badge variant="outline">{cc.status}</Badge>
              </span>
              <span className="text-muted-foreground">
                {cc.validationResult ?? '—'}
              </span>
            </div>
          )}
        />
      )}
    </div>
  );
}
