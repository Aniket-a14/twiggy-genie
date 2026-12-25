'use client';

import type { Conversation } from '@twiggy/contracts';
import {
  ArrowUp,
  ChevronUp,
  Compass,
  History,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { CartPanel } from '@/components/genie/cart-panel';
import { Results } from '@/components/genie/results';
import { ToolStep } from '@/components/genie/tool-trace';
import { Header } from '@/components/header';
import type { GenieState } from '@/components/three/genie-orb-3d';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { api } from '@/lib/api';
import { useCart } from '@/lib/use-cart';
import { useChat } from '@/lib/use-chat';
import { useProfile } from '@/lib/use-profile';
import { cn, rupee } from '@/lib/utils';

const GenieOrb3D = dynamic(
  () => import('@/components/three/genie-orb-3d').then((mod) => mod.GenieOrb3D),
  {
    ssr: false,
    loading: () => (
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-brass/40 bg-obsidian text-brass-bright">
        <Sparkles className="size-4" aria-hidden />
      </span>
    ),
  },
);

type Summary = Pick<Conversation, 'id' | 'title' | 'updated_at'>;

const IDEAS = [
  {
    tag: 'Spicy & Fast',
    prompt: 'Something spicy under ₹300 that arrives in 30 minutes',
  },
  {
    tag: 'Wholesome',
    prompt: 'A light vegetarian lunch',
  },
  {
    tag: 'Hinglish Sweet',
    prompt: 'Kuch meetha under ₹200',
  },
];

const PENDING_COPY: Record<string, { title: string; confirm: string }> = {
  place: { title: 'Ready to send this order to the kitchen?', confirm: 'Yes, place it' },
  high_value: { title: 'High-value order confirmation (above ₹2,000)', confirm: 'Yes, place it' },
  over_budget: { title: 'This exceeds your saved budget — proceed anyway?', confirm: 'Yes' },
  replace_cart: { title: 'Replace your current cart with the new restaurant?', confirm: 'Yes' },
};

export function Genie({
  conversationId,
  autoCheckout = false,
}: {
  conversationId: string | undefined;
  autoCheckout?: boolean;
}) {
  const { cart, error: cartError, refresh, change, clear } = useCart();
  const { profile } = useProfile();
  const { turns, pending, busy, error, send } = useChat(conversationId, refresh);
  const [draft, setDraft] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [chats, setChats] = useState<Summary[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const checkoutFired = useRef(false);

  const loadChats = useCallback(() => {
    api<{ conversations: Summary[] }>('/api/genie/conversations')
      .then((found) => setChats(found.conversations))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  // Refresh conversation history once a turn completes
  const prevBusy = useRef(false);
  useEffect(() => {
    if (prevBusy.current && !busy) {
      loadChats();
    }
    prevBusy.current = busy;
  }, [busy, loadChats]);

  // Trigger automatic checkout if routed from /explore or /restaurants/[id] with ?checkout=1
  useEffect(() => {
    if (autoCheckout && !checkoutFired.current && cart && cart.items.length > 0 && cart.can_order) {
      checkoutFired.current = true;
      window.history.replaceState(null, '', '/');
      send('Check out my cart', 'checkout');
    }
  }, [autoCheckout, cart, send]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: they are what should trigger scrolling.
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [turns, pending]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    send(draft);
    setDraft('');
  }

  async function deleteChat(id: string) {
    await api(`/api/genie/conversations/${id}`, { method: 'DELETE' }).catch(() => undefined);
    loadChats();
    if (id === conversationId) {
      window.location.assign('/');
    }
  }

  const lastTurn = turns.at(-1);
  const runningTool =
    busy &&
    lastTurn?.role === 'assistant' &&
    lastTurn.parts.some((p) => p.kind === 'tool' && p.status === 'running');

  const genieState: GenieState = runningTool
    ? 'tool'
    : busy
      ? 'thinking'
      : pending
        ? 'confirm'
        : 'idle';

  const statusLine =
    genieState === 'tool'
      ? 'Inspecting live kitchens & menus…'
      : genieState === 'thinking'
        ? 'Genie is composing your order…'
        : genieState === 'confirm'
          ? 'Waiting for your confirmation'
          : profile
            ? `${profile.city} · ${profile.diet.toUpperCase()}${profile.budget ? ` · Cap ${rupee(profile.budget)}` : ''}`
            : 'Ready to build your order';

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

  const historyContent = (
    <div className="flex h-full flex-col p-3.5">
      <div className="flex items-center justify-between pb-3">
        <span className="font-mono text-[11px] font-semibold tracking-widest text-brass uppercase">
          Past Chats
        </span>
        <Link
          href="/"
          onClick={() => setHistoryOpen(false)}
          className="inline-flex items-center gap-1 rounded-full bg-brand-tint px-2.5 py-1 text-xs font-semibold text-brand-dark hover:bg-brand/15"
        >
          <SquarePen className="size-3" aria-hidden />
          New
        </Link>
      </div>
      <div className="flex-1 space-y-1.5 overflow-y-auto">
        {chats.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-3 text-xs text-muted">
            Your conversations with Genie appear here for 30 days.
          </p>
        ) : (
          chats.map((chat) => {
            const active = chat.id === conversationId;
            return (
              <div
                key={chat.id}
                className={cn(
                  'group flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs transition-colors',
                  active
                    ? 'border-brand/35 bg-brand-tint/70 font-semibold text-brand-dark'
                    : 'border-transparent hover:border-line hover:bg-cream',
                )}
              >
                <MessageSquare className="size-3.5 shrink-0 opacity-60" aria-hidden />
                <Link
                  href={`/?c=${chat.id}`}
                  onClick={() => setHistoryOpen(false)}
                  className="min-w-0 flex-1 truncate"
                >
                  {chat.title}
                </Link>
                <button
                  type="button"
                  onClick={() => deleteChat(chat.id)}
                  aria-label={`Delete chat: ${chat.title}`}
                  className="cursor-pointer rounded p-1 text-muted opacity-60 hover:bg-nonveg/10 hover:text-nonveg hover:opacity-100"
                >
                  <Trash2 className="size-3" aria-hidden />
                </button>
              </div>
            );
          })
        )}
      </div>
      <div className="mt-3 border-t border-line pt-3">
        <Link
          href="/explore"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-line bg-cream px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-brass hover:bg-brass-soft"
        >
          <Compass className="size-3.5 text-brand" aria-hidden />
          Browse all kitchens
        </Link>
      </div>
    </div>
  );

  return (
    <div className="surface-parchment flex h-dvh flex-col">
      <Header />

      <div className="mx-auto flex w-full max-w-7xl flex-1 overflow-hidden">
        {/* Desktop left history rail */}
        <aside
          aria-label="Conversation history"
          className="hidden w-60 shrink-0 border-r border-line/90 bg-card/65 xl:flex xl:flex-col"
        >
          {historyContent}
        </aside>

        {/* Main Genie chat stage */}
        <main className="flex min-w-0 flex-1 flex-col">
          {/* Genie live presence bar */}
          <div className="flex items-center justify-between gap-2 border-b border-line/80 bg-card/75 px-3 py-2 backdrop-blur-sm sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <GenieOrb3D state={genieState} size={40} />
              <div className="min-w-0">
                <p className="font-display text-sm font-semibold text-ink sm:text-base">
                  Genie Concierge
                </p>
                <p className="truncate font-mono text-[11px] text-muted">{statusLine}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHistoryOpen(true)}
                aria-label="Open past chats"
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-card px-3 text-xs font-medium text-ink hover:border-brass xl:hidden"
              >
                <History className="size-3.5 text-brass" aria-hidden />
                <span>Chats</span>
              </button>
              <Link
                href="/explore"
                className="hidden h-8 items-center gap-1.5 rounded-full border border-line bg-card px-3 text-xs font-medium text-ink transition-colors hover:border-brass hover:bg-brass-soft sm:inline-flex"
              >
                <Compass className="size-3.5 text-brand" aria-hidden />
                <span>Browse kitchens</span>
              </Link>
            </div>
          </div>

          {/* Mobile / tablet history drawer */}
          {historyOpen && (
            <div className="fixed inset-0 z-50 flex bg-obsidian/50 backdrop-blur-xs xl:hidden">
              <div className="relative h-full w-72 max-w-[85vw] bg-card shadow-2xl">
                <button
                  type="button"
                  onClick={() => setHistoryOpen(false)}
                  aria-label="Close past chats"
                  className="absolute top-3 right-3 rounded-full p-1.5 text-muted hover:bg-cream"
                >
                  <X className="size-4" aria-hidden />
                </button>
                <div className="h-full pt-8">{historyContent}</div>
              </div>
              <button
                type="button"
                aria-label="Close overlay"
                className="flex-1"
                onClick={() => setHistoryOpen(false)}
              />
            </div>
          )}

          {/* Chat messages viewport */}
          <div className="flex-1 space-y-4 overflow-y-auto px-3.5 py-5 sm:px-6" aria-live="polite">
            {turns.length === 0 && (
              <div className="mx-auto max-w-xl space-y-6 py-6 text-center sm:py-10">
                <div className="mx-auto flex size-16 items-center justify-center rounded-3xl border border-brass/35 bg-obsidian text-brass-bright shadow-lg">
                  <GenieOrb3D state="idle" size={54} />
                </div>

                <div className="space-y-2">
                  <p className="font-mono text-[11px] font-semibold tracking-widest text-brass uppercase">
                    English &amp; Hinglish · Verified Kitchens
                  </p>
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                    What are you in the mood for?
                  </h1>
                  <p className="mx-auto max-w-md text-sm leading-relaxed text-muted">
                    Genie keeps to your diet, allergies and budget, and asks before it orders.
                  </p>
                </div>

                {profile && (
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full border border-veg/30 bg-veg/8 px-3 py-1 font-medium text-veg">
                      <ShieldCheck className="size-3.5" aria-hidden />
                      {profile.diet}
                    </span>
                    <span className="rounded-full border border-line bg-card px-3 py-1 font-medium text-ink">
                      {profile.city}
                    </span>
                    {profile.allergens.length > 0 && (
                      <span className="rounded-full border border-nonveg/30 bg-nonveg/8 px-3 py-1 font-medium text-nonveg">
                        No {profile.allergens.join(', ').replaceAll('_', ' ')}
                      </span>
                    )}
                    {profile.budget !== null && (
                      <span className="tabular-nums rounded-full border border-brass/35 bg-brass-soft px-3 py-1 font-semibold text-ink">
                        Cap {rupee(profile.budget)}
                      </span>
                    )}
                  </div>
                )}

                <div className="grid gap-2.5 text-left sm:grid-cols-3">
                  {IDEAS.map((idea) => (
                    <button
                      key={idea.prompt}
                      type="button"
                      onClick={() => send(idea.prompt)}
                      className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-line bg-card p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-brass hover:shadow-md"
                    >
                      <span className="font-mono text-[10px] font-semibold tracking-wider text-brand uppercase">
                        {idea.tag}
                      </span>
                      <span className="mt-1.5 text-sm leading-snug font-medium text-ink group-hover:text-brand-dark">
                        {idea.prompt}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {turns.map((turn) =>
              turn.role === 'user' ? (
                <div key={turn.id} className="flex justify-end">
                  <p className="w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-4 py-2.5 text-sm leading-relaxed font-medium text-white shadow-sm sm:text-[15px]">
                    {turn.parts[0]?.kind === 'text' ? turn.parts[0].text : ''}
                  </p>
                </div>
              ) : (
                <div key={turn.id} className="space-y-2.5">
                  {turn.parts.length === 0 && (
                    <div className="inline-flex items-center gap-2 rounded-2xl border border-line bg-card px-4 py-2.5 text-sm text-muted">
                      <Sparkles className="size-4 animate-pulse text-brand" aria-hidden />
                      <span>Thinking…</span>
                    </div>
                  )}
                  {turn.parts.map((part, index) => {
                    const key = `${turn.id}-${index}`;
                    if (part.kind === 'tool') return <ToolStep key={key} part={part} />;
                    if (part.kind === 'result') {
                      return <Results key={key} part={part} onAdd={(id) => change(id, 1, 'add')} />;
                    }
                    return (
                      <p
                        key={key}
                        className="w-fit max-w-[94%] whitespace-pre-wrap rounded-2xl rounded-bl-sm border border-line bg-card px-4 py-3 text-sm leading-relaxed text-ink shadow-xs sm:text-[15px]"
                      >
                        <Bold text={part.text} />
                      </p>
                    );
                  })}
                </div>
              ),
            )}

            {/* Unmistakable, immediate confirmation panel — zero animation delay */}
            {pending && !busy && (
              <div className="rounded-2xl border-2 border-brand/45 bg-card p-4 shadow-md">
                <p className="font-mono text-[11px] font-semibold tracking-wider text-brand uppercase">
                  Confirmation Required
                </p>
                <p className="mt-1 font-display text-base font-semibold text-ink">
                  {PENDING_COPY[pending]?.title ?? 'Please confirm to continue'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <Button onClick={() => send('Yes', 'confirm')}>
                    {pending === 'place' || pending === 'high_value' ? 'Yes, place it' : 'Yes'}
                  </Button>
                  <Button variant="outline" onClick={() => send('No', 'decline')}>
                    No
                  </Button>
                </div>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-nonveg/35 bg-nonveg/8 px-3.5 py-2.5 text-sm font-medium text-nonveg"
              >
                {error}
              </p>
            )}
            <div ref={end} />
          </div>

          {/* Mobile expandable cart dock */}
          {count > 0 && (
            <button
              type="button"
              onClick={() => setCartOpen(!cartOpen)}
              aria-expanded={cartOpen}
              className="flex cursor-pointer items-center justify-between border-t border-brass/35 bg-obsidian px-4 py-2.5 text-sm font-semibold text-cream lg:hidden"
            >
              <span className="tabular-nums">
                {count} in cart ·{' '}
                <span className="text-brass-bright">{rupee(cart?.total ?? 0)}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-brass-bright">
                {cartOpen ? 'Hide tray' : 'View tray'}
                <ChevronUp
                  className={cn('size-4 transition-transform', cartOpen && 'rotate-180')}
                  aria-hidden
                />
              </span>
            </button>
          )}
          {cartOpen && count > 0 && (
            <div className="max-h-[58dvh] overflow-y-auto border-t border-line bg-card shadow-inner lg:hidden">
              {cartPanel}
            </div>
          )}

          {/* Message composer */}
          <form
            onSubmit={submit}
            className="flex items-center gap-2 border-t border-line bg-card/90 px-3 py-3 backdrop-blur-sm sm:px-5"
          >
            <Link
              href="/"
              aria-label="New chat"
              title="Start a new chat"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-cream text-muted transition-colors hover:border-brass hover:text-ink"
            >
              <SquarePen className="size-4" aria-hidden />
            </Link>
            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={2000}
              placeholder="Tell Genie what you want (English or Hinglish)…"
              aria-label="Message to Genie"
              className="rounded-full bg-cream/65"
            />
            <Button
              type="submit"
              size="icon"
              disabled={busy || !draft.trim()}
              aria-label="Send"
              className="size-10 shrink-0"
            >
              <ArrowUp className="size-4" aria-hidden />
            </Button>
          </form>
        </main>

        {/* Desktop persistent right Cart Tray */}
        <aside
          aria-label="Live cart"
          className="hidden w-88 shrink-0 overflow-y-auto border-l border-line/90 bg-card lg:block"
        >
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
