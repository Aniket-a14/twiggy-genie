'use client';

import { RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { Perforation, RubberStamp, TornEdge } from '@/components/counter/paper-primitives';
import { Button } from '@/components/ui/button';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="counter-surface flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md shadow-slip-lg">
        <TornEdge position="top" tone="pink" />
        <div className="overflow-x-clip border-x border-nonveg/40 bg-bill-pink px-6 py-6 text-ink">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-nonveg">SLIP JAMMED</span>
            <RubberStamp tone="nonveg" rotate="-4deg">
              VOID SLIP
            </RubberStamp>
          </div>
          <h1 className="mt-3 font-display text-3xl font-extrabold uppercase">
            Something broke at the counter
          </h1>
          <p className="mt-2 text-sm text-ink/85">
            {error.message || 'The ticket did not finish printing. Try reloading this slip.'}
          </p>
          <Perforation bleedClass="-mx-6" notchClass="bg-counter" lineClass="border-nonveg/35" />
          <div className="mt-2 flex flex-wrap gap-2.5">
            <Button onClick={reset}>
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Try again
            </Button>
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-[2px] border border-ink/45 bg-thermal px-4 font-mono text-xs font-bold text-ink shadow-slip-sm hover:bg-bill-yellow"
            >
              Back to counter
            </Link>
          </div>
        </div>
        <TornEdge position="bottom" tone="pink" />
      </div>
    </main>
  );
}
