import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

const variants = cva(
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        primary:
          'bg-brand text-white shadow-[0_6px_20px_-6px_rgba(185,59,16,0.55)] hover:bg-brand-dark',
        brass:
          'bg-brass-bright text-obsidian font-semibold shadow-[0_8px_28px_-8px_rgba(224,178,99,0.55)] hover:bg-[#e8be74]',
        dark: 'bg-obsidian text-cream hover:bg-obsidian-soft',
        outline:
          'border border-line bg-card text-ink hover:border-brass/60 hover:bg-brass-soft/60',
        'outline-dark':
          'border border-brass-bright/35 bg-white/5 text-cream hover:border-brass-bright/70 hover:bg-white/10',
        ghost: 'text-ink hover:bg-cream-deep/75',
        danger: 'border border-nonveg/30 bg-nonveg/8 text-nonveg hover:bg-nonveg/15',
      },
      size: {
        lg: 'h-12 px-7 text-sm tracking-wide',
        default: 'h-10 px-5 text-sm',
        small: 'h-8 px-3.5 text-xs',
        icon: 'size-9',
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
