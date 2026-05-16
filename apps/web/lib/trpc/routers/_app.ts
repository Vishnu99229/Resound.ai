import { router } from '../init';
import { orgRouter } from './org';

export const appRouter = router({
  org: orgRouter,
});

export type AppRouter = typeof appRouter;
