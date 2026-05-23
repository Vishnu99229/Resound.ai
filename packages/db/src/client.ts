import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const isProd = process.env.NODE_ENV === 'production';

const queryClient = postgres(process.env.DATABASE_URL!, {
  max: isProd ? 20 : 5,
  idle_timeout: 20,
  max_lifetime: 60 * 30,
  connect_timeout: 10,
  prepare: false,
});

export const db = drizzle(queryClient, { schema });

export async function withOrgContext<T>(
  orgId: string,
  fn: (tx: typeof db) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.current_org_id', ${orgId}, true)`);
    return fn(tx as unknown as typeof db);
  });
}
