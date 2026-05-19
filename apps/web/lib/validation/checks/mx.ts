import { promises as dns } from 'dns';

export async function checkMx(
  email: string,
): Promise<{ valid: boolean; reason: string }> {
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain) return { valid: false, reason: 'No domain found' };

  try {
    const records = await dns.resolveMx(domain);
    if (records && records.length > 0) {
      return { valid: true, reason: `MX records found: ${records.length}` };
    }
    return {
      valid: false,
      reason: 'No MX records found — domain cannot receive email',
    };
  } catch (error: unknown) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code: string }).code)
        : '';
    if (code === 'ENOTFOUND' || code === 'ENODATA') {
      return {
        valid: false,
        reason: 'Domain does not exist or has no MX records',
      };
    }
    return { valid: true, reason: 'MX check inconclusive — DNS error' };
  }
}
