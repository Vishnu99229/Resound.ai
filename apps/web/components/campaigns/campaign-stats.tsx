'use client';

import type { CampaignStats } from '@resound/db/schema';

interface CampaignStatsProps {
  stats: CampaignStats | null | undefined;
}

export function CampaignStatsBar({ stats }: CampaignStatsProps) {
  const s = stats ?? {
    sent: 0,
    delivered: 0,
    opened: 0,
    clicked: 0,
    replied: 0,
    bounced: 0,
    unsubscribed: 0,
  };

  const pct = (n: number, base: number) =>
    base > 0 ? `${Math.round((n / base) * 100)}%` : '0%';

  const items = [
    { label: 'Sent', value: s.sent, pct: null },
    { label: 'Delivered', value: s.delivered, pct: pct(s.delivered, s.sent) },
    { label: 'Opened', value: s.opened, pct: pct(s.opened, s.delivered) },
    { label: 'Clicked', value: s.clicked, pct: pct(s.clicked, s.delivered) },
    { label: 'Replied', value: s.replied, pct: pct(s.replied, s.delivered) },
    { label: 'Bounced', value: s.bounced, pct: pct(s.bounced, s.sent) },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">{item.label}</p>
          <p className="text-2xl font-semibold">{item.value}</p>
          {item.pct && (
            <p className="text-xs text-muted-foreground">{item.pct}</p>
          )}
        </div>
      ))}
    </div>
  );
}
