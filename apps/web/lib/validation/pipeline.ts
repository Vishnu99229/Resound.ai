import 'server-only';

import { and, eq } from 'drizzle-orm';

import { withOrgContext } from '@resound/db';
import { emailValidations } from '@resound/db/schema';

import { checkDisposable } from './checks/disposable';
import { checkMx } from './checks/mx';
import { checkRoleBased } from './checks/role-based';
import { checkSyntax } from './checks/syntax';

export interface ValidationResult {
  email: string;
  result: 'valid' | 'invalid' | 'risky';
  risk: 'safe' | 'risky' | 'invalid';
  reason: string;
  checks: {
    syntax: boolean;
    disposable: boolean;
    mxExists: boolean;
    isRoleBased: boolean;
  };
}

export async function validateEmail(email: string): Promise<ValidationResult> {
  const normalizedEmail = email.trim().toLowerCase();

  const syntax = checkSyntax(normalizedEmail);
  if (!syntax.valid) {
    return {
      email: normalizedEmail,
      result: 'invalid',
      risk: 'invalid',
      reason: syntax.reason,
      checks: {
        syntax: false,
        disposable: false,
        mxExists: false,
        isRoleBased: false,
      },
    };
  }

  const disposable = checkDisposable(normalizedEmail);
  if (!disposable.valid) {
    return {
      email: normalizedEmail,
      result: 'invalid',
      risk: 'invalid',
      reason: disposable.reason,
      checks: {
        syntax: true,
        disposable: false,
        mxExists: false,
        isRoleBased: false,
      },
    };
  }

  const mx = await checkMx(normalizedEmail);
  if (!mx.valid) {
    return {
      email: normalizedEmail,
      result: 'invalid',
      risk: 'invalid',
      reason: mx.reason,
      checks: {
        syntax: true,
        disposable: true,
        mxExists: false,
        isRoleBased: false,
      },
    };
  }

  const roleBased = checkRoleBased(normalizedEmail);
  if (roleBased.isRoleBased) {
    return {
      email: normalizedEmail,
      result: 'risky',
      risk: 'risky',
      reason: roleBased.reason,
      checks: {
        syntax: true,
        disposable: true,
        mxExists: true,
        isRoleBased: true,
      },
    };
  }

  return {
    email: normalizedEmail,
    result: 'valid',
    risk: 'safe',
    reason: 'All checks passed',
    checks: {
      syntax: true,
      disposable: true,
      mxExists: true,
      isRoleBased: false,
    },
  };
}

export async function validateEmails(
  emails: string[],
  orgId: string,
  onProgress?: (completed: number, total: number) => void,
): Promise<ValidationResult[]> {
  const results: ValidationResult[] = [];

  for (let i = 0; i < emails.length; i++) {
    const email = emails[i];
    const cached = await getCachedValidation(orgId, email);
    if (cached) {
      results.push(cached);
    } else {
      const result = await validateEmail(email);
      results.push(result);
      await cacheValidation(orgId, result);
    }
    onProgress?.(i + 1, emails.length);
  }

  return results;
}

async function getCachedValidation(
  orgId: string,
  email: string,
): Promise<ValidationResult | null> {
  try {
    const cached = await withOrgContext(orgId, async (tx) =>
      tx.query.emailValidations.findFirst({
        where: and(
          eq(emailValidations.orgId, orgId),
          eq(emailValidations.email, email.toLowerCase()),
        ),
      }),
    );

    if (!cached) return null;

    const cacheAge = Date.now() - new Date(cached.validatedAt).getTime();
    if (cacheAge > 7 * 24 * 60 * 60 * 1000) return null;

    return {
      email: cached.email,
      result: cached.result as ValidationResult['result'],
      risk: (cached.risk || 'safe') as ValidationResult['risk'],
      reason: cached.reason || '',
      checks: cached.checks ?? {
        syntax: true,
        disposable: true,
        mxExists: true,
        isRoleBased: false,
      },
    };
  } catch {
    return null;
  }
}

async function cacheValidation(
  orgId: string,
  result: ValidationResult,
): Promise<void> {
  try {
    await withOrgContext(orgId, async (tx) => {
      await tx
        .insert(emailValidations)
        .values({
          orgId,
          email: result.email,
          result: result.result,
          risk: result.risk,
          reason: result.reason,
          checks: result.checks,
          provider: 'built-in',
        })
        .onConflictDoUpdate({
          target: [emailValidations.orgId, emailValidations.email],
          set: {
            result: result.result,
            risk: result.risk,
            reason: result.reason,
            checks: result.checks,
            validatedAt: new Date(),
          },
        });
    });
  } catch {
    // Cache failure is non-fatal
  }
}
