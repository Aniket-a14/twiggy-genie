'use client';

import type {
  ChatEvent,
  ChatRequest,
  Conversation,
  PendingKind,
  ToolName,
} from '@twiggy/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, message as describe } from '@/lib/api';

export type Part =
  | { kind: 'text'; text: string }
  | { kind: 'tool'; id: string; tool: ToolName; status: string; summary: string }
  | { kind: 'result'; tool: ToolName; data: unknown };

export interface Turn {
  id: number;
  role: 'user' | 'assistant';
  parts: Part[];
}

function apply(parts: Part[], event: ChatEvent): Part[] {
  const last = parts.at(-1);
  switch (event.type) {
    case 'text':
      return last?.kind === 'text'
        ? [...parts.slice(0, -1), { kind: 'text', text: last.text + event.delta }]
        : [...parts, { kind: 'text', text: event.delta }];
    case 'tool': {
      const entry: Part = { ...event, kind: 'tool' };
      const known = parts.findIndex((part) => part.kind === 'tool' && part.id === event.id);
      return known < 0 ? [...parts, entry] : parts.with(known, entry);
    }
    case 'result':
      return [...parts, { kind: 'result', tool: event.tool, data: event.data }];
    case 'error':
      return [...parts, { kind: 'text', text: event.message }];
    default:
      return parts;
  }
}

async function* events(body: ReadableStream<Uint8Array>): AsyncGenerator<ChatEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffered = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffered += decoder.decode(value, { stream: true });
    const blocks = buffered.split('\n\n');
    buffered = blocks.pop() ?? '';
    for (const block of blocks) {
      if (block.startsWith('data: ')) yield JSON.parse(block.slice(6)) as ChatEvent;
    }
  }
}

export function useChat(initialId: string | undefined, onCartMayHaveChanged: () => void) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState<PendingKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const conversation = useRef(initialId);
  const sequence = useRef(0);
  const sending = useRef(false);

  useEffect(() => {
    if (!initialId) return;
    api<Conversation>(`/api/genie/conversations/${initialId}`)
      .then((found) =>
        setTurns(
          found.messages.map((entry) => ({
            id: ++sequence.current,
            role: entry.role,
            parts: [{ kind: 'text', text: entry.text }],
          })),
        ),
      )
      .catch((failure) => setError(describe(failure)));
  }, [initialId]);

  const send = useCallback(
    async (text: string, action?: ChatRequest['action']) => {
      if (sending.current || !text.trim()) return;
      sending.current = true;
      setBusy(true);
      setError('');
      setPending(null);
      const reply = ++sequence.current + 1;
      sequence.current = reply;
      setTurns((now) => [
        ...now,
        { id: reply - 1, role: 'user', parts: [{ kind: 'text', text }] },
        { id: reply, role: 'assistant', parts: [] },
      ]);
      try {
        const response = await fetch('/api/genie/chat', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ message: text, action, conversation_id: conversation.current }),
        });
        if (response.status === 401) window.location.assign('/login');
        if (!response.ok || !response.body) {
          const failure = await response.json().catch(() => undefined);
          throw new Error(failure?.message ?? 'Genie is unavailable, try again shortly');
        }
        for await (const event of events(response.body)) {
          if (event.type === 'conversation') {
            conversation.current = event.conversation_id;
            window.history.replaceState(null, '', `/?c=${event.conversation_id}`);
          }
          if (event.type === 'pending') setPending(event.kind);
          if (event.type === 'result') onCartMayHaveChanged();
          setTurns((now) =>
            now.map((turn) =>
              turn.id === reply ? { ...turn, parts: apply(turn.parts, event) } : turn,
            ),
          );
        }
      } catch (failure) {
        setError(describe(failure));
      } finally {
        sending.current = false;
        setBusy(false);
        onCartMayHaveChanged();
      }
    },
    [onCartMayHaveChanged],
  );

  return { turns, pending, busy, error, send };
}
