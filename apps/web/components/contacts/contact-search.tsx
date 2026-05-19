'use client';

import { useEffect, useState } from 'react';

import { Input } from '@/components/ui/input';

interface ContactSearchProps {
  value: string;
  onChange: (value: string) => void;
  total?: number;
  pageSize?: number;
}

export function ContactSearch({
  value,
  onChange,
  total,
  pageSize = 25,
}: ContactSearchProps) {
  const [local, setLocal] = useState(value);

  useEffect(() => {
    setLocal(value);
  }, [value]);

  useEffect(() => {
    const timer = setTimeout(() => onChange(local), 300);
    return () => clearTimeout(timer);
  }, [local, onChange]);

  return (
    <div className="space-y-2">
      <Input
        placeholder="Search by name, email, or phone..."
        value={local}
        onChange={(e) => setLocal(e.target.value)}
      />
      {total !== undefined && (
        <p className="text-sm text-muted-foreground">
          Showing {Math.min(pageSize, total)} of {total} contacts
        </p>
      )}
    </div>
  );
}
