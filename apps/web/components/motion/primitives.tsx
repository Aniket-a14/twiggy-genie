'use client';

import { MotionConfig, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function PageEnter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.2, 0.9, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.22, delay, ease: [0.2, 0.9, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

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
        'inline-flex items-center font-mono text-[11px] font-bold',
        clamped >= 4 ? 'text-nonveg' : clamped === 3 ? 'text-stamp' : 'text-muted',
      )}
      title={label}
    >
      <span className="sr-only">{`Spice level ${clamped} of 5, ${label}. `}</span>
      {compact ? `Spice ${clamped}/5` : `${label} (${clamped}/5)`}
    </span>
  );
}
