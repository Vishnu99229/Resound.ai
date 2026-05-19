export function renderTemplate(
  template: string,
  contact: {
    firstName?: string | null;
    lastName?: string | null;
    fullName?: string | null;
    primaryEmail?: string | null;
    phone?: string | null;
    title?: string | null;
    company?: { name?: string } | null;
  },
): string {
  const variables: Record<string, string> = {
    firstName: contact.firstName || '',
    lastName: contact.lastName || '',
    fullName:
      contact.fullName ||
      [contact.firstName, contact.lastName].filter(Boolean).join(' ') ||
      '',
    email: contact.primaryEmail || '',
    company: contact.company?.name || '',
    title: contact.title || '',
    phone: contact.phone || '',
  };

  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => {
    return variables[key] ?? match;
  });
}

export function extractVariables(template: string): string[] {
  const matches = template.match(/\{\{(\w+)\}\}/g);
  if (!matches) return [];
  return [...new Set(matches.map((m) => m.replace(/\{\{|\}\}/g, '')))];
}

export const TEMPLATE_VARIABLES = [
  { name: 'firstName', label: 'First Name', example: 'Priya' },
  { name: 'lastName', label: 'Last Name', example: 'Sharma' },
  { name: 'fullName', label: 'Full Name', example: 'Priya Sharma' },
  { name: 'email', label: 'Email', example: 'priya@acme.com' },
  { name: 'company', label: 'Company', example: 'Acme Corp' },
  { name: 'title', label: 'Job Title', example: 'VP Sales' },
  { name: 'phone', label: 'Phone', example: '+919876543210' },
] as const;
