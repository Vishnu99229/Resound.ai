'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

import { ContactSearch } from '@/components/contacts/contact-search';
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

export function ContactList() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const listQuery = trpc.contacts.list.useQuery({
    search: search || undefined,
    page,
    pageSize,
  });

  const contacts = listQuery.data?.contacts ?? [];
  const total = listQuery.data?.total ?? 0;
  const totalPages = listQuery.data?.totalPages ?? 1;

  return (
    <div className="space-y-4">
      <ContactSearch
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        total={total}
        pageSize={pageSize}
      />

      {listQuery.isLoading && (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {!listQuery.isLoading && contacts.length === 0 && (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No contacts yet. Connect a CRM and sync your contacts.
        </p>
      )}

      {contacts.length > 0 && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="hidden sm:table-cell">Email</TableHead>
                <TableHead className="hidden md:table-cell">Company</TableHead>
                <TableHead className="hidden lg:table-cell">Phone</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="hidden md:table-cell">Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contacts.map((contact) => {
                const primarySource =
                  contact.identities[0]?.connection?.provider ?? 'unknown';
                return (
                  <TableRow
                    key={contact.id}
                    className="cursor-pointer"
                    onClick={() => router.push(`/contacts/${contact.id}`)}
                  >
                    <TableCell className="font-medium">
                      {contact.fullName || '—'}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {contact.primaryEmail || '—'}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {contact.company?.name || '—'}
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {contact.phone || '—'}
                    </TableCell>
                    <TableCell>
                      <SourceBadge provider={primarySource} />
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">
                      {new Date(contact.updatedAt).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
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
