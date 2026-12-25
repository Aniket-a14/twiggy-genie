'use client';

import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DishPhoto } from '@/components/counter/dish-photo';
import { CounterFooter } from '@/components/counter/footer';
import {
  BillRow,
  MaskingTape,
  OrderSpikeIcon,
  Perforation,
  RubberStamp,
  TornEdge,
} from '@/components/counter/paper-primitives';
import { VegMark } from '@/components/genie/veg-mark';
import { CUISINE_META, dishImage } from '@/lib/art';
import { cn, rupee } from '@/lib/utils';

// Real dataset rows; totals and delivery times as the server quotes them.
const SAMPLE_ITEMS = [
  {
    name: 'Mysore Masala Dosa',
    kitchen: 'Sweet Corner 85',
    veg: 'veg' as const,
    jain: false,
    allergens: [] as string[],
    rate: 272,
    delivered: 315.6,
    eta: 19,
  },
  {
    name: 'Paneer Butter Masala',
    kitchen: 'Dosa Co 25',
    veg: 'veg' as const,
    jain: true,
    allergens: ['dairy'],
    rate: 409,
    delivered: 459.45,
    eta: 22,
  },
  {
    name: 'Butter Chicken',
    kitchen: 'Dosa Co 25',
    veg: 'nonveg' as const,
    jain: false,
    allergens: ['dairy'],
    rate: 272,
    delivered: 315.6,
    eta: 24,
  },
  {
    name: 'Lemon Rice',
    kitchen: 'Sweet Corner 85',
    veg: 'veg' as const,
    jain: true,
    allergens: ['peanut'],
    rate: 272,
    delivered: 315.6,
    eta: 25,
  },
];

const CUISINES = Object.entries(CUISINE_META);

export function LandingPage() {
  const [diet, setDiet] = useState<'veg' | 'jain' | 'all'>('veg');
  const [noPeanut, setNoPeanut] = useState(true);
  const [noDairy, setNoDairy] = useState(false);
  const [stampCount, setStampCount] = useState(1);

  function blockReasons(item: (typeof SAMPLE_ITEMS)[number]): string[] {
    const reasons: string[] = [];
    if (diet === 'veg' && item.veg !== 'veg') reasons.push('Non-veg');
    if (diet === 'jain' && !item.jain) reasons.push('Not Jain');
    if (noPeanut && item.allergens.includes('peanut')) reasons.push('Peanut');
    if (noDairy && item.allergens.includes('dairy')) reasons.push('Dairy');
    return reasons;
  }

  const chickenItem = SAMPLE_ITEMS[2];
  const chickenBlocked = chickenItem ? blockReasons(chickenItem) : [];

  return (
    <div className="counter-surface flex min-h-dvh flex-col text-ink">
      {/* Flat counter top rail */}
      <header className="sticky top-0 z-40 border-b-2 border-counter-edge bg-counter-deep text-board-text">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-2.5 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-1.5 text-board-text sm:gap-2">
            <span className="border border-board-rate bg-stamp px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-thermal">
              KOT
            </span>
            <span className="font-display text-lg leading-none font-extrabold tracking-wide uppercase sm:text-2xl">
              Twiggy Genie
            </span>
          </Link>

          <nav className="flex shrink-0 items-center gap-1.5 sm:gap-2.5" aria-label="Landing">
            <Link
              href="/login"
              className="inline-flex h-8 items-center whitespace-nowrap rounded-[2px] border border-board-text/45 bg-counter px-2 font-mono text-[11px] font-bold text-board-text transition-colors hover:border-board-rate sm:h-9 sm:px-3.5 sm:text-xs"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-[2px] border-2 border-stamp-dark bg-stamp px-2 font-mono text-[11px] font-bold text-thermal shadow-slip-sm transition-colors hover:bg-stamp-dark sm:h-9 sm:px-4 sm:text-xs"
            >
              <span>Create an account</span>
              <ArrowRight className="hidden size-3.5 sm:inline" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Counter Spread */}
      <main className="mx-auto w-full max-w-6xl flex-1 overflow-x-clip px-3 py-6 sm:px-6 sm:py-10">
        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,610px)_minmax(0,1fr)] lg:gap-6">
          {/* LEFT / PRIMARY: One Long Thermal Kitchen Order Ticket telling the whole story */}
          <article className="relative z-10 min-w-0 shadow-slip-lg">
            <TornEdge position="top" tone="thermal" />
            <div className="overflow-x-clip border-x border-ink/25 bg-thermal px-4 pt-3 pb-5 sm:px-7 sm:pt-4 sm:pb-7">
              {/* Spike punch hole & KOT metadata line */}
              <div className="flex flex-col items-center">
                <span
                  aria-hidden="true"
                  className="mb-2.5 size-3.5 rounded-full border border-ink/35 bg-counter"
                />
                <div className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 border-y-2 border-ink py-1.5 font-mono text-[11px] font-bold text-ink">
                  <span>KOT #0418 · COUNTER SLIP</span>
                  <span>BENGALURU · 6 CITIES · 120 KITCHENS</span>
                </div>
              </div>

              {/* Ticket Opening: H1 + Waiter Note + Direct Actions */}
              <div className="mt-5 space-y-3">
                <h1 className="font-display text-5xl leading-[0.94] font-extrabold tracking-tight text-ink uppercase sm:text-6xl">
                  Bolo, kya khaoge?
                </h1>
                <p className="font-hand text-xl leading-snug text-ballpoint">
                  English ya Hinglish — say what you want, Genie writes the ticket.
                </p>
                <p className="max-w-lg text-sm leading-relaxed text-ink/90 sm:text-[15px]">
                  Genie checks open kitchens in your city, enforces your diet, allergies and rupee
                  cap on the server, shows the full bill with delivery and tax, and waits for your
                  Yes before sending anything to the kitchen.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <Link
                    href="/signup"
                    className="inline-flex h-10 items-center gap-1.5 rounded-[2px] border-2 border-stamp-dark bg-stamp px-5 font-mono text-xs font-bold text-thermal shadow-slip-sm transition-colors hover:bg-stamp-dark sm:text-sm"
                  >
                    Create an account
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/login"
                    className="inline-flex h-10 items-center rounded-[2px] border border-ink/45 bg-thermal px-4 font-mono text-xs font-bold text-ink shadow-slip-sm transition-colors hover:bg-bill-yellow sm:text-sm"
                  >
                    Sign in
                  </Link>
                </div>
              </div>

              <Perforation />

              {/* STEP 1 ON THE TICKET: The Spoken Request */}
              <section aria-labelledby="ticket-request" className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] font-bold text-muted">
                  <h2
                    id="ticket-request"
                    className="font-mono text-xs font-bold text-ink uppercase"
                  >
                    Customer Request (Spoken at Counter)
                  </h2>
                  <span>SAMPLE ORDER · CAP ₹500</span>
                </div>

                <div className="rounded-[2px] border border-bill-yellow-line bg-bill-yellow px-3.5 py-2.5 shadow-slip-sm">
                  <p className="font-hand text-lg leading-snug font-bold text-ballpoint sm:text-xl">
                    “Kuch spicy South Indian under ₹400, 30 min mein. No peanuts.”
                  </p>
                </div>
              </section>

              <Perforation />

              {/* STEP 2 ON THE TICKET: Waiter's Ticked Tool Lines + Live Khata Check */}
              <section aria-labelledby="ticket-checks" className="space-y-3">
                <h2 id="ticket-checks" className="font-mono text-xs font-bold text-ink uppercase">
                  Waiter Checklist (Sample Tool Trace)
                </h2>

                <ul className="space-y-1.5 font-mono text-xs text-ink">
                  {[
                    {
                      tool: 'search_restaurants',
                      detail: '2 South Indian kitchens in Bengaluru, under ₹400',
                    },
                    {
                      tool: 'get_menu',
                      detail: `Diet: ${diet.toUpperCase()}${noPeanut ? ' · No peanut' : ''}${noDairy ? ' · No dairy' : ''} · Cap ₹500 · checked`,
                    },
                    {
                      tool: 'add_to_cart',
                      detail: 'Sweet Corner 85 · Mysore Masala Dosa · 19 min',
                    },
                    {
                      tool: 'preview_order',
                      detail: '₹315.60 delivered (₹184.40 spare under cap)',
                    },
                  ].map((line) => (
                    <li key={line.tool} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center border border-veg bg-thermal text-veg"
                      >
                        <Check className="size-3 stroke-[3]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <code className="border border-ink/25 bg-thermal-deep px-1 py-0.5 text-[11px] font-bold text-ink">
                          {line.tool}
                        </code>{' '}
                        <span className="text-muted">{line.detail}</span>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Live Rule Check Table synced with Yellow Khata Slip */}
                <div className="border-t border-dashed border-ink/30 pt-3">
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] font-bold text-muted">
                    <span>MENU CHECK AGAINST YOUR KHATA</span>
                    <span>RATE / STATUS</span>
                  </div>
                  <ul className="divide-y divide-dotted divide-ink/25 border-y border-ink/25">
                    {SAMPLE_ITEMS.map((item) => {
                      const reasons = blockReasons(item);
                      const blocked = reasons.length > 0;
                      return (
                        <li
                          key={item.name}
                          className={cn(
                            'flex items-center justify-between gap-2 py-2 text-xs',
                            blocked && 'bg-bill-pink/45 px-1.5',
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <VegMark type={item.veg} />
                            <div className="min-w-0">
                              <p
                                className={cn(
                                  'truncate font-bold text-ink',
                                  blocked && 'line-through decoration-nonveg decoration-2',
                                )}
                              >
                                {item.name}
                              </p>
                              <p className="font-mono text-[11px] text-muted">
                                {item.kitchen} · {item.eta} min
                                {item.allergens.length > 0 &&
                                  ` · contains ${item.allergens.join(', ')}`}
                              </p>
                            </div>
                          </div>
                          <div className="shrink-0 text-right font-mono">
                            {blocked ? (
                              <span className="border border-nonveg bg-thermal px-1.5 py-0.5 text-[10px] font-bold text-nonveg uppercase">
                                Blocked: {reasons[0]}
                              </span>
                            ) : (
                              <span className="font-bold text-veg tabular-nums">
                                OK · ₹{item.delivered.toFixed(2)}
                              </span>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </section>

              <Perforation />

              {/* STEP 3 ON THE TICKET: Ruled Bill Book Table */}
              <section aria-labelledby="ticket-bill" className="space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <h2 id="ticket-bill" className="font-mono text-xs font-bold text-ink uppercase">
                    Order Bill · Sweet Corner 85
                  </h2>
                  <span className="font-mono text-[11px] text-muted">CASH ON DELIVERY</span>
                </div>

                {/* Ruled columns: Item, Qty, Rate, Amount */}
                <div className="overflow-x-auto border-y-2 border-ink py-1.5 font-mono text-xs">
                  <div className="grid grid-cols-[1fr_2.2rem_4.2rem_4.8rem] gap-1 border-b border-ink/35 pb-1 text-[11px] font-bold text-muted">
                    <span>ITEM</span>
                    <span className="text-center">QTY</span>
                    <span className="text-right">RATE</span>
                    <span className="text-right">AMT</span>
                  </div>
                  <div className="grid grid-cols-[1fr_2.2rem_4.2rem_4.8rem] items-center gap-1 py-2 font-bold text-ink">
                    <span className="flex items-center gap-1.5">
                      <VegMark type="veg" />
                      <span>Mysore Masala Dosa</span>
                    </span>
                    <span className="text-center tabular-nums">1</span>
                    <span className="text-right tabular-nums">272.00</span>
                    <span className="text-right tabular-nums">₹272.00</span>
                  </div>
                </div>

                <div className="space-y-1 pt-0.5">
                  <BillRow label="Food subtotal" value="₹272.00" muted />
                  <BillRow label="Delivery (~19 min)" value="₹30.00" muted />
                  <BillRow label="Tax (5%)" value="₹13.60" muted />
                  <div className="border-t-2 border-double border-ink pt-2">
                    <BillRow label="TOTAL PAYABLE (COD)" value="₹315.60" bold />
                  </div>
                </div>

                <p className="font-mono text-[11px] text-muted">
                  Deliver to your saved Bengaluru address · Cash on delivery
                </p>
              </section>

              <Perforation />

              {/* STEP 4 ON THE TICKET: The Stamp Moment */}
              <section
                aria-labelledby="ticket-confirm"
                className="relative rounded-[2px] border border-bill-pink-line bg-bill-pink p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <h2
                      id="ticket-confirm"
                      className="font-display text-2xl leading-none font-extrabold text-ink uppercase"
                    >
                      Nothing fires till you tap Yes
                    </h2>
                    <p className="text-xs leading-relaxed text-ink/85 sm:text-sm">
                      Every order stops at a single-use bill preview. You see the exact rupee total,
                      kitchen and ETA, then stamp Yes or walk away.
                    </p>
                  </div>

                  <div key={stampCount} className="shrink-0 self-start sm:self-center">
                    <RubberStamp tone="stamp" slam className="px-3 py-1 text-sm">
                      PLACED · COD
                    </RubberStamp>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStampCount((c) => c + 1)}
                    className="inline-flex h-8 cursor-pointer items-center rounded-[2px] border-2 border-stamp-dark bg-stamp px-3.5 font-mono text-xs font-bold text-thermal shadow-slip-sm hover:bg-stamp-dark"
                  >
                    Stamp it again
                  </button>
                  <span className="font-mono text-[11px] text-ink/75">
                    Sample ticket · nothing is ordered from this page
                  </span>
                </div>
              </section>

              <Perforation />

              {/* Tear-off Bottom Stub */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div>
                  <p className="font-display text-xl leading-none font-extrabold text-ink uppercase">
                    Ready for your slip?
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-muted">
                    Set diet, allergies and budget once.
                  </p>
                </div>
                <Link
                  href="/signup"
                  className="inline-flex h-10 items-center gap-1.5 rounded-[2px] border-2 border-stamp-dark bg-stamp px-4 font-mono text-xs font-bold text-thermal shadow-slip-sm hover:bg-stamp-dark"
                >
                  Create an account
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
            <TornEdge position="bottom" tone="thermal" />
          </article>

          {/* RIGHT / COUNTER SPREAD: Layered Yellow Khata, Taped Dish Photos, Painted Rate Card */}
          <aside
            className="min-w-0 space-y-6 lg:-ml-3 lg:pt-5"
            aria-label="Counter items and rate card"
          >
            {/* 1. Yellow Carbon-Copy Khata Slip (Interactive Rules Card) */}
            <div className="relative z-20 shadow-slip lg:-rotate-[1.2deg]">
              <MaskingTape rotate="3deg" className="absolute -top-2 right-8 z-10" />
              <div className="rounded-[2px] border border-bill-yellow-line bg-bill-yellow p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 border-b border-bill-yellow-line pb-2">
                  <h2 className="font-display text-xl leading-none font-extrabold text-ink uppercase">
                    Customer Khata · Try Rules
                  </h2>
                  <span className="font-mono text-[10px] font-bold text-ink/75">YELLOW COPY</span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-ink/85">
                  Tick diet or allergy rules below and watch the menu check on the ticket strike out
                  unsafe dishes immediately.
                </p>

                <div className="mt-3 space-y-2.5 font-mono text-xs">
                  <fieldset className="flex flex-wrap gap-2">
                    <legend className="mb-1 text-[11px] font-bold text-ink/75 uppercase">
                      Diet
                    </legend>
                    {(
                      [
                        ['veg', 'Vegetarian'],
                        ['jain', 'Jain'],
                        ['all', 'All dishes'],
                      ] as const
                    ).map(([value, label]) => (
                      <label
                        key={value}
                        className={cn(
                          'flex cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5 font-bold transition-colors',
                          diet === value
                            ? 'border-ink bg-ink text-thermal'
                            : 'border-ink/35 bg-thermal/80 text-ink hover:border-ink',
                        )}
                      >
                        <input
                          type="radio"
                          name="demo-diet"
                          checked={diet === value}
                          onChange={() => setDiet(value)}
                          className="sr-only"
                        />
                        <span>{diet === value ? '[✓]' : '[ ]'}</span>
                        <span>{label}</span>
                      </label>
                    ))}
                  </fieldset>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <label
                      className={cn(
                        'flex cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5 font-bold',
                        noPeanut
                          ? 'border-nonveg bg-bill-pink text-nonveg'
                          : 'border-ink/35 bg-thermal/80 text-ink',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={noPeanut}
                        onChange={(e) => setNoPeanut(e.target.checked)}
                        className="accent-nonveg"
                      />
                      <span>No peanuts</span>
                    </label>

                    <label
                      className={cn(
                        'flex cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5 font-bold',
                        noDairy
                          ? 'border-nonveg bg-bill-pink text-nonveg'
                          : 'border-ink/35 bg-thermal/80 text-ink',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={noDairy}
                        onChange={(e) => setNoDairy(e.target.checked)}
                        className="accent-nonveg"
                      />
                      <span>No dairy</span>
                    </label>
                  </div>
                </div>

                <p className="mt-3 font-hand text-sm text-ballpoint">
                  Enforced on the server before anything enters your bill.
                </p>
              </div>
            </div>

            {/* 2. Layered Printed Photographs Taped to the Counter */}
            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="relative sm:rotate-[1.2deg]">
                <DishPhoto
                  src={dishImage('Mysore Masala Dosa')}
                  dishName="Mysore Masala Dosa"
                  caption="Mysore Masala Dosa · ₹272"
                  taped
                  tapeRotate="-5deg"
                />
                <span className="absolute top-3 left-3 bg-thermal p-0.5 shadow-slip-sm">
                  <VegMark type="veg" />
                </span>
              </div>

              <div className="relative mt-4 sm:-rotate-[1.6deg]">
                <DishPhoto
                  src={dishImage('Butter Chicken')}
                  dishName="Butter Chicken"
                  caption="Butter Chicken · ₹272"
                  taped
                  tapeRotate="4deg"
                />
                <span className="absolute top-3 left-3 bg-thermal p-0.5 shadow-slip-sm">
                  <VegMark type="nonveg" />
                </span>
                {chickenBlocked.length > 0 && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <RubberStamp
                      tone="nonveg"
                      rotate="-11deg"
                      className="bg-thermal/90 px-2 py-1 text-xs"
                    >
                      STRUCK · {chickenBlocked[0]}
                    </RubberStamp>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Painted Enamel Rate Card (8 Cuisines, Flat Board) */}
            <section
              aria-labelledby="rate-card-heading"
              className="relative rounded-[2px] border-2 border-[#39453e] bg-board p-4 text-board-text shadow-slip-lg sm:p-5 lg:rotate-[0.9deg]"
            >
              {/* Four corner brass tacks */}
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

              <div className="border-b-2 border-board-rate/75 pb-2 text-center">
                <h2
                  id="rate-card-heading"
                  className="font-display text-2xl leading-none font-extrabold tracking-wider text-board-text uppercase sm:text-3xl"
                >
                  Today&apos;s Rate Card
                </h2>
                <p className="mt-1 font-mono text-[11px] text-board-rate">
                  120 KITCHENS · 46 SIGNATURE DISHES
                </p>
              </div>

              <ul className="mt-3 space-y-2 font-mono text-xs sm:text-[13px]">
                {CUISINES.map(([name, meta]) => (
                  <li key={name} className="flex items-baseline gap-2">
                    <span className="shrink-0 font-bold text-board-text">{name}</span>
                    <span
                      aria-hidden="true"
                      className="min-w-4 flex-1 border-b border-dotted border-board-text/30"
                    />
                    <span className="shrink-0 font-bold text-board-rate tabular-nums">
                      from {rupee(meta.fromRate)}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="mt-4 border-t border-board-text/20 pt-2.5 text-center font-mono text-[11px] text-board-text/75">
                BENGALURU · MUMBAI · DELHI · HYDERABAD · CHENNAI · PUNE
              </p>
            </section>

            {/* 4. Two More Taped Dish Prints + Order Spike Note */}
            <div className="grid grid-cols-2 gap-4">
              <div className="sm:-rotate-[1deg]">
                <DishPhoto
                  src={dishImage('Pani Puri')}
                  dishName="Pani Puri"
                  caption="Pani Puri · Street Food"
                  taped
                  tapeRotate="3deg"
                />
              </div>
              <div className="sm:rotate-[1.4deg]">
                <DishPhoto
                  src={dishImage('Hyderabadi Chicken Biryani')}
                  dishName="Hyderabadi Chicken Biryani"
                  caption="Hyderabadi Biryani · Biryani"
                  taped
                  tapeRotate="-4deg"
                />
              </div>
            </div>

            <div className="kraft-paper flex items-center gap-3 rounded-[2px] border border-kraft-dark/60 p-3.5 text-ink shadow-slip">
              <OrderSpikeIcon />
              <div className="text-xs leading-relaxed">
                <p className="font-display text-base leading-none font-extrabold uppercase">
                  Finished orders go on the spike
                </p>
                <p className="mt-1 text-ink/85">
                  Every placed bill tracks kitchen status step by step. Past slips and chats stay on
                  your spike for 30 days.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <CounterFooter />
    </div>
  );
}
