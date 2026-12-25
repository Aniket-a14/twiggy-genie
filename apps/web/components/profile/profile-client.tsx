'use client';

import type { Conversation } from '@twiggy/contracts';
import { CITIES } from '@twiggy/contracts/vocabulary';
import { AlertTriangle, MapPin, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { CounterFooter } from '@/components/counter/footer';
import {
  MaskingTape,
  OrderSpikeIcon,
  Perforation,
  RubberStamp,
  TornEdge,
} from '@/components/counter/paper-primitives';
import { Header } from '@/components/header';
import { ConnectAssistant } from '@/components/profile/connect-assistant';
import { type FoodProfile, ProfileFields } from '@/components/profile-fields';
import { Button } from '@/components/ui/button';
import { Field, Input, inputClass } from '@/components/ui/field';
import { api, message } from '@/lib/api';
import { useProfile } from '@/lib/use-profile';
import { rupee } from '@/lib/utils';

type Summary = Pick<Conversation, 'id' | 'title' | 'updated_at'>;

interface SavedAddress {
  id: string;
  label: string;
  line: string;
  city: string;
  is_default: boolean;
}

const DIET_NAMES: Record<string, string> = {
  veg: 'Vegetarian',
  jain: 'Jain',
  eggetarian: 'Eggetarian',
  nonveg: 'Non-vegetarian',
};

export function ProfileClient() {
  const { profile, update: updateProfile } = useProfile();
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

  const defaultAddr = addresses.find((a) => a.is_default) ?? addresses[0];
  const allSavedAllergens = profile
    ? [...profile.allergens, ...profile.unverifiable_allergens]
    : [];

  return (
    <div className="counter-surface flex min-h-dvh flex-col text-ink">
      <Header />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-3 py-6 sm:px-6 sm:py-8">
        {/* Regular Customer Khata (Account Card) — No avatar picture; name written directly on card */}
        <section
          aria-labelledby="khata-heading"
          className="relative rounded-[2px] border-2 border-ink bg-bill-yellow p-5 text-ink shadow-slip-lg sm:p-6"
        >
          <MaskingTape rotate="-2.5deg" className="absolute -top-2 right-8 z-10" />

          <div className="flex flex-wrap items-center justify-between gap-2 border-y-2 border-ink py-1.5 font-mono text-[11px] font-bold text-ink">
            <span>CUSTOMER KHATA</span>
            <span>ACCOUNT ON FILE</span>
          </div>

          <div className="mt-4 flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink pb-3.5">
            <div className="min-w-0">
              <h1
                id="khata-heading"
                className="font-display text-4xl leading-none font-extrabold text-ink uppercase sm:text-5xl"
              >
                {profile?.name || 'Customer account'}
              </h1>
              {profile?.email && (
                <p className="mt-1 break-all font-hand text-lg leading-snug text-ballpoint">
                  {profile.email}
                </p>
              )}
            </div>

            <RubberStamp tone="ink" rotate="3deg">
              KHATA ACTIVE
            </RubberStamp>
          </div>

          {/* Written summary rows — nothing truncated */}
          {profile ? (
            <dl className="mt-4 grid gap-3 font-mono text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-[2px] border border-ink/35 bg-thermal/85 p-2.5">
                <dt className="text-[10px] font-bold text-muted uppercase">Diet</dt>
                <dd className="mt-1 text-sm font-bold text-veg">
                  {DIET_NAMES[profile.diet] ?? profile.diet}
                </dd>
              </div>

              <div className="rounded-[2px] border border-ink/35 bg-thermal/85 p-2.5">
                <dt className="text-[10px] font-bold text-muted uppercase">Allergies blocked</dt>
                <dd
                  className={
                    allSavedAllergens.length > 0
                      ? 'mt-1 text-sm font-bold text-nonveg'
                      : 'mt-1 text-sm font-bold text-ink'
                  }
                >
                  {allSavedAllergens.length > 0
                    ? allSavedAllergens.join(', ').replaceAll('_', ' ')
                    : 'None set'}
                </dd>
              </div>

              <div className="rounded-[2px] border border-ink/35 bg-thermal/85 p-2.5">
                <dt className="text-[10px] font-bold text-muted uppercase">Budget cap</dt>
                <dd className="mt-1 text-sm font-bold text-ink tabular-nums">
                  {profile.budget !== null ? rupee(profile.budget) : 'No limit'}
                </dd>
              </div>

              <div className="rounded-[2px] border border-ink/35 bg-thermal/85 p-2.5">
                <dt className="text-[10px] font-bold text-muted uppercase">City &amp; Address</dt>
                <dd className="mt-1 text-sm font-bold text-ink">{profile.city}</dd>
                <dd className="mt-0.5 text-[11px] text-muted">
                  {defaultAddr
                    ? `${defaultAddr.label}: ${defaultAddr.line}`
                    : profile.delivery_location.label}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-4 font-mono text-xs text-ink/75">Loading account card…</p>
          )}
        </section>

        <ConnectAssistant />

        {/* Two-column Ledger: Food Rules Form + Delivery Addresses & Past Chats */}
        <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Left: Food Rules Slip */}
          <section className="min-w-0 shadow-slip-lg" aria-labelledby="food-rules-heading">
            <TornEdge position="top" tone="thermal" />
            <div className="overflow-x-clip border-x border-ink/25 bg-thermal px-4 pt-3 pb-6 sm:px-6 sm:pt-4">
              <div className="border-b-2 border-ink pb-2.5">
                <h2
                  id="food-rules-heading"
                  className="font-display text-3xl leading-none font-extrabold text-ink uppercase"
                >
                  Your food rules
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Checked on the server across Genie chat, Explore, restaurant menus and your bill.
                </p>
              </div>

              {profile && profile.unverifiable_allergens.length > 0 && (
                <div className="mt-4 flex items-start gap-2 rounded-[2px] border-2 border-nonveg bg-bill-pink p-3 font-mono text-xs font-bold text-nonveg">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Unverifiable allergens recorded ({profile.unverifiable_allergens.join(', ')}):
                    ordering stays blocked until removed because menus do not carry tags for them.
                  </span>
                </div>
              )}

              <div className="mt-4">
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
                    {status && (
                      <p role="status" className="text-center font-mono text-xs font-bold text-veg">
                        {status}
                      </p>
                    )}
                  </form>
                ) : (
                  <p className="font-mono text-xs text-muted">{status || 'Loading…'}</p>
                )}
              </div>
            </div>
            <TornEdge position="bottom" tone="thermal" />
          </section>

          {/* Right: Delivery Addresses + Past Chats on the Spike */}
          <div className="min-w-0 space-y-6">
            {/* Delivery Addresses */}
            <section
              aria-labelledby="addresses-heading"
              className="rounded-[2px] border border-ink/35 bg-thermal p-5 shadow-slip"
            >
              <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-ink pb-2.5">
                <div>
                  <h2
                    id="addresses-heading"
                    className="font-display text-2xl leading-none font-extrabold text-ink uppercase"
                  >
                    Delivery addresses
                  </h2>
                  <p className="mt-1 text-xs text-muted">Used to calculate ETA and drop-off.</p>
                </div>
                <Button
                  size="small"
                  variant="outline"
                  onClick={() => setAddingAddr((open) => !open)}
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  {addingAddr ? 'Cancel' : 'Add'}
                </Button>
              </div>

              {addingAddr && (
                <form
                  onSubmit={createAddress}
                  className="mt-4 space-y-3 rounded-[2px] border border-bill-yellow-line bg-bill-yellow/70 p-4"
                >
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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
                        onChange={(event) => setAddrForm({ ...addrForm, city: event.target.value })}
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
                  <label className="flex cursor-pointer items-center gap-2 font-mono text-xs font-bold text-ink">
                    <input
                      type="checkbox"
                      checked={addrForm.is_default}
                      onChange={(event) =>
                        setAddrForm({ ...addrForm, is_default: event.target.checked })
                      }
                      className="accent-stamp"
                    />
                    <span>Set as default address</span>
                  </label>
                  <Button type="submit" size="small" className="w-full">
                    Save address
                  </Button>
                </form>
              )}

              {addrError && (
                <p
                  role="alert"
                  className="mt-3 rounded-[2px] border border-nonveg bg-bill-pink px-3 py-2 font-mono text-xs font-bold text-nonveg"
                >
                  {addrError}
                </p>
              )}

              <ul className="mt-4 divide-y divide-dashed divide-ink/30">
                {addresses.map((addr) => (
                  <li key={addr.id} className="flex items-start gap-2.5 py-2.5 first:pt-0">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-ink" aria-hidden="true" />
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-ink">{addr.label}</span>
                        {addr.is_default && (
                          <span className="border border-ink/40 bg-bill-yellow px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-ink uppercase">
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
                      variant="outline"
                      className="size-7 shrink-0"
                      onClick={() => deleteAddress(addr.id)}
                      aria-label={`Delete address: ${addr.label}`}
                    >
                      <Trash2 className="size-3.5 text-ink" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
                {addresses.length === 0 && (
                  <li className="border border-dashed border-ink/30 bg-thermal-deep/55 p-3 font-mono text-xs text-muted">
                    Using default city centre coordinates (
                    {profile?.delivery_location.label ?? 'loading…'}).
                  </li>
                )}
              </ul>
            </section>

            {/* Past Chats on the Spike */}
            <section
              aria-labelledby="past-chats-heading"
              className="rounded-[2px] border border-ink/35 bg-thermal p-5 shadow-slip"
            >
              <div className="flex items-center gap-3 border-b-2 border-ink pb-2.5">
                <OrderSpikeIcon className="h-10 w-8" />
                <div>
                  <h2
                    id="past-chats-heading"
                    className="font-display text-2xl leading-none font-extrabold text-ink uppercase"
                  >
                    Past chats
                  </h2>
                  <p className="mt-0.5 font-mono text-[11px] text-muted">
                    Cleared automatically 30 days after the last message.
                  </p>
                </div>
              </div>

              {chats.length > 3 && (
                <div className="mt-3">
                  <Input
                    value={chatQuery}
                    onChange={(event) => setChatQuery(event.target.value)}
                    placeholder="Filter past chats…"
                    aria-label="Filter past chats"
                  />
                </div>
              )}

              <Perforation bleedClass="-mx-5" />

              {visibleChats.length === 0 ? (
                <div className="kraft-paper rounded-[2px] border border-dashed border-kraft-dark/70 p-4 text-center text-xs text-ink">
                  <p className="font-hand text-base font-bold">No chats on the spike yet.</p>
                </div>
              ) : (
                <ul className="space-y-2">
                  {visibleChats.map((chat) => (
                    <li
                      key={chat.id}
                      className="flex items-center gap-2.5 rounded-[2px] border border-ink/30 bg-thermal-deep/45 px-3 py-2 transition-colors hover:bg-bill-yellow/65"
                    >
                      <span
                        aria-hidden="true"
                        className="size-2 shrink-0 rounded-full border border-ink/45 bg-counter"
                      />
                      <Link
                        href={`/?c=${chat.id}`}
                        className="min-w-0 flex-1 truncate font-mono text-xs font-bold text-ink hover:text-stamp"
                      >
                        {chat.title}
                        <span className="mt-0.5 block text-[10px] font-normal text-muted">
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
                        variant="outline"
                        className="size-7 shrink-0"
                        onClick={() => removeChat(chat.id)}
                        aria-label={`Delete chat: ${chat.title}`}
                      >
                        <Trash2 className="size-3.5 text-ink" aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </main>

      <CounterFooter />
    </div>
  );
}
