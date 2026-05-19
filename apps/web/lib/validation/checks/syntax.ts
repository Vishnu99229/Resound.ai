export function checkSyntax(email: string): { valid: boolean; reason: string } {
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

  if (!email || typeof email !== 'string') {
    return { valid: false, reason: 'Empty or invalid email' };
  }

  if (!emailRegex.test(email.trim())) {
    return { valid: false, reason: 'Invalid email format' };
  }

  return { valid: true, reason: 'Valid syntax' };
}
