'use client';

import { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';

import { ContactSearch } from '@/components/contacts/contact-search';
import { Button } from '@/components/ui/button';
import { TableSkeleton } from '@/components/ui/loading-skeletons';
import { VirtualList } from '@/components/ui/virtual-list';
import { useDebounce } from '@/hooks/use-debounce';
import { STALE } from '@/lib/trpc/query-config';
import { trpc } from '@/lib/trpc/client';

const ROW_HEIGHT = 48;

export type ContactSelection =
  | { mode: 'ids'; contactIds: string[] }
  | {
      mode: 'filter';
      contactFilter: { search?: string };
      count: number;
    };

export function getSelectionCount(selection: ContactSelection): number {
  return selection.mode === 'ids' ? selection.contactIds.length : selection.count;
}

interface ContactSelectorProps {
  selection: ContactSelection;
  onChange: (selection: ContactSelection) => void;
}

export function ContactSelector({ selection, onChange }: ContactSelectorProps) {
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 300);
  const pageSize = 50;

  const listQuery = trpc.contacts.list.useInfiniteQuery(
    { pageSize, search: debouncedSearch || undefined },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
      staleTime: STALE.contacts,
    },
  );

  const contacts = useMemo(
    () => listQuery.data?.pages.flatMap((p) => p.contacts) ?? [],
    [listQuery.data],
  );
  const total = listQuery.data?.pages[0]?.total ?? 0;
  const selectedSet = useMemo(
    () =>
      selection.mode === 'ids' ? new Set(selection.contactIds) : new Set<string>(),
    [selection],
  );

  const bulkSelected = selection.mode === 'filter';
  const displayCount = getSelectionCount(selection);

  function toggle(id: string) {
    if (selection.mode === 'filter') {
      onChange({ mode: 'ids', contactIds: [id] });
      return;
    }
    if (selectedSet.has(id)) {
      onChange({
        mode: 'ids',
        contactIds: selection.contactIds.filter((x) => x !== id),
      });
    } else {
      onChange({
        mode: 'ids',
        contactIds: [...selection.contactIds, id],
      });
    }
  }

  function toggleBulk() {
    if (bulkSelected) {
      onChange({ mode: 'ids', contactIds: [] });
    } else {
      onChange({
        mode: 'filter',
        contactFilter: { search: debouncedSearch || undefined },
        count: total,
      });
    }
  }

  function selectAllOnPage() {
    const ids = contacts.map((c) => c.id);
    const base =
      selection.mode === 'ids' ? selection.contactIds : [];
    onChange({ mode: 'ids', contactIds: [...new Set([...base, ...ids])] });
  }

  if (listQuery.isLoading) {
    return <TableSkeleton rows={8} columns={4} />;
  }

  return (
    <div className="space-y-4">
      <ContactSearch
        value={searchInput}
        onChange={setSearchInput}
        total={total}
        loadedCount={contacts.length}
      />

      {total > 0 && (
        <label className="flex cursor-pointer items-start gap-3 rounded-lg border bg-muted/30 p-4">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4"
            checked={bulkSelected}
            onChange={toggleBulk}
          />
          <div>
            <p className="font-medium">
              Select all {total.toLocaleString()} matching contacts
            </p>
            <p className="text-sm text-muted-foreground">
              Or select individually below
            </p>
          </div>
        </label>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {displayCount.toLocaleString()} contacts selected
        </p>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={selectAllOnPage}
            disabled={bulkSelected}
          >
            Select page
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onChange({ mode: 'ids', contactIds: [] })}
          >
            Deselect all
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-[2rem_1fr_1.5fr_1fr] gap-2 border-b pb-2 text-sm font-medium text-muted-foreground">
        <span />
        <span>Name</span>
        <span>Email</span>
        <span>Company</span>
      </div>

      <VirtualList
        items={contacts}
        estimateSize={ROW_HEIGHT}
        maxHeight="50vh"
        renderItem={(c) => (
          <div className="grid grid-cols-[2rem_1fr_1.5fr_1fr] items-center gap-2 border-b py-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={bulkSelected || selectedSet.has(c.id)}
              disabled={bulkSelected}
              onChange={() => toggle(c.id)}
            />
            <span>{c.fullName || '—'}</span>
            <span className="truncate text-muted-foreground">
              {c.primaryEmail || '—'}
            </span>
            <span className="truncate">{c.company?.name || '—'}</span>
          </div>
        )}
      />

      {listQuery.hasNextPage && (
        <Button
          type="button"
          variant="outline"
          onClick={() => listQuery.fetchNextPage()}
          disabled={listQuery.isFetchingNextPage}
        >
          {listQuery.isFetchingNextPage ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading...
            </>
          ) : (
            `Load more (showing ${contacts.length} of ${total})`
          )}
        </Button>
      )}
    </div>
  );
}
