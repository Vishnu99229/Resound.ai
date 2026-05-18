import {
  Calendar,
  Code2,
  Database,
  Mail,
  Phone,
  Plug,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

const CATEGORY_LABELS: Record<string, string> = {
  crm: 'CRM',
  esp: 'Email Sender',
  voice: 'Voice AI',
  calendar: 'Calendar',
  validation: 'Email Validation',
  custom: 'Custom API',
  enrichment: 'Enrichment',
  notification: 'Notification',
  analytics: 'Analytics',
};

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  crm: Database,
  esp: Mail,
  voice: Phone,
  calendar: Calendar,
  validation: ShieldCheck,
  custom: Code2,
  enrichment: Plug,
  notification: Plug,
  analytics: Plug,
};

export function getCategoryLabel(type: string): string {
  if (CATEGORY_LABELS[type]) return CATEGORY_LABELS[type];
  return type
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function getCategoryIcon(type: string): LucideIcon {
  return CATEGORY_ICONS[type] ?? Plug;
}
