import { auth } from '@clerk/nextjs/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { Button } from '@/components/ui/button';

export default async function HomePage() {
  const { userId } = await auth();

  if (userId) redirect('/dashboard');

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-xl text-center">
        <p className="text-sm font-medium text-muted-foreground">Resound.ai</p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight">
          Resound — close the loop on outbound
        </h1>
        <p className="mt-4 text-muted-foreground">
          A foundation for outbound teams to connect systems, classify replies,
          confirm consent, and book qualified meetings.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Button asChild variant="outline">
            <Link href="/sign-in">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/sign-up">Sign up</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
