import { TornEdge } from '@/components/counter/paper-primitives';

export default function Loading() {
  return (
    <main className="counter-surface flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm shadow-slip-lg" aria-busy="true" aria-live="polite">
        <TornEdge position="top" tone="thermal" />
        <div className="border-x border-ink/25 bg-thermal px-6 py-6 text-ink">
          <p className="font-mono text-xs font-bold text-muted uppercase">Twiggy Genie Counter</p>
          <p className="mt-2 font-display text-2xl font-extrabold uppercase">
            Pulling up the slip…
          </p>
          <div className="mt-4 space-y-2">
            <div className="h-3 w-full bg-thermal-deep" />
            <div className="h-3 w-3/4 bg-thermal-deep" />
          </div>
        </div>
        <TornEdge position="bottom" tone="thermal" />
      </div>
    </main>
  );
}
