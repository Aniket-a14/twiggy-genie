'use client';

import type { MenuResponse, Order, SearchResponse } from '@twiggy/contracts';
import { ArrowRight, Plus, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { DishPhoto } from '@/components/counter/dish-photo';
import { RubberStamp, TornEdge } from '@/components/counter/paper-primitives';
import { VegMark } from '@/components/genie/veg-mark';
import { SpiceMeter } from '@/components/motion/primitives';
import { Button } from '@/components/ui/button';
import { dishImage } from '@/lib/art';
import type { Part } from '@/lib/use-chat';
import { rupee } from '@/lib/utils';

type Dish = MenuResponse['dishes'][number];
type Add = (dishId: string) => void;

const SHOWN = 6;

function DishSlip({ dish, place, onAdd }: { dish: Dish; place: string; onAdd: Add }) {
  return (
    <article className="flex w-full flex-row gap-3 border border-ink/35 bg-thermal p-2.5 shadow-slip sm:w-56 sm:shrink-0 sm:snap-start sm:flex-col sm:gap-0">
      <div className="relative w-24 shrink-0 pt-1 sm:w-full">
        <DishPhoto
          src={dishImage(dish.name)}
          dishName={dish.name}
          taped
          tapeRotate="-3deg"
          aspectClass="aspect-square sm:aspect-[4/3]"
        />
        <div className="absolute top-2.5 left-1.5 z-10 flex items-center gap-1 sm:top-3 sm:left-2">
          <span className="bg-thermal p-0.5 shadow-slip-sm">
            <VegMark type={dish.veg_type} />
          </span>
          {dish.jain_friendly && (
            <span className="border border-veg bg-thermal px-1 py-0.5 font-mono text-[10px] leading-none font-bold text-veg uppercase">
              Jain
            </span>
          )}
        </div>
        <span className="absolute top-2.5 right-1.5 z-10 hidden border border-ink/30 bg-bill-yellow px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-ink tabular-nums sm:inline-block sm:top-3 sm:right-2">
          ★ {dish.rating}
        </span>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1 sm:mt-2.5">
        <div className="flex items-start justify-between gap-2">
          <p className="font-display text-lg leading-tight font-extrabold text-ink">{dish.name}</p>
          <span className="shrink-0 border border-ink/30 bg-bill-yellow px-1 py-0.5 font-mono text-[10px] leading-none font-bold text-ink tabular-nums sm:hidden">
            ★ {dish.rating}
          </span>
        </div>
        <Link
          href={`/restaurants/${dish.restaurant_id}`}
          className="truncate font-mono text-[11px] text-ballpoint underline-offset-2 hover:text-stamp hover:underline"
        >
          {place}
        </Link>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-muted">
          <span>~{dish.eta_minutes} min</span>
          <SpiceMeter level={dish.spice_level} />
        </div>

        {dish.allergens.length > 0 && (
          <p className="mt-0.5 flex items-center gap-1 border border-nonveg/40 bg-bill-pink px-1.5 py-1 font-mono text-[10px] font-bold text-nonveg">
            <ShieldAlert className="size-3 shrink-0" aria-hidden="true" />
            <span>Contains {dish.allergens.join(', ').replaceAll('_', ' ')}</span>
          </p>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 border-t border-dashed border-ink/30 pt-2">
          <p className="font-mono text-sm font-bold text-ink tabular-nums">
            {rupee(dish.price)}
            <span className="block text-[10px] font-normal text-muted">
              {rupee(dish.total_for_one)} delivered
            </span>
          </p>
          <Button size="small" variant="outline" onClick={() => onAdd(dish.id)}>
            <Plus className="size-3" aria-hidden="true" />
            Add<span className="sr-only"> {dish.name}</span>
          </Button>
        </div>
      </div>
    </article>
  );
}

/** Dish slips and placed receipts come directly from verified tool results. */
export function Results({ part, onAdd }: { part: Extract<Part, { kind: 'result' }>; onAdd: Add }) {
  if (part.tool === 'search_restaurants' || part.tool === 'get_menu') {
    const dishes =
      part.tool === 'get_menu'
        ? (part.data as MenuResponse).dishes.map((dish) => ({
            dish,
            place: (part.data as MenuResponse).restaurant.name,
          }))
        : (part.data as SearchResponse).restaurants.flatMap((restaurant) =>
            restaurant.matching_dishes
              .slice(0, 2)
              .map((dish) => ({ dish, place: restaurant.name })),
          );
    if (dishes.length === 0) return null;
    return (
      <div className="flex w-full max-w-full flex-col gap-3 pt-2 pb-2 sm:flex-row sm:snap-x sm:overflow-x-auto">
        {dishes.slice(0, SHOWN).map(({ dish, place }) => (
          <DishSlip key={dish.id} dish={dish} place={place} onAdd={onAdd} />
        ))}
      </div>
    );
  }

  if (part.tool === 'place_order') {
    const order = part.data as Order;
    return (
      <div className="max-w-md shadow-slip">
        <TornEdge position="top" tone="thermal" />
        <div className="border-x border-ink/30 bg-thermal px-4 py-3.5 text-ink">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-dashed border-ink/35 pb-2.5">
            <div>
              <p className="font-mono text-[10px] font-bold text-muted uppercase">
                KOT SENT TO KITCHEN · #{order.order_id.slice(0, 8)}
              </p>
              <p className="mt-0.5 font-display text-xl leading-tight font-extrabold text-ink">
                {order.restaurant.name}
              </p>
            </div>
            <RubberStamp tone="stamp" slam>
              PLACED · COD
            </RubberStamp>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
            <p className="font-mono text-sm font-bold text-ink tabular-nums">
              {rupee(order.total)}{' '}
              <span className="text-xs font-normal text-muted">
                · ~{order.eta_minutes} min · Cash on delivery
              </span>
            </p>
            <Link
              href="/orders"
              className="inline-flex h-8 items-center gap-1.5 rounded-[2px] border border-ink bg-bill-yellow px-3 font-mono text-xs font-bold text-ink shadow-slip-sm hover:bg-[#efe28c]"
            >
              Track on spike
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <TornEdge position="bottom" tone="thermal" />
      </div>
    );
  }

  return null;
}
