import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const variants = cva(
  'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[2px] font-mono font-bold transition-colors duration-150 active:translate-y-[1px] disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        primary:
          'border-2 border-stamp-dark bg-stamp text-thermal shadow-slip-sm hover:bg-stamp-dark',
        yellow:
          'border-2 border-ink bg-bill-yellow text-ink shadow-slip-sm hover:bg-[#efe28c]',
        dark: 'border-2 border-ink bg-board text-board-text shadow-slip-sm hover:bg-counter-deep',
        outline:
          'border border-ink/45 bg-thermal text-ink shadow-slip-sm hover:border-ink hover:bg-bill-yellow',
        'outline-dark':
          'border border-board-text/45 bg-counter-deep text-board-text hover:border-board-rate hover:bg-counter',
        ghost: 'text-ink hover:bg-thermal-deep',
        danger:
          'border border-nonveg bg-bill-pink text-nonveg hover:bg-[#efc3bf]',
      },
      size: {
        lg: 'h-11 px-5 text-sm',
        default: 'h-9 px-4 text-xs sm:text-sm',
        small: 'h-8 px-3 text-xs',
        icon: 'size-8',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);

export function Button({
  className,
  variant,
  size,
  type = 'button',
  ...props
}: ComponentProps<'button'> & VariantProps<typeof variants>) {
  return <button type={type} className={cn(variants({ variant, size }), className)} {...props} />;
}
