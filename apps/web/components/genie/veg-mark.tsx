import { cn } from '@/lib/utils';

const COLOURS = { veg: 'text-veg', egg: 'text-egg', nonveg: 'text-nonveg' };
const NAMES = { veg: 'Vegetarian', egg: 'Contains egg', nonveg: 'Non-vegetarian' };
const SHORT = { veg: 'Veg', egg: 'Egg', nonveg: 'Non-veg' };

/** The familiar boxed dot used on Indian food labels. */
export function VegMark({
  type,
  showLabel = false,
  className,
}: {
  type: keyof typeof COLOURS;
  showLabel?: boolean;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-1.5', className)}>
      <span
        role="img"
        aria-label={NAMES[type]}
        title={NAMES[type]}
        className={cn(
          'inline-flex size-4 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] border-current bg-card',
          COLOURS[type],
        )}
      >
        <span className="size-1.5 rounded-full bg-current" />
      </span>
      {showLabel && (
        <span className={cn('text-xs font-semibold', COLOURS[type])}>{SHORT[type]}</span>
      )}
    </span>
  );
}
