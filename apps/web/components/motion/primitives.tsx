'use client';

import { Flame } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function PageEnter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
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
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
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
      ? 'Sweet / No heat'
      : clamped <= 2
        ? 'Mild warmth'
        : clamped === 3
          ? 'Medium spice'
          : clamped === 4
            ? 'Fiery'
            : 'Extra fiery';

  if (clamped === 0) return null;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 text-xs font-medium',
        clamped >= 4 ? 'text-nonveg' : clamped === 3 ? 'text-brand' : 'text-brass',
      )}
      title={label}
    >
      <Flame className="size-3 fill-current" aria-hidden />
      <span className="sr-only">{`Spice level ${clamped} of 5, ${label}. `}</span>
      {compact ? (
        <span>{clamped}/5</span>
      ) : (
        <span>{clamped >= 4 ? 'Fiery' : clamped === 3 ? 'Spicy' : 'Mild'}</span>
      )}
    </span>
  );
}
