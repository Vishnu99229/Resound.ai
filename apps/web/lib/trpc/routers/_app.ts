import { router } from '../init';
import { connectionsRouter } from './connections';
import { orgRouter } from './org';

export const appRouter = router({
  org: orgRouter,
  connections: connectionsRouter,
});

export type AppRouter = typeof appRouter;
