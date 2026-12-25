import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const inputClass =
  'h-10 w-full rounded-[2px] border border-ink/40 bg-thermal px-3 font-sans text-sm text-ink transition-colors placeholder:text-muted/85 hover:border-ink/70 focus:border-ink focus:bg-white focus:outline-none';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(inputClass, className)} {...props} />;
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the control is passed in as children.
    <label className="block space-y-1">
      <span className="font-mono text-xs font-bold text-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn('rounded-[2px] border border-ink/30 bg-thermal p-5 shadow-slip', className)}
      {...props}
    />
  );
}
