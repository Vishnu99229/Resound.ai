const ROLE_BASED_PREFIXES = [
  'info',
  'sales',
  'support',
  'admin',
  'contact',
  'hello',
  'help',
  'service',
  'billing',
  'accounts',
  'marketing',
  'team',
  'office',
  'mail',
  'enquiry',
  'enquiries',
  'feedback',
  'hr',
  'careers',
  'jobs',
  'press',
  'media',
  'legal',
  'compliance',
  'noreply',
  'no-reply',
  'postmaster',
  'webmaster',
  'abuse',
  'security',
];

export function checkRoleBased(email: string): {
  isRoleBased: boolean;
  reason: string;
} {
  const localPart = email.split('@')[0]?.toLowerCase();
  if (!localPart) return { isRoleBased: false, reason: 'No local part' };

  const isRole = ROLE_BASED_PREFIXES.includes(localPart);
  return {
    isRoleBased: isRole,
    reason: isRole
      ? `Role-based email (${localPart}@) — low reply rate expected`
      : 'Not role-based',
  };
}
