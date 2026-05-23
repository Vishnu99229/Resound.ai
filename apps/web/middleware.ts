import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';
import { NextResponse, type NextRequest } from 'next/server';

const isProtected = createRouteMatcher([
  '/dashboard(.*)',
  '/onboarding(.*)',
  '/api/trpc(.*)',
]);

const isPublicInfra = createRouteMatcher([
  '/api/health',
  '/api/webhooks(.*)',
]);

export default clerkMiddleware(async (auth, req: NextRequest) => {
  if (isPublicInfra(req)) {
    return NextResponse.next();
  }

  if (isProtected(req)) await auth.protect();

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-pathname', req.nextUrl.pathname);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
});

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
