'use client';

import type { Cart } from '@twiggy/contracts';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { VegMark } from '@/components/genie/veg-mark';
import { Button } from '@/components/ui/button';
import { rupee } from '@/lib/utils';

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
    <p role="alert" className="rounded-xl bg-brand-soft p-2 text-sm text-brand-dark">
      {error}
    </p>
  );
  if (!cart) return <p className="p-4 text-sm text-muted">{error || 'Loading your cart…'}</p>;
  if (cart.items.length === 0) {
    return (
      <div className="space-y-3 p-4 text-center text-sm text-muted">
        <ShoppingBag className="mx-auto size-6" aria-hidden />
        <p>Your cart is empty.</p>
        {alert}
      </div>
    );
  }
  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">{cart.restaurant?.name}</h2>
        <Button size="icon" variant="ghost" onClick={onClear} aria-label="Empty the cart">
          <Trash2 className="size-4" aria-hidden />
        </Button>
      </div>
      <ul className="space-y-2">
        {cart.items.map((item) => (
          <li key={item.dish_id} className="flex items-start gap-2 text-sm">
            <VegMark type={item.veg_type} />
            <span className="flex-1">
              {item.name}
              <span className="block text-xs text-muted">{rupee(item.line_total)}</span>
              {item.blocked_by.map((reason) => (
                <span key={reason.code} className="block text-xs text-nonveg">
                  {reason.message}
                </span>
              ))}
            </span>
            <span className="flex items-center gap-1">
              <Button
                size="icon"
                variant="outline"
                onClick={() => onQuantity(item.dish_id, item.quantity - 1)}
                aria-label={`One less ${item.name}`}
              >
                <Minus className="size-3" aria-hidden />
              </Button>
              <span className="w-6 text-center">{item.quantity}</span>
              <Button
                size="icon"
                variant="outline"
                onClick={() => onQuantity(item.dish_id, item.quantity + 1)}
                aria-label={`One more ${item.name}`}
              >
                <Plus className="size-3" aria-hidden />
              </Button>
            </span>
          </li>
        ))}
      </ul>
      <dl className="space-y-1 border-t border-line pt-3 text-sm">
        {[
          ['Food', cart.subtotal],
          ['Delivery', cart.delivery_fee],
          ['Tax', cart.tax],
        ].map(([label, amount]) => (
          <div key={label} className="flex justify-between text-muted">
            <dt>{label}</dt>
            <dd>{rupee(amount as number)}</dd>
          </div>
        ))}
        <div className="flex justify-between font-semibold">
          <dt>Total</dt>
          <dd>{rupee(cart.total)}</dd>
        </div>
      </dl>
      {cart.eta_minutes !== null && (
        <p className="text-xs text-muted">
          About {cart.eta_minutes} minutes to {cart.delivery_address}. Cash on delivery.
        </p>
      )}
      {cart.problems.map((problem) => (
        <p key={problem.code} className="text-sm text-nonveg">
          {problem.message}
        </p>
      ))}
      {alert}
      <Button className="w-full" disabled={busy || !cart.can_order} onClick={onCheckout}>
        Check out with Genie
      </Button>
    </div>
  );
}
