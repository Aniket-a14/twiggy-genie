import type { ChatEvent, ChatUsage, ToolName } from '@twiggy/contracts';
import type { ModelMessage } from 'ai';
import type { Pending } from '../domain/pending.ts';

export interface ToolDefinition {
  name: ToolName;
  description: string;
  inputSchema: Record<string, unknown>;
}

export type ToolOutcome =
  | { ok: true; data: unknown }
  | { ok: false; code: string; message: string; details: Record<string, unknown> };

/** The eight MCP tools, already bound to one user. */
export interface ToolBox {
  definitions(): Promise<ToolDefinition[]>;
  call(tool: ToolName, args: Record<string, unknown>): Promise<ToolOutcome>;
}

export interface TurnStore {
  history(conversationId: string): Promise<ModelMessage[]>;
  append(conversationId: string, messages: ModelMessage[]): Promise<void>;
  /** Removes and returns the open question, so it can be answered only once. */
  takePending(conversationId: string): Promise<Pending | undefined>;
  putPending(conversationId: string, pending: Pending): Promise<void>;
  recordToolCall(
    conversationId: string,
    call: { tool: ToolName; outcome: string; milliseconds: number },
  ): Promise<void>;
  recordUsage(conversationId: string, usage: ChatUsage, milliseconds: number): Promise<void>;
}

export type Emit = (event: ChatEvent) => void;
