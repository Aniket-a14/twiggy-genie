'use client';

import type { MenuResponse } from '@twiggy/contracts';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronUp,
  Clock,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { DishPhoto } from '@/components/counter/dish-photo';
import { CounterFooter } from '@/components/counter/footer';
import {
  Perforation,
  RubberStamp,
  SpiceMeter,
  TornEdge,
} from '@/components/counter/paper-primitives';
import { CartPanel } from '@/components/genie/cart-panel';
import { VegMark } from '@/components/genie/veg-mark';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { api, message } from '@/lib/api';
import { cuisineImage, dishImage } from '@/lib/art';
import { useCart } from '@/lib/use-cart';
import { cn, rupee } from '@/lib/utils';

const VEG_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'veg', label: 'Veg' },
  { value: 'egg', label: 'Egg' },
  { value: 'nonveg', label: 'Non-veg' },
] as const;

const PRICE_OPTIONS = [
  { value: '', label: 'Any' },
  { value: '200', label: '≤ ₹200' },
  { value: '300', label: '≤ ₹300' },
  { value: '450', label: '≤ ₹450' },
] as const;

const SPICE_OPTIONS = [
  { value: 'any', label: 'Any' },
  { value: 'mild', label: 'Mild (≤ 2)' },
  { value: 'spicy', label: 'Spicy (3+)' },
] as const;

function TickButton({
  checked,
  label,
  onClick,
}: {
  checked: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={onClick}
      className={cn(
        'inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border px-2 py-1 font-mono text-xs font-bold transition-colors',
        checked
          ? 'border-ink bg-ink text-thermal'
          : 'border-ink/35 bg-thermal text-ink hover:border-ink hover:bg-bill-yellow/65',
      )}
    >
      <span aria-hidden="true">{checked ? '[✓]' : '[ ]'}</span>
      <span>{label}</span>
    </button>
  );
}

export function RestaurantMenuClient({ restaurantId }: { restaurantId: string }) {
  const router = useRouter();
  const { cart, error: cartError, refresh, change, clear, removeFriend } = useCart();

  const [menu, setMenu] = useState<MenuResponse>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [vegFilter, setVegFilter] = useState<'all' | 'veg' | 'egg' | 'nonveg'>('all');
  const [jainOnly, setJainOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState('');
  const [spiceMode, setSpiceMode] = useState<'any' | 'spicy' | 'mild'>('any');
  const [cartOpen, setCartOpen] = useState(false);

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (maxPrice) params.set('max_price', maxPrice);
    if (spiceMode === 'spicy') params.set('min_spice', '3');
    if (spiceMode === 'mild') params.set('max_spice', '2');
    const qs = params.toString();
    try {
      const found = await api<MenuResponse>(
        `/api/twiggy/restaurants/${restaurantId}/menu${qs ? `?${qs}` : ''}`,
      );
      setMenu(found);
    } catch (failure) {
      setError(message(failure));
    } finally {
      setLoading(false);
    }
  }, [restaurantId, maxPrice, spiceMode]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cartOpen]);

  const cartItemOf = (dishId: string) =>
    cart?.items.find((item) => item.dish_id === dishId && !item.added_by);

  const filteredDishes = (menu?.dishes ?? []).filter((dish) => {
    if (search.trim() && !dish.name.toLowerCase().includes(search.trim().toLowerCase())) {
      return false;
    }
    if (vegFilter !== 'all' && dish.veg_type !== vegFilter) return false;
    if (jainOnly && !dish.jain_friendly) return false;
    return true;
  });

  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  const cartPanel = (
    <CartPanel
      onRefresh={refresh}
      onRemoveFriend={removeFriend}
      cart={cart}
      error={cartError}
      busy={false}
      onQuantity={(dishId, quantity) => change(dishId, quantity, 'set')}
      onClear={clear}
      onCheckout={() => router.push('/?checkout=1')}
    />
  );

  return (
    <div className="counter-surface flex min-h-dvh flex-col text-ink">
      <Header />

      <div className="mx-auto grid w-full max-w-7xl flex-1 items-start gap-6 px-3 pt-5 pb-24 sm:px-6 sm:pt-7 lg:grid-cols-[minmax(0,1fr)_23rem] lg:pb-12">
        {/* Left: Printed Menu Sheet, ruled like a bill book */}
        <main className="min-w-0 shadow-slip-lg">
          <TornEdge position="top" tone="thermal" />
          <div className="overflow-x-clip border-x border-ink/25 bg-thermal px-4 pt-3 pb-6 sm:px-7 sm:pt-4 sm:pb-7">
            {/* Top Navigation & Sheet Status */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink pb-2.5">
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-ballpoint hover:text-stamp"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span>All kitchens</span>
              </Link>

              {menu && (
                <div className="flex items-center gap-2">
                  <span className="border border-ink/35 bg-thermal-deep px-2 py-0.5 font-mono text-[11px] font-bold text-ink">
                    {menu.restaurant.cuisine}
                  </span>
                  {menu.restaurant.is_open_now ? (
                    <span className="border border-veg bg-thermal px-2 py-0.5 font-mono text-[11px] font-bold text-veg uppercase">
                      Open now
                    </span>
                  ) : (
                    <RubberStamp tone="nonveg" rotate="-3deg">
                      CLOSED
                    </RubberStamp>
                  )}
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-[2px] border-2 border-nonveg bg-bill-pink p-4 font-mono text-xs font-bold text-nonveg"
              >
                <p>{error}</p>
                <Link href="/explore" className="mt-2 inline-block underline underline-offset-4">
                  Back to Explore
                </Link>
              </div>
            )}

            {/* Loading skeleton for menu header */}
            {loading && !menu && !error && (
              <div className="mt-5 space-y-4" aria-busy="true">
                <div className="h-9 w-2/3 bg-thermal-deep" />
                <div className="h-4 w-1/2 bg-thermal-deep" />
                <div className="mt-6 space-y-3">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-20 w-full bg-thermal-deep" />
                  ))}
                </div>
              </div>
            )}

            {menu && (
              <>
                {/* Restaurant Header Block with Printed Cuisine Photo */}
                <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <h1 className="font-display text-4xl leading-none font-extrabold text-ink uppercase sm:text-5xl">
                      {menu.restaurant.name}
                    </h1>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted">
                      <span className="inline-flex items-center gap-1 border border-ink/30 bg-bill-yellow px-1.5 py-0.5 font-bold text-ink tabular-nums">
                        <Star className="size-3 fill-current" aria-hidden="true" />
                        {menu.restaurant.rating}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" aria-hidden="true" />
                        {menu.restaurant.city} · {menu.restaurant.distance_km} km
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" aria-hidden="true" />~
                        {menu.restaurant.travel_minutes}+ min · {menu.restaurant.open_hours}
                      </span>
                    </div>
                  </div>

                  <div className="w-36 shrink-0 pt-1 sm:w-40">
                    <DishPhoto
                      src={cuisineImage(menu.restaurant.cuisine)}
                      dishName={`${menu.restaurant.name} — ${menu.restaurant.cuisine}`}
                      alt=""
                      taped
                      tapeRotate="3deg"
                      aspectClass="aspect-[4/3]"
                    />
                  </div>
                </div>

                {/* Hidden-dish count, closed kitchen warning, notices & cart errors */}
                <div className="mt-4 space-y-2.5">
                  {menu.hidden_dish_count > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-veg bg-thermal-deep px-3.5 py-2.5 font-mono text-xs text-ink">
                      <span className="flex items-start gap-2">
                        <ShieldCheck
                          className="mt-0.5 size-4 shrink-0 text-veg"
                          aria-hidden="true"
                        />
                        <span>
                          <strong>{menu.hidden_dish_count}</strong>{' '}
                          {menu.hidden_dish_count === 1 ? 'dish' : 'dishes'} hidden from this menu
                          for your saved diet, allergies or filters.
                        </span>
                      </span>
                      <Link
                        href="/profile"
                        className="shrink-0 font-bold text-ballpoint underline underline-offset-2 hover:text-stamp"
                      >
                        Edit food rules
                      </Link>
                    </div>
                  )}

                  {!menu.restaurant.is_open_now && (
                    <div className="flex items-start gap-2 rounded-[2px] border-2 border-nonveg bg-bill-pink px-3.5 py-2.5 font-mono text-xs font-bold text-nonveg">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>
                        This kitchen is closed right now (hours: {menu.restaurant.open_hours}).
                        Ordering is paused until it opens.
                      </span>
                    </div>
                  )}

                  {menu.notice && (
                    <p className="rounded-[2px] border border-bill-yellow-line bg-bill-yellow px-3.5 py-2.5 font-mono text-xs font-bold text-ink">
                      {menu.notice}
                    </p>
                  )}

                  {cartError && (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border-2 border-nonveg bg-bill-pink px-3.5 py-2.5 font-mono text-xs font-bold text-nonveg"
                    >
                      <span>{cartError}</span>
                      {cart && cart.items.length > 0 && (
                        <Button size="small" variant="danger" onClick={clear}>
                          Empty current bill
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <Perforation bleedClass="-mx-4 sm:-mx-7" />

                {/* Menu Filter Controls */}
                <section aria-label="Filter menu" className="space-y-3">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink/60"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Filter dishes on this menu…"
                      aria-label="Filter dishes on this menu"
                      className="h-10 w-full rounded-[2px] border-0 border-b-2 border-ink bg-thermal-deep/45 pr-3 pl-9 font-hand text-base text-ballpoint placeholder:font-sans placeholder:text-sm placeholder:text-muted focus:border-stamp focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {VEG_OPTIONS.map((opt) => (
                        <TickButton
                          key={opt.value}
                          checked={vegFilter === opt.value}
                          label={opt.label}
                          onClick={() => setVegFilter(opt.value)}
                        />
                      ))}
                      <label className="flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-veg/60 bg-thermal px-2 py-1 font-mono text-xs font-bold text-veg hover:bg-bill-yellow/50">
                        <input
                          type="checkbox"
                          checked={jainOnly}
                          onChange={(event) => setJainOnly(event.target.checked)}
                          className="accent-veg"
                        />
                        <span>Jain</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <fieldset className="flex flex-wrap items-center gap-1.5">
                      <legend className="sr-only">Maximum dish price</legend>
                      <span className="font-mono text-[11px] font-bold text-muted uppercase">
                        Rate:
                      </span>
                      {PRICE_OPTIONS.map((opt) => (
                        <TickButton
                          key={opt.label}
                          checked={maxPrice === opt.value}
                          label={opt.label}
                          onClick={() => setMaxPrice(opt.value)}
                        />
                      ))}
                    </fieldset>

                    <fieldset className="flex flex-wrap items-center gap-1.5">
                      <legend className="sr-only">Spice level</legend>
                      <span className="font-mono text-[11px] font-bold text-muted uppercase">
                        Spice:
                      </span>
                      {SPICE_OPTIONS.map((opt) => (
                        <TickButton
                          key={opt.value}
                          checked={spiceMode === opt.value}
                          label={opt.label}
                          onClick={() => setSpiceMode(opt.value)}
                        />
                      ))}
                    </fieldset>
                  </div>
                </section>

                <Perforation bleedClass="-mx-4 sm:-mx-7" />

                {/* Ruled Bill-Book Menu Sheet */}
                <section aria-label="Menu items">
                  <div className="flex items-center justify-between border-y-2 border-ink py-1.5 font-mono text-[11px] font-bold text-ink uppercase">
                    <span>
                      Dish · Veg mark · Allergens ({filteredDishes.length}{' '}
                      {filteredDishes.length === 1 ? 'item' : 'items'})
                    </span>
                    <span className="hidden sm:inline">Rate / Order</span>
                  </div>

                  {filteredDishes.length === 0 ? (
                    <div className="border-b border-ink/30 py-8 text-center">
                      <p className="font-display text-2xl font-extrabold text-ink uppercase">
                        No matching dishes
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        Change your filters above to see more items from {menu.restaurant.name}.
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-dashed divide-ink/35 border-b-2 border-ink">
                      {filteredDishes.map((dish) => {
                        const cartItem = cartItemOf(dish.id);
                        const qty = cartItem?.quantity ?? 0;
                        const blockedReasons = cartItem?.blocked_by ?? [];
                        const isBlocked = blockedReasons.length > 0 || !menu.restaurant.is_open_now;

                        return (
                          <li
                            key={dish.id}
                            className={cn(
                              'flex flex-col gap-3 py-3.5 sm:flex-row sm:items-start sm:justify-between',
                              isBlocked && 'bg-bill-pink/45 px-2.5',
                            )}
                          >
                            {/* Left: Photo + Dish details + Veg mark + Allergens */}
                            <div className="flex min-w-0 flex-1 items-start gap-3">
                              <DishPhoto
                                src={dishImage(dish.name)}
                                dishName={dish.name}
                                alt={dish.name}
                                compact
                                aspectClass="aspect-square"
                                className="size-16 shrink-0 sm:size-20"
                              />

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <VegMark type={dish.veg_type} showLabel />
                                  {dish.jain_friendly && (
                                    <span className="border border-veg bg-thermal px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-veg uppercase">
                                      Jain
                                    </span>
                                  )}
                                  <span className="border border-ink/25 bg-bill-yellow px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-ink tabular-nums">
                                    ★ {dish.rating}
                                  </span>
                                </div>

                                <h2
                                  className={cn(
                                    'font-display text-xl leading-tight font-extrabold text-ink sm:text-2xl',
                                    blockedReasons.length > 0 &&
                                      'line-through decoration-nonveg decoration-2',
                                  )}
                                >
                                  {dish.name}
                                </h2>

                                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-xs text-muted">
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="size-3" aria-hidden="true" />~
                                    {dish.eta_minutes} min
                                  </span>
                                  <SpiceMeter level={dish.spice_level} />
                                </div>

                                {dish.allergens.length > 0 && (
                                  <p className="inline-flex flex-wrap items-center gap-1 border border-nonveg/50 bg-bill-pink px-2 py-0.5 font-mono text-[11px] font-bold text-nonveg">
                                    <ShieldAlert className="size-3 shrink-0" aria-hidden="true" />
                                    <span>
                                      Contains {dish.allergens.join(', ').replaceAll('_', ' ')}
                                    </span>
                                  </p>
                                )}

                                {blockedReasons.map((reason) => (
                                  <p
                                    key={reason.code}
                                    className="border border-nonveg bg-thermal px-2 py-1 font-mono text-[11px] font-bold text-nonveg"
                                  >
                                    Blocked: {reason.message}
                                  </p>
                                ))}
                              </div>
                            </div>

                            {/* Right: Rate + Delivered Total + Add/Qty */}
                            <div className="flex items-center justify-between gap-3 border-t border-dotted border-ink/25 pt-2 sm:w-44 sm:shrink-0 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                              <div className="font-mono sm:text-right">
                                <p className="text-base font-bold text-ink tabular-nums">
                                  {rupee(dish.price)}
                                </p>
                                <p className="text-[11px] text-muted tabular-nums">
                                  {rupee(dish.total_for_one)} delivered
                                </p>
                              </div>

                              {qty > 0 ? (
                                <div className="flex items-center gap-1.5">
                                  <Button
                                    size="icon"
                                    variant="outline"
                                    className="size-8"
                                    onClick={() => change(dish.id, qty - 1, 'set')}
                                    aria-label={`One less ${dish.name}`}
                                  >
                                    <Minus className="size-3" aria-hidden="true" />
                                  </Button>
                                  <span className="w-6 text-center font-mono text-xs font-bold tabular-nums">
                                    {qty}
                                  </span>
                                  <Button
                                    size="icon"
                                    variant="outline"
                                    className="size-8"
                                    onClick={() => change(dish.id, qty + 1, 'set')}
                                    aria-label={`One more ${dish.name}`}
                                  >
                                    <Plus className="size-3" aria-hidden="true" />
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  size="small"
                                  variant="outline"
                                  disabled={!menu.restaurant.is_open_now}
                                  onClick={() => change(dish.id, 1, 'add')}
                                >
                                  <Plus className="size-3" aria-hidden="true" />
                                  Add<span className="sr-only"> {dish.name}</span>
                                </Button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </>
            )}
          </div>
          <TornEdge position="bottom" tone="thermal" />
        </main>

        {/* Desktop Sticky Yellow Running Bill */}
        <aside aria-label="Running bill" className="hidden lg:block">
          <div className="sticky top-20">{cartPanel}</div>
        </aside>
      </div>

      <CounterFooter />

      {/* Mobile Bottom Running Bill Dock */}
      {count > 0 && (
        <div className="fixed right-3 bottom-3 left-3 z-40 lg:hidden">
          {cartOpen && (
            <div
              role="dialog"
              aria-label="Running bill"
              className="mb-2 max-h-[65dvh] overflow-y-auto border-2 border-counter-edge bg-counter p-2 shadow-slip-lg"
            >
              {cartPanel}
            </div>
          )}
          <button
            type="button"
            onClick={() => setCartOpen((open) => !open)}
            aria-expanded={cartOpen}
            className="flex w-full cursor-pointer items-center justify-between rounded-[2px] border-2 border-ink bg-bill-yellow px-4 py-3 font-mono text-xs font-bold text-ink shadow-slip-lg hover:bg-[#efe28c]"
          >
            <span className="tabular-nums">
              {count} in cart · <span className="text-stamp">{rupee(cart?.total ?? 0)}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              {cartOpen ? 'Hide bill' : 'Open bill'}
              <ChevronUp
                className={cn('size-4 transition-transform', cartOpen && 'rotate-180')}
                aria-hidden="true"
              />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
