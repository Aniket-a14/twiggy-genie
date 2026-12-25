'use client';

import type { SearchResponse } from '@twiggy/contracts';
import { CITIES } from '@twiggy/contracts/vocabulary';
import {
  AlertTriangle,
  ArrowRight,
  ChevronUp,
  Clock,
  MapPin,
  Plus,
  Search,
  ShieldAlert,
  Star,
  X,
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
import { CUISINE_META, cuisineImage, dishImage } from '@/lib/art';
import { useCart } from '@/lib/use-cart';
import { useProfile } from '@/lib/use-profile';
import { cn, rupee } from '@/lib/utils';

const RATING_OPTIONS = [
  { value: '', label: 'Any' },
  { value: '4.0', label: '4.0+' },
  { value: '4.3', label: '4.3+' },
  { value: '4.5', label: '4.5+' },
] as const;

const TOTAL_OPTIONS = [
  { value: '', label: 'Any' },
  { value: '250', label: 'Under ₹250' },
  { value: '350', label: 'Under ₹350' },
  { value: '500', label: 'Under ₹500' },
] as const;

const ETA_OPTIONS = [
  { value: '', label: 'Any' },
  { value: '30', label: '≤ 30 min' },
  { value: '45', label: '≤ 45 min' },
] as const;

const SPICE_OPTIONS = [
  { value: 'any', label: 'Any' },
  { value: 'mild', label: 'Mild (≤ 2)' },
  { value: 'spicy', label: 'Spicy (3+)' },
] as const;

function TickOption({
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

export function ExploreClient() {
  const router = useRouter();
  const { profile, update: updateProfile } = useProfile();
  const { cart, error: cartError, refresh, change, clear, removeFriend } = useCart();

  const [query, setQuery] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [minRating, setMinRating] = useState('');
  const [maxTotal, setMaxTotal] = useState('');
  const [maxEta, setMaxEta] = useState('');
  const [spiceMode, setSpiceMode] = useState<'any' | 'spicy' | 'mild'>('any');
  const [vegOnly, setVegOnly] = useState(false);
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
    if (vegOnly) params.set('veg_only', 'true');
    if (includeClosed) params.set('include_closed', 'true');

    try {
      const found = await api<SearchResponse>(`/api/twiggy/restaurants?${params.toString()}`);
      setData(found);
    } catch (failure) {
      setError(message(failure));
    } finally {
      setLoading(false);
    }
  }, [query, cuisine, minRating, maxTotal, maxEta, spiceMode, vegOnly, includeClosed]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadRestaurants();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [loadRestaurants]);

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cartOpen]);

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
    setVegOnly(false);
    setIncludeClosed(false);
  }

  const hasFilters = Boolean(
    query ||
      cuisine ||
      minRating ||
      maxTotal ||
      maxEta ||
      spiceMode !== 'any' ||
      vegOnly ||
      includeClosed,
  );
  const count = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const activeCity = data?.city ?? profile?.city ?? 'Bengaluru';

  return (
    <div className="counter-surface flex min-h-dvh flex-col text-ink">
      <Header />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-3 pt-5 pb-24 sm:px-6 sm:pt-7 lg:pb-14">
        {/* Top Spread: Painted Enamel Rate Card + Ruled Search & Tick-Box Filter Slip */}
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,410px)_minmax(0,1fr)]">
          {/* Painted Enamel Rate Card */}
          <section
            aria-labelledby="rate-card-title"
            className="relative rounded-[2px] border-2 border-[#39453e] bg-board p-4 text-board-text shadow-slip-lg sm:p-5"
          >
            {/* Corner tacks */}
            <span
              aria-hidden="true"
              className="absolute top-2 left-2 size-2 rounded-full border border-ink bg-board-rate"
            />
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 size-2 rounded-full border border-ink bg-board-rate"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-2 left-2 size-2 rounded-full border border-ink bg-board-rate"
            />
            <span
              aria-hidden="true"
              className="absolute right-2 bottom-2 size-2 rounded-full border border-ink bg-board-rate"
            />

            <div className="border-b-2 border-board-rate/75 pb-3">
              <div>
                <h1
                  id="rate-card-title"
                  className="font-display text-3xl leading-none font-extrabold tracking-wide text-board-text uppercase sm:text-4xl"
                >
                  Kitchens in {activeCity}
                </h1>
                <p className="mt-1.5 font-mono text-xs text-board-rate">
                  {data
                    ? `${data.total_restaurants} ${data.total_restaurants === 1 ? 'kitchen' : 'kitchens'} matching your rules`
                    : 'Checking open kitchens…'}
                </p>
              </div>

              {/* City switcher + Ask Genie */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="explore-city"
                    className="inline-flex items-center gap-1 font-bold text-board-text/85"
                  >
                    <MapPin className="size-3.5 text-board-rate" aria-hidden="true" />
                    City:
                  </label>
                  <select
                    id="explore-city"
                    aria-label="Switch city"
                    disabled={switchingCity}
                    value={profile?.city ?? data?.city ?? 'Bengaluru'}
                    onChange={(event) => switchCity(event.target.value)}
                    className="h-8 cursor-pointer rounded-[2px] border border-board-rate/70 bg-counter-deep px-2.5 font-mono text-xs font-bold text-board-text focus:border-board-rate focus:outline-none"
                  >
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>

                <Link
                  href="/"
                  className="inline-flex h-8 shrink-0 items-center rounded-[2px] border-2 border-stamp-dark bg-stamp px-3 font-mono text-xs font-bold text-thermal shadow-slip-sm hover:bg-stamp-dark"
                >
                  Ask Genie
                </Link>
              </div>
            </div>

            {/* Cuisine Rate-Card Rows */}
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[11px] font-bold text-board-text/75 uppercase">
                <span>Pick a cuisine</span>
                <span>Dish rate</span>
              </div>

              <button
                type="button"
                aria-pressed={cuisine === ''}
                onClick={() => setCuisine('')}
                className={cn(
                  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 font-mono text-xs font-bold transition-colors',
                  cuisine === ''
                    ? 'border-board-rate bg-bill-yellow text-ink'
                    : 'border-board-text/20 bg-counter-deep/70 text-board-text hover:border-board-rate/70',
                )}
              >
                <span>{cuisine === '' ? '[✓]' : '[ ]'} All cuisines</span>
                <span className={cuisine === '' ? 'text-ink/80' : 'text-board-rate'}>
                  {data ? `${data.available_cuisines.length} types` : '—'}
                </span>
              </button>

              <ul className="divide-y divide-dotted divide-board-text/25">
                {(data?.available_cuisines ?? []).map((item) => {
                  const active = cuisine === item;
                  const meta = CUISINE_META[item];
                  return (
                    <li key={item}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCuisine(active ? '' : item)}
                        className={cn(
                          'flex w-full cursor-pointer items-center gap-2.5 px-1.5 py-2 text-left font-mono text-xs transition-colors',
                          active
                            ? 'bg-bill-yellow font-bold text-ink'
                            : 'text-board-text hover:bg-counter-deep/80',
                        )}
                      >
                        <DishPhoto
                          src={cuisineImage(item)}
                          dishName={item}
                          alt=""
                          compact
                          aspectClass="aspect-square"
                          className="size-8 shrink-0"
                        />
                        <span className="shrink-0 font-bold">
                          {active ? '[✓]' : '[ ]'} {item}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            'min-w-3 flex-1 border-b border-dotted',
                            active ? 'border-ink/40' : 'border-board-text/30',
                          )}
                        />
                        {meta && (
                          <span
                            className={cn(
                              'shrink-0 font-bold tabular-nums',
                              active ? 'text-ink' : 'text-board-rate',
                            )}
                          >
                            from {rupee(meta.fromRate)}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          {/* Ruled Search & Tick-Box Filter Slip */}
          <section aria-label="Search and filters" className="min-w-0 shadow-slip-lg">
            <TornEdge position="top" tone="thermal" />
            <div className="pad-ruled overflow-x-clip border-x border-ink/25 px-4 pt-3 pb-5 sm:px-6 sm:pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink pb-2">
                <h2 className="font-display text-2xl leading-none font-extrabold text-ink uppercase">
                  Search &amp; Filter Slip
                </h2>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border border-ink bg-bill-yellow px-2.5 font-mono text-xs font-bold text-ink shadow-slip-sm hover:bg-[#efe28c]"
                  >
                    <X className="size-3" aria-hidden="true" />
                    Clear filters
                  </button>
                )}
              </div>

              {/* Active profile screening strip (never truncated) */}
              {profile && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-bold">
                  <span className="text-muted">Screened for:</span>
                  <span className="border border-veg bg-thermal px-2 py-0.5 text-veg uppercase">
                    Diet: {profile.diet}
                  </span>
                  {profile.allergens.length > 0 && (
                    <span className="border border-nonveg bg-bill-pink px-2 py-0.5 text-nonveg">
                      No {profile.allergens.join(', ').replaceAll('_', ' ')}
                    </span>
                  )}
                  {profile.budget !== null && (
                    <span className="border border-bill-yellow-line bg-bill-yellow px-2 py-0.5 text-ink tabular-nums">
                      Budget cap {rupee(profile.budget)}
                    </span>
                  )}
                  <Link
                    href="/profile"
                    className="ml-auto text-ballpoint underline underline-offset-2 hover:text-stamp"
                  >
                    Edit rules
                  </Link>
                </div>
              )}

              {/* Ruled search field */}
              <div className="mt-3.5">
                <label
                  htmlFor="explore-search"
                  className="block font-mono text-xs font-bold text-ink"
                >
                  Dish or restaurant name
                </label>
                <div className="relative mt-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink/60"
                    aria-hidden="true"
                  />
                  <input
                    id="explore-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Write biryani, dosa, paneer, or kitchen name…"
                    aria-label="Search restaurants or dishes"
                    className="h-10 w-full rounded-[2px] border-0 border-b-2 border-ink bg-thermal/90 pr-3 pl-9 font-hand text-base text-ballpoint placeholder:font-sans placeholder:text-sm placeholder:text-muted focus:border-stamp focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <Perforation bleedClass="-mx-4 sm:-mx-6" />

              {/* Tick-box filter rows */}
              <div className="space-y-3">
                <fieldset className="space-y-1.5">
                  <legend className="font-mono text-[11px] font-bold text-muted uppercase">
                    Delivered price (one portion with delivery &amp; tax)
                  </legend>
                  <div className="flex flex-wrap gap-1.5">
                    {TOTAL_OPTIONS.map((opt) => (
                      <TickOption
                        key={opt.label}
                        checked={maxTotal === opt.value}
                        label={opt.label}
                        onClick={() => setMaxTotal(opt.value)}
                      />
                    ))}
                  </div>
                </fieldset>

                <div className="grid gap-3 sm:grid-cols-2">
                  <fieldset className="space-y-1.5">
                    <legend className="font-mono text-[11px] font-bold text-muted uppercase">
                      Minimum rating
                    </legend>
                    <div className="flex flex-wrap gap-1.5">
                      {RATING_OPTIONS.map((opt) => (
                        <TickOption
                          key={opt.label}
                          checked={minRating === opt.value}
                          label={opt.label}
                          onClick={() => setMinRating(opt.value)}
                        />
                      ))}
                    </div>
                  </fieldset>

                  <fieldset className="space-y-1.5">
                    <legend className="font-mono text-[11px] font-bold text-muted uppercase">
                      Delivery time
                    </legend>
                    <div className="flex flex-wrap gap-1.5">
                      {ETA_OPTIONS.map((opt) => (
                        <TickOption
                          key={opt.label}
                          checked={maxEta === opt.value}
                          label={opt.label}
                          onClick={() => setMaxEta(opt.value)}
                        />
                      ))}
                    </div>
                  </fieldset>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3 pt-0.5">
                  <fieldset className="space-y-1.5">
                    <legend className="font-mono text-[11px] font-bold text-muted uppercase">
                      Spice level
                    </legend>
                    <div className="flex flex-wrap gap-1.5">
                      {SPICE_OPTIONS.map((opt) => (
                        <TickOption
                          key={opt.value}
                          checked={spiceMode === opt.value}
                          label={opt.label}
                          onClick={() => setSpiceMode(opt.value)}
                        />
                      ))}
                    </div>
                  </fieldset>

                  <div className="flex flex-wrap gap-2">
                    <label className="flex cursor-pointer items-center gap-2 rounded-[2px] border border-ink/40 bg-thermal px-2.5 py-1.5 font-mono text-xs font-bold text-ink hover:border-ink hover:bg-bill-yellow/60">
                      <input
                        type="checkbox"
                        checked={vegOnly}
                        onChange={(event) => setVegOnly(event.target.checked)}
                        className="accent-stamp"
                      />
                      <span>Veg only</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 rounded-[2px] border border-ink/40 bg-thermal px-2.5 py-1.5 font-mono text-xs font-bold text-ink hover:border-ink hover:bg-bill-yellow/60">
                      <input
                        type="checkbox"
                        checked={includeClosed}
                        onChange={(event) => setIncludeClosed(event.target.checked)}
                        className="accent-stamp"
                      />
                      <span>Show closed kitchens</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
            <TornEdge position="bottom" tone="thermal" />
          </section>
        </div>

        {/* Cart error / API error / Notice strips */}
        {cartError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border-2 border-nonveg bg-bill-pink px-4 py-3 font-mono text-xs font-bold text-nonveg shadow-slip"
          >
            <span className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{cartError}</span>
            </span>
            {cart && cart.items.length > 0 && (
              <Button size="small" variant="danger" onClick={clear}>
                Empty current bill
              </Button>
            )}
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-[2px] border-2 border-nonveg bg-bill-pink px-4 py-3 font-mono text-xs font-bold text-nonveg shadow-slip"
          >
            {error}
          </p>
        )}

        {data?.notice && !error && (
          <p className="rounded-[2px] border border-bill-yellow-line bg-bill-yellow px-4 py-3 font-mono text-xs font-bold text-ink shadow-slip-sm">
            {data.notice}
          </p>
        )}

        {/* Loading state */}
        {loading && !data && (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-80 rounded-[2px] border border-ink/25 bg-thermal/90 p-4 shadow-slip"
              >
                <div className="h-36 w-full bg-thermal-deep" />
                <div className="mt-4 h-5 w-2/3 bg-thermal-deep" />
                <div className="mt-2 h-3 w-1/2 bg-thermal-deep" />
                <div className="mt-5 h-12 w-full bg-thermal-deep" />
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && data && data.restaurants.length === 0 && (
          <div className="mx-auto max-w-lg shadow-slip-lg">
            <TornEdge position="top" tone="thermal" />
            <div className="border-x border-ink/25 bg-thermal px-6 py-7 text-center">
              <RubberStamp tone="ink" rotate="-3deg">
                NO MATCH
              </RubberStamp>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-ink uppercase">
                No kitchens match all filters
              </h2>
              <p className="mt-2 text-sm text-muted">
                Loosen your price, spice or rating ticks, or ask Genie to find the closest option.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <Button variant="outline" onClick={resetFilters}>
                  Clear filters
                </Button>
                <Link
                  href="/"
                  className="inline-flex h-9 items-center rounded-[2px] border-2 border-stamp-dark bg-stamp px-4 font-mono text-xs font-bold text-thermal shadow-slip-sm hover:bg-stamp-dark"
                >
                  Ask Genie
                </Link>
              </div>
            </div>
            <TornEdge position="bottom" tone="thermal" />
          </div>
        )}

        {/* Printed Menu Sheets Grid */}
        {data && data.restaurants.length > 0 && (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data.restaurants.map((restaurant) => (
              <article
                key={restaurant.id}
                className="flex flex-col rounded-[2px] border border-ink/35 bg-thermal shadow-slip transition-colors hover:border-ink"
              >
                {/* Sheet header */}
                <div className="p-3.5 pb-0">
                  {!restaurant.is_open_now && (
                    <RubberStamp tone="nonveg" rotate="-4deg" className="mb-2 text-sm">
                      CLOSED
                    </RubberStamp>
                  )}

                  <div className="border-b-2 border-ink pb-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <Link
                        href={`/restaurants/${restaurant.id}`}
                        className="font-display text-2xl leading-tight font-extrabold text-ink hover:text-stamp"
                      >
                        {restaurant.name}
                      </Link>
                      <span className="inline-flex shrink-0 items-center gap-1 border border-ink/35 bg-bill-yellow px-1.5 py-0.5 font-mono text-xs font-bold text-ink tabular-nums">
                        <Star className="size-3 fill-current" aria-hidden="true" />
                        {restaurant.rating}
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-muted">
                      <span className="border border-ink/30 bg-thermal-deep px-1.5 py-0.5 font-bold text-ink">
                        {restaurant.cuisine}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" aria-hidden="true" />
                        {restaurant.travel_minutes}+ min
                      </span>
                      <span>· {restaurant.distance_km} km</span>
                      <span>· {'₹'.repeat(Math.max(1, restaurant.price_band))}</span>
                      <span>· {restaurant.open_hours}</span>
                    </div>
                  </div>
                </div>

                {/* Safe dishes preview */}
                <div className="flex flex-1 flex-col gap-2.5 p-3.5 pt-2.5">
                  <p className="font-mono text-[11px] font-bold text-veg">
                    {restaurant.matching_dish_count}{' '}
                    {restaurant.matching_dish_count === 1 ? 'dish' : 'dishes'} safe for your profile
                  </p>

                  {restaurant.matching_dishes.length > 0 ? (
                    <ul className="divide-y divide-dashed divide-ink/30 border-y border-ink/25">
                      {restaurant.matching_dishes.slice(0, 2).map((dish) => (
                        <li key={dish.id} className="flex items-start gap-2.5 py-2.5">
                          <DishPhoto
                            src={dishImage(dish.name)}
                            dishName={dish.name}
                            alt=""
                            compact
                            aspectClass="aspect-square"
                            className="size-12 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-1.5">
                              <VegMark type={dish.veg_type} className="mt-0.5" />
                              <p className="text-sm leading-tight font-bold text-ink">
                                {dish.name}
                              </p>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs text-muted">
                              <span className="font-bold text-ink tabular-nums">
                                {rupee(dish.price)}
                              </span>
                              <span className="text-[11px] tabular-nums">
                                ({rupee(dish.total_for_one)} delivered)
                              </span>
                              <span className="text-[11px]">· {dish.eta_minutes}m</span>
                              <SpiceMeter level={dish.spice_level} compact />
                            </div>
                            {dish.allergens.length > 0 && (
                              <p className="mt-1 inline-flex items-center gap-1 border border-nonveg/40 bg-bill-pink px-1.5 py-0.5 font-mono text-[10px] font-bold text-nonveg">
                                <ShieldAlert className="size-3 shrink-0" aria-hidden="true" />
                                <span>
                                  Contains {dish.allergens.join(', ').replaceAll('_', ' ')}
                                </span>
                              </p>
                            )}
                          </div>
                          <Button
                            size="small"
                            variant="outline"
                            disabled={!restaurant.is_open_now}
                            onClick={() => change(dish.id, 1, 'add')}
                            className="shrink-0"
                          >
                            <Plus className="size-3" aria-hidden="true" />
                            Add<span className="sr-only"> {dish.name}</span>
                          </Button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="border border-dashed border-ink/30 bg-thermal-deep/60 p-2.5 font-mono text-xs text-muted">
                      Open the menu to see dishes and filters.
                    </p>
                  )}

                  <div className="mt-auto pt-1">
                    <Link
                      href={`/restaurants/${restaurant.id}`}
                      className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[2px] border border-ink bg-bill-yellow font-mono text-xs font-bold text-ink shadow-slip-sm transition-colors hover:bg-[#efe28c]"
                    >
                      <span>View menu</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <CounterFooter />

      {/* Counter Bill Dock (desktop & mobile when cart has items) */}
      {count > 0 && (
        <div className="fixed right-3 bottom-3 left-3 z-40 mx-auto max-w-md sm:left-auto sm:w-96">
          {cartOpen && (
            <div
              role="dialog"
              aria-label="Running bill"
              className="mb-2 max-h-[68dvh] overflow-y-auto border-2 border-counter-edge bg-counter p-2 shadow-slip-lg"
            >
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
