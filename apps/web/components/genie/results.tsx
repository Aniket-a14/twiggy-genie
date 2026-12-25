'use client';

import type { MenuResponse, Order, SearchResponse } from '@twiggy/contracts';
import { ArrowRight, CheckCircle2, Clock, Leaf, Plus, ShieldAlert, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { VegMark } from '@/components/genie/veg-mark';
import { SpiceMeter } from '@/components/motion/primitives';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/field';
import { dishImage } from '@/lib/art';
import type { Part } from '@/lib/use-chat';
import { rupee } from '@/lib/utils';

type Dish = MenuResponse['dishes'][number];
type Add = (dishId: string) => void;

const SHOWN = 6;

function DishCard({ dish, place, onAdd }: { dish: Dish; place: string; onAdd: Add }) {
  return (
    <article className="group flex w-60 shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-sm transition-all duration-200 hover:border-brass/70 hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden bg-obsidian">
        <Image
          src={dishImage(dish.name)}
          alt={dish.name}
          width={240}
          height={180}
          unoptimized
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <VegMark type={dish.veg_type} />
          {dish.jain_friendly && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-veg px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
              <Leaf className="size-2.5" aria-hidden />
              Jain
            </span>
          )}
        </div>
        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-obsidian/85 px-2 py-0.5 text-[11px] font-semibold text-brass-bright backdrop-blur-sm">
          <Star className="size-3 fill-current" aria-hidden />
          {dish.rating}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="font-display text-sm leading-snug font-semibold text-ink">{dish.name}</p>
        <Link
          href={`/restaurants/${dish.restaurant_id}`}
          className="truncate text-xs text-muted underline-offset-2 hover:text-brand hover:underline"
        >
          {place}
        </Link>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3" aria-hidden />
            {dish.eta_minutes} min
          </span>
          <SpiceMeter level={dish.spice_level} />
        </div>

        {dish.allergens.length > 0 && (
          <p className="inline-flex items-center gap-1 rounded-lg bg-nonveg/8 px-2 py-1 text-[11px] font-medium text-nonveg">
            <ShieldAlert className="size-3 shrink-0" aria-hidden />
            <span>Contains {dish.allergens.join(', ').replaceAll('_', ' ')}</span>
          </p>
        )}

        <div className="mt-auto flex items-end justify-between gap-2 border-t border-line/70 pt-2.5">
          <p className="tabular-nums text-sm font-bold text-ink">
            {rupee(dish.price)}
            <span className="block text-[11px] font-normal text-muted">
              {rupee(dish.total_for_one)} delivered
            </span>
          </p>
          <Button size="small" variant="outline" onClick={() => onAdd(dish.id)}>
            <Plus className="size-3" aria-hidden />
            Add<span className="sr-only"> {dish.name}</span>
          </Button>
        </div>
      </div>
    </article>
  );
}

/** Cards come from what the tools returned, never from the model's words. */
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
      <div className="flex snap-x gap-3 overflow-x-auto pb-2">
        {dishes.slice(0, SHOWN).map(({ dish, place }) => (
          <DishCard key={dish.id} dish={dish} place={place} onAdd={onAdd} />
        ))}
      </div>
    );
  }
  if (part.tool === 'place_order') {
    const order = part.data as Order;
    return (
      <Card className="border-veg/45 bg-veg/5 p-4 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-veg" aria-hidden />
            <div>
              <p className="font-display text-base font-semibold text-ink">
                Order placed with {order.restaurant.name}
              </p>
              <p className="mt-0.5 tabular-nums text-sm font-bold text-ink">
                {rupee(order.total)}{' '}
                <span className="font-normal text-xs text-muted">
                  · ~{order.eta_minutes} min · Cash on delivery
                </span>
              </p>
            </div>
          </div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 rounded-full bg-veg px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-veg/90"
          >
            Track live order
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>
      </Card>
    );
  }
  return null;
}
