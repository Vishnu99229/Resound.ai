'use client';

import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ValidationResultsProps {
  summary: { valid: number; invalid: number; risky: number; total: number } | null;
  issues: Array<{ email: string; result: string; reason: string }>;
  isValidating: boolean;
  onValidate: () => void;
}

export function ValidationResults({
  summary,
  issues,
  isValidating,
  onValidate,
}: ValidationResultsProps) {
  return (
    <div className="space-y-4">
      <Button type="button" onClick={onValidate} disabled={isValidating}>
        {isValidating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Validate emails
      </Button>

      {summary && (
        <p className="text-sm">
          ✅ {summary.valid} valid · ⚠️ {summary.risky} risky · ❌ {summary.invalid}{' '}
          invalid
        </p>
      )}

      {issues.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Result</TableHead>
              <TableHead>Reason</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {issues.map((row) => (
              <TableRow key={row.email}>
                <TableCell>{row.email}</TableCell>
                <TableCell>{row.result}</TableCell>
                <TableCell className="text-muted-foreground">{row.reason}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
