'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';

import { CampaignStatsBar } from '@/components/campaigns/campaign-stats';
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

export function CampaignDetail({ campaignId }: { campaignId: string }) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const utils = trpc.useUtils();

  const query = trpc.campaigns.byId.useQuery({ id: campaignId });
  const refreshMutation = trpc.campaigns.refreshStats.useMutation({
    onSuccess: () => utils.campaigns.byId.invalidate({ id: campaignId }),
  });
  const pauseMutation = trpc.campaigns.pause.useMutation({
    onSuccess: () => utils.campaigns.byId.invalidate({ id: campaignId }),
  });

  if (query.isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!query.data) {
    return <p className="text-destructive">Campaign not found.</p>;
  }

  const campaign = query.data;
  const contacts = campaign.campaignContacts.filter((cc) => {
    if (statusFilter === 'all') return true;
    return cc.status === statusFilter;
  });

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

      <div className="flex gap-2">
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

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Validation</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {contacts.map((cc) => (
            <TableRow key={cc.id}>
              <TableCell>{cc.contact.fullName || '—'}</TableCell>
              <TableCell>{cc.contact.primaryEmail || '—'}</TableCell>
              <TableCell>
                <Badge variant="outline">{cc.status}</Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {cc.validationResult ?? '—'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
