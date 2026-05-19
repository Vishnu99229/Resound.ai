'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

export type EspConnection = {
  id: string;
  displayName: string;
  provider: string;
  status: string;
  type: string;
};

function statusIcon(status: string): string {
  if (status === 'active') return '✅';
  if (status === 'error') return '⚠️';
  return '⏸';
}

function ConnectionOptionLabel({ conn }: { conn: EspConnection }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5 text-left">
      <span aria-hidden>{statusIcon(conn.status)}</span>
      <span className="font-medium">{conn.displayName}</span>
      <span className="text-xs text-muted-foreground">· {conn.provider}</span>
      <span className="text-xs capitalize text-muted-foreground">
        · {conn.status}
      </span>
    </span>
  );
}

interface EspConnectionSelectorProps {
  connections: EspConnection[];
  value: string;
  onChange: (connectionId: string) => void;
  isLoading?: boolean;
}

export function EspConnectionSelector({
  connections,
  value,
  onChange,
  isLoading,
}: EspConnectionSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = connections.find((c) => c.id === value);

  useEffect(() => {
    if (connections.length === 1 && !value) {
      onChange(connections[0].id);
    }
  }, [connections, value, onChange]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Label>Email sender</Label>
        <div className="flex h-10 items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading connections...
        </div>
      </div>
    );
  }

  if (connections.length === 0) {
    return (
      <div className="space-y-2">
        <Label>Email sender</Label>
        <div className="space-y-3 rounded-lg border border-dashed p-6">
          <p className="font-medium">⚠ No email senders connected yet</p>
          <p className="text-sm text-muted-foreground">
            You need to connect an email sender like Smartlead, Instantly, or
            use Mock Email Sender for testing.
          </p>
          <Button variant="outline" asChild>
            <Link href="/connections">+ Connect Email Sender</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2" ref={containerRef}>
      <Label htmlFor="esp-connection-trigger">Email sender</Label>
      <div className="relative">
        <button
          id="esp-connection-trigger"
          type="button"
          aria-expanded={open}
          aria-haspopup="listbox"
          className={cn(
            'flex h-10 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm',
            'ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          )}
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className="min-w-0 flex-1 truncate text-left">
            {selected ? (
              <ConnectionOptionLabel conn={selected} />
            ) : (
              <span className="text-muted-foreground">
                Select email sender...
              </span>
            )}
          </span>
          <ChevronDown
            className={cn(
              'ml-2 h-4 w-4 shrink-0 opacity-50 transition-transform',
              open && 'rotate-180',
            )}
          />
        </button>

        {open && (
          <div
            role="listbox"
            className="absolute z-50 mt-1 w-full rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
          >
            {connections.map((conn) => (
              <button
                key={conn.id}
                type="button"
                role="option"
                aria-selected={conn.id === value}
                className={cn(
                  'flex w-full rounded-sm px-2 py-2 text-sm hover:bg-accent',
                  conn.id === value && 'bg-accent',
                  conn.status === 'error' && 'text-destructive',
                )}
                onClick={() => {
                  onChange(conn.id);
                  setOpen(false);
                }}
              >
                <ConnectionOptionLabel conn={conn} />
              </button>
            ))}
            <Separator className="my-1" />
            <Link
              href="/connections"
              className="block rounded-sm px-2 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
              onClick={() => setOpen(false)}
            >
              + Connect new email sender
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
