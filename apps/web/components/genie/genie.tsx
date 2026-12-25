'use client';

import { ArrowUp, ChevronUp, SquarePen } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { CartPanel } from '@/components/genie/cart-panel';
import { Results } from '@/components/genie/results';
import { ToolStep } from '@/components/genie/tool-trace';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { useCart } from '@/lib/use-cart';
import { useChat } from '@/lib/use-chat';
import { rupee } from '@/lib/utils';

const IDEAS = [
  'Something spicy under ₹300 that arrives in 30 minutes',
  'A light vegetarian lunch',
  'Kuch meetha under ₹200',
];

export function Genie({ conversationId }: { conversationId: string | undefined }) {
  const { cart, error: cartError, refresh, change, clear } = useCart();
  const { turns, pending, busy, error, send } = useChat(conversationId, refresh);
  const [draft, setDraft] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: they are what should trigger scrolling.
  useEffect(() => {
    // The braces matter: newer browsers return a promise here, and React would
    // call whatever an effect returns as its cleanup.
    end.current?.scrollIntoView({ block: 'end' });
  }, [turns, pending]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    send(draft);
    setDraft('');
  }

  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const cartPanel = (
    <CartPanel
      cart={cart}
      error={cartError}
      busy={busy}
      onQuantity={(dishId, quantity) => change(dishId, quantity, 'set')}
      onClear={clear}
      onCheckout={() => {
        setCartOpen(false);
        send('Check out my cart', 'checkout');
      }}
    />
  );

  return (
    <div className="flex h-dvh flex-col">
      <Header />
      <div className="mx-auto flex w-full max-w-6xl flex-1 overflow-hidden">
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
            {turns.length === 0 && (
              <div className="mx-auto max-w-md space-y-4 pt-10 text-center">
                <h1 className="text-2xl font-semibold">What are you in the mood for?</h1>
                <p className="text-muted">
                  Genie keeps to your diet, allergies and budget, and asks before it orders.
                </p>
                <div className="flex flex-col gap-2">
                  {IDEAS.map((idea) => (
                    <Button key={idea} variant="outline" onClick={() => send(idea)}>
                      {idea}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {turns.map((turn) =>
              turn.role === 'user' ? (
                <p
                  key={turn.id}
                  className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-4 py-2 text-white"
                >
                  {turn.parts[0]?.kind === 'text' ? turn.parts[0].text : ''}
                </p>
              ) : (
                <div key={turn.id} className="space-y-2">
                  {turn.parts.length === 0 && <p className="text-sm text-muted">Thinking…</p>}
                  {turn.parts.map((part, index) => {
                    const key = `${turn.id}-${index}`;
                    if (part.kind === 'tool') return <ToolStep key={key} part={part} />;
                    if (part.kind === 'result') {
                      return <Results key={key} part={part} onAdd={(id) => change(id, 1, 'add')} />;
                    }
                    return (
                      <p
                        key={key}
                        className="w-fit max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-bl-sm border border-line bg-card px-4 py-2"
                      >
                        <Bold text={part.text} />
                      </p>
                    );
                  })}
                </div>
              ),
            )}
            {pending && !busy && (
              <div className="flex gap-2">
                <Button onClick={() => send('Yes', 'confirm')}>
                  {pending === 'place' || pending === 'high_value' ? 'Yes, place it' : 'Yes'}
                </Button>
                <Button variant="outline" onClick={() => send('No', 'decline')}>
                  No
                </Button>
              </div>
            )}
            {error && (
              <p role="alert" className="text-sm text-nonveg">
                {error}
              </p>
            )}
            <div ref={end} />
          </div>

          {count > 0 && (
            <button
              type="button"
              onClick={() => setCartOpen(!cartOpen)}
              aria-expanded={cartOpen}
              className="flex items-center justify-between bg-brand-soft px-4 py-2 text-sm font-medium lg:hidden"
            >
              <span>
                {count} in cart · {rupee(cart?.total ?? 0)}
              </span>
              <ChevronUp className={`size-4 ${cartOpen ? 'rotate-180' : ''}`} aria-hidden />
            </button>
          )}
          {cartOpen && count > 0 && (
            <div className="max-h-[55dvh] overflow-y-auto border-t border-line bg-card lg:hidden">
              {cartPanel}
            </div>
          )}

          <form onSubmit={submit} className="flex items-center gap-2 border-t border-line p-3">
            <Link href="/" aria-label="New chat" className="rounded-full p-2 text-muted">
              <SquarePen className="size-5" aria-hidden />
            </Link>
            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={2000}
              placeholder="Tell Genie what you want"
              aria-label="Message to Genie"
            />
            <Button type="submit" size="icon" disabled={busy || !draft.trim()} aria-label="Send">
              <ArrowUp className="size-4" aria-hidden />
            </Button>
          </form>
        </main>
        <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-line bg-card lg:block">
          {cartPanel}
        </aside>
      </div>
    </div>
  );
}

/** Genie marks amounts and names with **bold**. Nothing else is interpreted. */
function Bold({ text }: { text: string }) {
  return text.split('**').map((piece, index) =>
    // biome-ignore lint/suspicious/noArrayIndexKey: pieces of one string never reorder.
    index % 2 ? <strong key={index}>{piece}</strong> : <span key={index}>{piece}</span>,
  );
}
