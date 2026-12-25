'use client';

import { RotateCcw, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="surface-parchment flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl border border-nonveg/30 bg-nonveg/10 text-nonveg">
        <TriangleAlert className="size-6" aria-hidden />
      </span>
      <h1 className="mt-5 font-display text-3xl font-semibold text-ink">
        Something went sideways in the kitchen
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        {error.message || 'An unexpected error interrupted your session. Try reloading this view.'}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={reset}>
          <RotateCcw className="size-4" aria-hidden />
          Try again
        </Button>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-full border border-line bg-card px-5 text-sm font-semibold text-ink hover:border-brass"
        >
          Return home
        </Link>
      </div>
    </main>
  );
}
