import { Check, LoaderCircle, TriangleAlert } from 'lucide-react';
import type { Part } from '@/lib/use-chat';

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
  const Icon =
    part.status === 'running' ? LoaderCircle : part.status === 'error' ? TriangleAlert : Check;
  return (
    <p className="flex items-center gap-2 text-xs text-muted">
      <Icon
        aria-hidden
        className={`size-3.5 shrink-0 ${part.status === 'running' ? 'animate-spin' : ''}`}
      />
      <span className="font-medium">{LABELS[part.tool] ?? part.tool}</span>
      <code className="rounded bg-brand-soft px-1">{part.tool}</code>
      <span className="truncate">{part.summary}</span>
    </p>
  );
}
