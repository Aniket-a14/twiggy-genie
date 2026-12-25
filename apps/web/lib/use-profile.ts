'use client';

import type { Profile, ProfileUpdate } from '@twiggy/contracts';
import { useCallback, useEffect, useState } from 'react';
import { api, message } from '@/lib/api';

export function useProfile() {
  const [profile, setProfile] = useState<Profile>();
  const [error, setError] = useState('');

  const refresh = useCallback(() => {
    api<Profile>('/api/twiggy/profile')
      .then((found) => setProfile(found))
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

  return { profile, error, refresh, update };
}
