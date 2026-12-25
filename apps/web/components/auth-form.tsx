'use client';

import { ArrowLeft, Check } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useEffect, useState } from 'react';
import { DishPhoto } from '@/components/counter/dish-photo';
import { CounterFooter } from '@/components/counter/footer';
import {
  MaskingTape,
  Perforation,
  RubberStamp,
  TornEdge,
} from '@/components/counter/paper-primitives';
import { type FoodProfile, ProfileFields } from '@/components/profile-fields';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/field';
import { api, message } from '@/lib/api';
import { dishImage } from '@/lib/art';

const COUNTER_NOTES = [
  'Tell Genie what you want in English or Hinglish',
  'Diet, allergies and rupee cap are enforced on the server',
  'Full bill with delivery and tax is shown before you press Yes',
];

/** Where to go once signed in: only a shared order's page is accepted from the address. */
function destination(): string {
  const next = new URLSearchParams(window.location.search).get('next');
  return next && /^\/join\/[\w-]+$/.test(next) ? next : '/';
}

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const [account, setAccount] = useState({ name: '', email: '', password: '' });
  const [food, setFood] = useState<FoodProfile>({
    diet: 'veg',
    allergens: [],
    city: 'Bengaluru',
    budget: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const joining = mode === 'register';
  const [onward, setOnward] = useState('');
  // Someone invited to an order keeps their invitation when they switch between the two forms.
  useEffect(() => {
    const next = destination();
    if (next !== '/') setOnward(`?next=${next}`);
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = joining
        ? { ...account, ...food, budget: food.budget ? Number(food.budget) : null }
        : { email: account.email, password: account.password };
      await api(`/api/auth/${mode}`, { body });
      window.location.assign(destination());
    } catch (failure) {
      setError(message(failure));
      setBusy(false);
    }
  }

  return (
    <div className="counter-surface flex min-h-dvh flex-col text-ink">
      {/* Flat counter top bar */}
      <header className="sticky top-0 z-40 border-b-2 border-counter-edge bg-counter-deep text-board-text">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 px-3 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-1.5 text-board-text sm:gap-2">
            <span className="border border-board-rate bg-stamp px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-thermal">
              KOT
            </span>
            <span className="font-display text-xl leading-none font-extrabold tracking-wide uppercase sm:text-2xl">
              Twiggy Genie
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[2px] border border-board-text/45 bg-counter px-2.5 font-mono text-[11px] font-bold text-board-text transition-colors hover:border-board-rate sm:h-9 sm:px-3.5 sm:text-xs"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to counter</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-6 sm:px-6 sm:py-10">
        <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)] lg:gap-8">
          {/* Primary Counter Slip Form */}
          <div className="min-w-0 shadow-slip-lg">
            <TornEdge position="top" tone="thermal" />
            <div className="overflow-x-clip border-x border-ink/25 bg-thermal px-4 pt-3 pb-6 sm:px-7 sm:pt-4 sm:pb-7">
              {/* Spike hole + header line */}
              <div className="flex flex-col items-center">
                <span
                  aria-hidden="true"
                  className="mb-2.5 size-3.5 rounded-full border border-ink/35 bg-counter"
                />
                <div className="flex w-full flex-wrap items-center justify-between gap-2 border-y-2 border-ink py-1.5 font-mono text-[11px] font-bold text-ink">
                  <span>{joining ? 'NEW KHATA SLIP' : 'COUNTER SIGN IN'}</span>
                  <span>TWIGGY GENIE</span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="font-display text-4xl leading-none font-extrabold text-ink uppercase sm:text-5xl">
                    {joining ? 'Open your account' : 'Sign in at the counter'}
                  </h1>
                  <p className="mt-1.5 font-hand text-lg leading-snug text-ballpoint">
                    {joining
                      ? 'Set your diet, allergies and budget once — Genie checks them on every order.'
                      : 'Pick up your running bill, saved food rules and live orders.'}
                  </p>
                </div>
                <RubberStamp tone="ink" rotate="-3deg">
                  {joining ? 'KHATA FORM' : 'REGULAR'}
                </RubberStamp>
              </div>

              <Perforation bleedClass="-mx-4 sm:-mx-7" />

              <form onSubmit={submit} className="space-y-4">
                {joining && (
                  <Field label="Name">
                    <Input
                      required
                      autoComplete="name"
                      placeholder="e.g. Asha"
                      value={account.name}
                      onChange={(event) => setAccount({ ...account, name: event.target.value })}
                    />
                  </Field>
                )}

                <Field label="Email">
                  <Input
                    required
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={account.email}
                    onChange={(event) => setAccount({ ...account, email: event.target.value })}
                  />
                </Field>

                <Field label="Password" {...(joining && { hint: 'At least 10 characters' })}>
                  <Input
                    required
                    type="password"
                    minLength={joining ? 10 : 1}
                    autoComplete={joining ? 'new-password' : 'current-password'}
                    placeholder={joining ? 'Create a password' : 'Enter your password'}
                    value={account.password}
                    onChange={(event) => setAccount({ ...account, password: event.target.value })}
                  />
                </Field>

                {joining && (
                  <>
                    <Perforation bleedClass="-mx-4 sm:-mx-7" />
                    <div className="space-y-1">
                      <h2 className="font-mono text-xs font-bold text-ink uppercase">
                        Your food rules
                      </h2>
                      <p className="text-xs text-muted">
                        Saved to your account card. You can change these any time on Profile.
                      </p>
                    </div>
                    <ProfileFields value={food} onChange={setFood} />
                  </>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-[2px] border-2 border-nonveg bg-bill-pink px-3.5 py-2.5 font-mono text-xs font-bold text-nonveg"
                  >
                    {error}
                  </p>
                )}

                <Button type="submit" size="lg" className="w-full" disabled={busy}>
                  {busy ? 'One moment…' : joining ? 'Create account' : 'Sign in'}
                </Button>
              </form>

              <Perforation bleedClass="-mx-4 sm:-mx-7" />

              <p className="text-center font-mono text-xs text-muted">
                {joining ? 'Already have an account? ' : 'New at the counter? '}
                <Link
                  className="font-bold text-stamp underline underline-offset-4 hover:text-stamp-dark"
                  href={`${joining ? '/login' : '/signup'}${onward}`}
                >
                  {joining ? 'Sign in' : 'Create an account'}
                </Link>
              </p>
            </div>
            <TornEdge position="bottom" tone="thermal" />
          </div>

          {/* Right Counter Companion: Yellow Note + Taped Real Dish Prints */}
          <aside className="min-w-0 space-y-6 lg:pt-4" aria-label="How the counter works">
            <div className="relative shadow-slip lg:-rotate-[1deg]">
              <MaskingTape rotate="3deg" className="absolute -top-2 right-8 z-10" />
              <div className="rounded-[2px] border border-bill-yellow-line bg-bill-yellow p-5 text-ink">
                <div className="flex items-center justify-between gap-2 border-b border-bill-yellow-line pb-2">
                  <h2 className="font-display text-2xl leading-none font-extrabold uppercase">
                    How the counter works
                  </h2>
                  <span className="font-mono text-[10px] font-bold text-ink/75">NOTE</span>
                </div>

                <ul className="mt-3.5 space-y-2.5 font-mono text-xs text-ink">
                  {COUNTER_NOTES.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center border border-veg bg-thermal text-veg"
                      >
                        <Check className="size-3 stroke-[3]" />
                      </span>
                      <span className="leading-relaxed">{line}</span>
                    </li>
                  ))}
                </ul>

                <p className="mt-4 border-t border-bill-yellow-line pt-2.5 font-hand text-base text-ballpoint">
                  Bengaluru · Mumbai · Delhi · Hyderabad · Chennai · Pune
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="sm:rotate-[1deg]">
                <DishPhoto
                  src={dishImage('Mysore Masala Dosa')}
                  dishName="Mysore Masala Dosa"
                  caption="Mysore Masala Dosa"
                  taped
                  tapeRotate="-4deg"
                />
              </div>
              <div className="mt-3 sm:-rotate-[1.2deg]">
                <DishPhoto
                  src={dishImage('Hyderabadi Chicken Biryani')}
                  dishName="Hyderabadi Chicken Biryani"
                  caption="Hyderabadi Biryani"
                  taped
                  tapeRotate="4deg"
                />
              </div>
            </div>
          </aside>
        </div>
      </main>

      <CounterFooter />
    </div>
  );
}
