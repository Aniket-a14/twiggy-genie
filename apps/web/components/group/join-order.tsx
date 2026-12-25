'use client';

import type { GroupView, MenuResponse } from '@twiggy/contracts';
import { Minus, Plus } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { BillRow, TornEdge } from '@/components/counter/paper-primitives';
import { VegMark } from '@/components/genie/veg-mark';
import { Header } from '@/components/header';
import { Button } from '@/components/ui/button';
import { api, message } from '@/lib/api';
import { rupee } from '@/lib/utils';

const REFRESH_MS = 5_000;

/** A friend's side of a group order: the menu that suits them, and the shared bill. */
export function JoinOrder({ code }: { code: string }) {
  const [group, setGroup] = useState<GroupView>();
  const [menu, setMenu] = useState<MenuResponse>();
  const [closed, setClosed] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api<GroupView>(`/api/twiggy/cart/group/${code}`)
      .then(setGroup)
      .catch((failure) => setClosed(message(failure)));
  }, [code]);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const restaurantId = group?.restaurant.id;
  useEffect(() => {
    if (!restaurantId) return;
    api<MenuResponse>(`/api/twiggy/restaurants/${restaurantId}/menu`)
      .then(setMenu)
      .catch((failure) => setError(message(failure)));
  }, [restaurantId]);

  const mine = (dishId: string) =>
    group?.items.find((item) => item.mine && item.dish_id === dishId)?.quantity ?? 0;

  async function set(dishId: string, quantity: number) {
    setError('');
    try {
      setGroup(
        await api<GroupView>(`/api/twiggy/cart/group/${code}/items`, {
          body: { dish_id: dishId, quantity },
        }),
      );
    } catch (failure) {
      setError(message(failure));
    }
  }

  return (
    <div className="counter-surface flex min-h-dvh flex-col text-ink">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-3 py-6 sm:px-6">
        {closed ? (
          <div className="border-2 border-ink bg-thermal p-5 shadow-slip">
            <h1 className="font-display text-3xl font-extrabold uppercase">{closed}</h1>
            <p className="mt-2 text-sm">Ask your friend for a new link.</p>
            <Link href="/" className="mt-3 inline-block font-mono text-xs font-bold underline">
              Order for yourself
            </Link>
          </div>
        ) : !group ? (
          <p className="font-mono text-sm text-board-text">Opening the shared order…</p>
        ) : (
          <>
            <div className="border-b-2 border-counter-line pb-3 text-board-text">
              <p className="font-hand text-lg font-bold text-board-rate">
                {group.is_host ? 'Your shared order' : `${group.host_name} invited you to order`}
              </p>
              <h1 className="font-display text-4xl leading-none font-extrabold uppercase">
                {group.restaurant.name}
              </h1>
              <p className="mt-2 text-sm text-board-text/85">
                {group.is_host
                  ? 'Send this page’s link to friends, and check out from your own bill.'
                  : `Only dishes that suit your diet and allergies are listed. ${group.host_name} pays and confirms.`}
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="border-2 border-nonveg bg-bill-pink px-3 py-2 font-mono text-xs font-bold text-nonveg"
              >
                {error}
              </p>
            )}

            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
              <section aria-label="Menu" className="border border-ink/30 bg-thermal shadow-slip">
                {!menu && <p className="p-3 font-mono text-xs">Reading the menu…</p>}
                <ul className="divide-y divide-dashed divide-ink/30">
                  {menu?.dishes.map((dish) => (
                    <li key={dish.id} className="flex items-center gap-2 px-3 py-2.5">
                      <VegMark type={dish.veg_type} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold">{dish.name}</p>
                        <p className="font-mono text-xs tabular-nums">{rupee(dish.price)}</p>
                      </div>
                      {!group.is_host && mine(dish.id) > 0 && (
                        <>
                          <Button
                            size="icon"
                            variant="outline"
                            className="size-7"
                            onClick={() => void set(dish.id, mine(dish.id) - 1)}
                            aria-label={`One less ${dish.name}`}
                          >
                            <Minus className="size-3" aria-hidden="true" />
                          </Button>
                          <span className="w-5 text-center font-mono text-xs font-bold">
                            {mine(dish.id)}
                          </span>
                        </>
                      )}
                      {!group.is_host && (
                        <Button
                          size="icon"
                          variant="outline"
                          className="size-7"
                          onClick={() => void set(dish.id, mine(dish.id) + 1)}
                          aria-label={`Add ${dish.name}`}
                        >
                          <Plus className="size-3" aria-hidden="true" />
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-label="Shared bill" className="shadow-slip">
                <TornEdge position="top" tone="yellow" />
                <div className="space-y-2.5 border-x border-bill-yellow-line bg-bill-yellow px-4 py-3">
                  <p className="border-b-2 border-ink pb-1 font-mono text-[11px] font-bold">
                    SHARED BILL
                  </p>
                  <ul className="divide-y divide-dashed divide-ink/30">
                    {group.items.map((item) => (
                      <li
                        key={`${item.added_by}:${item.dish_id}:${item.mine}`}
                        className="flex justify-between gap-2 py-1.5 text-xs"
                      >
                        <span className="min-w-0">
                          <span className="font-bold">
                            {item.quantity} × {item.name}
                          </span>
                          <span className="block font-mono text-[10px]">
                            {item.mine ? 'You' : item.added_by}
                          </span>
                        </span>
                        <span className="font-mono font-bold tabular-nums">
                          {rupee(item.line_total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="border-t-2 border-double border-ink pt-2">
                    <BillRow label="TOTAL" value={rupee(group.total)} bold />
                  </div>
                </div>
                <TornEdge position="bottom" tone="yellow" />
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
