'use client';

import type { Cart } from '@twiggy/contracts';
import { useCallback, useEffect, useState } from 'react';
import { api, message } from '@/lib/api';

export function useCart() {
  const [cart, setCart] = useState<Cart>();
  const [error, setError] = useState('');

  const refresh = useCallback(() => {
    api<Cart>('/api/twiggy/cart')
      .then(setCart)
      .catch((failure) => setError(message(failure)));
  }, []);
  useEffect(refresh, [refresh]);

  /** The server applies every rule; a refusal comes back as a message to show. */
  const change = useCallback(async (dishId: string, quantity: number, mode: 'add' | 'set') => {
    setError('');
    try {
      setCart(
        await api<Cart>('/api/twiggy/cart/items', {
          body: { dish_id: dishId, quantity, mode },
        }),
      );
    } catch (failure) {
      setError(message(failure));
    }
  }, []);

  const clear = useCallback(async () => {
    setError('');
    try {
      setCart(await api<Cart>('/api/twiggy/cart', { method: 'DELETE' }));
    } catch (failure) {
      setError(message(failure));
    }
  }, []);

  const removeFriend = useCallback(
    async (friendId: string, dishId: string) => {
      setError('');
      try {
        await api(`/api/twiggy/cart/group-items/${friendId}/${dishId}`, { method: 'DELETE' });
        refresh();
      } catch (failure) {
        setError(message(failure));
      }
    },
    [refresh],
  );

  return { cart, error, refresh, change, clear, removeFriend };
}
