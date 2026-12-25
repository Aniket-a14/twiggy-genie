import { createHash, randomBytes } from 'node:crypto';

export const CONFIRMATION_LIFETIME_MS = 10 * 60 * 1000;

export const newConfirmationId = (): string => `cnf_${randomBytes(24).toString('base64url')}`;

export const hashConfirmationId = (id: string): string =>
  createHash('sha256').update(id).digest('hex');
