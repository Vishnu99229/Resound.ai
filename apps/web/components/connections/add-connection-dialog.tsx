'use client';

import { useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  getCategoryIcon,
  getCategoryLabel,
} from '@/lib/connectors/category-display';
import { trpc } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';

type Step = 'category' | 'provider' | 'credentials';

interface AddConnectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

export function AddConnectionDialog({
  open,
  onOpenChange,
  onCreated,
}: AddConnectionDialogProps) {
  const [step, setStep] = useState<Step>('category');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [testSuccess, setTestSuccess] = useState<boolean | null>(null);
  const [testMessage, setTestMessage] = useState<string | null>(null);

  const utils = trpc.useUtils();

  const providersQuery = trpc.connections.providers.useQuery(undefined, {
    enabled: open,
    staleTime: 300_000,
  });

  const testMutation = trpc.connections.test.useMutation({
    onSuccess: () => {
      void utils.connections.list.invalidate();
    },
  });

  const createMutation = trpc.connections.create.useMutation({
    onSuccess: () => {
      void utils.connections.list.invalidate();
    },
  });

  const providers = providersQuery.data ?? [];

  const categories = useMemo(
    () => [...new Set(providers.map((p) => p.type))],
    [providers],
  );

  const providersForType = useMemo(
    () => providers.filter((p) => p.type === selectedType),
    [providers, selectedType],
  );

  const selectedProviderDef = providers.find((p) => p.name === selectedProvider);

  function reset() {
    setStep('category');
    setSelectedType(null);
    setSelectedProvider(null);
    setDisplayName('');
    setCredentials({});
    setTestSuccess(null);
    setTestMessage(null);
  }

  function handleClose(nextOpen: boolean) {
    if (!nextOpen) reset();
    onOpenChange(nextOpen);
  }

  function selectCategory(type: string) {
    setSelectedType(type);
    setSelectedProvider(null);
    setStep('provider');
  }

  function selectProvider(name: string) {
    const def = providers.find((p) => p.name === name);
    setSelectedProvider(name);
    setDisplayName(def?.displayName ?? '');
    setCredentials({});
    setTestSuccess(null);
    setTestMessage(null);
    setStep('credentials');
  }

  async function handleTest() {
    if (!selectedProvider) return;
    setTestMessage(null);
    const result = await testMutation.mutateAsync({
      provider: selectedProvider,
      credentials,
    });
    setTestSuccess(result.success);
    setTestMessage(result.message);
  }

  async function handleSave() {
    if (!selectedProvider) return;
    await createMutation.mutateAsync({
      provider: selectedProvider,
      displayName:
        displayName.trim() || selectedProviderDef?.displayName || 'Connection',
      credentials,
    });
    onCreated();
    handleClose(false);
  }

  const isBusy = testMutation.isPending || createMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add connection</DialogTitle>
          <DialogDescription>
            {step === 'category' && 'Choose a connector category.'}
            {step === 'provider' && 'Choose a provider.'}
            {step === 'credentials' && 'Enter credentials and test the connection.'}
          </DialogDescription>
        </DialogHeader>

        {step === 'category' && (
          <div className="grid gap-2">
            {categories.map((type) => {
              const Icon = getCategoryIcon(type);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => selectCategory(type)}
                  className="flex items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent"
                >
                  <Icon className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <div className="font-medium">{getCategoryLabel(type)}</div>
                    <div className="text-xs text-muted-foreground">{type}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {step === 'provider' && (
          <div className="space-y-3">
            <Button variant="ghost" size="sm" onClick={() => setStep('category')}>
              ← Back
            </Button>
            <div className="grid gap-2">
              {providersForType.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => selectProvider(p.name)}
                  className="rounded-lg border p-3 text-left transition-colors hover:bg-accent"
                >
                  <div className="font-medium">{p.displayName}</div>
                  <div className="text-xs text-muted-foreground">{p.description}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'credentials' && selectedProviderDef && (
          <>
            <div className="space-y-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setStep('provider')}
                disabled={isBusy}
              >
                ← Back
              </Button>
              <div className="space-y-2">
                <Label htmlFor="displayName">Display name</Label>
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={selectedProviderDef.displayName}
                />
              </div>
              {selectedProviderDef.credentialFields.map((field) => (
                <div key={field.name} className="space-y-2">
                  <Label htmlFor={field.name}>{field.label}</Label>
                  <Input
                    id={field.name}
                    type={field.type === 'password' ? 'password' : 'text'}
                    required={field.required}
                    placeholder={field.placeholder}
                    value={credentials[field.name] ?? ''}
                    onChange={(e) =>
                      setCredentials((prev) => ({
                        ...prev,
                        [field.name]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))}
              {testMessage && (
                <p
                  className={cn(
                    'text-sm',
                    testSuccess === false
                      ? 'text-destructive'
                      : 'text-muted-foreground',
                  )}
                >
                  {testMessage}
                </p>
              )}
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={handleTest}
                disabled={isBusy}
              >
                {testMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Test connection
              </Button>
              <Button type="button" onClick={handleSave} disabled={isBusy}>
                {createMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
