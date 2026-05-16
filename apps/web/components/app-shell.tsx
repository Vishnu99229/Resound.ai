'use client';

import { OrganizationSwitcher, UserButton } from '@clerk/nextjs';

import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { TRPCProvider } from '@/lib/trpc/client';

const navItems = [
  { label: 'Dashboard', active: true, disabled: false },
  { label: 'Contacts', active: false, disabled: true, tooltip: 'Coming in Phase 2' },
  {
    label: 'Campaigns',
    active: false,
    disabled: true,
    tooltip: 'Coming in Phase 3',
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <TRPCProvider>
      <TooltipProvider>
        <div className="min-h-screen bg-background">
          <header className="flex h-16 items-center justify-between border-b px-6">
            <div className="text-lg font-semibold tracking-tight">Resound</div>
            <OrganizationSwitcher hidePersonal />
            <UserButton afterSignOutUrl="/" />
          </header>
          <div className="flex min-h-[calc(100vh-4rem)]">
            <aside className="w-60 border-r p-4">
              <nav className="space-y-1">
                {navItems.map((item) =>
                  item.disabled ? (
                    <Tooltip key={item.label}>
                      <TooltipTrigger asChild>
                        <button
                          className="w-full rounded-md px-3 py-2 text-left text-sm text-muted-foreground opacity-60"
                          disabled
                        >
                          {item.label}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>{item.tooltip}</TooltipContent>
                    </Tooltip>
                  ) : (
                    <div
                      key={item.label}
                      className="rounded-md bg-secondary px-3 py-2 text-sm font-medium"
                    >
                      {item.label}
                    </div>
                  ),
                )}
              </nav>
            </aside>
            <Separator orientation="vertical" />
            <main className="flex-1 p-8">{children}</main>
          </div>
        </div>
      </TooltipProvider>
    </TRPCProvider>
  );
}
