import { z } from 'zod';
import type { ToolName } from './tools.ts';

export const chatRequestSchema = z.object({
  conversation_id: z.uuid().optional(),
  message: z.string().trim().min(1).max(2_000),
  /** Set by a button. Text is still sent so the history reads naturally. */
  action: z.enum(['confirm', 'decline', 'checkout']).optional(),
});
export type ChatRequest = z.infer<typeof chatRequestSchema>;

export type PendingKind = 'place' | 'high_value' | 'over_budget' | 'replace_cart';

export interface ChatUsage {
  model: string | null;
  model_calls: number;
  input_tokens: number;
  output_tokens: number;
}

/** The events Genie streams while it works on one message. */
export type ChatEvent =
  | { type: 'conversation'; conversation_id: string }
  | { type: 'text'; delta: string }
  | {
      type: 'tool';
      id: string;
      tool: ToolName;
      status: 'running' | 'done' | 'error';
      summary: string;
    }
  | { type: 'result'; tool: ToolName; data: unknown }
  /** Genie has asked a yes or no question that the next message may answer. */
  | { type: 'pending'; kind: PendingKind }
  | { type: 'error'; message: string }
  | { type: 'done'; usage: ChatUsage };

export const conversationSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  updated_at: z.iso.datetime(),
});
export const conversationListSchema = z.object({
  conversations: z.array(conversationSummarySchema),
});
export const conversationSchema = conversationSummarySchema.extend({
  messages: z.array(
    z.object({ role: z.enum(['user', 'assistant']), text: z.string(), at: z.iso.datetime() }),
  ),
});
export type Conversation = z.infer<typeof conversationSchema>;

/** What the chat offers before anything is asked, from the time of day and the weather. */
export const suggestionsSchema = z.object({
  city: z.string(),
  meal: z.enum(['breakfast', 'lunch', 'snack', 'dinner', 'late night']),
  weather: z.object({ temperature_c: z.int(), raining: z.boolean() }).nullable(),
  ideas: z.array(z.object({ message: z.string() })),
});
export type Suggestions = z.infer<typeof suggestionsSchema>;
