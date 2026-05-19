'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { OrganizationSwitcher, UserButton } from '@clerk/nextjs';

import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { TRPCProvider } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';

const navItems: {
  label: string;
  href: string;
  disabled: boolean;
  tooltip?: string;
}[] = [
  { label: 'Dashboard', href: '/dashboard', disabled: false },
  { label: 'Connections', href: '/connections', disabled: false },
  { label: 'Contacts', href: '/contacts', disabled: false },
  { label: 'Campaigns', href: '/campaigns', disabled: false },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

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
                      <TooltipContent>
                        {item.tooltip ?? 'Coming soon'}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <Link
                      key={item.label}
                      href={item.href}
                      prefetch
                      className={cn(
                        'block rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent',
                        pathname === item.href ||
                          (item.href !== '/dashboard' &&
                            item.href !== '#' &&
                            pathname.startsWith(item.href))
                          ? 'bg-secondary'
                          : 'text-muted-foreground',
                      )}
                    >
                      {item.label}
                    </Link>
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
