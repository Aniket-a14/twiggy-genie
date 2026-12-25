'use client';

import type { Cart } from '@twiggy/contracts';
import { AlertTriangle, Clock, MapPin, Minus, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { DishPhoto } from '@/components/counter/dish-photo';
import { BillRow, TornEdge } from '@/components/counter/paper-primitives';
import { VegMark } from '@/components/genie/veg-mark';
import { ShareOrder } from '@/components/group/share-order';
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
  onRefresh: () => void;
  onRemoveFriend: (friendId: string, dishId: string) => void;
}

/** The yellow carbon-copy running bill sitting beside the waiter's order pad. */
export function CartPanel({
  cart,
  error,
  busy,
  onQuantity,
  onClear,
  onCheckout,
  onRefresh,
  onRemoveFriend,
}: Props) {
  const alert = error && (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-[2px] border-2 border-nonveg bg-bill-pink p-2.5 font-mono text-xs font-bold text-nonveg"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{error}</span>
    </div>
  );

  if (!cart) {
    return (
      <div className="border border-bill-yellow-line bg-bill-yellow p-4 font-mono text-xs text-ink/80 shadow-slip">
        <p className="font-bold uppercase">Running Bill</p>
        <p className="mt-2">{error || 'Pulling up your bill sheet…'}</p>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="shadow-slip">
        <TornEdge position="top" tone="yellow" />
        <div className="space-y-3 border-x border-bill-yellow-line bg-bill-yellow px-4 py-5 text-ink">
          <div className="flex items-center justify-between border-b border-bill-yellow-line pb-2 font-mono text-[11px] font-bold">
            <span>RUNNING BILL</span>
            <span className="text-ink/70">BLANK</span>
          </div>
          <p className="font-hand text-lg font-bold text-ballpoint">Nothing on the bill yet.</p>
          <p className="text-xs leading-relaxed text-ink/80">
            Ask Genie for what you want, or add dishes from Explore. Items and totals write
            themselves here.
          </p>
          <Link
            href="/explore"
            className="inline-flex h-8 items-center rounded-[2px] border border-ink/50 bg-thermal px-3 font-mono text-xs font-bold text-ink shadow-slip-sm hover:bg-white"
          >
            Browse restaurants
          </Link>
          {alert}
        </div>
        <TornEdge position="bottom" tone="yellow" />
      </div>
    );
  }

  const budgetRatio =
    cart.spending_limit && cart.spending_limit > 0
      ? Math.min(100, Math.round((cart.total / cart.spending_limit) * 100))
      : null;
  const overBudget = cart.spending_limit !== null && cart.total > cart.spending_limit;

  return (
    <div className="relative">
      {/* Pink triplicate carbon sheet peeking out behind the yellow running bill */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1 top-2 -bottom-1.5 hidden translate-x-1.5 rotate-[1.4deg] border border-bill-pink-line bg-bill-pink shadow-slip-sm lg:block"
      />

      <div className="relative z-10 shadow-slip">
        <TornEdge position="top" tone="yellow" />
        <div className="space-y-3.5 border-x border-bill-yellow-line bg-bill-yellow px-4 py-3.5 text-ink">
          {/* Bill Header */}
          <div className="flex items-start justify-between gap-2 border-b-2 border-ink pb-2.5">
            <div className="min-w-0">
              {cart.restaurant ? (
                <Link
                  href={`/restaurants/${cart.restaurant.id}`}
                  className="block truncate font-display text-2xl leading-none font-extrabold text-ink hover:text-stamp"
                >
                  {cart.restaurant.name}
                </Link>
              ) : (
                <h2 className="font-display text-2xl leading-none font-extrabold text-ink">
                  Your bill
                </h2>
              )}
              <p className="mt-1 font-mono text-[10px] font-bold text-ink/70 uppercase">
                Running Bill · Duplicate Copy
              </p>
            </div>
            <Button
              size="icon"
              variant="outline"
              onClick={onClear}
              aria-label="Empty the cart"
              title="Clear bill"
              className="size-7 shrink-0"
            >
              <Trash2 className="size-3.5 text-ink" aria-hidden="true" />
            </Button>
          </div>

          {/* Budget Cap Rule Meter */}
          {cart.spending_limit !== null && budgetRatio !== null && (
            <div className="space-y-1 border border-ink/30 bg-thermal/80 p-2 font-mono text-[11px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-ink/80">BUDGET CAP</span>
                <span
                  className={cn('font-bold tabular-nums', overBudget ? 'text-nonveg' : 'text-ink')}
                >
                  {rupee(cart.total)} / {rupee(cart.spending_limit)}
                </span>
              </div>
              <div className="h-2 w-full border border-ink/35 bg-thermal">
                <div
                  style={{ width: `${budgetRatio}%` }}
                  className={cn(
                    'h-full transition-all duration-200',
                    overBudget ? 'bg-nonveg' : budgetRatio > 85 ? 'bg-stamp' : 'bg-veg',
                  )}
                />
              </div>
            </div>
          )}

          {/* Ruled Bill Column Header */}
          <div className="flex items-center justify-between border-b border-ink/40 pb-1 font-mono text-[10px] font-bold text-ink/75 uppercase">
            <span>Item</span>
            <span>Qty / Amt</span>
          </div>

          {/* Line Items */}
          <ul className="divide-y divide-dashed divide-ink/30">
            {cart.items.map((item) => (
              <li
                key={`${item.added_by?.id ?? ''}:${item.dish_id}`}
                className="flex items-start gap-2 py-2.5 first:pt-0"
              >
                <DishPhoto
                  src={dishImage(item.name)}
                  dishName={item.name}
                  alt=""
                  compact
                  aspectClass="aspect-square"
                  className="size-10 shrink-0"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-start gap-1.5">
                    <VegMark type={item.veg_type} className="mt-0.5" />
                    <span className="text-xs leading-tight font-bold text-ink sm:text-[13px]">
                      {item.name}
                    </span>
                  </div>
                  <span className="mt-0.5 block font-mono text-xs font-bold text-ink tabular-nums">
                    {rupee(item.line_total)}
                  </span>
                  {item.added_by && (
                    <span className="mt-0.5 block font-mono text-[10px] font-bold text-ballpoint">
                      Added by {item.added_by.name} × {item.quantity}
                    </span>
                  )}
                  {item.allergens.length > 0 && (
                    <span className="mt-0.5 block font-mono text-[10px] text-nonveg">
                      Allergens: {item.allergens.join(', ').replaceAll('_', ' ')}
                    </span>
                  )}
                  {item.blocked_by.map((reason) => (
                    <span
                      key={reason.code}
                      className="mt-1 block border border-nonveg bg-bill-pink px-1.5 py-0.5 font-mono text-[10px] font-bold text-nonveg"
                    >
                      {reason.message}
                    </span>
                  ))}
                </div>

                {item.added_by ? (
                  <Button
                    size="icon"
                    variant="outline"
                    className="size-7 shrink-0"
                    onClick={() => onRemoveFriend(item.added_by?.id ?? '', item.dish_id)}
                    aria-label={`Remove ${item.name} added by ${item.added_by.name}`}
                  >
                    <Trash2 className="size-3" aria-hidden="true" />
                  </Button>
                ) : (
                  <span className="flex shrink-0 items-center gap-1">
                    <Button
                      size="icon"
                      variant="outline"
                      className="size-7"
                      onClick={() => onQuantity(item.dish_id, item.quantity - 1)}
                      aria-label={`One less ${item.name}`}
                    >
                      <Minus className="size-3" aria-hidden="true" />
                    </Button>
                    <span className="w-5 text-center font-mono text-xs font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <Button
                      size="icon"
                      variant="outline"
                      className="size-7"
                      onClick={() => onQuantity(item.dish_id, item.quantity + 1)}
                      aria-label={`One more ${item.name}`}
                    >
                      <Plus className="size-3" aria-hidden="true" />
                    </Button>
                  </span>
                )}
              </li>
            ))}
          </ul>

          {/* Dot-leader Subtotal, Delivery, Tax, Total */}
          <div className="space-y-1 border-t border-dashed border-ink/45 pt-2.5">
            <BillRow label="Food" value={rupee(cart.subtotal)} />
            <BillRow label="Delivery" value={rupee(cart.delivery_fee)} />
            <BillRow label="Tax" value={rupee(cart.tax)} />
            <div className="border-t-2 border-double border-ink pt-2">
              <BillRow label="TOTAL" value={rupee(cart.total)} bold />
            </div>
          </div>

          {cart.eta_minutes !== null && (
            <div className="space-y-1 border border-bill-yellow-line bg-thermal/65 p-2 font-mono text-[11px] text-ink/85">
              <p className="flex items-center gap-1.5 font-bold text-ink">
                <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                <span>~{cart.eta_minutes} min · Cash on delivery</span>
              </p>
              {cart.delivery_address && (
                <p className="flex items-start gap-1.5 text-ink/80">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                  <span className="line-clamp-2">{cart.delivery_address}</span>
                </p>
              )}
            </div>
          )}

          {cart.problems.map((problem) => (
            <p
              key={problem.code}
              className="border-2 border-nonveg bg-bill-pink p-2 font-mono text-xs font-bold text-nonveg"
            >
              {problem.message}
            </p>
          ))}

          {alert}

          <Button
            size="lg"
            className="w-full"
            disabled={busy || !cart.can_order}
            onClick={onCheckout}
          >
            Check out with Genie
          </Button>
          <ShareOrder onRefresh={onRefresh} />
        </div>
        <TornEdge position="bottom" tone="yellow" />
      </div>
    </div>
  );
}
