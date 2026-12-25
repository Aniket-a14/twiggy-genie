'use client';

import type { Conversation } from '@twiggy/contracts';
import { ArrowUp, ChevronUp, History, Mic, Plus, Square, Trash2, X } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { BillRow, OrderSpikeIcon, RubberStamp } from '@/components/counter/paper-primitives';
import { CartPanel } from '@/components/genie/cart-panel';
import { Results } from '@/components/genie/results';
import { ToolStep } from '@/components/genie/tool-trace';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { api } from '@/lib/api';
import { useCart } from '@/lib/use-cart';
import { useChat } from '@/lib/use-chat';
import { type OrderUpdate, useOrderUpdates } from '@/lib/use-order-updates';
import { useProfile } from '@/lib/use-profile';
import { useSuggestions } from '@/lib/use-suggestions';
import { useUsual } from '@/lib/use-usual';
import { useVoice } from '@/lib/use-voice';
import { cn, rupee } from '@/lib/utils';

type Summary = Pick<Conversation, 'id' | 'title' | 'updated_at'>;

const SAMPLE_ORDERS = [
  'Something spicy under ₹300 that arrives in 30 minutes',
  'A light vegetarian lunch',
  'Kuch meetha under ₹200',
];

const PENDING_COPY: Record<string, { title: string; confirm: string }> = {
  place: { title: 'Send this bill to the kitchen?', confirm: 'Yes, place it' },
  high_value: { title: 'Order is above ₹2,000 — still send it?', confirm: 'Yes, place it' },
  over_budget: { title: 'This crosses your saved rupee cap — go ahead?', confirm: 'Yes' },
  replace_cart: { title: 'Clear current bill and switch kitchen?', confirm: 'Yes' },
};

export function Genie({
  conversationId,
  autoCheckout = false,
}: {
  conversationId: string | undefined;
  autoCheckout?: boolean;
}) {
  const { cart, error: cartError, refresh, change, clear, removeFriend } = useCart();
  const { profile } = useProfile();
  const { turns, pending, busy, error, send } = useChat(conversationId, refresh);
  const [draft, setDraft] = useState('');
  const [cartOpen, setCartOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [chats, setChats] = useState<Summary[]>([]);
  const [justStamped, setJustStamped] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const checkoutFired = useRef(false);
  const updates = useOrderUpdates(turns.length);
  const usual = useUsual();
  const moment = useSuggestions();
  // A spoken request gets a spoken answer, until the user types again.
  const spoken = useRef(false);
  const voice = useVoice(setDraft, (text) => {
    if (busy) return;
    spoken.current = true;
    send(text);
    setDraft('');
  });

  const loadChats = useCallback(() => {
    api<{ conversations: Summary[] }>('/api/genie/conversations')
      .then((found) => setChats(found.conversations))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  const prevBusy = useRef(false);
  useEffect(() => {
    if (prevBusy.current && !busy) {
      loadChats();
      setJustStamped(false);
      const reply = turns.at(-1);
      if (spoken.current && reply?.role === 'assistant') {
        voice.speak(
          reply.parts.flatMap((part) => (part.kind === 'text' ? [part.text] : [])).join('\n'),
        );
      }
    }
    prevBusy.current = busy;
  }, [busy, loadChats, turns, voice.speak]);

  useEffect(() => {
    if (autoCheckout && !checkoutFired.current && cart && cart.items.length > 0 && cart.can_order) {
      checkoutFired.current = true;
      window.history.replaceState(null, '', '/');
      send('Check out my cart', 'checkout');
    }
  }, [autoCheckout, cart, send]);

  useEffect(() => {
    if (!historyOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHistoryOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [historyOpen]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll when turns, order updates, confirmation, or mobile bill dock change.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      end.current?.scrollIntoView({ block: 'end' });
    });
    return () => cancelAnimationFrame(id);
  }, [turns, updates, pending, cartOpen]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    spoken.current = false;
    voice.hush();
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

  function handleConfirm() {
    setJustStamped(true);
    send('Yes', 'confirm');
  }

  const lastTurn = turns.at(-1);
  const runningTool =
    busy &&
    lastTurn?.role === 'assistant' &&
    lastTurn.parts.some((p) => p.kind === 'tool' && p.status === 'running');

  const padStatus = runningTool
    ? 'CHECKING KITCHEN…'
    : busy
      ? 'WRITING SLIP…'
      : pending
        ? 'WAITING FOR YOUR YES'
        : 'COUNTER READY';

  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const isBill = pending === 'place' || pending === 'high_value';

  const cartPanel = (
    <CartPanel
      onRefresh={refresh}
      onRemoveFriend={removeFriend}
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

  const spikeContent = (
    <div className="flex h-full flex-col p-3 text-board-text">
      <div className="flex items-center justify-between gap-2 border-b border-counter-line pb-2.5">
        <div className="flex items-center gap-2">
          <OrderSpikeIcon className="h-9 w-7" />
          <div>
            <p className="font-display text-base leading-none font-extrabold tracking-wide uppercase">
              Order Spike
            </p>
            <p className="mt-0.5 font-mono text-[10px] text-board-text/70">Past slips · 30d</p>
          </div>
        </div>
        {/* A full load on purpose: the router would keep a chat that was started on this page. */}
        <a
          href="/"
          className="inline-flex h-7 items-center gap-1 rounded-[2px] border border-board-rate bg-bill-yellow px-2 font-mono text-[11px] font-bold text-ink hover:bg-[#efe28c]"
        >
          <Plus className="size-3" aria-hidden="true" />
          New
        </a>
      </div>

      <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-0.5">
        {chats.length === 0 ? (
          <div className="kraft-paper rounded-[2px] border border-kraft-dark/60 p-3 text-xs text-ink">
            <p className="font-hand text-base font-bold">Spike is empty.</p>
            <p className="mt-0.5 font-mono text-[11px] text-ink/80">
              Your past Genie slips pin here for 30 days.
            </p>
          </div>
        ) : (
          chats.map((chat) => {
            const active = chat.id === conversationId;
            return (
              <div
                key={chat.id}
                className={cn(
                  'group flex items-center gap-2 rounded-[2px] border px-2.5 py-2 font-mono text-xs transition-colors shadow-slip-sm',
                  active
                    ? 'border-ink bg-bill-yellow font-bold text-ink'
                    : 'border-ink/30 bg-thermal text-ink hover:bg-bill-yellow/75',
                )}
              >
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full border border-ink/45 bg-counter"
                />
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
                  className="cursor-pointer rounded-[2px] p-1 text-muted hover:bg-bill-pink hover:text-nonveg"
                >
                  <Trash2 className="size-3" aria-hidden="true" />
                </button>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-3 flex flex-col gap-1.5 border-t border-counter-line pt-3 font-mono text-[11px]">
        <Link
          href="/explore"
          className="flex items-center justify-center rounded-[2px] border border-board-text/35 bg-board px-3 py-1.5 font-bold text-board-text hover:border-board-rate"
        >
          Browse restaurants
        </Link>
        <Link
          href="/credits"
          className="text-center text-[10px] text-board-text/70 underline underline-offset-4 hover:text-board-rate"
        >
          Photo credits
        </Link>
      </div>
    </div>
  );

  return (
    <div className="counter-surface flex h-dvh flex-col overflow-hidden">
      <Header />

      <div className="mx-auto flex w-full max-w-7xl flex-1 overflow-hidden">
        {/* Desktop Left Rail: Steel Spike with Past Slips */}
        <aside
          aria-label="Conversation history"
          className="hidden w-60 shrink-0 border-r border-counter-line bg-counter-deep/85 xl:flex xl:flex-col"
        >
          {spikeContent}
        </aside>

        {/* Center: The Waiter's Order Pad resting on the bottle-green counter */}
        <main className="flex min-w-0 flex-1 flex-col p-2 sm:p-3.5">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border-2 border-ink bg-thermal shadow-slip-lg">
            {/* Clipboard / Pad Metal Binding Strip */}
            <div className="flex flex-col gap-1.5 border-b-2 border-ink bg-board px-3 py-2 text-board-text sm:flex-row sm:items-center sm:justify-between sm:px-4">
              <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start">
                <span
                  className={cn(
                    'shrink-0 border px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold uppercase',
                    pending
                      ? 'border-stamp bg-stamp text-thermal'
                      : busy
                        ? 'border-board-rate bg-bill-yellow text-ink'
                        : 'border-board-rate/70 bg-counter text-board-rate',
                  )}
                >
                  {padStatus}
                </span>

                <div className="flex shrink-0 items-center gap-1.5 sm:hidden">
                  <button
                    type="button"
                    onClick={() => setHistoryOpen(true)}
                    aria-label="Open past chats"
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border border-board-text/40 bg-counter px-2 font-mono text-[11px] font-bold text-board-text hover:border-board-rate"
                  >
                    <History className="size-3" aria-hidden="true" />
                    <span>Past chats</span>
                  </button>
                </div>

                {/* Active khata rules — wraps cleanly, never truncates diet, allergens, or budget */}
                {profile ? (
                  <div className="flex w-full flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-board-text/90 sm:w-auto">
                    <span className="whitespace-nowrap">{profile.city}</span>
                    <span aria-hidden="true" className="text-board-text/45">
                      ·
                    </span>
                    <span className="whitespace-nowrap font-bold text-board-text">
                      {profile.diet.toUpperCase()}
                    </span>
                    {profile.allergens.length > 0 && (
                      <>
                        <span aria-hidden="true" className="text-board-text/45">
                          ·
                        </span>
                        <span className="text-bill-pink">
                          No {profile.allergens.join(', ').replaceAll('_', ' ')}
                        </span>
                      </>
                    )}
                    {profile.budget !== null && (
                      <>
                        <span aria-hidden="true" className="text-board-text/45">
                          ·
                        </span>
                        <span className="whitespace-nowrap font-bold text-board-rate tabular-nums">
                          Cap {rupee(profile.budget)}
                        </span>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="font-mono text-[11px] text-board-text/85">WAITER ORDER PAD</p>
                )}
              </div>

              <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                <button
                  type="button"
                  onClick={() => setHistoryOpen(true)}
                  aria-label="Open past chats"
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border border-board-text/40 bg-counter px-2 font-mono text-[11px] font-bold text-board-text hover:border-board-rate xl:hidden"
                >
                  <History className="size-3" aria-hidden="true" />
                  <span>Past chats</span>
                </button>
                <Link
                  href="/explore"
                  className="inline-flex h-7 items-center rounded-[2px] border border-board-text/40 bg-counter px-2.5 font-mono text-[11px] font-bold text-board-text hover:border-board-rate"
                >
                  Restaurants
                </Link>
              </div>
            </div>

            {/* Mobile / Tablet Order Spike Drawer */}
            {historyOpen && (
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Past chats"
                className="fixed inset-0 z-50 flex bg-[#0a1c15]/80 xl:hidden"
              >
                <div className="relative h-full w-72 max-w-[85vw] border-r-2 border-counter-edge bg-counter-deep shadow-slip-lg">
                  <button
                    type="button"
                    onClick={() => setHistoryOpen(false)}
                    aria-label="Close past chats"
                    className="absolute top-3 right-3 cursor-pointer rounded-[2px] border border-board-text/30 p-1 text-board-text hover:border-board-rate"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                  <div className="h-full pt-8">{spikeContent}</div>
                </div>
                <button
                  type="button"
                  aria-label="Close overlay"
                  className="flex-1"
                  onClick={() => setHistoryOpen(false)}
                />
              </div>
            )}

            {/* Ruled Order Pad Writing Area */}
            <div
              className="pad-ruled min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-3.5 py-4 sm:px-6 sm:py-5"
              aria-live="polite"
            >
              {turns.length === 0 && (
                <div className="mx-auto max-w-xl space-y-5 py-2 sm:py-4">
                  {/* Pad Sheet Header */}
                  <div className="border-b-2 border-ink pb-3">
                    <p className="font-hand text-lg font-bold text-ballpoint">
                      Genie at the counter — pen ready
                    </p>
                    <h1 className="mt-1 font-display text-4xl leading-none font-extrabold text-ink uppercase sm:text-5xl">
                      Bolo, kya khaoge?
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-ink/85">
                      Ask in English or Hinglish. Your diet, allergies and rupee cap stay locked on
                      the server, and nothing goes to the kitchen until you press Yes.
                    </p>
                  </div>

                  {/* Active Khata Ledger Strip */}
                  {profile && (
                    <div className="flex flex-wrap gap-1.5 font-mono text-[11px] font-bold">
                      <span className="border border-veg bg-thermal px-2 py-1 text-veg uppercase">
                        Diet: {profile.diet}
                      </span>
                      <span className="border border-ink/35 bg-thermal px-2 py-1 text-ink uppercase">
                        City: {profile.city}
                      </span>
                      {profile.allergens.length > 0 && (
                        <span className="border border-nonveg bg-bill-pink px-2 py-1 text-nonveg uppercase">
                          No {profile.allergens.join(', ').replaceAll('_', ' ')}
                        </span>
                      )}
                      {profile.budget !== null && (
                        <span className="border border-bill-yellow-line bg-bill-yellow px-2 py-1 text-ink tabular-nums">
                          Cap {rupee(profile.budget)}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Quick Scribbled Sample Orders (ruled list, not 3 feature boxes) */}
                  <div className="space-y-1.5">
                    <p className="font-mono text-[11px] font-bold text-muted uppercase">
                      Try calling out an order:
                    </p>
                    {moment && moment.ideas.length > 0 && (
                      <p className="font-mono text-[11px] text-ink/80">
                        It is {moment.meal} time in {moment.city}
                        {moment.weather && (
                          <>
                            , {moment.weather.temperature_c}°C
                            {moment.weather.raining ? ' and raining' : ''} (weather:{' '}
                            <a
                              href="https://open-meteo.com/"
                              target="_blank"
                              rel="noreferrer"
                              className="underline"
                            >
                              Open-Meteo
                            </a>
                            )
                          </>
                        )}
                        .
                      </p>
                    )}
                    <div className="divide-y divide-dashed divide-ink/30 border-y border-ink/35 bg-thermal/90">
                      {[
                        ...(usual ? [`Get me my usual from ${usual}`] : []),
                        ...(moment?.ideas.map((idea) => idea.message) ?? []),
                        ...SAMPLE_ORDERS,
                      ].map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => send(prompt)}
                          className="group flex w-full cursor-pointer items-baseline justify-between gap-3 px-2.5 py-2.5 text-left transition-colors hover:bg-bill-yellow"
                        >
                          <span className="font-hand text-base leading-snug font-bold text-ballpoint group-hover:text-ink sm:text-lg">
                            “{prompt}”
                          </span>
                          <span className="shrink-0 font-mono text-xs font-bold text-ink">→</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {updatesAt(updates, 0)}

              {/* Conversation Slips */}
              {turns.map((turn, position) => [
                turn.role === 'user' ? (
                  <div key={turn.id} className="flex justify-end">
                    <div className="w-fit max-w-[88%] rounded-[2px] border border-bill-yellow-line bg-bill-yellow px-3.5 py-2.5 shadow-slip-sm">
                      <span className="block font-mono text-[10px] font-bold text-ink/70 uppercase">
                        You
                      </span>
                      <p className="mt-0.5 text-sm leading-relaxed font-medium text-ink sm:text-[15px]">
                        {turn.parts[0]?.kind === 'text' ? turn.parts[0].text : ''}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div key={turn.id} className="min-w-0 space-y-2.5">
                    {turn.parts.length === 0 && (
                      <div className="inline-flex items-center gap-2 border border-ink/30 bg-thermal px-3 py-2 font-mono text-xs text-muted shadow-slip-sm">
                        <span>Printing slip…</span>
                      </div>
                    )}
                    {turn.parts.map((part, index) => {
                      const key = `${turn.id}-${index}`;
                      if (part.kind === 'tool') return <ToolStep key={key} part={part} />;
                      if (part.kind === 'result') {
                        return (
                          <Results key={key} part={part} onAdd={(id) => change(id, 1, 'add')} />
                        );
                      }
                      return (
                        <div
                          key={key}
                          className="animate-slip-feed w-fit max-w-[95%] rounded-[2px] border border-ink/30 bg-thermal px-3.5 py-2.5 shadow-slip-sm"
                        >
                          <span className="block font-mono text-[10px] font-bold text-ballpoint uppercase">
                            Genie · Waiter Note
                          </span>
                          <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed text-ink sm:text-[15px]">
                            <Bold text={part.text} />
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ),
                ...updatesAt(updates, position + 1),
              ])}

              {/* Unmistakable Confirmation Bill — zero animation delay, immediate readability */}
              {pending && !busy && (
                <div className="rounded-[2px] border-2 border-stamp bg-bill-pink p-4 shadow-slip">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-dashed border-stamp/45 pb-2.5">
                    <div>
                      <p className="font-display text-2xl leading-tight font-extrabold text-ink uppercase">
                        {PENDING_COPY[pending]?.title ?? 'Confirm to continue'}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-ink/75">
                        {isBill
                          ? 'Single-use bill preview · nothing fires until you press Yes'
                          : 'Nothing is ordered by answering this'}
                      </p>
                    </div>
                    <RubberStamp tone="stamp" rotate="-3deg" slam={justStamped}>
                      {justStamped ? 'CONFIRMED' : 'AWAITING YES'}
                    </RubberStamp>
                  </div>

                  {isBill && cart && cart.items.length > 0 && (
                    <div className="mt-2.5 space-y-1 border-b border-dashed border-stamp/40 pb-2.5">
                      {cart.restaurant && (
                        <p className="font-mono text-xs font-bold text-ink">
                          {cart.restaurant.name}
                          {cart.eta_minutes ? ` · ~${cart.eta_minutes} min` : ''} · Cash on delivery
                        </p>
                      )}
                      <BillRow label="TOTAL PAYABLE" value={rupee(cart.total)} bold />
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2.5">
                    <Button onClick={handleConfirm}>{isBill ? 'Yes, place it' : 'Yes'}</Button>
                    <Button variant="outline" onClick={() => send('No', 'decline')}>
                      No
                    </Button>
                  </div>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-[2px] border-2 border-nonveg bg-bill-pink px-3.5 py-2.5 font-mono text-xs font-bold text-nonveg"
                >
                  {error}
                </p>
              )}
              <div ref={end} />
            </div>

            {/* Mobile Running Bill Expandable Tab */}
            {count > 0 && (
              <button
                type="button"
                onClick={() => setCartOpen(!cartOpen)}
                aria-expanded={cartOpen}
                className="flex cursor-pointer items-center justify-between border-t-2 border-ink bg-bill-yellow px-3.5 py-2.5 font-mono text-xs font-bold text-ink lg:hidden"
              >
                <span className="tabular-nums">
                  {count} in cart · <span className="text-stamp">{rupee(cart?.total ?? 0)}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-ink">
                  {cartOpen ? 'Hide bill' : 'Open bill'}
                  <ChevronUp
                    className={cn('size-4 transition-transform', cartOpen && 'rotate-180')}
                    aria-hidden="true"
                  />
                </span>
              </button>
            )}
            {cartOpen && count > 0 && (
              <div className="max-h-[58dvh] overflow-y-auto border-t border-ink/35 bg-counter p-2.5 lg:hidden">
                {cartPanel}
              </div>
            )}

            {(voice.listening || voice.problem) && (
              <p
                role="status"
                className="border-t border-ink/35 bg-bill-yellow px-3.5 py-1.5 font-mono text-[11px] font-bold text-ink"
              >
                {voice.listening
                  ? 'Listening… your browser’s speech service turns this into text.'
                  : voice.problem}
              </p>
            )}

            {/* Order Pad Bottom Composer */}
            <form
              onSubmit={submit}
              className="flex items-center gap-2 border-t-2 border-ink bg-thermal-deep px-2.5 py-2.5 sm:px-4"
            >
              {/* A full load, as for "New" above. */}
              <a
                href="/"
                aria-label="New chat"
                title="Start a new slip"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-[2px] border border-ink/40 bg-thermal text-ink shadow-slip-sm hover:bg-bill-yellow"
              >
                <Plus className="size-4" aria-hidden="true" />
              </a>
              <Input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={2000}
                placeholder="Ask in English or Hinglish…"
                aria-label="Message to Genie"
              />
              {voice.supported && (
                <button
                  type="button"
                  onClick={voice.toggle}
                  disabled={busy}
                  aria-pressed={voice.listening}
                  aria-label={voice.listening ? 'Stop listening' : 'Order by voice'}
                  title="Order by voice. Your browser’s speech service hears the audio."
                  className={cn(
                    'inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border shadow-slip-sm disabled:cursor-default disabled:opacity-50',
                    voice.listening
                      ? 'border-stamp-dark bg-stamp text-thermal'
                      : 'border-ink/40 bg-thermal text-ink hover:bg-bill-yellow',
                  )}
                >
                  {voice.listening ? (
                    <Square className="size-3.5 fill-current" aria-hidden="true" />
                  ) : (
                    <Mic className="size-4" aria-hidden="true" />
                  )}
                </button>
              )}
              <Button
                type="submit"
                size="icon"
                disabled={busy || !draft.trim()}
                aria-label="Send"
                className="size-10 shrink-0"
              >
                <ArrowUp className="size-4" aria-hidden="true" />
              </Button>
            </form>
          </div>
        </main>

        {/* Desktop Right Counter Area: Yellow Carbon-Copy Running Bill */}
        <aside
          aria-label="Live cart"
          className="hidden w-92 shrink-0 overflow-y-auto py-3.5 pr-3.5 pl-1 lg:block"
        >
          {cartPanel}
        </aside>
      </div>
    </div>
  );
}

const UPDATE_TEXT: Record<OrderUpdate['status'], string> = {
  PLACED: 'sent to the kitchen',
  ACCEPTED: 'accepted by the kitchen',
  PREPARING: 'being prepared',
  OUT_FOR_DELIVERY: 'out for delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
};

/** Live order status, pushed into the chat as it changes. */
function updatesAt(updates: OrderUpdate[], position: number) {
  return updates
    .filter((update) => update.after === position)
    .map((update) => (
      <div
        key={update.key}
        role="status"
        className="animate-slip-feed flex w-fit max-w-[95%] flex-wrap items-center gap-x-2 gap-y-1 border-l-4 border-veg bg-thermal px-3 py-2 font-mono text-xs text-ink shadow-slip-sm"
      >
        <span className="font-bold text-veg uppercase">Order update</span>
        <span>
          {update.restaurant}: <strong>{UPDATE_TEXT[update.status]}</strong>
        </span>
        <Link href="/orders" className="underline underline-offset-4 hover:text-stamp">
          Track
        </Link>
      </div>
    ));
}

/** Genie marks amounts and names with **bold**. Nothing else is interpreted. */
function Bold({ text }: { text: string }) {
  return text.split('**').map((piece, index) =>
    // biome-ignore lint/suspicious/noArrayIndexKey: pieces of one string never reorder.
    index % 2 ? <strong key={index}>{piece}</strong> : <span key={index}>{piece}</span>,
  );
}
