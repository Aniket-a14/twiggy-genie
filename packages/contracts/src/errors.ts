import { z } from 'zod';

/** Every error code the platform returns, with its HTTP status. */
export const ERROR_STATUS = {
  VALIDATION_FAILED: 400,
  UNKNOWN_CITY: 400,
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  EMAIL_TAKEN: 409,
  RATE_LIMITED: 429,
  INTERNAL: 500,
  UPSTREAM_UNAVAILABLE: 503,
  ALLERGEN_CONFLICT: 422,
  ALLERGEN_UNVERIFIABLE: 422,
  DIET_CONFLICT: 422,
  RESTAURANT_CLOSED: 422,
  OUT_OF_CITY: 422,
  BUDGET_EXCEEDED: 422,
  DIFFERENT_RESTAURANT: 409,
  CART_EMPTY: 422,
  CART_LOCKED: 409,
  CART_CHANGED: 409,
  CONFIRMATION_INVALID: 422,
  CONFIRMATION_EXPIRED: 422,
  CONFIRMATION_USED: 409,
  HIGH_VALUE_APPROVAL_REQUIRED: 422,
  APPROVAL_REQUIRED: 422,
  ORDER_NOT_CANCELLABLE: 409,
  INVALID_TRANSITION: 409,
  CONVERSATION_BUSY: 409,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

export const errorCodeSchema = z.enum(Object.keys(ERROR_STATUS) as [ErrorCode, ...ErrorCode[]]);

export const errorBodySchema = z.object({
  code: errorCodeSchema,
  message: z.string(),
  details: z.record(z.string(), z.unknown()),
  request_id: z.string(),
});
export type ErrorBody = z.infer<typeof errorBodySchema>;
