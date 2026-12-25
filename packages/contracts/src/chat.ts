import { z } from 'zod';

export const chatRequestSchema = z.object({
  conversation_id: z.uuid().optional(),
  message: z.string().trim().min(1).max(2_000),
  /** Set by the Confirm button. Text is still sent so the history reads naturally. */
  action: z.enum(['confirm', 'decline']).optional(),
});
export type ChatRequest = z.infer<typeof chatRequestSchema>;
