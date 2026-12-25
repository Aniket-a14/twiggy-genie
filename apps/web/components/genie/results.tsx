'use client';

import type { MenuResponse, Order, SearchResponse } from '@twiggy/contracts';
import { Clock, Plus, Star } from 'lucide-react';
import Link from 'next/link';
import { VegMark } from '@/components/genie/veg-mark';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/field';
import type { Part } from '@/lib/use-chat';
import { rupee } from '@/lib/utils';

type Dish = MenuResponse['dishes'][number];
type Add = (dishId: string) => void;

const SHOWN = 6;

function DishCard({ dish, place, onAdd }: { dish: Dish; place: string; onAdd: Add }) {
  return (
    <Card className="flex w-52 shrink-0 snap-start flex-col gap-1.5 p-3">
      <div className="flex items-start gap-1.5">
        <VegMark type={dish.veg_type} />
        <p className="text-sm font-medium leading-tight">{dish.name}</p>
      </div>
      <p className="truncate text-xs text-muted">{place}</p>
      <p className="flex items-center gap-2 text-xs text-muted">
        <Star className="size-3" aria-hidden /> {dish.rating}
        <Clock className="size-3" aria-hidden /> {dish.eta_minutes} min
        {dish.spice_level >= 3 && <span>spicy</span>}
      </p>
      {dish.allergens.length > 0 && (
        <p className="text-xs text-muted">
          Contains {dish.allergens.join(', ').replaceAll('_', ' ')}
        </p>
      )}
      <div className="mt-auto flex items-end justify-between pt-1">
        <p className="text-sm font-semibold">
          {rupee(dish.price)}
          <span className="block text-xs font-normal text-muted">
            {rupee(dish.total_for_one)} delivered
          </span>
        </p>
        <Button size="small" variant="outline" onClick={() => onAdd(dish.id)}>
          <Plus className="size-3" aria-hidden /> Add<span className="sr-only"> {dish.name}</span>
        </Button>
      </div>
    </Card>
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
      <div className="flex snap-x gap-2 overflow-x-auto pb-1">
        {dishes.slice(0, SHOWN).map(({ dish, place }) => (
          <DishCard key={dish.id} dish={dish} place={place} onAdd={onAdd} />
        ))}
      </div>
    );
  }
  if (part.tool === 'place_order') {
    const order = part.data as Order;
    return (
      <Card className="border-veg/40 text-sm">
        <p className="font-medium">
          Order placed with {order.restaurant.name} · {rupee(order.total)}
        </p>
        <Link href="/orders" className="text-brand underline">
          Track it
        </Link>
      </Card>
    );
  }
  return null;
}
