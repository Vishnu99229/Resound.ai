'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';

import {
  ContactSelector,
  getSelectionCount,
  type ContactSelection,
} from '@/components/campaigns/contact-selector';
import { EmailEditor } from '@/components/campaigns/email-editor';
import { EspConnectionSelector } from '@/components/campaigns/esp-connection-selector';
import { ValidationResults } from '@/components/campaigns/validation-results';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { STALE } from '@/lib/trpc/query-config';
import { trpc } from '@/lib/trpc/client';

const STEPS = ['Name', 'Contacts', 'Email', 'Validate', 'Launch'];

export function CampaignWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [connectionId, setConnectionId] = useState('');
  const [selection, setSelection] = useState<ContactSelection>({
    mode: 'ids',
    contactIds: [],
  });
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

  const utils = trpc.useUtils();

  const connectionsQuery = trpc.connections.list.useQuery(undefined, {
    staleTime: STALE.connections,
  });

  const previewListQuery = trpc.contacts.list.useInfiniteQuery(
    { pageSize: 50 },
    {
      enabled: getSelectionCount(selection) > 0,
      staleTime: STALE.contacts,
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    },
  );

  const campaignQuery = trpc.campaigns.byId.useQuery(
    { id: campaignId! },
    { enabled: !!campaignId, staleTime: STALE.campaignDetail },
  );

  const createMutation = trpc.campaigns.create.useMutation({
    onSuccess: () => {
      void utils.campaigns.list.invalidate();
      void utils.campaigns.stats.invalidate();
      void utils.contacts.stats.invalidate();
    },
  });

  const validateMutation = trpc.campaigns.validateContacts.useMutation({
    onSuccess: (_data, variables) => {
      void utils.campaigns.byId.invalidate({ id: variables.campaignId });
    },
  });

  const launchMutation = trpc.campaigns.launch.useMutation({
    onSuccess: (_data, variables) => {
      void utils.campaigns.list.invalidate();
      void utils.campaigns.byId.invalidate({ id: variables.campaignId });
      void utils.campaigns.stats.invalidate();
      void utils.contacts.stats.invalidate();
    },
  });

  const espConnections =
    connectionsQuery.data?.filter((c) => c.type === 'esp') ?? [];

  const step0NextDisabled =
    !name || espConnections.length === 0 || !connectionId;
  const step0NextTooltip =
    espConnections.length === 0 || !connectionId
      ? 'Connect an email sender first'
      : !name
        ? 'Enter a campaign name'
        : undefined;

  const selectedCount = getSelectionCount(selection);

  const previewContacts = useMemo(
    () => previewListQuery.data?.pages.flatMap((p) => p.contacts) ?? [],
    [previewListQuery.data],
  );

  const previewContact =
    selection.mode === 'ids'
      ? previewContacts.find((c) => selection.contactIds.includes(c.id)) ??
        previewContacts[0] ??
        null
      : previewContacts[0] ?? null;

  const validationIssues =
    campaignQuery.data?.campaignContacts
      .filter((cc) => cc.validationResult !== 'valid')
      .map((cc) => ({
        email: cc.contact.primaryEmail || '',
        result: cc.validationResult || '',
        reason: cc.validationReason || '',
      })) ?? [];

  function buildCreateInput() {
    const base = { name, connectionId, subject, bodyHtml };
    if (selection.mode === 'filter') {
      return { ...base, contactFilter: selection.contactFilter };
    }
    return { ...base, contactIds: selection.contactIds };
  }

  async function ensureCampaign() {
    if (campaignId) return campaignId;
    const created = await createMutation.mutateAsync(buildCreateInput());
    setCampaignId(created.id);
    return created.id;
  }

  async function handleValidate() {
    const id = await ensureCampaign();
    const summary = await validateMutation.mutateAsync({ campaignId: id });
    setValidationSummary(summary);
    void utils.campaigns.byId.invalidate({ id });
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
          <EspConnectionSelector
            connections={espConnections}
            value={connectionId}
            onChange={setConnectionId}
            isLoading={connectionsQuery.isLoading}
          />
        </div>
      )}

      {step === 1 && (
        <ContactSelector selection={selection} onChange={setSelection} />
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
            <li>Contacts: {selectedCount.toLocaleString()} selected</li>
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
        {step < 4 &&
          (step === 0 && step0NextTooltip ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex">
                  <Button
                    type="button"
                    onClick={() => setStep((s) => s + 1)}
                    disabled={step0NextDisabled}
                  >
                    Next
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>{step0NextTooltip}</TooltipContent>
            </Tooltip>
          ) : (
            <Button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              disabled={
                (step === 0 && step0NextDisabled) ||
                (step === 1 && selectedCount === 0) ||
                (step === 2 && (!subject || !bodyHtml))
              }
            >
              Next
            </Button>
          ))}
      </div>
    </div>
  );
}
