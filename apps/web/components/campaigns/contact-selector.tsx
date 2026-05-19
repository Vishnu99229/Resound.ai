'use client';

import { useMemo, useState } from 'react';

import { ContactSearch } from '@/components/contacts/contact-search';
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

interface ContactSelectorProps {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export function ContactSelector({ selectedIds, onChange }: ContactSelectorProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 50;

  const listQuery = trpc.contacts.list.useQuery({
    search: search || undefined,
    page,
    pageSize,
  });

  const contacts = listQuery.data?.contacts ?? [];
  const total = listQuery.data?.total ?? 0;
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  function toggle(id: string) {
    if (selectedSet.has(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  function selectAllOnPage() {
    const ids = contacts.map((c) => c.id);
    onChange([...new Set([...selectedIds, ...ids])]);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">{selectedIds.length} contacts selected</p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" onClick={selectAllOnPage}>
            Select page
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => onChange([])}>
            Deselect all
          </Button>
        </div>
      </div>

      <ContactSearch value={search} onChange={setSearch} total={total} pageSize={pageSize} />

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10" />
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Company</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {contacts.map((c) => (
            <TableRow key={c.id}>
              <TableCell>
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  checked={selectedSet.has(c.id)}
                  onChange={() => toggle(c.id)}
                />
              </TableCell>
              <TableCell>{c.fullName || '—'}</TableCell>
              <TableCell>{c.primaryEmail || '—'}</TableCell>
              <TableCell>{c.company?.name || '—'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="flex justify-between">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => setPage((p) => p - 1)}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= (listQuery.data?.totalPages ?? 1)}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
