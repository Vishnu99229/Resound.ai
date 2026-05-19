'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';

import { ContactSelector } from '@/components/campaigns/contact-selector';
import { EmailEditor } from '@/components/campaigns/email-editor';
import { ValidationResults } from '@/components/campaigns/validation-results';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { trpc } from '@/lib/trpc/client';

const STEPS = ['Name', 'Contacts', 'Email', 'Validate', 'Launch'];

export function CampaignWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [connectionId, setConnectionId] = useState('');
  const [contactIds, setContactIds] = useState<string[]>([]);
  const [subject, setSubject] = useState('Quick question for {{firstName}}');
  const [bodyHtml, setBodyHtml] = useState(
    '<p>Hi {{firstName}},</p><p>I noticed {{company}} is growing — would love to connect.</p>',
  );
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [validationSummary, setValidationSummary] = useState<{
    valid: number;
    invalid: number;
    risky: number;
    total: number;
  } | null>(null);

  const connectionsQuery = trpc.connections.list.useQuery();
  const previewQuery = trpc.contacts.list.useQuery(
    { page: 1, pageSize: 1 },
    { enabled: contactIds.length > 0 },
  );
  const utils = trpc.useUtils();
  const campaignQuery = trpc.campaigns.byId.useQuery(
    { id: campaignId! },
    { enabled: !!campaignId },
  );

  const createMutation = trpc.campaigns.create.useMutation();
  const validateMutation = trpc.campaigns.validateContacts.useMutation();
  const launchMutation = trpc.campaigns.launch.useMutation();

  const espConnections =
    connectionsQuery.data?.filter((c) => c.type === 'esp') ?? [];

  const previewContact =
    previewQuery.data?.contacts.find((c) => contactIds.includes(c.id)) ??
    previewQuery.data?.contacts[0] ??
    null;

  const validationIssues =
    campaignQuery.data?.campaignContacts
      .filter((cc) => cc.validationResult !== 'valid')
      .map((cc) => ({
        email: cc.contact.primaryEmail || '',
        result: cc.validationResult || '',
        reason: cc.validationReason || '',
      })) ?? [];

  async function ensureCampaign() {
    if (campaignId) return campaignId;
    const created = await createMutation.mutateAsync({
      name,
      connectionId,
      subject,
      bodyHtml,
      contactIds,
    });
    setCampaignId(created.id);
    return created.id;
  }

  async function handleValidate() {
    const id = await ensureCampaign();
    const summary = await validateMutation.mutateAsync({ campaignId: id });
    setValidationSummary(summary);
    if (id) await utils.campaigns.byId.invalidate({ id });
  }

  async function handleLaunch() {
    const id = campaignId ?? (await ensureCampaign());
    await launchMutation.mutateAsync({ campaignId: id });
    router.push(`/campaigns/${id}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        {STEPS.map((label, i) => (
          <div
            key={label}
            className={`rounded-full px-3 py-1 text-xs ${
              i === step ? 'bg-primary text-primary-foreground' : 'bg-muted'
            }`}
          >
            {label}
          </div>
        ))}
      </div>

      {step === 0 && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Campaign name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Q2 outbound"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="connection">Email sender</Label>
            <select
              id="connection"
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              value={connectionId}
              onChange={(e) => setConnectionId(e.target.value)}
            >
              <option value="">Select connection...</option>
              {espConnections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.displayName} ({c.provider})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {step === 1 && (
        <ContactSelector selectedIds={contactIds} onChange={setContactIds} />
      )}

      {step === 2 && (
        <EmailEditor
          subject={subject}
          bodyHtml={bodyHtml}
          onSubjectChange={setSubject}
          onBodyChange={setBodyHtml}
          previewContact={previewContact}
        />
      )}

      {step === 3 && (
        <ValidationResults
          summary={validationSummary}
          issues={validationIssues}
          isValidating={validateMutation.isPending || createMutation.isPending}
          onValidate={handleValidate}
        />
      )}

      {step === 4 && (
        <div className="space-y-4 rounded-lg border p-4">
          <h3 className="font-medium">Review</h3>
          <ul className="space-y-1 text-sm text-muted-foreground">
            <li>Name: {name}</li>
            <li>Contacts: {contactIds.length} selected</li>
            <li>
              Valid: {validationSummary?.valid ?? '—'} (validate in previous step)
            </li>
            <li>Subject: {subject}</li>
          </ul>
          <Button
            type="button"
            onClick={handleLaunch}
            disabled={launchMutation.isPending || !validationSummary}
          >
            {launchMutation.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Launch campaign
          </Button>
        </div>
      )}

      <div className="flex justify-between">
        <Button
          type="button"
          variant="outline"
          disabled={step === 0}
          onClick={() => setStep((s) => s - 1)}
        >
          Back
        </Button>
        {step < 4 && (
          <Button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            disabled={
              (step === 0 && (!name || !connectionId)) ||
              (step === 1 && contactIds.length === 0) ||
              (step === 2 && (!subject || !bodyHtml))
            }
          >
            Next
          </Button>
        )}
      </div>
    </div>
  );
}
