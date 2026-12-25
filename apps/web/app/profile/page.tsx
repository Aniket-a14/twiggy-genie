'use client';

import type { Conversation, Profile } from '@twiggy/contracts';
import { Trash2 } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Header } from '@/components/header';
import { type FoodProfile, ProfileFields } from '@/components/profile-fields';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/field';
import { api, message } from '@/lib/api';

type Summary = Pick<Conversation, 'id' | 'title' | 'updated_at'>;

export default function ProfilePage() {
  const [food, setFood] = useState<FoodProfile>();
  const [chats, setChats] = useState<Summary[]>([]);
  const [status, setStatus] = useState('');

  const loadChats = useCallback(() => {
    api<{ conversations: Summary[] }>('/api/genie/conversations')
      .then((found) => setChats(found.conversations))
      .catch((failure) => setStatus(message(failure)));
  }, []);

  useEffect(() => {
    api<Profile>('/api/twiggy/profile')
      .then((profile) =>
        setFood({
          diet: profile.diet,
          city: profile.city,
          allergens: [...profile.allergens, ...profile.unverifiable_allergens],
          budget: profile.budget === null ? '' : String(profile.budget),
        }),
      )
      .catch((failure) => setStatus(message(failure)));
    loadChats();
  }, [loadChats]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!food) return;
    setStatus('Saving…');
    try {
      await api('/api/twiggy/profile', {
        method: 'PATCH',
        body: { ...food, budget: food.budget ? Number(food.budget) : null },
      });
      setStatus('Saved');
    } catch (failure) {
      setStatus(message(failure));
    }
  }

  async function remove(id: string) {
    await api(`/api/genie/conversations/${id}`, { method: 'DELETE' }).catch((failure) =>
      setStatus(message(failure)),
    );
    loadChats();
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-md space-y-4 p-4">
        <h1 className="text-xl font-semibold">Your food rules</h1>
        <Card>
          {food ? (
            <form onSubmit={save} className="space-y-4">
              <ProfileFields value={food} onChange={setFood} />
              <Button type="submit" className="w-full">
                Save
              </Button>
              <p role="status" className="text-center text-sm text-muted">
                {status}
              </p>
            </form>
          ) : (
            <p className="text-muted">{status || 'Loading…'}</p>
          )}
        </Card>
        <h2 className="font-semibold">Past chats</h2>
        <p className="text-sm text-muted">Deleted automatically 30 days after the last message.</p>
        <ul className="space-y-2">
          {chats.map((chat) => (
            <li key={chat.id}>
              <Card className="flex items-center gap-2 p-3">
                <Link href={`/?c=${chat.id}`} className="min-w-0 flex-1 truncate text-sm">
                  {chat.title}
                </Link>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => remove(chat.id)}
                  aria-label={`Delete chat: ${chat.title}`}
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </Card>
            </li>
          ))}
        </ul>
        {chats.length === 0 && <p className="text-sm text-muted">No chats yet.</p>}
      </main>
    </>
  );
}
