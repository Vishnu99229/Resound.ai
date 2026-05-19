import { router } from '../init';
import { connectionsRouter } from './connections';
import { contactsRouter } from './contacts';
import { orgRouter } from './org';

export const appRouter = router({
  org: orgRouter,
  connections: connectionsRouter,
  contacts: contactsRouter,
});

export type AppRouter = typeof appRouter;
