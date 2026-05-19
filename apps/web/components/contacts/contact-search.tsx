'use client';

import { Input } from '@/components/ui/input';

interface ContactSearchProps {
  value: string;
  onChange: (value: string) => void;
  total?: number;
  loadedCount?: number;
}

export function ContactSearch({
  value,
  onChange,
  total,
  loadedCount,
}: ContactSearchProps) {
  return (
    <div className="space-y-2">
      <Input
        placeholder="Search by name, email, or phone..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {total !== undefined && (
        <p className="text-sm text-muted-foreground">
          {loadedCount !== undefined
            ? `Showing ${loadedCount} of ${total} contacts`
            : `${total} contacts`}
        </p>
      )}
    </div>
  );
}
