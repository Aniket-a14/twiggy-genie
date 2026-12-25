import { randomUUID } from 'node:crypto';
import type { evalTokenRequestSchema, registerRequestSchema } from '@twiggy/contracts';
import { AppError, type Database } from '@twiggy/service-kit';
import { and, eq, gt, isNull } from 'drizzle-orm';
import type { z } from 'zod';
import { hashPassword, hashToken, newToken, verifyPassword } from '../domain/credentials.ts';
import { profiles, tokens, users } from '../infrastructure/schema.ts';
import { toProfileRow } from './profile-values.ts';

const TOKEN_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

type NewProfile = z.infer<typeof evalTokenRequestSchema>;
type Registration = z.infer<typeof registerRequestSchema>;

export function createAccounts(database: Database) {
  /** A wrong password for an unknown email costs the same time as for a known one. */
  const decoyHash = hashPassword(randomUUID());

  async function createUser(
    user: { name: string; email: string | null; passwordHash: string | null },
    profile: NewProfile,
  ): Promise<string> {
    const userId = randomUUID();
    const row = toProfileRow(profile);
    await database.transaction(async (tx) => {
      await tx.insert(users).values({ id: userId, ...user });
      await tx.insert(profiles).values({ userId, ...row });
    });
    return userId;
  }

  async function issueToken(userId: string, scope: 'full' | 'assistant' = 'full') {
    const token = newToken();
    const expiresAt = new Date(Date.now() + TOKEN_LIFETIME_MS);
    await database.insert(tokens).values({ tokenHash: hashToken(token), userId, expiresAt, scope });
    return { token, expires_at: expiresAt.toISOString() };
  }

  return {
    /** A fresh, password-less user for automated evaluation. */
    async createEvaluationUser(profile: NewProfile) {
      const userId = await createUser(
        { name: 'Evaluation user', email: null, passwordHash: null },
        profile,
      );
      return issueToken(userId);
    },

    async register({ name, email, password, ...profile }: Registration) {
      const passwordHash = await hashPassword(password);
      try {
        const userId = await createUser(
          { name, email: email.toLowerCase(), passwordHash },
          profile,
        );
        return issueToken(userId);
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new AppError('EMAIL_TAKEN', 'An account with this email already exists');
        }
        throw error;
      }
    },

    async login(email: string, password: string) {
      const [user] = await database
        .select()
        .from(users)
        .where(eq(users.email, email.toLowerCase()));
      const matches = await verifyPassword(password, user?.passwordHash ?? (await decoyHash));
      if (!user?.passwordHash || !matches) {
        throw new AppError('INVALID_CREDENTIALS', 'Email or password is incorrect');
      }
      return issueToken(user.id);
    },

    /** A token for an outside assistant: MCP only, and its orders wait for the user. */
    issueAssistantToken: (userId: string) => issueToken(userId, 'assistant'),

    async revokeAssistantTokens(userId: string): Promise<void> {
      await database
        .update(tokens)
        .set({ revokedAt: new Date() })
        .where(and(eq(tokens.userId, userId), eq(tokens.scope, 'assistant')));
    },

    /** The user behind a live token, and whether it is an assistant's. */
    async userForToken(token: string): Promise<{ userId: string; assistant: boolean }> {
      const [found] = await database
        .select({ userId: tokens.userId, scope: tokens.scope })
        .from(tokens)
        .where(
          and(
            eq(tokens.tokenHash, hashToken(token)),
            gt(tokens.expiresAt, new Date()),
            isNull(tokens.revokedAt),
          ),
        );
      if (!found) throw new AppError('UNAUTHENTICATED', 'Invalid or expired token');
      return { userId: found.userId, assistant: found.scope === 'assistant' };
    },

    async revoke(token: string): Promise<void> {
      await database
        .update(tokens)
        .set({ revokedAt: new Date() })
        .where(eq(tokens.tokenHash, hashToken(token)));
    },
  };
}

export type Accounts = ReturnType<typeof createAccounts>;

function isUniqueViolation(error: unknown): boolean {
  const code = (value: unknown) => (value as { code?: string } | undefined)?.code;
  return code(error) === '23505' || code((error as { cause?: unknown }).cause) === '23505';
}
