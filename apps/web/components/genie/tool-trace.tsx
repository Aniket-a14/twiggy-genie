import { Check, LoaderCircle, TriangleAlert } from 'lucide-react';
import type { Part } from '@/lib/use-chat';
import { cn } from '@/lib/utils';

const LABELS: Record<string, string> = {
  search_restaurants: 'Searching kitchens',
  get_menu: 'Reading menu',
  add_to_cart: 'Writing to bill',
  view_cart: 'Checking running bill',
  preview_order: 'Preparing final bill',
  place_order: 'Sending KOT to kitchen',
  track_order: 'Checking kitchen status',
  cancel_order: 'Cancelling ticket',
};

/** Waiter checklist line ticked off directly on the order pad. */
export function ToolStep({ part }: { part: Extract<Part, { kind: 'tool' }> }) {
  const running = part.status === 'running';
  const failed = part.status === 'error';

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-2 gap-y-1 border-l-2 bg-thermal/90 px-2.5 py-1.5 font-mono text-xs',
        running && 'border-ballpoint bg-bill-yellow/60 text-ink',
        failed && 'border-nonveg bg-bill-pink/75 text-nonveg',
        !running && !failed && 'border-veg text-ink',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex size-4 shrink-0 items-center justify-center border bg-thermal',
          running && 'border-ballpoint text-ballpoint',
          failed && 'border-nonveg text-nonveg',
          !running && !failed && 'border-veg text-veg',
        )}
      >
        {running ? (
          <LoaderCircle className="size-3 animate-spin" />
        ) : failed ? (
          <TriangleAlert className="size-3" />
        ) : (
          <Check className="size-3 stroke-[3]" />
        )}
      </span>
      <span className="font-bold text-ink">{LABELS[part.tool] ?? part.tool}</span>
      <code className="border border-ink/25 bg-thermal-deep px-1.5 py-0.5 text-[11px] font-bold text-ink">
        {part.tool}
      </code>
      {part.summary && <span className="min-w-0 truncate text-muted">{part.summary}</span>}
    </div>
  );
}
