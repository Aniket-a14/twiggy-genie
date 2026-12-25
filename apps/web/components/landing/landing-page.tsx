'use client';

import {
  ArrowRight,
  Check,
  Clock,
  Flame,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
  Utensils,
} from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { VegMark } from '@/components/genie/veg-mark';
import { Reveal } from '@/components/motion/primitives';
import {
  CUISINE_META,
  cuisineImage,
  dishImage,
  FEATURED_SHOWCASE_DISHES,
  HERO_FEAST_IMAGE,
} from '@/lib/art';
import { cn, rupee } from '@/lib/utils';

const GenieHero3D = dynamic(
  () => import('@/components/three/genie-hero-3d').then((mod) => mod.GenieHero3D),
  {
    ssr: false,
    loading: () => (
      <div className="relative h-full w-full overflow-hidden rounded-3xl border border-brass-bright/20 bg-obsidian-soft">
        <Image
          src={HERO_FEAST_IMAGE}
          alt="Hammered brass Genie vessel surrounded by Indian dishes"
          fill
          unoptimized
          className="object-cover opacity-85"
        />
      </div>
    ),
  },
);

const CRAVING_MARQUEE = [
  '“Something spicy under ₹300 in 30 mins, no peanuts”',
  '“Kuch meetha under ₹200”',
  '“Jain lunch in Bengaluru, zero dairy”',
  '“Hyderabadi Chicken Biryani with raita”',
  '“Light high-protein bowl after gym”',
  '“Crisp Mysore Masala Dosa right now”',
];

const DEMO_DISHES = [
  {
    name: 'Mysore Masala Dosa',
    place: 'Chaat Hub 1 · Bengaluru',
    veg: 'veg' as const,
    jain: false,
    allergens: [] as string[],
    price: 343,
    delivered: 390.15,
    eta: 24,
    rating: 4.7,
    spice: 4,
  },
  {
    name: 'Paneer Butter Masala',
    place: 'Copper Handi · Delhi',
    veg: 'veg' as const,
    jain: true,
    allergens: ['dairy'],
    price: 295,
    delivered: 339.75,
    eta: 28,
    rating: 4.6,
    spice: 2,
  },
  {
    name: 'Hyderabadi Chicken Biryani',
    place: 'Nizam Dum House · Hyderabad',
    veg: 'nonveg' as const,
    jain: false,
    allergens: ['dairy'],
    price: 360,
    delivered: 408.0,
    eta: 32,
    rating: 4.8,
    spice: 4,
  },
  {
    name: 'Lemon Rice',
    place: 'Dakshin Craft · Chennai',
    veg: 'veg' as const,
    jain: true,
    allergens: ['peanut'],
    price: 190,
    delivered: 229.5,
    eta: 19,
    rating: 4.5,
    spice: 2,
  },
];

const CUISINES = Object.keys(CUISINE_META);

export function LandingPage() {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroTextY = useTransform(scrollYProgress, [0, 1], [0, 54]);
  const heroStageY = useTransform(scrollYProgress, [0, 1], [0, -32]);

  const [demoDiet, setDemoDiet] = useState<'all' | 'veg' | 'jain'>('veg');
  const [noPeanut, setNoPeanut] = useState(true);
  const [noDairy, setNoDairy] = useState(false);

  return (
    <div className="min-h-dvh bg-obsidian text-cream">
      {/* Top Floating Navigation */}
      <header className="sticky top-0 z-40 border-b border-obsidian-line/80 bg-obsidian/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap text-cream">
            <span className="flex size-8 items-center justify-center rounded-full border border-brass-bright/45 bg-obsidian-card text-brass-bright">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <span className="font-display text-base font-semibold tracking-tight sm:text-xl">
              Twiggy <span className="italic text-brass-bright">Genie</span>
            </span>
          </Link>

          <nav className="flex shrink-0 items-center gap-1.5 sm:gap-3" aria-label="Landing">
            <a
              href="#story"
              className="hidden rounded-full px-3 py-1.5 text-sm text-cream/75 transition-colors hover:text-cream md:inline-block"
            >
              How Genie works
            </a>
            <a
              href="#cuisines"
              className="hidden rounded-full px-3 py-1.5 text-sm text-cream/75 transition-colors hover:text-cream md:inline-block"
            >
              Cuisines
            </a>
            <Link
              href="/login"
              className="inline-flex h-8 items-center whitespace-nowrap rounded-full border border-brass-bright/35 px-3 text-xs font-medium text-cream transition-colors hover:border-brass-bright/70 hover:bg-white/8 sm:h-10 sm:px-5 sm:text-sm"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-full bg-brass-bright px-3 text-xs font-semibold text-obsidian shadow-[0_6px_24px_-6px_rgba(224,178,99,0.55)] transition-all hover:bg-[#ebbf73] sm:h-10 sm:px-5 sm:text-sm"
            >
              <span>Create an account</span>
              <ArrowRight className="hidden size-3.5 sm:inline" aria-hidden />
            </Link>
          </nav>
        </div>
      </header>

      {/* HERO SECTION: 3D Brass Genie Sculpture + Editorial Typography */}
      <section
        ref={heroRef}
        className="surface-obsidian relative overflow-hidden border-b border-obsidian-line"
      >
        <div className="dot-lattice pointer-events-none absolute inset-0 opacity-45" aria-hidden />
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 lg:px-8 lg:py-20">
          <motion.div style={{ y: heroTextY }} className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-brass-bright/30 bg-obsidian-card/80 px-3.5 py-1.5 text-xs font-medium text-brass-bright">
              <span className="size-1.5 rounded-full bg-brass-bright" aria-hidden />
              <span className="font-mono tracking-wider uppercase">
                120 Kitchens · 3,000 Dishes · 6 Cities
              </span>
            </div>

            <h1 className="font-display text-4xl leading-[1.04] font-semibold tracking-tight text-cream sm:text-6xl lg:text-[4.25rem]">
              Say what you crave.{' '}
              <span className="block italic text-brass-bright">Genie builds the feast.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-cream/80 sm:text-lg">
              Chat in English or Hinglish. Twiggy Genie searches open Indian kitchens in your city,
              enforces your diet, allergens and budget at every step, and always asks for your word
              before placing an order.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/signup"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-brand px-7 text-sm font-semibold text-white shadow-[0_10px_28px_-6px_rgba(185,59,16,0.65)] transition-all hover:bg-brand-dark"
              >
                Start ordering with Genie
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-brass-bright/40 bg-white/5 px-6 text-sm font-medium text-cream transition-colors hover:border-brass-bright/80 hover:bg-white/10"
              >
                Sign in to your table
              </Link>
            </div>

            <dl className="grid grid-cols-3 gap-4 border-t border-obsidian-line pt-6 text-left">
              <div>
                <dt className="font-mono text-[11px] tracking-wider text-brass-bright/80 uppercase">
                  Bilingual
                </dt>
                <dd className="mt-1 text-sm font-medium text-cream">English &amp; Hinglish</dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] tracking-wider text-brass-bright/80 uppercase">
                  Server-Enforced
                </dt>
                <dd className="mt-1 text-sm font-medium text-cream">Diet, Allergies &amp; ₹ Cap</dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] tracking-wider text-brass-bright/80 uppercase">
                  Explicit Consent
                </dt>
                <dd className="mt-1 text-sm font-medium text-cream">Never orders silently</dd>
              </div>
            </dl>
          </motion.div>

          {/* Right Interactive 3D Stage */}
          <motion.div style={{ y: heroStageY }} className="relative z-10">
            <div className="relative mx-auto aspect-square w-full max-w-[520px]">
              {/* Subtle warm studio glow behind the 3D brass vessel */}
              <div
                className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle,rgba(224,178,99,0.22)_0%,rgba(185,59,16,0.12)_45%,transparent_72%)] blur-2xl"
                aria-hidden
              />
              <div className="relative h-full w-full overflow-hidden rounded-[2rem] border border-brass-bright/25 bg-obsidian-card/75 shadow-[0_30px_90px_-30px_rgba(0,0,0,0.9)]">
                <GenieHero3D />
              </div>

              {/* Floating prompt badge */}
              <div className="pointer-events-none absolute -bottom-4 left-3 right-3 rounded-2xl border border-brass-bright/30 bg-obsidian/92 px-4 py-3 shadow-2xl backdrop-blur-md sm:left-6 sm:right-6">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-brass-bright uppercase">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="size-3" aria-hidden />
                    Live Genie Prompt
                  </span>
                  <span>MCP · Verified</span>
                </div>
                <p className="mt-1 text-sm font-medium text-cream">
                  “Something spicy under ₹300 in 30 minutes, no peanuts”
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Craving Marquee Ribbon */}
        <div className="mt-8 overflow-hidden border-t border-obsidian-line/90 bg-obsidian-soft/80 py-3.5">
          <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
            {[...CRAVING_MARQUEE, ...CRAVING_MARQUEE].map((phrase, idx) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: static duplicated marquee track.
                key={idx}
                className="inline-flex items-center gap-3 text-sm text-cream/80"
              >
                <span className="size-1.5 rounded-full bg-brass-bright" aria-hidden />
                <span className="font-display italic">{phrase}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* STORYTELLING CHAPTERS: Scroll-driven editorial narrative */}
      <section id="story" className="surface-parchment py-20 text-ink sm:py-28">
        <div className="mx-auto max-w-7xl space-y-20 px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl space-y-3">
            <p className="font-mono text-xs font-semibold tracking-widest text-brand uppercase">
              Three Promises of Genie
            </p>
            <h2 className="font-display text-3xl leading-tight font-semibold tracking-tight text-ink sm:text-5xl">
              An AI agent that cooks with precision, not guesswork.
            </h2>
          </Reveal>

          {/* Chapter 01: Bilingual + Transparent Tool Trace */}
          <Reveal>
            <div className="grid items-center gap-8 rounded-3xl border border-line bg-card p-6 shadow-[0_20px_60px_-30px_rgba(26,20,16,0.18)] sm:p-10 lg:grid-cols-2 lg:gap-12">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-2 rounded-full bg-brass-soft px-3 py-1 font-mono text-xs font-semibold text-brass">
                  01 · TRANSPARENT REASONING
                </span>
                <h3 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                  Watch every search, menu check, and price calculation live.
                </h3>
                <p className="text-sm leading-relaxed text-muted sm:text-base">
                  No black box. Genie streams its exact MCP tool steps in real time—showing which
                  restaurants are open right now, calculating delivered totals including delivery
                  fees and taxes, and displaying authentic dish cards straight from verified tool
                  results.
                </p>
                <ul className="space-y-2.5 pt-2 text-sm text-ink/90">
                  <li className="flex items-center gap-2.5">
                    <Terminal className="size-4 shrink-0 text-brand" aria-hidden />
                    <span>Real-time tool trace: search, menu inspection, cart &amp; preview</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Clock className="size-4 shrink-0 text-brand" aria-hidden />
                    <span>Honest ETAs combining kitchen prep + city travel time</span>
                  </li>
                </ul>
              </div>

              {/* Editorial Tool Trace Preview Card */}
              <div className="space-y-3 rounded-2xl border border-line bg-cream/70 p-4 sm:p-5">
                <div className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-brand px-4 py-2.5 text-sm font-medium text-white shadow-sm">
                  Kuch spicy aur South Indian under ₹400, jaldi chahiye
                </div>

                <div className="space-y-2 rounded-xl border border-line bg-card p-3 font-mono text-xs">
                  <div className="flex items-center gap-2 text-veg">
                    <Check className="size-3.5 shrink-0" aria-hidden />
                    <span className="font-semibold">Searching restaurants</span>
                    <code className="rounded bg-brass-soft px-1.5 py-0.5 text-[11px] text-ink">
                      search_restaurants
                    </code>
                  </div>
                  <div className="flex items-center gap-2 text-veg">
                    <Check className="size-3.5 shrink-0" aria-hidden />
                    <span className="font-semibold">Checking budget &amp; ETA</span>
                    <code className="rounded bg-brass-soft px-1.5 py-0.5 text-[11px] text-ink">
                      add_to_cart
                    </code>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-card p-3 shadow-sm">
                  <Image
                    src={dishImage('Mysore Masala Dosa')}
                    alt="Mysore Masala Dosa"
                    width={80}
                    height={80}
                    unoptimized
                    className="size-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <VegMark type="veg" />
                      <p className="truncate font-display text-base font-semibold text-ink">
                        Mysore Masala Dosa
                      </p>
                    </div>
                    <p className="text-xs text-muted">Chaat Hub 1 · 24 min · ★ 4.7</p>
                    <div className="flex items-center justify-between pt-1">
                      <p className="tabular-nums text-sm font-bold text-ink">
                        {rupee(343)}{' '}
                        <span className="font-normal text-xs text-muted">
                          ({rupee(390.15)} delivered)
                        </span>
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-semibold text-brand-dark">
                        <Flame className="size-3" aria-hidden /> Spicy
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Chapter 02: Interactive Safety & Dietary Shield Demo */}
          <Reveal>
            <div className="grid items-center gap-8 rounded-3xl border border-line bg-card p-6 shadow-[0_20px_60px_-30px_rgba(26,20,16,0.18)] sm:p-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
              <div className="order-2 space-y-4 lg:order-1">
                <div className="flex flex-wrap items-center gap-2">
                  {(['all', 'veg', 'jain'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDemoDiet(mode)}
                      className={cn(
                        'cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                        demoDiet === mode
                          ? 'border-brand bg-brand text-white'
                          : 'border-line bg-cream text-ink hover:border-brass',
                      )}
                    >
                      {mode === 'all' ? 'All diets' : mode === 'veg' ? 'Vegetarian' : 'Jain'}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setNoPeanut((v) => !v)}
                    className={cn(
                      'cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                      noPeanut
                        ? 'border-nonveg bg-nonveg/10 text-nonveg'
                        : 'border-line bg-cream text-muted',
                    )}
                  >
                    {noPeanut ? '✓ No peanuts' : 'Allow peanuts'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoDairy((v) => !v)}
                    className={cn(
                      'cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                      noDairy
                        ? 'border-nonveg bg-nonveg/10 text-nonveg'
                        : 'border-line bg-cream text-muted',
                    )}
                  >
                    {noDairy ? '✓ No dairy' : 'Allow dairy'}
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {DEMO_DISHES.map((dish) => {
                    const blockedReasons: string[] = [];
                    if (demoDiet === 'veg' && dish.veg !== 'veg') blockedReasons.push('Non-veg');
                    if (demoDiet === 'jain' && !dish.jain) blockedReasons.push('Not Jain-friendly');
                    if (noPeanut && dish.allergens.includes('peanut'))
                      blockedReasons.push('Contains peanut');
                    if (noDairy && dish.allergens.includes('dairy'))
                      blockedReasons.push('Contains dairy');
                    const blocked = blockedReasons.length > 0;

                    return (
                      <div
                        key={dish.name}
                        className={cn(
                          'flex items-center gap-3 rounded-2xl border p-3 transition-all',
                          blocked
                            ? 'border-nonveg/30 bg-nonveg/5 opacity-60'
                            : 'border-line bg-cream/55',
                        )}
                      >
                        <Image
                          src={dishImage(dish.name)}
                          alt={dish.name}
                          width={56}
                          height={56}
                          unoptimized
                          className="size-14 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <VegMark type={dish.veg} />
                            <p className="truncate text-sm font-semibold text-ink">{dish.name}</p>
                          </div>
                          {blocked ? (
                            <p className="mt-1 text-xs font-semibold text-nonveg">
                              Blocked: {blockedReasons.join(' · ')}
                            </p>
                          ) : (
                            <p className="mt-1 tabular-nums text-xs font-medium text-veg">
                              Safe · {rupee(dish.delivered)} delivered
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="order-1 space-y-4 lg:order-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-veg/12 px-3 py-1 font-mono text-xs font-semibold text-veg">
                  02 · DIET, ALLERGENS &amp; BUDGET
                </span>
                <h3 className="font-display text-2xl font-semibold text-ink sm:text-3xl">
                  Hard-wired culinary safety—try toggling the rules.
                </h3>
                <p className="text-sm leading-relaxed text-muted sm:text-base">
                  Whether you eat strictly Jain, avoid peanuts and tree nuts, or set a ₹500
                  per-order budget cap (including delivery fee and tax), the platform enforces every
                  rule on the server before a dish ever reaches your cart.
                </p>
                <div className="flex items-center gap-3 rounded-2xl border border-line bg-cream/60 p-3.5 text-sm">
                  <ShieldCheck className="size-5 shrink-0 text-veg" aria-hidden />
                  <span>
                    Every dish shows official Indian <strong>Veg / Egg / Non-Veg</strong> marks and
                    explicit allergen warnings.
                  </span>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Chapter 03: Unmistakable Confirmation Step */}
          <Reveal>
            <div className="grid items-center gap-8 rounded-3xl border border-line bg-obsidian p-6 text-cream shadow-2xl sm:p-10 lg:grid-cols-2 lg:gap-12">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-2 rounded-full border border-brass-bright/35 bg-obsidian-card px-3 py-1 font-mono text-xs font-semibold text-brass-bright">
                  03 · EXPLICIT CONFIRMATION
                </span>
                <h3 className="font-display text-2xl font-semibold text-cream sm:text-3xl">
                  Nothing is placed until you tap Yes.
                </h3>
                <p className="text-sm leading-relaxed text-cream/80 sm:text-base">
                  Before any order is sent to the kitchen, Genie generates a single-use order
                  preview showing the restaurant, every dish, itemized delivery fee and tax, exact
                  rupee total, delivery address, and Cash on Delivery—waiting patiently for your
                  explicit approval.
                </p>
              </div>

              <div className="rounded-2xl border border-brass-bright/30 bg-obsidian-card p-5 shadow-xl">
                <div className="flex items-center justify-between border-b border-obsidian-line pb-3">
                  <div>
                    <p className="font-mono text-[11px] tracking-widest text-brass-bright uppercase">
                      Order Preview · Single-Use
                    </p>
                    <p className="mt-0.5 font-display text-lg font-semibold text-cream">
                      Chaat Hub 1 · Bengaluru
                    </p>
                  </div>
                  <span className="rounded-full bg-veg/20 px-2.5 py-1 text-xs font-semibold text-[#86efac]">
                    ~24 min
                  </span>
                </div>
                <dl className="mt-3 space-y-1.5 text-sm">
                  <div className="flex justify-between text-cream/75">
                    <dt>1 × Mysore Masala Dosa</dt>
                    <dd className="tabular-nums">{rupee(343)}</dd>
                  </div>
                  <div className="flex justify-between text-cream/65">
                    <dt>Delivery &amp; Tax</dt>
                    <dd className="tabular-nums">{rupee(47.15)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-obsidian-line pt-2.5 text-base font-bold text-cream">
                    <dt>Total (Cash on Delivery)</dt>
                    <dd className="tabular-nums text-brass-bright">{rupee(390.15)}</dd>
                  </div>
                </dl>
                <div className="mt-4 flex gap-2.5">
                  <span className="inline-flex h-10 flex-1 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">
                    Yes, place it
                  </span>
                  <span className="inline-flex h-10 items-center justify-center rounded-full border border-obsidian-line px-5 text-sm font-medium text-cream/80">
                    No
                  </span>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CULINARY GALLERY: 8 Cuisines + Signature Blender Studio Renders */}
      <section id="cuisines" className="border-t border-line bg-cream-deep py-20 text-ink sm:py-28">
        <div className="mx-auto max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl space-y-2">
              <p className="font-mono text-xs font-semibold tracking-widest text-brand uppercase">
                Curated Across India
              </p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
                Eight cuisines. Forty-six signature dishes.
              </h2>
            </div>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:text-brand-dark"
            >
              Explore all 120 restaurants
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Reveal>

          {/* 8 Cuisines Grid */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CUISINES.map((cuisine, idx) => {
              const meta = CUISINE_META[cuisine];
              return (
                <Reveal key={cuisine} delay={idx * 0.04}>
                  <Link
                    href="/signup"
                    className="group relative block overflow-hidden rounded-2xl border border-line bg-obsidian shadow-md transition-transform duration-300 hover:-translate-y-1"
                  >
                    <Image
                      src={cuisineImage(cuisine)}
                      alt={`${cuisine} dishes rendered in 3D`}
                      width={896}
                      height={504}
                      unoptimized
                      className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/35 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <h3 className="font-display text-xl font-semibold text-cream">{cuisine}</h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-cream/75">{meta?.tagline}</p>
                    </div>
                  </Link>
                </Reveal>
              );
            })}
          </div>

          {/* Signature Dish Strip */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-semibold text-ink">
                Studio-crafted dish portraits
              </h3>
              <span className="font-mono text-xs text-muted uppercase">Rendered in Blender 3D</span>
            </div>
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              {FEATURED_SHOWCASE_DISHES.map((item) => (
                <div
                  key={item.name}
                  className="group overflow-hidden rounded-2xl border border-line bg-card transition-all duration-300 hover:border-brass/70 hover:shadow-lg"
                >
                  <div className="overflow-hidden bg-obsidian">
                    <Image
                      src={dishImage(item.name)}
                      alt={item.name}
                      width={512}
                      height={512}
                      unoptimized
                      className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3.5">
                    <p className="font-mono text-[10px] font-semibold tracking-wider text-brass uppercase">
                      {item.cuisine}
                    </p>
                    <p className="mt-0.5 font-display text-base font-semibold text-ink">
                      {item.name}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-muted">{item.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CLOSING EDITORIAL CTA */}
      <section className="surface-obsidian relative overflow-hidden py-20 sm:py-28">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <Reveal className="space-y-6">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-brass-bright/40 bg-obsidian-card text-brass-bright">
              <Utensils className="size-6" aria-hidden />
            </div>
            <h2 className="font-display text-3xl leading-tight font-semibold text-cream sm:text-5xl">
              Your table is ready in Bengaluru, Mumbai, Delhi, Hyderabad, Chennai &amp; Pune.
            </h2>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-cream/75 sm:text-base">
              Create your food profile in thirty seconds, tell Genie what you feel like eating, or
              browse every kitchen directly.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/signup"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-brass-bright px-8 text-sm font-semibold text-obsidian shadow-[0_10px_30px_-8px_rgba(224,178,99,0.55)] transition-all hover:bg-[#ecbf73]"
              >
                Create an account
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-brass-bright/35 px-7 text-sm font-medium text-cream hover:border-brass-bright/75 hover:bg-white/8"
              >
                Sign in
              </Link>
            </div>
            <div className="flex items-center justify-center gap-6 pt-8 text-xs text-cream/55">
              <span className="inline-flex items-center gap-1.5">
                <Star className="size-3.5 text-brass-bright" aria-hidden />
                Original 3D Culinary Art
              </span>
              <span>·</span>
              <span>HTTP-Only Cookie Auth</span>
              <span>·</span>
              <span>Zero Third-Party Trackers</span>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
