import { auth } from '@clerk/nextjs/server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { AppShell } from '@/components/app-shell';

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { orgId } = await auth();
  const pathname = (await headers()).get('x-pathname');

  if (!orgId && pathname !== '/onboarding') {
    redirect('/onboarding');
  }

  if (!orgId) return children;

  return <AppShell>{children}</AppShell>;
}
