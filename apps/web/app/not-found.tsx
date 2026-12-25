import { Compass, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="surface-obsidian flex min-h-dvh flex-col items-center justify-center px-4 text-center text-cream">
      <span className="flex size-14 items-center justify-center rounded-full border border-brass-bright/40 bg-obsidian-card text-brass-bright">
        <Sparkles className="size-6" aria-hidden />
      </span>
      <p className="mt-5 font-mono text-xs tracking-widest text-brass-bright uppercase">
        404 · Table Not Found
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-cream sm:text-5xl">
        This kitchen door is closed.
      </h1>
      <p className="mt-3 max-w-md text-sm text-cream/75">
        The page you asked for does not exist. Head back to Genie or browse open kitchens.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          <Sparkles className="size-4" aria-hidden />
          Back to Genie
        </Link>
        <Link
          href="/explore"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-brass-bright/40 px-6 text-sm font-medium text-cream hover:border-brass-bright"
        >
          <Compass className="size-4" aria-hidden />
          Explore kitchens
        </Link>
      </div>
    </main>
  );
}
