import 'server-only';

import { createTRPCContext } from './init';
import { appRouter } from './routers/_app';

export async function createCaller() {
  return appRouter.createCaller(await createTRPCContext());
}
