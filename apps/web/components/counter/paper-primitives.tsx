import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type PaperTone = 'thermal' | 'yellow' | 'pink' | 'kraft';

const TONE_FILL: Record<PaperTone, string> = {
  thermal: '#f4f6f8',
  yellow: '#f7eea8',
  pink: '#f6d8d6',
  kraft: '#caa87c',
};

/**
 * Serrated torn paper edge (top or bottom of a thermal KOT or bill slip).
 * Rendered as an inline SVG repeating zigzag — crisp at all DPRs, zero external assets.
 */
export function TornEdge({
  position,
  tone = 'thermal',
  className,
}: {
  position: 'top' | 'bottom';
  tone?: PaperTone;
  className?: string;
}) {
  const fill = TONE_FILL[tone];
  // 24 sharp teeth across a 240px viewBox; stretches cleanly with preserveAspectRatio="none"
  const teethCount = 24;
  const step = 240 / teethCount;
  const points: string[] = [];

  if (position === 'top') {
    points.push('0,8');
    for (let i = 0; i < teethCount; i++) {
      const x1 = i * step + step * 0.5;
      const x2 = (i + 1) * step;
      points.push(`${x1},1`, `${x2},8`);
    }
    points.push('240,8');
  } else {
    points.push('0,0');
    for (let i = 0; i < teethCount; i++) {
      const x1 = i * step + step * 0.5;
      const x2 = (i + 1) * step;
      points.push(`${x1},7`, `${x2},0`);
    }
    points.push('240,0');
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 8"
      preserveAspectRatio="none"
      className={cn('block h-2 w-full shrink-0 select-none', className)}
    >
      <polygon points={points.join(' ')} fill={fill} />
    </svg>
  );
}

/**
 * Perforated tear line across a bill or KOT slip, with semi-circle side notches
 * punched out to reveal the bottle-green laminate counter behind.
 */
export function Perforation({
  notchClass = 'bg-counter',
  lineClass = 'border-ink/30',
  bleedClass = '-mx-4 sm:-mx-7',
  className,
}: {
  notchClass?: string;
  lineClass?: string;
  bleedClass?: string;
  className?: string;
}) {
  return (
    <div
      className={cn('relative flex items-center py-2.5', bleedClass, className)}
      aria-hidden="true"
    >
      <span
        className={cn(
          'size-4 -translate-x-1/2 shrink-0 rounded-full border-r border-ink/25',
          notchClass,
        )}
      />
      <div className={cn('w-full border-t border-dashed', lineClass)} />
      <span
        className={cn(
          'size-4 translate-x-1/2 shrink-0 rounded-full border-l border-ink/25',
          notchClass,
        )}
      />
    </div>
  );
}

/**
 * Uneven rubber stamp in violet-red, veg green, or blue-black ink.
 */
export function RubberStamp({
  children,
  tone = 'stamp',
  rotate = '-3.5deg',
  slam = false,
  className,
}: {
  children: ReactNode;
  tone?: 'stamp' | 'veg' | 'ink' | 'nonveg';
  rotate?: string;
  slam?: boolean;
  className?: string;
}) {
  const toneClass = {
    stamp: 'border-stamp text-stamp',
    veg: 'border-veg text-veg',
    ink: 'border-ink text-ink',
    nonveg: 'border-nonveg text-nonveg',
  }[tone];

  return (
    <span
      style={slam ? undefined : { transform: `rotate(${rotate})` }}
      className={cn(
        'stamp-ink inline-block rounded-[2px] px-2.5 py-0.5 font-display text-xs leading-none font-extrabold tracking-wider uppercase select-none',
        toneClass,
        slam && 'animate-stamp-slam',
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * Flat matte masking tape strip with jagged torn ends to hold down photographs or chits.
 */
export function MaskingTape({
  rotate = '-4deg',
  className,
}: {
  rotate?: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      style={{ transform: `rotate(${rotate})` }}
      className={cn(
        'pointer-events-none inline-block h-4 w-16 border-y border-[#cbbd90] bg-tape/90 shadow-slip-sm',
        className,
      )}
    />
  );
}

/**
 * Bill-book ruled line with dot leader between label and right-aligned tabular amount.
 */
export function BillRow({
  label,
  value,
  bold = false,
  muted = false,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  bold?: boolean;
  muted?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-baseline gap-2 font-mono text-xs sm:text-[13px]',
        bold && 'text-sm font-bold text-ink sm:text-[15px]',
        muted && 'text-muted',
        className,
      )}
    >
      <span className="shrink-0">{label}</span>
      <span aria-hidden="true" className="min-w-4 flex-1 border-b border-dotted border-ink/35" />
      <span className="shrink-0 tabular-nums">{value}</span>
    </div>
  );
}

/**
 * Original SVG of the steel counter order spike (spindle) with impaled folded chits.
 */
export function OrderSpikeIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 64"
      fill="none"
      className={cn('h-12 w-9 shrink-0', className)}
    >
      {/* Steel spindle needle */}
      <path d="M24 5L26 48H22L24 5Z" fill="#B7C2CC" stroke="#121C2B" strokeWidth="1.5" />
      {/* Impaled yellow chit */}
      <polygon points="11,30 37,26 39,34 13,38" fill="#F7EEA8" stroke="#121C2B" strokeWidth="1.4" />
      {/* Impaled thermal white chit */}
      <polygon points="9,39 38,37 37,45 10,46" fill="#F4F6F8" stroke="#121C2B" strokeWidth="1.4" />
      {/* Spindle tip showing above chits */}
      <path d="M24 5L25.4 28H22.6L24 5Z" fill="#D5DEE6" stroke="#121C2B" strokeWidth="1.2" />
      {/* Riveted steel circular base plate */}
      <ellipse cx="24" cy="52" rx="18" ry="6" fill="#6F7D89" stroke="#121C2B" strokeWidth="1.6" />
      <ellipse cx="24" cy="50.5" rx="14" ry="4" fill="#9AA7B2" stroke="#121C2B" strokeWidth="1.2" />
      <circle cx="24" cy="50" r="2.5" fill="#121C2B" />
    </svg>
  );
}

/**
 * Plain mono spice-heat label for menu sheets and dish slips.
 */
export function SpiceMeter({ level, compact = false }: { level: number; compact?: boolean }) {
  const clamped = Math.max(0, Math.min(5, Math.round(level)));
  const label =
    clamped === 0
      ? 'No heat'
      : clamped <= 2
        ? 'Mild'
        : clamped === 3
          ? 'Medium spice'
          : clamped === 4
            ? 'Hot'
            : 'Extra hot';

  if (clamped === 0) return null;

  return (
    <span
      className={cn(
        'inline-flex items-center font-mono text-[11px] font-bold whitespace-nowrap',
        clamped >= 4 ? 'text-nonveg' : clamped === 3 ? 'text-stamp' : 'text-muted',
      )}
      title={label}
    >
      <span className="sr-only">{`Spice level ${clamped} of 5, ${label}. `}</span>
      {compact ? `Spice ${clamped}/5` : `${label} (${clamped}/5)`}
    </span>
  );
}
