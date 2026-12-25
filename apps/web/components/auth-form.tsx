'use client';

import { ArrowLeft, CheckCircle2, ShieldCheck, Sparkles, Utensils } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { PageEnter } from '@/components/motion/primitives';
import { type FoodProfile, ProfileFields } from '@/components/profile-fields';
import { Button } from '@/components/ui/button';
import { Card, Field, Input } from '@/components/ui/field';
import { api, message } from '@/lib/api';
import { HERO_FEAST_IMAGE } from '@/lib/art';

const PILLARS = [
  { icon: Sparkles, text: 'Chat in natural English or Hinglish' },
  { icon: ShieldCheck, text: 'Diet, allergens & budget enforced server-side' },
  { icon: CheckCircle2, text: 'Clear summary and confirmation before every order' },
];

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

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const body = joining
        ? { ...account, ...food, budget: food.budget ? Number(food.budget) : null }
        : { email: account.email, password: account.password };
      await api(`/api/auth/${mode}`, { body });
      window.location.assign('/');
    } catch (failure) {
      setError(message(failure));
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Left architectural showcase panel */}
      <aside className="surface-obsidian relative hidden flex-col justify-between overflow-hidden p-10 lg:flex xl:p-14">
        <div className="dot-lattice pointer-events-none absolute inset-0 opacity-50" aria-hidden />

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 text-cream">
            <span className="flex size-9 items-center justify-center rounded-full border border-brass-bright/40 bg-obsidian-card text-brass-bright">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">
              Twiggy <span className="italic text-brass-bright">Genie</span>
            </span>
          </Link>
          <span className="rounded-full border border-brass-bright/30 px-3 py-1 font-mono text-[11px] tracking-widest text-brass-bright uppercase">
            6 Indian Cities · 120 Kitchens
          </span>
        </div>

        <div className="relative z-10 my-8 space-y-6">
          <div className="relative overflow-hidden rounded-3xl border border-brass-bright/25 bg-obsidian-card shadow-2xl">
            <Image
              src={HERO_FEAST_IMAGE}
              alt="Hammered brass Genie lamp surrounded by Indian biryani, butter chicken and spices"
              width={1280}
              height={860}
              unoptimized
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-obsidian via-obsidian/65 to-transparent p-5">
              <p className="font-mono text-[11px] tracking-widest text-brass-bright uppercase">
                Tandoor &amp; Brass Atelier
              </p>
              <p className="mt-1 font-display text-2xl leading-snug text-cream">
                “Something spicy under ₹300 in 30 minutes, no peanuts.”
              </p>
            </div>
          </div>

          <ul className="space-y-3">
            {PILLARS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-cream/85">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-brass-bright/30 bg-obsidian-card text-brass-bright">
                  <Icon className="size-3.5" aria-hidden />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 flex items-center gap-2 text-xs text-cream/60">
          <Utensils className="size-3.5 text-brass-bright" aria-hidden />
          Bengaluru · Mumbai · Delhi · Hyderabad · Chennai · Pune
        </p>
      </aside>

      {/* Right form studio */}
      <main className="surface-parchment flex flex-col justify-center px-4 py-8 sm:px-8 lg:px-12">
        <PageEnter className="mx-auto w-full max-w-md space-y-6">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
            >
              <ArrowLeft className="size-3.5" aria-hidden />
              Back to Twiggy Genie
            </Link>
            <span className="font-mono text-[11px] tracking-wider text-brass uppercase lg:hidden">
              Twiggy Genie
            </span>
          </div>

          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
              {joining ? 'Set your culinary rules' : 'Welcome back'}
            </h1>
            <p className="text-sm text-muted">
              {joining
                ? 'Tell Genie your diet, allergies and city once. Every recommendation respects them automatically.'
                : 'Sign in to continue chatting with Genie, browsing kitchens, and tracking your orders.'}
            </p>
          </div>

          <Card className="p-6">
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
                  placeholder={joining ? 'Create a strong password' : 'Enter your password'}
                  value={account.password}
                  onChange={(event) => setAccount({ ...account, password: event.target.value })}
                />
              </Field>

              {joining && (
                <div className="border-t border-line pt-4">
                  <ProfileFields value={food} onChange={setFood} />
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-nonveg/30 bg-nonveg/8 px-3.5 py-2.5 text-sm font-medium text-nonveg"
                >
                  {error}
                </p>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                {busy ? 'One moment…' : joining ? 'Create account' : 'Sign in'}
              </Button>
            </form>
          </Card>

          <p className="text-center text-sm text-muted">
            {joining ? 'Already have an account? ' : 'New here? '}
            <Link
              className="font-semibold text-brand underline decoration-brand/40 underline-offset-4 hover:text-brand-dark"
              href={joining ? '/login' : '/signup'}
            >
              {joining ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </PageEnter>
      </main>
    </div>
  );
}
