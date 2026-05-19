import { DISPOSABLE_DOMAINS } from '../disposable-domains';

export function checkDisposable(email: string): { valid: boolean; reason: string } {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return { valid: false, reason: 'No domain found' };

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return { valid: false, reason: `Disposable email domain: ${domain}` };
  }

  return { valid: true, reason: 'Not a disposable domain' };
}
