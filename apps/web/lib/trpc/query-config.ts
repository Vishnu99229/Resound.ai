/** Shared React Query stale times (ms) for tRPC hooks. */

export const STALE = {
  default: 30_000,
  connections: 60_000,
  providers: 300_000,
  contacts: 30_000,
  contactDetail: 60_000,
  campaigns: 15_000,
  campaignDetail: 5_000,
  dashboard: 30_000,
} as const;

export const GC_TIME = 5 * 60 * 1000;
