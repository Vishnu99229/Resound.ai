import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import './globals.css';

/** Clerk needs env at request time — avoids prerender failures when keys are unset (CI, fresh clones). */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Resound',
  description: 'Close the loop on outbound.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body>{children}</body>
      </html>
    </ClerkProvider>
  );
}
