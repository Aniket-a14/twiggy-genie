'use client';

import type { SearchResponse } from '@twiggy/contracts';
import { CITIES } from '@twiggy/contracts/vocabulary';
import {
  ArrowRight,
  ChevronUp,
  Clock,
  Flame,
  MapPin,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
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
import { useProfile } from '@/lib/use-profile';
import { cn, rupee } from '@/lib/utils';

export function ExploreClient() {
  const router = useRouter();
  const { profile, update: updateProfile } = useProfile();
  const { cart, error: cartError, change, clear } = useCart();

  const [query, setQuery] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxTotal, setMaxTotal] = useState('');
  const [maxEta, setMaxEta] = useState('');
  const [spiceMode, setSpiceMode] = useState<'any' | 'spicy' | 'mild'>('any');
  const [includeClosed, setIncludeClosed] = useState(false);
  const [switchingCity, setSwitchingCity] = useState(false);

  const [data, setData] = useState<SearchResponse>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cartOpen, setCartOpen] = useState(false);

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ limit: '20' });
    if (query.trim()) params.set('query', query.trim());
    if (cuisine) params.set('cuisine', cuisine);
    if (minRating) params.set('min_rating', minRating);
    if (maxTotal) params.set('max_total', maxTotal);
    if (maxEta) params.set('max_eta_minutes', maxEta);
    if (spiceMode === 'spicy') params.set('min_spice', '3');
    if (spiceMode === 'mild') params.set('max_spice', '2');
    if (includeClosed) params.set('include_closed', 'true');

    try {
      const found = await api<SearchResponse>(`/api/twiggy/restaurants?${params.toString()}`);
      setData(found);
    } catch (failure) {
      setError(message(failure));
    } finally {
      setLoading(false);
    }
  }, [query, cuisine, minRating, maxTotal, maxEta, spiceMode, includeClosed]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadRestaurants();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadRestaurants]);

  async function switchCity(nextCity: string) {
    if (!profile || profile.city === nextCity) return;
    setSwitchingCity(true);
    setError('');
    try {
      await updateProfile({ city: nextCity });
      setCuisine('');
      await loadRestaurants();
    } catch (failure) {
      setError(message(failure));
    } finally {
      setSwitchingCity(false);
    }
  }

  function resetFilters() {
    setQuery('');
    setCuisine('');
    setMinRating('');
    setMaxTotal('');
    setMaxEta('');
    setSpiceMode('any');
    setIncludeClosed(false);
  }

  const hasFilters = Boolean(
    query || cuisine || minRating || maxTotal || maxEta || spiceMode !== 'any' || includeClosed,
  );
  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  return (
    <div className="surface-parchment min-h-dvh pb-24 lg:pb-12">
      <Header />

      {/* Dark editorial city & search banner */}
      <section className="surface-obsidian border-b border-obsidian-line">
        <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] font-semibold tracking-widest text-brass-bright uppercase">
                Curated for your saved diet &amp; allergens
              </p>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-cream sm:text-4xl">
                Explore Kitchens in{' '}
                <span className="italic text-brass-bright">
                  {data?.city ?? profile?.city ?? 'India'}
                </span>
              </h1>
              <p className="text-sm text-cream/75">
                {data
                  ? `${data.total_restaurants} kitchens matching your preferences · every dish screened automatically.`
                  : 'Loading kitchens in your city…'}
              </p>
            </div>

            {/* City selector */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs text-cream/70">
                <MapPin className="size-3.5 text-brass-bright" aria-hidden />
                City:
              </span>
              <select
                aria-label="Switch city"
                disabled={switchingCity}
                value={profile?.city ?? data?.city ?? 'Bengaluru'}
                onChange={(event) => switchCity(event.target.value)}
                className="h-9 cursor-pointer rounded-full border border-brass-bright/40 bg-obsidian-card px-3.5 text-xs font-semibold text-cream focus:border-brass-bright focus:outline-none"
              >
                {CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
              <Link
                href="/"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-dark"
              >
                <Sparkles className="size-3.5" aria-hidden />
                Ask Genie instead
              </Link>
            </div>
          </div>

          {/* Search & quick filter strip */}
          <div className="grid gap-2.5 sm:grid-cols-[1fr_auto_auto_auto_auto]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-cream/55"
                aria-hidden
              />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search biryani, dosa, paneer, or restaurant name…"
                aria-label="Search restaurants or dishes"
                className="border-obsidian-line bg-obsidian-card pl-10 text-cream placeholder:text-cream/45 focus:border-brass-bright"
              />
            </div>

            <select
              aria-label="Minimum rating"
              value={minRating}
              onChange={(event) => setMinRating(event.target.value)}
              className="h-11 cursor-pointer rounded-xl border border-obsidian-line bg-obsidian-card px-3 text-xs font-medium text-cream focus:border-brass-bright focus:outline-none"
            >
              <option value="">Any rating</option>
              <option value="4.0">★ 4.0+</option>
              <option value="4.3">★ 4.3+</option>
              <option value="4.5">★ 4.5+</option>
            </select>

            <select
              aria-label="Maximum delivered price"
              value={maxTotal}
              onChange={(event) => setMaxTotal(event.target.value)}
              className="h-11 cursor-pointer rounded-xl border border-obsidian-line bg-obsidian-card px-3 text-xs font-medium text-cream focus:border-brass-bright focus:outline-none"
            >
              <option value="">Any total ₹</option>
              <option value="250">Under ₹250</option>
              <option value="350">Under ₹350</option>
              <option value="500">Under ₹500</option>
            </select>

            <select
              aria-label="Maximum delivery time"
              value={maxEta}
              onChange={(event) => setMaxEta(event.target.value)}
              className="h-11 cursor-pointer rounded-xl border border-obsidian-line bg-obsidian-card px-3 text-xs font-medium text-cream focus:border-brass-bright focus:outline-none"
            >
              <option value="">Any ETA</option>
              <option value="30">≤ 30 min</option>
              <option value="45">≤ 45 min</option>
            </select>

            <select
              aria-label="Spice level"
              value={spiceMode}
              onChange={(event) => setSpiceMode(event.target.value as 'any' | 'spicy' | 'mild')}
              className="h-11 cursor-pointer rounded-xl border border-obsidian-line bg-obsidian-card px-3 text-xs font-medium text-cream focus:border-brass-bright focus:outline-none"
            >
              <option value="any">Any spice</option>
              <option value="spicy">Spicy (3+)</option>
              <option value="mild">Mild (≤ 2)</option>
            </select>
          </div>
        </div>
      </section>

      <PageEnter className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Visual Cuisine Filter Rail */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-muted uppercase">
              <SlidersHorizontal className="size-3.5 text-brass" aria-hidden />
              <span>Filter by cuisine</span>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted">
                <input
                  type="checkbox"
                  checked={includeClosed}
                  onChange={(event) => setIncludeClosed(event.target.checked)}
                  className="accent-brand"
                />
                Show closed kitchens
              </label>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-cream-deep px-2.5 py-1 text-xs font-semibold text-ink hover:bg-brass-soft"
                >
                  <X className="size-3" aria-hidden />
                  Clear filters
                </button>
              )}
            </div>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCuisine('')}
              className={cn(
                'flex h-16 shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl border px-4 text-sm font-semibold transition-all',
                cuisine === ''
                  ? 'border-brand bg-obsidian text-brass-bright shadow-md'
                  : 'border-line bg-card text-ink hover:border-brass',
              )}
            >
              <Flame className="size-4" aria-hidden />
              <span>All cuisines</span>
            </button>

            {(data?.available_cuisines ?? []).map((item) => {
              const active = cuisine === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCuisine(active ? '' : item)}
                  className={cn(
                    'group relative flex h-16 w-40 shrink-0 cursor-pointer items-end overflow-hidden rounded-2xl border p-2.5 text-left transition-all',
                    active ? 'border-brand ring-2 ring-brand/40' : 'border-line hover:border-brass',
                  )}
                >
                  <Image
                    src={cuisineImage(item)}
                    alt=""
                    fill
                    unoptimized
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span
                    className={cn(
                      'absolute inset-0',
                      active
                        ? 'bg-gradient-to-t from-brand/90 via-obsidian/45 to-transparent'
                        : 'bg-gradient-to-t from-obsidian/90 via-obsidian/35 to-transparent',
                    )}
                  />
                  <span className="relative z-10 text-xs font-semibold text-cream">{item}</span>
                </button>
              );
            })}
          </div>
        </div>

        {cartError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-nonveg/35 bg-nonveg/8 px-4 py-3 text-sm font-medium text-nonveg"
          >
            <span>{cartError}</span>
            {cart && cart.items.length > 0 && (
              <Button size="small" variant="danger" onClick={clear}>
                Empty current cart
              </Button>
            )}
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-nonveg/35 bg-nonveg/8 p-4 text-sm font-medium text-nonveg"
          >
            {error}
          </p>
        )}

        {data?.notice && !error && (
          <p className="rounded-2xl border border-brass/35 bg-brass-soft/80 px-4 py-3 text-sm text-ink">
            {data.notice}
          </p>
        )}

        {/* Loading skeleton */}
        {loading && !data && (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-3xl border border-line bg-card/70"
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && data && data.restaurants.length === 0 && (
          <Card className="py-12 text-center">
            <p className="font-display text-2xl font-semibold text-ink">
              No kitchens match all filters
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              Try widening your price, spice or rating filter—or ask Genie to find the closest
              match.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Button variant="outline" onClick={resetFilters}>
                Reset filters
              </Button>
              <Link
                href="/"
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark"
              >
                Ask Genie
              </Link>
            </div>
          </Card>
        )}

        {/* Restaurants Grid */}
        {data && data.restaurants.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.restaurants.map((restaurant) => (
              <article
                key={restaurant.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-card shadow-[0_12px_34px_-24px_rgba(26,20,16,0.3)] transition-all duration-300 hover:-translate-y-0.5 hover:border-brass/75 hover:shadow-lg"
              >
                <Link
                  href={`/restaurants/${restaurant.id}`}
                  className="relative block aspect-[16/9] overflow-hidden bg-obsidian"
                >
                  <Image
                    src={cuisineImage(restaurant.cuisine)}
                    alt={`${restaurant.name} — ${restaurant.cuisine}`}
                    width={896}
                    height={504}
                    unoptimized
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/30 to-transparent" />

                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="rounded-full bg-obsidian/80 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-brass-bright uppercase backdrop-blur-sm">
                      {restaurant.cuisine}
                    </span>
                    {!restaurant.is_open_now && (
                      <span className="rounded-full bg-nonveg px-2.5 py-1 text-[10px] font-semibold text-white">
                        Closed
                      </span>
                    )}
                  </div>

                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-obsidian/85 px-2.5 py-1 text-xs font-semibold text-brass-bright backdrop-blur-sm">
                    <Star className="size-3 fill-current" aria-hidden />
                    {restaurant.rating}
                  </span>

                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <h2 className="font-display text-xl font-semibold text-cream">
                      {restaurant.name}
                    </h2>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-xs text-cream/80">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" aria-hidden />
                        {restaurant.travel_minutes}+ min
                      </span>
                      <span>·</span>
                      <span>{restaurant.distance_km} km</span>
                      <span>·</span>
                      <span>{'₹'.repeat(Math.max(1, restaurant.price_band))}</span>
                      <span>·</span>
                      <span>{restaurant.open_hours}</span>
                    </p>
                  </div>
                </Link>

                {/* Matching safe dishes preview */}
                <div className="flex flex-1 flex-col gap-2.5 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-muted">
                      {restaurant.matching_dish_count}{' '}
                      {restaurant.matching_dish_count === 1 ? 'dish' : 'dishes'} safe for your
                      profile
                    </span>
                  </div>

                  {restaurant.matching_dishes.length > 0 ? (
                    <ul className="space-y-2">
                      {restaurant.matching_dishes.slice(0, 2).map((dish) => (
                        <li
                          key={dish.id}
                          className="flex items-center gap-2.5 rounded-2xl border border-line/80 bg-cream/45 p-2"
                        >
                          <Image
                            src={dishImage(dish.name)}
                            alt={dish.name}
                            width={48}
                            height={48}
                            unoptimized
                            className="size-12 shrink-0 rounded-xl bg-obsidian object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <VegMark type={dish.veg_type} />
                              <p className="truncate text-xs font-semibold text-ink">{dish.name}</p>
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted">
                              <span className="tabular-nums font-bold text-ink">
                                {rupee(dish.price)}
                              </span>
                              <span>· {dish.eta_minutes}m</span>
                              <SpiceMeter level={dish.spice_level} compact />
                            </div>
                          </div>
                          <Button
                            size="small"
                            variant="outline"
                            disabled={!restaurant.is_open_now}
                            onClick={() => change(dish.id, 1, 'add')}
                            className="h-7 px-2.5"
                          >
                            <Plus className="size-3" aria-hidden />
                            Add<span className="sr-only"> {dish.name}</span>
                          </Button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rounded-xl bg-cream/60 p-3 text-xs text-muted">
                      Open menu to inspect dishes and filters.
                    </p>
                  )}

                  <div className="mt-auto pt-2">
                    <Link
                      href={`/restaurants/${restaurant.id}`}
                      className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-line bg-cream text-xs font-semibold text-ink transition-colors hover:border-brass hover:bg-brass-soft"
                    >
                      View full menu
                      <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </PageEnter>

      {/* Floating Cart Dock across desktop & mobile */}
      {count > 0 && (
        <div className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-md sm:left-auto sm:w-96">
          {cartOpen && (
            <div className="mb-2 max-h-[65dvh] overflow-y-auto rounded-3xl border border-line bg-card shadow-2xl">
              <CartPanel
                cart={cart}
                error={cartError}
                busy={false}
                onQuantity={(dishId, quantity) => change(dishId, quantity, 'set')}
                onClear={clear}
                onCheckout={() => router.push('/?checkout=1')}
              />
            </div>
          )}
          <button
            type="button"
            onClick={() => setCartOpen((open) => !open)}
            aria-expanded={cartOpen}
            className="flex w-full cursor-pointer items-center justify-between rounded-full border border-brass-bright/40 bg-obsidian px-5 py-3 text-sm font-semibold text-cream shadow-2xl transition-transform hover:scale-[1.01]"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="size-4 text-brass-bright" aria-hidden />
              <span className="tabular-nums">
                {count} in cart ·{' '}
                <span className="text-brass-bright">{rupee(cart?.total ?? 0)}</span>
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-brass-bright">
              {cartOpen ? 'Close' : 'View tray'}
              <ChevronUp
                className={cn('size-4 transition-transform', cartOpen && 'rotate-180')}
                aria-hidden
              />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
