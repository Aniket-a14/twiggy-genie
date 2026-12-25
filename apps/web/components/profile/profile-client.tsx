'use client';

import type { Conversation } from '@twiggy/contracts';
import { CITIES } from '@twiggy/contracts/vocabulary';
import {
  AlertTriangle,
  Check,
  MapPin,
  MessageSquare,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Header } from '@/components/header';
import { PageEnter } from '@/components/motion/primitives';
import { type FoodProfile, ProfileFields } from '@/components/profile-fields';
import { Button } from '@/components/ui/button';
import { Card, Field, Input, inputClass } from '@/components/ui/field';
import { api, message } from '@/lib/api';
import { CulinaryAvatar, SIGILS } from '@/lib/avatars';
import { useProfile } from '@/lib/use-profile';
import { cn, rupee } from '@/lib/utils';

type Summary = Pick<Conversation, 'id' | 'title' | 'updated_at'>;

interface SavedAddress {
  id: string;
  label: string;
  line: string;
  city: string;
  is_default: boolean;
}

export function ProfileClient() {
  const { profile, sigil, setSigil, update: updateProfile } = useProfile();
  const [name, setName] = useState('');
  const [food, setFood] = useState<FoodProfile>();
  const [status, setStatus] = useState('');

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [addingAddr, setAddingAddr] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    line: '',
    city: 'Bengaluru',
    is_default: true,
  });
  const [addrError, setAddrError] = useState('');

  const [chats, setChats] = useState<Summary[]>([]);
  const [chatQuery, setChatQuery] = useState('');

  useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setFood({
      diet: profile.diet,
      city: profile.city,
      allergens: [...profile.allergens, ...profile.unverifiable_allergens],
      budget: profile.budget === null ? '' : String(profile.budget),
    });
    setAddrForm((prev) => ({ ...prev, city: profile.city }));
  }, [profile]);

  const loadAddresses = useCallback(() => {
    api<{ addresses: SavedAddress[] }>('/api/twiggy/addresses')
      .then((found) => setAddresses(found.addresses))
      .catch(() => undefined);
  }, []);

  const loadChats = useCallback(() => {
    api<{ conversations: Summary[] }>('/api/genie/conversations')
      .then((found) => setChats(found.conversations))
      .catch((failure) => setStatus(message(failure)));
  }, []);

  useEffect(() => {
    loadAddresses();
    loadChats();
  }, [loadAddresses, loadChats]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!food) return;
    setStatus('Saving…');
    try {
      await updateProfile({
        name: name.trim() || undefined,
        diet: food.diet as 'veg' | 'jain' | 'eggetarian' | 'nonveg',
        city: food.city,
        allergens: food.allergens,
        budget: food.budget ? Number(food.budget) : null,
      });
      setStatus('Saved');
    } catch (failure) {
      setStatus(message(failure));
    }
  }

  async function createAddress(event: FormEvent) {
    event.preventDefault();
    setAddrError('');
    try {
      await api('/api/twiggy/addresses', { method: 'POST', body: addrForm });
      setAddrForm({
        label: 'Work',
        line: '',
        city: profile?.city ?? 'Bengaluru',
        is_default: false,
      });
      setAddingAddr(false);
      loadAddresses();
    } catch (failure) {
      setAddrError(message(failure));
    }
  }

  async function deleteAddress(id: string) {
    setAddrError('');
    await api(`/api/twiggy/addresses/${id}`, { method: 'DELETE' }).catch((failure) =>
      setAddrError(message(failure)),
    );
    loadAddresses();
  }

  async function removeChat(id: string) {
    await api(`/api/genie/conversations/${id}`, { method: 'DELETE' }).catch((failure) =>
      setStatus(message(failure)),
    );
    loadChats();
  }

  const visibleChats = chats.filter(
    (c) => !chatQuery.trim() || c.title.toLowerCase().includes(chatQuery.trim().toLowerCase()),
  );

  return (
    <div className="surface-parchment min-h-dvh pb-14">
      <Header />
      <PageEnter>
        <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          {/* Culinary Identity Passport */}
          <section className="surface-obsidian relative overflow-hidden rounded-3xl border border-obsidian-line p-6 text-cream shadow-xl sm:p-8">
            <div
              className="dot-lattice pointer-events-none absolute inset-0 opacity-35"
              aria-hidden
            />
            <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-center gap-4">
                <CulinaryAvatar sigilId={sigil} name={profile?.name} size="lg" />
                <div>
                  <p className="font-mono text-[11px] font-semibold tracking-widest text-brass-bright uppercase">
                    Culinary Passport
                  </p>
                  <h1 className="mt-0.5 font-display text-2xl font-semibold text-cream sm:text-3xl">
                    {profile?.name || 'Your food rules'}
                  </h1>
                  {profile?.email && <p className="text-xs text-cream/65">{profile.email}</p>}
                  {profile && (
                    <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full border border-veg/40 bg-veg/20 px-2.5 py-0.5 font-semibold text-[#86efac]">
                        <ShieldCheck className="size-3" aria-hidden />
                        {profile.diet}
                      </span>
                      <span className="rounded-full border border-brass-bright/30 bg-obsidian-card px-2.5 py-0.5 text-cream/90">
                        {profile.city}
                      </span>
                      {profile.budget !== null && (
                        <span className="tabular-nums rounded-full border border-brass-bright/40 bg-brass-bright/15 px-2.5 py-0.5 font-semibold text-brass-bright">
                          Cap {rupee(profile.budget)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Personal Sigil Selector */}
              <div className="space-y-2">
                <p className="font-mono text-[10px] tracking-widest text-brass-bright uppercase">
                  Choose Your Culinary Emblem
                </p>
                <div className="flex flex-wrap gap-2">
                  {SIGILS.map((item) => {
                    const selected = item.id === sigil;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSigil(item.id)}
                        aria-pressed={selected}
                        title={`${item.name} — ${item.meaning}`}
                        className={cn(
                          'relative cursor-pointer rounded-full p-0.5 transition-transform hover:scale-105',
                          selected
                            ? 'ring-2 ring-brass-bright ring-offset-2 ring-offset-obsidian'
                            : 'opacity-75 hover:opacity-100',
                        )}
                      >
                        <CulinaryAvatar sigilId={item.id} size="sm" />
                        {selected && (
                          <span className="absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full bg-brass-bright text-obsidian">
                            <Check className="size-2.5" aria-hidden />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            {/* Left column: Food Rules */}
            <div className="space-y-6">
              <Card className="space-y-4 p-6">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-ink">Your food rules</h2>
                  <p className="mt-1 text-xs text-muted">
                    Enforced across Genie chat, restaurant search, menu browsing, and cart checks.
                  </p>
                </div>

                {profile && profile.unverifiable_allergens.length > 0 && (
                  <div className="flex items-start gap-2 rounded-xl border border-nonveg/35 bg-nonveg/8 p-3 text-xs font-medium text-nonveg">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <span>
                      Unverifiable allergens recorded ({profile.unverifiable_allergens.join(', ')}):
                      Genie blocks ordering until removed because menus do not carry tags for them.
                    </span>
                  </div>
                )}

                {food ? (
                  <form onSubmit={save} className="space-y-4">
                    <Field label="Display name">
                      <Input
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                      />
                    </Field>
                    <ProfileFields value={food} onChange={setFood} />
                    <Button type="submit" size="lg" className="w-full">
                      Save
                    </Button>
                    <p role="status" className="text-center text-sm font-medium text-veg">
                      {status}
                    </p>
                  </form>
                ) : (
                  <p className="text-sm text-muted">{status || 'Loading…'}</p>
                )}
              </Card>
            </div>

            {/* Right column: Saved Addresses + Past Chats */}
            <div className="space-y-6">
              {/* Saved Delivery Addresses */}
              <Card className="space-y-4 p-6">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-ink">
                      Delivery addresses
                    </h2>
                    <p className="text-xs text-muted">
                      Used to calculate ETA &amp; delivery drops.
                    </p>
                  </div>
                  <Button
                    size="small"
                    variant="outline"
                    onClick={() => setAddingAddr((open) => !open)}
                  >
                    <Plus className="size-3.5" aria-hidden />
                    {addingAddr ? 'Cancel' : 'Add'}
                  </Button>
                </div>

                {addingAddr && (
                  <form
                    onSubmit={createAddress}
                    className="space-y-3 rounded-2xl border border-line bg-cream/65 p-4"
                  >
                    <div className="grid grid-cols-2 gap-2.5">
                      <Field label="Label">
                        <Input
                          required
                          placeholder="Home / Office"
                          value={addrForm.label}
                          onChange={(event) =>
                            setAddrForm({ ...addrForm, label: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="City">
                        <select
                          className={inputClass}
                          value={addrForm.city}
                          onChange={(event) =>
                            setAddrForm({ ...addrForm, city: event.target.value })
                          }
                        >
                          {CITIES.map((city) => (
                            <option key={city}>{city}</option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <Field label="Street address">
                      <Input
                        required
                        minLength={3}
                        placeholder="Flat, building, road, landmark"
                        value={addrForm.line}
                        onChange={(event) => setAddrForm({ ...addrForm, line: event.target.value })}
                      />
                    </Field>
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={addrForm.is_default}
                        onChange={(event) =>
                          setAddrForm({ ...addrForm, is_default: event.target.checked })
                        }
                        className="accent-brand"
                      />
                      Set as default address
                    </label>
                    <Button type="submit" size="small" className="w-full">
                      Save address
                    </Button>
                  </form>
                )}

                {addrError && (
                  <p role="alert" className="text-xs font-medium text-nonveg">
                    {addrError}
                  </p>
                )}

                <ul className="space-y-2">
                  {addresses.map((addr) => (
                    <li
                      key={addr.id}
                      className="flex items-start gap-2.5 rounded-2xl border border-line bg-cream/45 p-3"
                    >
                      <MapPin className="mt-0.5 size-4 shrink-0 text-brass" aria-hidden />
                      <div className="min-w-0 flex-1 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink">{addr.label}</span>
                          {addr.is_default && (
                            <span className="rounded-full bg-brass-soft px-2 py-0.5 text-[10px] font-semibold text-brass">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-muted">
                          {addr.line}, {addr.city}
                        </p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        onClick={() => deleteAddress(addr.id)}
                        aria-label={`Delete address: ${addr.label}`}
                      >
                        <Trash2 className="size-3.5 text-muted" aria-hidden />
                      </Button>
                    </li>
                  ))}
                  {addresses.length === 0 && (
                    <li className="rounded-xl border border-dashed border-line p-3 text-xs text-muted">
                      Using default city centre coordinates (
                      {profile?.delivery_location.label ?? 'loading…'}).
                    </li>
                  )}
                </ul>
              </Card>

              {/* Conversation History */}
              <Card className="space-y-3 p-6">
                <div>
                  <h2 className="font-display text-xl font-semibold text-ink">Past chats</h2>
                  <p className="text-xs text-muted">
                    Deleted automatically 30 days after the last message.
                  </p>
                </div>

                {chats.length > 3 && (
                  <Input
                    value={chatQuery}
                    onChange={(event) => setChatQuery(event.target.value)}
                    placeholder="Filter past chats…"
                    aria-label="Filter past chats"
                  />
                )}

                <ul className="space-y-2">
                  {visibleChats.map((chat) => (
                    <li key={chat.id}>
                      <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-cream/45 px-3 py-2.5 transition-colors hover:border-brass/60">
                        <MessageSquare className="size-4 shrink-0 text-brass" aria-hidden />
                        <Link
                          href={`/?c=${chat.id}`}
                          className="min-w-0 flex-1 truncate text-sm font-medium text-ink hover:text-brand"
                        >
                          {chat.title}
                          <span className="block font-mono text-[10px] text-muted">
                            {new Date(chat.updated_at).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </Link>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8"
                          onClick={() => removeChat(chat.id)}
                          aria-label={`Delete chat: ${chat.title}`}
                        >
                          <Trash2 className="size-4 text-muted" aria-hidden />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>

                {visibleChats.length === 0 && (
                  <p className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted">
                    No chats yet.
                  </p>
                )}
              </Card>
            </div>
          </div>
        </main>
      </PageEnter>
    </div>
  );
}
