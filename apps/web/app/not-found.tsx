import Link from 'next/link';
import { Perforation, RubberStamp, TornEdge } from '@/components/counter/paper-primitives';

export default function NotFound() {
  return (
    <main className="counter-surface flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md shadow-slip-lg">
        <TornEdge position="top" tone="thermal" />
        <div className="overflow-x-clip border-x border-ink/25 bg-thermal px-6 py-6 text-ink">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-muted">TICKET #404</span>
            <RubberStamp tone="stamp" rotate="4deg">
              NOT ON MENU
            </RubberStamp>
          </div>
          <h1 className="mt-3 font-display text-4xl font-extrabold uppercase">No slip here</h1>
          <p className="mt-2 text-sm text-muted">
            That page is not on this counter. Go back to Genie or browse restaurants.
          </p>
          <Perforation bleedClass="-mx-6" />
          <div className="mt-2 flex flex-wrap gap-2.5">
            <Link
              href="/"
              className="inline-flex h-9 items-center rounded-[2px] border-2 border-stamp-dark bg-stamp px-4 font-mono text-xs font-bold text-thermal shadow-slip-sm hover:bg-stamp-dark"
            >
              Back to Genie
            </Link>
            <Link
              href="/explore"
              className="inline-flex h-9 items-center rounded-[2px] border border-ink/45 bg-thermal px-4 font-mono text-xs font-bold text-ink shadow-slip-sm hover:bg-bill-yellow"
            >
              Browse restaurants
            </Link>
          </div>
        </div>
        <TornEdge position="bottom" tone="thermal" />
      </div>
    </main>
  );
}
