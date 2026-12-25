'use client';

import type { Cart } from '@twiggy/contracts';
import {
  AlertTriangle,
  Clock,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { VegMark } from '@/components/genie/veg-mark';
import { Button } from '@/components/ui/button';
import { dishImage } from '@/lib/art';
import { cn, rupee } from '@/lib/utils';

interface Props {
  cart: Cart | undefined;
  error: string;
  busy: boolean;
  onQuantity: (dishId: string, quantity: number) => void;
  onClear: () => void;
  onCheckout: () => void;
}

export function CartPanel({ cart, error, busy, onQuantity, onClear, onCheckout }: Props) {
  const alert = error && (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-nonveg/35 bg-nonveg/8 p-3 text-sm font-medium text-nonveg"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{error}</span>
    </div>
  );

  if (!cart) {
    return (
      <div className="space-y-3 p-5 text-sm text-muted">
        <div className="h-5 w-32 animate-pulse rounded bg-cream-deep" />
        <div className="h-16 w-full animate-pulse rounded-xl bg-cream-deep/70" />
        <p>{error || 'Loading your tray…'}</p>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center space-y-3 p-6 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl border border-line bg-cream text-brass">
          <ShoppingBag className="size-5" aria-hidden />
        </span>
        <div className="space-y-1">
          <p className="font-display text-base font-semibold text-ink">Your tray is empty</p>
          <p className="text-xs leading-relaxed text-muted">
            Ask Genie for a craving or add dishes from any kitchen menu.
          </p>
        </div>
        <Link
          href="/explore"
          className="inline-flex items-center rounded-full border border-line bg-cream px-4 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brass hover:bg-brass-soft"
        >
          Browse kitchens
        </Link>
        {alert}
      </div>
    );
  }

  const budgetRatio =
    cart.spending_limit && cart.spending_limit > 0
      ? Math.min(100, Math.round((cart.total / cart.spending_limit) * 100))
      : null;
  const overBudget = cart.spending_limit !== null && cart.total > cart.spending_limit;

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold tracking-widest text-brass uppercase">
            Live Order Tray
          </p>
          {cart.restaurant ? (
            <Link
              href={`/restaurants/${cart.restaurant.id}`}
              className="mt-0.5 block truncate font-display text-lg font-semibold text-ink hover:text-brand"
            >
              {cart.restaurant.name}
            </Link>
          ) : (
            <h2 className="mt-0.5 font-display text-lg font-semibold text-ink">Your cart</h2>
          )}
        </div>
        <Button size="icon" variant="ghost" onClick={onClear} aria-label="Empty the cart">
          <Trash2 className="size-4 text-muted" aria-hidden />
        </Button>
      </div>

      {/* Budget meter if user set a spending limit */}
      {cart.spending_limit !== null && budgetRatio !== null && (
        <div className="space-y-1.5 rounded-xl border border-line bg-cream/65 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-muted">Budget cap</span>
            <span
              className={cn('tabular-nums font-semibold', overBudget ? 'text-nonveg' : 'text-ink')}
            >
              {rupee(cart.total)} / {rupee(cart.spending_limit)}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-cream-deep">
            <div
              style={{ width: `${budgetRatio}%` }}
              className={cn(
                'h-full rounded-full transition-all duration-300',
                overBudget ? 'bg-nonveg' : budgetRatio > 85 ? 'bg-brass' : 'bg-veg',
              )}
            />
          </div>
        </div>
      )}

      {/* Line items */}
      <ul className="space-y-3">
        {cart.items.map((item) => (
          <li
            key={item.dish_id}
            className="flex items-start gap-2.5 rounded-xl border border-line/80 bg-cream/40 p-2.5"
          >
            <Image
              src={dishImage(item.name)}
              alt=""
              width={44}
              height={44}
              unoptimized
              className="size-11 shrink-0 rounded-lg bg-obsidian object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-1.5">
                <VegMark type={item.veg_type} className="mt-0.5" />
                <span className="text-sm leading-tight font-medium text-ink">{item.name}</span>
              </div>
              <span className="mt-1 block tabular-nums text-xs font-semibold text-muted">
                {rupee(item.line_total)}
              </span>
              {item.allergens.length > 0 && (
                <span className="mt-0.5 block text-[11px] text-muted">
                  Allergens: {item.allergens.join(', ').replaceAll('_', ' ')}
                </span>
              )}
              {item.blocked_by.map((reason) => (
                <span key={reason.code} className="mt-1 block text-xs font-semibold text-nonveg">
                  {reason.message}
                </span>
              ))}
            </div>

            <span className="flex shrink-0 items-center gap-1">
              <Button
                size="icon"
                variant="outline"
                className="size-7"
                onClick={() => onQuantity(item.dish_id, item.quantity - 1)}
                aria-label={`One less ${item.name}`}
              >
                <Minus className="size-3" aria-hidden />
              </Button>
              <span className="w-5 text-center tabular-nums text-xs font-bold">
                {item.quantity}
              </span>
              <Button
                size="icon"
                variant="outline"
                className="size-7"
                onClick={() => onQuantity(item.dish_id, item.quantity + 1)}
                aria-label={`One more ${item.name}`}
              >
                <Plus className="size-3" aria-hidden />
              </Button>
            </span>
          </li>
        ))}
      </ul>

      {/* Itemized rupee receipt */}
      <dl className="space-y-1.5 border-t border-dashed border-line pt-3 text-sm">
        {[
          ['Food', cart.subtotal],
          ['Delivery', cart.delivery_fee],
          ['Tax', cart.tax],
        ].map(([label, amount]) => (
          <div key={label} className="flex justify-between text-muted">
            <dt>{label}</dt>
            <dd className="tabular-nums">{rupee(amount as number)}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-ink">
          <dt>Total</dt>
          <dd className="tabular-nums text-brand-dark">{rupee(cart.total)}</dd>
        </div>
      </dl>

      {cart.eta_minutes !== null && (
        <div className="space-y-1 rounded-xl bg-cream/70 p-2.5 text-xs text-muted">
          <p className="flex items-center gap-1.5 font-medium text-ink">
            <Clock className="size-3.5 text-brass" aria-hidden />
            About {cart.eta_minutes} minutes · Cash on delivery
          </p>
          {cart.delivery_address && (
            <p className="flex items-start gap-1.5">
              <MapPin className="mt-0.5 size-3.5 shrink-0 text-muted" aria-hidden />
              <span className="line-clamp-2">{cart.delivery_address}</span>
            </p>
          )}
        </div>
      )}

      {cart.problems.map((problem) => (
        <p
          key={problem.code}
          className="rounded-xl border border-nonveg/35 bg-nonveg/8 p-2.5 text-sm font-medium text-nonveg"
        >
          {problem.message}
        </p>
      ))}

      {alert}

      <Button size="lg" className="w-full" disabled={busy || !cart.can_order} onClick={onCheckout}>
        <Sparkles className="size-4" aria-hidden />
        Check out with Genie
      </Button>
    </div>
  );
}
