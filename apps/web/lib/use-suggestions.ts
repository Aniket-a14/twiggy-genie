'use client';

import type { Suggestions } from '@twiggy/contracts';
import { useEffect, useState } from 'react';
import { api } from './api';

export function useSuggestions(): Suggestions | undefined {
  const [suggestions, setSuggestions] = useState<Suggestions>();

  useEffect(() => {
    api<Suggestions>('/api/genie/suggestions')
      .then(setSuggestions)
      .catch(() => undefined);
  }, []);

  return suggestions;
}
