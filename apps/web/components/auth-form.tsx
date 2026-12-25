'use client';

import { Sparkles } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { type FoodProfile, ProfileFields } from '@/components/profile-fields';
import { Button } from '@/components/ui/button';
import { Card, Field, Input } from '@/components/ui/field';
import { api, message } from '@/lib/api';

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
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-4">
      <div className="text-center">
        <Sparkles className="mx-auto size-8 text-brand" aria-hidden />
        <h1 className="mt-2 text-2xl font-semibold">Twiggy Genie</h1>
        <p className="text-muted">Say what you feel like eating. Genie builds the order.</p>
      </div>
      <Card>
        <form onSubmit={submit} className="space-y-4">
          {joining && (
            <Field label="Name">
              <Input
                required
                autoComplete="name"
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
              value={account.password}
              onChange={(event) => setAccount({ ...account, password: event.target.value })}
            />
          </Field>
          {joining && <ProfileFields value={food} onChange={setFood} />}
          {error && (
            <p role="alert" className="text-sm text-nonveg">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'One moment…' : joining ? 'Create account' : 'Sign in'}
          </Button>
        </form>
      </Card>
      <p className="text-center text-sm text-muted">
        {joining ? 'Already have an account? ' : 'New here? '}
        <Link className="font-medium text-brand underline" href={joining ? '/login' : '/signup'}>
          {joining ? 'Sign in' : 'Create an account'}
        </Link>
      </p>
    </main>
  );
}
