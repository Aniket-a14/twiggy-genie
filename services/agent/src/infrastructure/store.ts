import { randomUUID } from 'node:crypto';
import type { Conversation } from '@twiggy/contracts';
import { type Database, notFound } from '@twiggy/service-kit';
import type { ModelMessage } from 'ai';
import { and, asc, desc, eq, lt } from 'drizzle-orm';
import { bigint, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import type { TurnStore } from '../application/ports.ts';
import { PENDING_MINUTES, type Pending } from '../domain/pending.ts';

const RETENTION_DAYS = 30;
const LISTED = 50;

const time = (name: string) => timestamp(name, { withTimezone: true }).notNull().defaultNow();
const identity = () => bigint('id', { mode: 'number' }).generatedAlwaysAsIdentity();

const conversations = pgTable('conversations', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id').notNull(),
  title: text('title').notNull(),
  createdAt: time('created_at'),
  updatedAt: time('updated_at'),
});
const messages = pgTable('messages', {
  id: identity(),
  conversationId: uuid('conversation_id').notNull(),
  message: jsonb('message').$type<ModelMessage>().notNull(),
  createdAt: time('created_at'),
});
const pendingActions = pgTable('pending_actions', {
  conversationId: uuid('conversation_id').primaryKey(),
  action: jsonb('action').$type<Pending>().notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});
const toolCalls = pgTable('tool_calls', {
  id: identity(),
  conversationId: uuid('conversation_id').notNull(),
  tool: text('tool').notNull(),
  outcome: text('outcome').notNull(),
  milliseconds: integer('milliseconds').notNull(),
});
const llmUsage = pgTable('llm_usage', {
  id: identity(),
  conversationId: uuid('conversation_id').notNull(),
  model: text('model'),
  modelCalls: integer('model_calls').notNull(),
  inputTokens: integer('input_tokens').notNull(),
  outputTokens: integer('output_tokens').notNull(),
  milliseconds: integer('milliseconds').notNull(),
});

const textOf = (message: ModelMessage): string =>
  typeof message.content === 'string'
    ? message.content
    : message.content.flatMap((part) => (part.type === 'text' ? [part.text] : [])).join('');

export function createConversationStore(database: Database) {
  const owned = (userId: string, id: string) =>
    and(eq(conversations.id, id), eq(conversations.userId, userId));

  async function find(userId: string, id: string) {
    const [row] = await database.select().from(conversations).where(owned(userId, id));
    // Someone else's conversation looks exactly like one that does not exist.
    if (!row) throw notFound('Conversation');
    return row;
  }

  const turns: TurnStore = {
    async history(conversationId) {
      const rows = await database
        .select({ message: messages.message })
        .from(messages)
        .where(eq(messages.conversationId, conversationId))
        .orderBy(asc(messages.id));
      return rows.map((row) => row.message);
    },

    async append(conversationId, added) {
      if (added.length === 0) return;
      await database.insert(messages).values(added.map((message) => ({ conversationId, message })));
      await database
        .update(conversations)
        .set({ updatedAt: new Date() })
        .where(eq(conversations.id, conversationId));
    },

    async takePending(conversationId) {
      const [row] = await database
        .delete(pendingActions)
        .where(eq(pendingActions.conversationId, conversationId))
        .returning();
      return row && row.expiresAt.getTime() > Date.now() ? row.action : undefined;
    },

    async putPending(conversationId, action) {
      const expiresAt = new Date(Date.now() + PENDING_MINUTES * 60_000);
      await database
        .insert(pendingActions)
        .values({ conversationId, action, expiresAt })
        .onConflictDoUpdate({ target: pendingActions.conversationId, set: { action, expiresAt } });
    },

    async recordToolCall(conversationId, call) {
      await database.insert(toolCalls).values({ conversationId, ...call });
    },

    async recordUsage(conversationId, usage, milliseconds) {
      await database.insert(llmUsage).values({
        conversationId,
        milliseconds,
        model: usage.model,
        modelCalls: usage.model_calls,
        inputTokens: usage.input_tokens,
        outputTokens: usage.output_tokens,
      });
    },
  };

  return {
    ...turns,

    async create(userId: string, firstMessage: string): Promise<string> {
      const id = randomUUID();
      await database.insert(conversations).values({ id, userId, title: firstMessage.slice(0, 60) });
      return id;
    },

    async assertOwned(userId: string, id: string): Promise<void> {
      await find(userId, id);
    },

    async list(userId: string) {
      const rows = await database
        .select()
        .from(conversations)
        .where(eq(conversations.userId, userId))
        .orderBy(desc(conversations.updatedAt))
        .limit(LISTED);
      return rows.map((row) => ({
        id: row.id,
        title: row.title,
        updated_at: row.updatedAt.toISOString(),
      }));
    },

    async read(userId: string, id: string): Promise<Conversation> {
      const conversation = await find(userId, id);
      const rows = await database
        .select()
        .from(messages)
        .where(eq(messages.conversationId, id))
        .orderBy(asc(messages.id));
      return {
        id,
        title: conversation.title,
        updated_at: conversation.updatedAt.toISOString(),
        messages: rows.flatMap((row) => {
          const { role } = row.message;
          const words = textOf(row.message);
          if ((role !== 'user' && role !== 'assistant') || !words) return [];
          return [{ role, text: words, at: row.createdAt.toISOString() }];
        }),
      };
    },

    async remove(userId: string, id: string): Promise<void> {
      const removed = await database
        .delete(conversations)
        .where(owned(userId, id))
        .returning({ id: conversations.id });
      if (removed.length === 0) throw notFound('Conversation');
    },

    /** Deletes conversations nobody has touched for the retention period. */
    async purge(): Promise<void> {
      const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
      await database.delete(conversations).where(lt(conversations.updatedAt, cutoff));
    },
  };
}

export type ConversationStore = ReturnType<typeof createConversationStore>;
