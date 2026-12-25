'use client';

import type { Profile, ProfileUpdate } from '@twiggy/contracts';
import { useCallback, useEffect, useState } from 'react';
import { api, message } from '@/lib/api';
import { defaultSigilFor } from '@/lib/avatars';

const AVATAR_KEY = (userId: string) => `twiggy:sigil:${userId}`;

export function useProfile() {
  const [profile, setProfile] = useState<Profile>();
  const [sigil, setSigilState] = useState('lotus');
  const [error, setError] = useState('');

  const refresh = useCallback(() => {
    api<Profile>('/api/twiggy/profile')
      .then((found) => {
        setProfile(found);
        const saved =
          typeof window !== 'undefined'
            ? window.localStorage.getItem(AVATAR_KEY(found.user_id))
            : null;
        setSigilState(saved ?? defaultSigilFor(found.user_id));
      })
      .catch((failure) => setError(message(failure)));
  }, []);

  useEffect(refresh, [refresh]);

  const update = useCallback(async (patch: ProfileUpdate) => {
    setError('');
    const updated = await api<Profile>('/api/twiggy/profile', {
      method: 'PATCH',
      body: patch,
    });
    setProfile(updated);
    return updated;
  }, []);

  const setSigil = useCallback(
    (next: string) => {
      setSigilState(next);
      if (profile && typeof window !== 'undefined') {
        window.localStorage.setItem(AVATAR_KEY(profile.user_id), next);
      }
    },
    [profile],
  );

  return { profile, sigil, setSigil, error, refresh, update };
}
