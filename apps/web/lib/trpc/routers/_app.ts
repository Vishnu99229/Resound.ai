import { router } from '../init';
import { campaignsRouter } from './campaigns';
import { connectionsRouter } from './connections';
import { contactsRouter } from './contacts';
import { orgRouter } from './org';

export const appRouter = router({
  org: orgRouter,
  connections: connectionsRouter,
  contacts: contactsRouter,
  campaigns: campaignsRouter,
});

export type AppRouter = typeof appRouter;
