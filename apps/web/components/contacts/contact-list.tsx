'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { ContactSearch } from '@/components/contacts/contact-search';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TableSkeleton } from '@/components/ui/loading-skeletons';
import { VirtualList } from '@/components/ui/virtual-list';
import { useDebounce } from '@/hooks/use-debounce';
import { STALE } from '@/lib/trpc/query-config';
import { trpc } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';

const PROVIDER_COLORS: Record<string, string> = {
  hubspot: 'bg-orange-500',
  'mock-crm': 'bg-blue-500',
};

function SourceBadge({ provider }: { provider: string }) {
  const dotClass = PROVIDER_COLORS[provider] ?? 'bg-gray-500';
  const label =
    provider === 'mock-crm'
      ? 'Mock CRM'
      : provider.charAt(0).toUpperCase() + provider.slice(1);

  return (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <span className={`h-2 w-2 rounded-full ${dotClass}`} />
      {label}
    </Badge>
  );
}

const ROW_HEIGHT = 52;

export function ContactList() {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const pageSize = 25;

  const listQuery = trpc.contacts.list.useInfiniteQuery(
    { pageSize, search: debouncedSearch || undefined },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      staleTime: STALE.contacts,
    },
  );

  const allContacts = useMemo(
    () => listQuery.data?.pages.flatMap((p) => p.contacts) ?? [],
    [listQuery.data],
  );
  const total = listQuery.data?.pages[0]?.total ?? 0;
  const hasNextPage = listQuery.hasNextPage;

  if (listQuery.isLoading) {
    return <TableSkeleton rows={10} columns={6} />;
  }

  return (
    <div className="space-y-4">
      <ContactSearch
        value={searchInput}
        onChange={setSearchInput}
        total={total}
        loadedCount={allContacts.length}
      />

      {!listQuery.isLoading && allContacts.length === 0 && (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No contacts yet. Connect a CRM and sync your contacts.
        </p>
      )}

      {allContacts.length > 0 && (
        <>
          <div className="hidden border-b pb-2 text-sm font-medium text-muted-foreground md:grid md:grid-cols-[1.5fr_1.5fr_1fr_1fr_0.75fr_0.75fr] md:gap-4">
            <span>Name</span>
            <span className="hidden sm:block">Email</span>
            <span className="hidden md:block">Company</span>
            <span className="hidden lg:block">Phone</span>
            <span>Source</span>
            <span className="hidden md:block">Updated</span>
          </div>

          <VirtualList
            items={allContacts}
            estimateSize={ROW_HEIGHT}
            maxHeight="65vh"
            renderItem={(contact) => {
              const primarySource =
                contact.identities[0]?.connection?.provider ?? 'unknown';
              return (
                <div
                  role="button"
                  tabIndex={0}
                  className={cn(
                    'grid cursor-pointer grid-cols-1 items-center gap-2 border-b px-1 py-3 text-sm transition-colors hover:bg-muted/50',
                    'md:grid-cols-[1.5fr_1.5fr_1fr_1fr_0.75fr_0.75fr] md:gap-4',
                  )}
                  onClick={() => router.push(`/contacts/${contact.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      router.push(`/contacts/${contact.id}`);
                    }
                  }}
                >
                  <span className="font-medium">{contact.fullName || '—'}</span>
                  <span className="text-muted-foreground">
                    {contact.primaryEmail || '—'}
                  </span>
                  <span className="hidden text-muted-foreground md:block">
                    {contact.company?.name || '—'}
                  </span>
                  <span className="hidden text-muted-foreground lg:block">
                    {contact.phone || '—'}
                  </span>
                  <span>
                    <SourceBadge provider={primarySource} />
                  </span>
                  <span className="hidden text-muted-foreground md:block">
                    {new Date(contact.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              );
            }}
          />

          {hasNextPage && (
            <Button
              variant="outline"
              onClick={() => listQuery.fetchNextPage()}
              disabled={listQuery.isFetchingNextPage}
            >
              {listQuery.isFetchingNextPage
                ? 'Loading...'
                : `Load more (showing ${allContacts.length} of ${total})`}
            </Button>
          )}
        </>
      )}

      <p className="text-sm text-muted-foreground">
        <Link href="/connections" className="underline hover:text-foreground">
          Manage connections
        </Link>{' '}
        to sync more contacts.
      </p>
    </div>
  );
}
