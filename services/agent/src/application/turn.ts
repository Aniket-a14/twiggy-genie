/** One user message, from the model and its tools to the reply. Every gate lives here, in code. */
import type { Cart, ChatRequest, ChatUsage, Order, Preview, ToolName } from '@twiggy/contracts';
import {
  dynamicTool,
  isStepCount,
  jsonSchema,
  type LanguageModel,
  type ModelMessage,
  streamText,
  type ToolSet,
} from 'ai';
import { type SaidAllergies, saidAllergies } from '../domain/allergies.ts';
import { type Asked, currentlyAsked, differenceNote } from '../domain/asked.ts';
import { readReply } from '../domain/consent.ts';
import {
  checkedStream,
  checkedText,
  type Reason,
  type ReplyFacts,
  replyFacts,
} from '../domain/grounding.ts';
import { forModel, relevantHistory } from '../domain/history.ts';
import { currentLimit } from '../domain/limit.ts';
import { usualOrders } from '../domain/memory.ts';
import {
  CODE_ONLY_TOOLS,
  modelSchema,
  type Pending,
  withoutConsentFlags,
  withoutNulls,
} from '../domain/pending.ts';
import * as say from '../domain/replies.ts';
import type { Emit, ToolBox, ToolOutcome, TurnStore } from './ports.ts';

const MAX_STEPS = 8;
const SEARCH_RESULTS = 5;
const MODEL_TIMEOUT_MS = 60_000;
const NOTE_LENGTH = 300;
const LIMITED_TOOLS: ToolName[] = ['search_restaurants', 'add_to_cart'];
const FILTERED_TOOLS: ToolName[] = ['search_restaurants', 'get_menu'];
const MODEL_FAILED = 'I could not reach the language model just now. Please try again in a moment.';

export interface TurnContext {
  conversationId: string;
  systemPrompt: string;
  /** Undefined when no provider is configured. Confirmations still work without one. */
  model: LanguageModel | undefined;
  toolbox: ToolBox;
  store: TurnStore;
  emit: Emit;
  log: (error: unknown, message: string) => void;
  /** Allergies and budget saved in the profile. */
  profile?: { allergens: readonly string[]; budget: number | null };
  /** What the user ordered before, as the model was told it. */
  pastOrders?: readonly Order[];
  /** Told whenever a sentence from the model is held back. */
  withheld?: (reason: Reason) => void;
}

export async function runTurn(
  context: TurnContext,
  { message, action }: Pick<ChatRequest, 'message' | 'action'>,
): Promise<ChatUsage> {
  const { conversationId, store } = context;
  const usage: ChatUsage = { model: null, model_calls: 0, input_tokens: 0, output_tokens: 0 };
  const pending = await store.takePending(conversationId);
  const history = await store.history(conversationId);
  const userMessage: ModelMessage = { role: 'user', content: message };
  await store.append(conversationId, [userMessage]);

  const reply = action === 'confirm' ? 'yes' : action === 'decline' ? 'no' : readReply(message);
  const allergies = saidAllergies([...history, userMessage]);
  const saved = new Set(context.profile?.allergens ?? []);
  const facts = replyFacts(
    [...allergies.known, ...allergies.unverifiable].filter((word) => !saved.has(word)),
  );
  // Earlier replies count: what is kept of them was written by code or has passed the same check.
  for (const earlier of [...history, userMessage]) facts.learn(earlier.content);
  facts.learn(context.profile?.budget);
  facts.learn(usualOrders(context.pastOrders ?? []));
  const turn = createTurn(context, allergies, facts);

  if (action === 'checkout') {
    // A button press needs no model: the preview is what lets the user confirm.
    await turn.checkout();
  } else if (pending && reply !== 'other') {
    await turn.answer(pending, reply);
  } else if (action) {
    await turn.finish(say.NOTHING_PENDING);
  } else {
    const limit = currentLimit([...history, userMessage], say.ORDER_PLACED);
    facts.learn(limit);
    const asked = currentlyAsked([...history, userMessage], say.ORDER_PLACED);
    await turn.converse([...relevantHistory(history), userMessage], usage, limit, asked);
  }
  return usage;
}

function createTurn(context: TurnContext, allergies: SaidAllergies, facts: ReplyFacts) {
  const { conversationId, store, emit, toolbox } = context;
  const dishNames = new Map<string, string>();
  /** Dishes the model has taken out of the cart in this turn, so the user is told. */
  const removed = new Map<string, string>();
  let calls = 0;
  let spoken = false;
  // A remembered dish may be added without a search, and still needs its name.
  rememberNames(context.pastOrders ?? []);

  /** Runs one tool, showing it in the trace and keeping a record of it. */
  async function run(tool: ToolName, args: Record<string, unknown>): Promise<ToolOutcome> {
    const id = `call-${++calls}`;
    const started = Date.now();
    emit({ type: 'tool', id, tool, status: 'running', summary: '' });
    const outcome = await toolbox.call(tool, args);
    facts.learn(outcome);
    await store.recordToolCall(conversationId, {
      tool,
      outcome: outcome.ok ? 'ok' : outcome.code,
      milliseconds: Date.now() - started,
    });
    if (!outcome.ok) {
      emit({ type: 'tool', id, tool, status: 'error', summary: outcome.message });
      return outcome;
    }
    rememberNames(outcome.data);
    emit({ type: 'tool', id, tool, status: 'done', summary: say.toolSummary(tool, outcome.data) });
    emit({ type: 'result', tool, data: withoutSecrets(outcome.data) });
    return outcome;
  }

  function rememberNames(data: unknown): void {
    JSON.stringify(data, (_key, value) => {
      const id = value?.dish_id ?? value?.id;
      if (typeof id === 'string' && id.startsWith('D') && value.name) dishNames.set(id, value.name);
      return value;
    });
  }

  function text(delta: string): void {
    spoken = true;
    emit({ type: 'text', delta });
  }

  /** Ends the turn with words written by code, and opens a question if one was asked. */
  async function finish(words: string, ask?: Pending, before: ModelMessage[] = []) {
    text(spoken ? `\n\n${words}` : words);
    await store.append(conversationId, [...before, { role: 'assistant', content: words }]);
    if (ask) {
      await store.putPending(conversationId, ask);
      emit({ type: 'pending', kind: ask.kind });
    }
  }

  async function place(confirmationId: string, highValueApproved: boolean, total: number) {
    const outcome = await run('place_order', {
      confirmation_id: confirmationId,
      approve_high_value: highValueApproved,
    });
    if (outcome.ok) return finish(say.orderPlaced(outcome.data as Order));
    if (outcome.code === 'HIGH_VALUE_APPROVAL_REQUIRED') {
      return finish(say.askHighValue(total), { kind: 'high_value', confirmationId, total });
    }
    if (outcome.code === 'UPSTREAM_UNAVAILABLE') {
      return finish(
        `${outcome.message}. Reply **yes** to try again.`,
        highValueApproved
          ? { kind: 'high_value', confirmationId, total }
          : { kind: 'place', confirmationId, total, highValue: false },
      );
    }
    return finish(`I have not placed the order. ${outcome.message}. Shall I check out again?`);
  }

  const dishName = (args: Record<string, unknown>): string =>
    dishNames.get(String(args.dish_id)) ?? 'that dish';

  /**
   * An add from the model. What it takes out is read from the cart beforehand, because the model
   * may remove a dish without saying so.
   */
  async function addForModel(args: Record<string, unknown>) {
    const id = String(args.dish_id);
    const before = args.quantity === 0 ? await toolbox.call('view_cart', {}) : undefined;
    const held = before?.ok
      ? (before.data as Cart).items.find((item) => item.dish_id === id && !item.added_by)
      : undefined;
    const checked = await addChecked(args);
    if (checked.outcome?.ok) {
      if (held) removed.set(id, held.name);
      else if (args.quantity !== 0) removed.delete(id);
    }
    return checked;
  }

  const removalNote = (): string =>
    removed.size > 0 ? say.removedFromCart([...removed.values()]) : '';

  /** The first dish holding something the user told Genie to avoid. */
  function forbidden(
    items: Pick<Cart['items'][number], 'dish_id' | 'name' | 'allergens' | 'added_by'>[],
  ) {
    // What the user said about themselves does not apply to a friend's dish.
    for (const item of items.filter((item) => !item.added_by)) {
      const found = item.allergens.filter((allergen) => allergies.known.includes(allergen));
      if (found.length > 0) return { item, found };
    }
    return undefined;
  }

  /** Every add goes through here, so what the user said in chat is checked on each one. */
  async function addChecked(args: Record<string, unknown>) {
    if (allergies.unverifiable.length > 0 && args.quantity !== 0) {
      return {
        refusal: cannotAdd('ALLERGEN_UNVERIFIABLE', say.cannotCheck(allergies.unverifiable)),
      };
    }
    const outcome = await run('add_to_cart', args);
    if (!outcome.ok || args.quantity === 0) return { outcome };
    const added = (outcome.data as Cart).items.find(
      (item) => !item.added_by && item.dish_id === args.dish_id && forbidden([item]),
    );
    const clash = added && forbidden([added]);
    if (!clash) return { outcome };
    await run('add_to_cart', { dish_id: added.dish_id, quantity: 0, mode: 'set' });
    return {
      refusal: cannotAdd('ALLERGEN_CONFLICT', say.allergyRemoved(added.name, clash.found)),
    };
  }

  const cannotAdd = (code: string, message: string) => ({ code, message });

  async function add(args: Record<string, unknown>) {
    const { outcome, refusal } = await addChecked(args);
    if (!outcome) return finish(refusal.message);
    if (outcome.ok) return finish(say.cartUpdated(outcome.data as Cart));
    if (outcome.code === 'BUDGET_EXCEEDED') {
      const question = say.askOverBudget(dishName(args), outcome.details);
      return finish(question, { kind: 'over_budget', args });
    }
    return finish(`I could not add it. ${outcome.message}`);
  }

  /** Turns a preview into the question to ask, or the reason not to ask it. */
  function confirmation(
    preview: Preview,
    note?: unknown,
    asked?: Asked,
  ): { question: string; ask?: Pending } {
    if (allergies.unverifiable.length > 0) {
      return { question: say.cannotCheck(allergies.unverifiable) };
    }
    const clash = forbidden(preview.items);
    if (clash) return { question: say.allergyStop(clash.item.name, clash.found) };
    const words =
      typeof note === 'string' ? checkedText(facts, note.trim().slice(0, NOTE_LENGTH)).trim() : '';
    return {
      question: [words, differenceNote(asked, preview.items), say.previewSummary(preview)]
        .filter(Boolean)
        .join('\n\n'),
      ask: {
        kind: 'place',
        confirmationId: preview.confirmation_id,
        total: preview.total,
        highValue: preview.requires_high_value_approval,
      },
    };
  }

  return {
    finish,

    /** The check-out button: a preview, without asking a model. */
    async checkout() {
      const outcome = await run('preview_order', {});
      if (!outcome.ok) return finish(say.cannotCheckOut(outcome.message));
      const { question, ask } = confirmation(outcome.data as Preview);
      return finish(question, ask);
    },

    /** The user said yes or no to a question code asked. No model is involved. */
    async answer(pending: Pending, reply: 'yes' | 'no') {
      if (reply === 'no') return finish(say.declined[pending.kind]);
      switch (pending.kind) {
        case 'place':
          if (pending.highValue) {
            const { confirmationId, total } = pending;
            return finish(say.askHighValue(total), {
              kind: 'high_value',
              confirmationId,
              total,
            });
          }
          return place(pending.confirmationId, false, pending.total);
        case 'high_value':
          return place(pending.confirmationId, true, pending.total);
        case 'over_budget':
          return add({ ...pending.args, allow_over_budget: true });
        case 'replace_cart':
          return add({ ...pending.args, replace_cart: true });
      }
    },

    async converse(
      messages: ModelMessage[],
      usage: ChatUsage,
      limit: number | undefined,
      asked: Asked | undefined,
    ) {
      if (!context.model) {
        return finish('Genie has no language model configured yet.');
      }
      // Set when code needs the user's answer; the model is not called again after that.
      const gate: { question?: string; ask?: Pending } = {};

      async function fromModel(tool: ToolName, raw: Record<string, unknown>) {
        if (gate.question) {
          return { error: 'WAIT_FOR_USER', message: 'The user has to answer a question first' };
        }
        const { note, ...args } = withoutConsentFlags(tool, withoutNulls(raw));
        if (tool === 'search_restaurants') args.limit ??= SEARCH_RESULTS;
        // The user's own words outrank whatever the model passed, or forgot to pass.
        if (limit !== undefined && LIMITED_TOOLS.includes(tool)) {
          args.max_total = Math.min(
            limit,
            typeof args.max_total === 'number' ? args.max_total : limit,
          );
        }
        if (allergies.known.length > 0 && FILTERED_TOOLS.includes(tool)) {
          const asked = Array.isArray(args.exclude_allergens) ? args.exclude_allergens : [];
          args.exclude_allergens = [...new Set([...asked, ...allergies.known])];
        }
        let outcome: ToolOutcome;
        if (tool === 'add_to_cart') {
          const checked = await addForModel(args);
          if (!checked.outcome) {
            return { error: checked.refusal.code, message: checked.refusal.message };
          }
          outcome = checked.outcome;
        } else {
          outcome = await run(tool, args);
        }

        if (!outcome.ok) {
          if (tool === 'add_to_cart' && outcome.code === 'BUDGET_EXCEEDED') {
            gate.question = say.askOverBudget(dishName(args), outcome.details);
            gate.ask = { kind: 'over_budget', args };
          } else if (tool === 'add_to_cart' && outcome.code === 'DIFFERENT_RESTAURANT') {
            const cart = await run('view_cart', {});
            const current = cart.ok ? (cart.data as Cart).restaurant?.name : undefined;
            gate.question = say.askReplaceCart(dishName(args), current);
            gate.ask = { kind: 'replace_cart', args };
          }
          return { error: outcome.code, message: outcome.message };
        }
        if (tool === 'preview_order') {
          Object.assign(gate, confirmation(outcome.data as Preview, note, asked));
        }
        return forModel(outcome.data);
      }

      const tools: ToolSet = {};
      for (const definition of await toolbox.definitions()) {
        const { name } = definition;
        if (CODE_ONLY_TOOLS.includes(name)) continue;
        tools[name] = dynamicTool({
          description: definition.description,
          inputSchema: jsonSchema(modelSchema(name, definition.inputSchema)),
          execute: (args) => fromModel(name, (args ?? {}) as Record<string, unknown>),
        });
      }

      const started = Date.now();
      try {
        const result = streamText({
          model: context.model,
          instructions: context.systemPrompt,
          messages,
          tools,
          // One at a time: a preview must never run alongside the change it is meant to show.
          toolCallConcurrency: 1,
          stopWhen: [isStepCount(MAX_STEPS), () => gate.question !== undefined],
          // The last step has to be words: a turn must not end in the middle of searching.
          prepareStep: ({ stepNumber }) =>
            stepNumber === MAX_STEPS - 1 ? { toolChoice: 'none' as const } : {},
          abortSignal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
          maxRetries: 1,
          onError: () => undefined,
        });
        let afterTool = false;
        let held = 0;
        const checked = checkedStream(facts, (reason) => {
          held += 1;
          context.withheld?.(reason);
        });
        const release = (words: string) => {
          if (!words) return;
          text(afterTool && spoken ? `\n\n${words}` : words);
          afterTool = false;
        };
        for await (const part of result.stream) {
          if (part.type === 'error') throw part.error;
          if (part.type === 'abort') throw new Error('The model took too long');
          if (part.type === 'text-end' || part.type === 'tool-call') release(checked.flush());
          if (part.type === 'tool-result' || part.type === 'tool-error') afterTool = true;
          if (part.type === 'text-delta') release(checked.push(part.text));
        }
        release(checked.flush());
        for (const step of await result.steps) {
          usage.model = step.response.modelId;
          usage.model_calls += 1;
          usage.input_tokens += step.usage.inputTokens ?? 0;
          usage.output_tokens += step.usage.outputTokens ?? 0;
        }
        await store.recordUsage(conversationId, usage, Date.now() - started);

        const produced = withChecked((await result.responseMessages) as ModelMessage[], facts);
        const note = removalNote();
        const withNote = (words: string) => [note, words].filter(Boolean).join('\n\n');
        if (gate.question) return finish(withNote(gate.question), gate.ask, produced);
        if (!spoken) {
          const words = held > 0 ? say.SEE_CARDS : note ? '' : say.UNFINISHED;
          return finish(withNote(words), undefined, produced);
        }
        if (note) return finish(note, undefined, produced);
        await store.append(conversationId, produced);
      } catch (error) {
        context.log(error, 'model turn failed');
        const note = removalNote();
        if (note) await finish(note);
        emit({ type: 'error', message: MODEL_FAILED });
        await store.append(conversationId, [{ role: 'assistant', content: MODEL_FAILED }]);
      }
    },
  };
}

/** What is remembered of the model's words is only what was shown. */
function withChecked(messages: ModelMessage[], facts: ReplyFacts): ModelMessage[] {
  return messages.map((message) => {
    if (message.role !== 'assistant') return message;
    if (typeof message.content === 'string') {
      return { ...message, content: checkedText(facts, message.content) };
    }
    const content = message.content.map((part) =>
      part.type === 'text' ? { ...part, text: checkedText(facts, part.text) } : part,
    );
    return { ...message, content };
  });
}

/** Confirmation ids stay on the server: the browser only ever says yes or no. */
function withoutSecrets(data: unknown): unknown {
  if (data === null || typeof data !== 'object' || !('confirmation_id' in data)) return data;
  const { confirmation_id: _hidden, ...rest } = data;
  return rest;
}
