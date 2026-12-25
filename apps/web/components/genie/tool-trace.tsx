import { Check, LoaderCircle, TriangleAlert } from 'lucide-react';
import type { Part } from '@/lib/use-chat';
import { cn } from '@/lib/utils';

const LABELS: Record<string, string> = {
  search_restaurants: 'Searching restaurants',
  get_menu: 'Reading the menu',
  add_to_cart: 'Updating the cart',
  view_cart: 'Checking the cart',
  preview_order: 'Preparing the summary',
  place_order: 'Placing the order',
  track_order: 'Tracking the order',
  cancel_order: 'Cancelling the order',
};

export function ToolStep({ part }: { part: Extract<Part, { kind: 'tool' }> }) {
  const running = part.status === 'running';
  const failed = part.status === 'error';
  const Icon = running ? LoaderCircle : failed ? TriangleAlert : Check;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border px-3 py-2 text-xs',
        running && 'border-brass/40 bg-brass-soft/75 text-ink',
        failed && 'border-nonveg/35 bg-nonveg/8 text-nonveg',
        !running && !failed && 'border-line bg-card/85 text-muted',
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          'size-3.5 shrink-0',
          running && 'animate-spin text-brand',
          failed && 'text-nonveg',
          !running && !failed && 'text-veg',
        )}
      />
      <span className="font-semibold text-ink">{LABELS[part.tool] ?? part.tool}</span>
      <code className="rounded-md border border-line/80 bg-cream px-1.5 py-0.5 font-mono text-[11px] text-ink">
        {part.tool}
      </code>
      {part.summary && <span className="min-w-0 truncate text-muted">{part.summary}</span>}
    </div>
  );
}
