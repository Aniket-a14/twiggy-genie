import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export const inputClass =
  'h-11 w-full rounded-xl border border-line bg-card px-3.5 text-sm text-ink transition-colors placeholder:text-muted/80 hover:border-brass/50 focus:border-brand focus:outline-none';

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
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold tracking-wide text-ink/90 uppercase">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-line bg-card p-5 shadow-[0_10px_30px_-20px_rgba(26,20,16,0.22)]',
        className,
      )}
      {...props}
    />
  );
}
