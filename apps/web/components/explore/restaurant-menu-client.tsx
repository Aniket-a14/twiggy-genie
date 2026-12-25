'use client';

import type { MenuResponse } from '@twiggy/contracts';
import {
  ArrowLeft,
  ChevronUp,
  Clock,
  Leaf,
  MapPin,
  Minus,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Star,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { CartPanel } from '@/components/genie/cart-panel';
import { VegMark } from '@/components/genie/veg-mark';
import { Header } from '@/components/header';
import { PageEnter, SpiceMeter } from '@/components/motion/primitives';
import { Button } from '@/components/ui/button';
import { Card, Input } from '@/components/ui/field';
import { api, message } from '@/lib/api';
import { cuisineImage, dishImage } from '@/lib/art';
import { useCart } from '@/lib/use-cart';
import { cn, rupee } from '@/lib/utils';

export function RestaurantMenuClient({ restaurantId }: { restaurantId: string }) {
  const router = useRouter();
  const { cart, error: cartError, change, clear } = useCart();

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

  const quantityOf = (dishId: string) =>
    cart?.items.find((item) => item.dish_id === dishId)?.quantity ?? 0;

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
      cart={cart}
      error={cartError}
      busy={false}
      onQuantity={(dishId, quantity) => change(dishId, quantity, 'set')}
      onClear={clear}
      onCheckout={() => router.push('/?checkout=1')}
    />
  );

  return (
    <div className="surface-parchment min-h-dvh pb-24 lg:pb-10">
      <Header />

      {/* Hero banner */}
      {menu && (
        <section className="relative overflow-hidden border-b border-obsidian-line bg-obsidian text-cream">
          <Image
            src={cuisineImage(menu.restaurant.cuisine)}
            alt=""
            fill
            unoptimized
            className="object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/80 to-obsidian/55" />

          <div className="relative mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6 sm:py-10">
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 rounded-full border border-brass-bright/30 bg-obsidian/70 px-3.5 py-1.5 text-xs font-medium text-cream/90 hover:border-brass-bright hover:text-cream"
            >
              <ArrowLeft className="size-3.5" aria-hidden />
              All kitchens
            </Link>

            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-brass-bright/20 px-3 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-brass-bright uppercase">
                    {menu.restaurant.cuisine}
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                      menu.restaurant.is_open_now
                        ? 'bg-veg/25 text-[#86efac]'
                        : 'bg-nonveg/80 text-white',
                    )}
                  >
                    {menu.restaurant.is_open_now ? 'Open now' : 'Currently closed'}
                  </span>
                </div>
                <h1 className="font-display text-3xl font-semibold tracking-tight text-cream sm:text-5xl">
                  {menu.restaurant.name}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-cream/80">
                  <span className="inline-flex items-center gap-1 font-semibold text-brass-bright">
                    <Star className="size-4 fill-current" aria-hidden />
                    {menu.restaurant.rating}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden />
                    {menu.restaurant.city} · {menu.restaurant.distance_km} km
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" aria-hidden />~{menu.restaurant.travel_minutes}+ min
                    · {menu.restaurant.open_hours}
                  </span>
                </div>
              </div>

              {menu.hidden_dish_count > 0 && (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-veg/40 bg-obsidian-card/85 px-4 py-2.5 text-xs text-cream">
                  <ShieldCheck className="size-4 shrink-0 text-[#86efac]" aria-hidden />
                  <span>
                    <strong>{menu.hidden_dish_count}</strong> dishes hidden automatically for your
                    diet &amp; allergen rules
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <PageEnter className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_22rem]">
        <main className="min-w-0 space-y-5">
          {error && (
            <Card className="border-nonveg/35 bg-nonveg/8 text-sm font-medium text-nonveg">
              <p role="alert">{error}</p>
              <Link href="/explore" className="mt-2 inline-block underline">
                Return to Explore
              </Link>
            </Card>
          )}

          {menu?.notice && (
            <p className="rounded-2xl border border-brass/40 bg-brass-soft/80 px-4 py-3 text-sm text-ink">
              {menu.notice}
            </p>
          )}

          {/* Menu filter bar */}
          <Card className="space-y-3 p-4">
            <div className="grid gap-2.5 sm:grid-cols-[1fr_auto_auto]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
                  aria-hidden
                />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Filter dishes on this menu…"
                  aria-label="Filter dishes on this menu"
                  className="pl-10"
                />
              </div>

              <select
                aria-label="Maximum dish price"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
                className="h-11 cursor-pointer rounded-xl border border-line bg-card px-3 text-xs font-medium text-ink"
              >
                <option value="">Any dish price</option>
                <option value="200">Under ₹200</option>
                <option value="300">Under ₹300</option>
                <option value="450">Under ₹450</option>
              </select>

              <select
                aria-label="Spice level"
                value={spiceMode}
                onChange={(event) => setSpiceMode(event.target.value as 'any' | 'spicy' | 'mild')}
                className="h-11 cursor-pointer rounded-xl border border-line bg-card px-3 text-xs font-medium text-ink"
              >
                <option value="any">Any spice</option>
                <option value="spicy">Spicy (3+)</option>
                <option value="mild">Mild (≤ 2)</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'veg', 'egg', 'nonveg'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setVegFilter(type)}
                  className={cn(
                    'cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                    vegFilter === type
                      ? 'border-brand bg-brand text-white'
                      : 'border-line bg-cream text-ink hover:border-brass',
                  )}
                >
                  {type === 'all'
                    ? 'All dishes'
                    : type === 'veg'
                      ? 'Veg'
                      : type === 'egg'
                        ? 'Egg'
                        : 'Non-veg'}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setJainOnly((v) => !v)}
                className={cn(
                  'inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors',
                  jainOnly
                    ? 'border-veg bg-veg text-white'
                    : 'border-line bg-cream text-ink hover:border-veg/60',
                )}
              >
                <Leaf className="size-3" aria-hidden />
                Jain-friendly
              </button>
            </div>
          </Card>

          {loading && !menu && (
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-40 animate-pulse rounded-2xl border border-line bg-card"
                />
              ))}
            </div>
          )}

          {!loading && menu && filteredDishes.length === 0 && (
            <Card className="py-10 text-center">
              <p className="font-display text-xl font-semibold text-ink">No matching dishes</p>
              <p className="mt-1 text-sm text-muted">
                Adjust your filters above to see more dishes from {menu.restaurant.name}.
              </p>
            </Card>
          )}

          {/* Dish Grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredDishes.map((dish) => {
              const qty = quantityOf(dish.id);
              return (
                <article
                  key={dish.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-xs transition-all hover:border-brass/75 hover:shadow-md"
                >
                  <div className="flex gap-3.5 p-3.5">
                    <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-obsidian sm:size-28">
                      <Image
                        src={dishImage(dish.name)}
                        alt={dish.name}
                        width={112}
                        height={112}
                        unoptimized
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-0.5 rounded-full bg-obsidian/85 px-1.5 py-0.5 text-[10px] font-semibold text-brass-bright">
                        <Star className="size-2.5 fill-current" aria-hidden />
                        {dish.rating}
                      </span>
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <VegMark type={dish.veg_type} showLabel />
                        {dish.jain_friendly && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-veg/12 px-2 py-0.5 text-[10px] font-semibold text-veg">
                            <Leaf className="size-2.5" aria-hidden />
                            Jain
                          </span>
                        )}
                      </div>

                      <h2 className="mt-1 font-display text-base leading-snug font-semibold text-ink">
                        {dish.name}
                      </h2>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" aria-hidden />
                          {dish.eta_minutes} min
                        </span>
                        <SpiceMeter level={dish.spice_level} />
                      </div>

                      {dish.allergens.length > 0 && (
                        <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-nonveg">
                          <ShieldAlert className="size-3 shrink-0" aria-hidden />
                          <span>Contains {dish.allergens.join(', ').replaceAll('_', ' ')}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-line/70 bg-cream/35 px-3.5 py-2.5">
                    <p className="tabular-nums text-sm font-bold text-ink">
                      {rupee(dish.price)}
                      <span className="ml-1.5 text-xs font-normal text-muted">
                        ({rupee(dish.total_for_one)} delivered)
                      </span>
                    </p>

                    {qty > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="icon"
                          variant="outline"
                          className="size-7"
                          onClick={() => change(dish.id, qty - 1, 'set')}
                          aria-label={`One less ${dish.name}`}
                        >
                          <Minus className="size-3" aria-hidden />
                        </Button>
                        <span className="w-5 text-center tabular-nums text-xs font-bold">
                          {qty}
                        </span>
                        <Button
                          size="icon"
                          variant="outline"
                          className="size-7"
                          onClick={() => change(dish.id, qty + 1, 'set')}
                          aria-label={`One more ${dish.name}`}
                        >
                          <Plus className="size-3" aria-hidden />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        size="small"
                        variant="outline"
                        disabled={!menu?.restaurant.is_open_now}
                        onClick={() => change(dish.id, 1, 'add')}
                      >
                        <Plus className="size-3" aria-hidden />
                        Add<span className="sr-only"> {dish.name}</span>
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </main>

        {/* Desktop persistent Cart Tray */}
        <aside className="hidden lg:block">
          <div className="sticky top-20 overflow-hidden rounded-3xl border border-line bg-card shadow-md">
            {cartPanel}
          </div>
        </aside>
      </PageEnter>

      {/* Mobile bottom Cart Dock */}
      {count > 0 && (
        <div className="fixed right-3 bottom-3 left-3 z-40 lg:hidden">
          {cartOpen && (
            <div className="mb-2 max-h-[60dvh] overflow-y-auto rounded-3xl border border-line bg-card shadow-2xl">
              {cartPanel}
            </div>
          )}
          <button
            type="button"
            onClick={() => setCartOpen((open) => !open)}
            aria-expanded={cartOpen}
            className="flex w-full cursor-pointer items-center justify-between rounded-full border border-brass-bright/40 bg-obsidian px-5 py-3 text-sm font-semibold text-cream shadow-2xl"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="size-4 text-brass-bright" aria-hidden />
              <span className="tabular-nums">
                {count} in cart ·{' '}
                <span className="text-brass-bright">{rupee(cart?.total ?? 0)}</span>
              </span>
            </span>
            <ChevronUp
              className={cn(
                'size-4 text-brass-bright transition-transform',
                cartOpen && 'rotate-180',
              )}
              aria-hidden
            />
          </button>
        </div>
      )}
    </div>
  );
}
