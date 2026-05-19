'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TEMPLATE_VARIABLES, renderTemplate } from '@/lib/campaigns/template-engine';

interface EmailEditorProps {
  subject: string;
  bodyHtml: string;
  onSubjectChange: (v: string) => void;
  onBodyChange: (v: string) => void;
  previewContact?: {
    firstName?: string | null;
    lastName?: string | null;
    fullName?: string | null;
    primaryEmail?: string | null;
    phone?: string | null;
    title?: string | null;
    company?: { name?: string } | null;
  } | null;
}

export function EmailEditor({
  subject,
  bodyHtml,
  onSubjectChange,
  onBodyChange,
  previewContact,
}: EmailEditorProps) {
  function insertVariable(field: 'subject' | 'body', variable: string) {
    const token = `{{${variable}}}`;
    if (field === 'subject') {
      onSubjectChange(subject + token);
    } else {
      onBodyChange(bodyHtml + token);
    }
  }

  const previewSubject = previewContact
    ? renderTemplate(subject, previewContact)
    : subject;
  const previewBody = previewContact
    ? renderTemplate(bodyHtml, previewContact)
    : bodyHtml;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="subject">Subject</Label>
          <Input
            id="subject"
            value={subject}
            onChange={(e) => onSubjectChange(e.target.value)}
            placeholder="Quick question about {{company}}"
          />
          <div className="flex flex-wrap gap-1">
            {TEMPLATE_VARIABLES.map((v) => (
              <Button
                key={`s-${v.name}`}
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => insertVariable('subject', v.name)}
              >
                {`{{${v.name}}}`}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="body">Email body (HTML)</Label>
          <textarea
            id="body"
            className="min-h-[200px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
            value={bodyHtml}
            onChange={(e) => onBodyChange(e.target.value)}
            placeholder="<p>Hi {{firstName}},</p>"
          />
          <div className="flex flex-wrap gap-1">
            {TEMPLATE_VARIABLES.map((v) => (
              <Button
                key={`b-${v.name}`}
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => insertVariable('body', v.name)}
              >
                {`{{${v.name}}}`}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-lg border p-4">
        <p className="mb-2 text-sm font-medium">Preview</p>
        <p className="text-sm text-muted-foreground">
          {previewContact
            ? `For ${previewContact.fullName || previewContact.primaryEmail}`
            : 'Select contacts to preview'}
        </p>
        <hr className="my-3" />
        <p className="text-sm font-semibold">{previewSubject || '(no subject)'}</p>
        <div
          className="prose prose-sm mt-3 max-w-none text-sm"
          dangerouslySetInnerHTML={{ __html: previewBody || '<p></p>' }}
        />
      </div>
    </div>
  );
}
