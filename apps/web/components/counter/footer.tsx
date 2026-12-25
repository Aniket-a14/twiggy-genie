import Link from 'next/link';
import { cn } from '@/lib/utils';

export function CounterFooter({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        'border-t-2 border-counter-edge bg-counter-deep px-4 py-4 text-xs text-board-text/80',
        className,
      )}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 font-mono">
        <p>TWIGGY GENIE COUNTER · BENGALURU · MUMBAI · DELHI · HYDERABAD · CHENNAI · PUNE</p>
        <div className="flex items-center gap-4">
          <Link
            href="/credits"
            className="underline decoration-board-rate/70 underline-offset-4 hover:text-board-rate"
          >
            Photo credits
          </Link>
        </div>
      </div>
    </footer>
  );
}
