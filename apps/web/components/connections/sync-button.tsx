'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { trpc } from '@/lib/trpc/client';

interface SyncButtonProps {
  connectionId: string;
  onSynced?: () => void;
}

export function SyncButton({ connectionId, onSynced }: SyncButtonProps) {
  const [summary, setSummary] = useState<string | null>(null);
  const utils = trpc.useUtils();

  const syncMutation = trpc.contacts.sync.useMutation({
    onSuccess: (result) => {
      if (result.status === 'completed') {
        setSummary(`✅ ${result.created} new, ${result.updated} updated`);
        void utils.contacts.list.invalidate();
        void utils.contacts.stats.invalidate();
        void utils.connections.list.invalidate();
        onSynced?.();
      } else if (result.status === 'error') {
        setSummary(`❌ ${result.errorMessage ?? 'Sync failed'}`);
      }
    },
    onError: (error) => {
      setSummary(`❌ ${error.message}`);
    },
  });

  useEffect(() => {
    if (!summary) return;
    const timer = setTimeout(() => setSummary(null), 5000);
    return () => clearTimeout(timer);
  }, [summary]);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="outline"
        size="sm"
        onClick={() => syncMutation.mutate({ connectionId })}
        disabled={syncMutation.isPending}
      >
        {syncMutation.isPending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Syncing...
          </>
        ) : (
          'Sync Now'
        )}
      </Button>
      {summary && (
        <span className="max-w-[200px] text-right text-xs text-muted-foreground">
          {summary}
        </span>
      )}
    </div>
  );
}
