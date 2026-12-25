import { cn } from '@/lib/utils';

const COLOURS = { veg: 'text-veg', egg: 'text-egg', nonveg: 'text-nonveg' };
const NAMES = { veg: 'Vegetarian', egg: 'Contains egg', nonveg: 'Non-vegetarian' };

/** The familiar boxed dot used on Indian food labels. */
export function VegMark({ type }: { type: keyof typeof COLOURS }) {
  return (
    <span
      role="img"
      aria-label={NAMES[type]}
      className={cn(
        'inline-flex size-3.5 shrink-0 items-center justify-center border border-current',
        COLOURS[type],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
    </span>
  );
}
