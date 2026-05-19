'use client';

import { useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';

import { AddConnectionDialog } from '@/components/connections/add-connection-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { SyncButton } from '@/components/connections/sync-button';
import { getCategoryLabel } from '@/lib/connectors/category-display';
import { trpc } from '@/lib/trpc/client';

export function ConnectionsPanel() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const utils = trpc.useUtils();

  const listQuery = trpc.connections.list.useQuery();
  const deleteMutation = trpc.connections.delete.useMutation({
    onSuccess: () => utils.connections.list.invalidate(),
  });

  const connections = listQuery.data ?? [];

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Connections</CardTitle>
            <CardDescription>
              Connect CRMs, email senders, custom APIs, and more.
            </CardDescription>
          </div>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add connection
          </Button>
        </CardHeader>
        <CardContent>
          {listQuery.isLoading && (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {!listQuery.isLoading && connections.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No connections yet. Add one to get started.
            </p>
          )}

          {connections.length > 0 && (
            <ul className="divide-y rounded-lg border">
              {connections.map((conn) => (
                <li
                  key={conn.id}
                  className="flex items-center justify-between gap-4 p-4"
                >
                  <div>
                    <p className="font-medium">{conn.displayName}</p>
                    <p className="text-sm text-muted-foreground">
                      {conn.provider} · {getCategoryLabel(conn.type)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {conn.type === 'crm' && (
                      <SyncButton connectionId={conn.id} />
                    )}
                    <Badge
                      variant={conn.status === 'active' ? 'secondary' : 'destructive'}
                    >
                      {conn.status}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteMutation.mutate({ id: conn.id })}
                      disabled={deleteMutation.isPending}
                      aria-label="Delete connection"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <AddConnectionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={() => utils.connections.list.invalidate()}
      />
    </>
  );
}
