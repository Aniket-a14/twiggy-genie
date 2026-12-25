'use client';

import type { Approval } from '@twiggy/contracts';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { api, message } from '@/lib/api';
import { rupee } from '@/lib/utils';

const REFRESH_MS = 5_000;

/** Orders an outside assistant wants to place. Nothing is ordered until the user says so here. */
export function Approvals() {
  const [waiting, setWaiting] = useState<Approval[]>([]);
  const [note, setNote] = useState('');

  const load = useCallback(() => {
    api<{ approvals: Approval[] }>('/api/twiggy/orders/approvals')
      .then((found) => setWaiting(found.approvals))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    load();
    // A tab nobody is looking at does not ask: web users share the gateway's rate limit.
    const timer = window.setInterval(() => !document.hidden && load(), REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  async function answer(id: string, action: 'approve' | 'reject') {
    setNote('');
    try {
      await api(`/api/twiggy/orders/approvals/${id}/${action}`, { method: 'POST' });
      setNote(
        action === 'approve'
          ? 'Approved. Tell your assistant to go ahead and place it.'
          : 'Turned down. Nothing was ordered.',
      );
    } catch (failure) {
      setNote(message(failure));
    }
    load();
  }

  if (waiting.length === 0 && !note) return null;
  return (
    <section aria-label="Waiting for your approval" className="space-y-3">
      {waiting.map((request) => (
        <div
          key={request.approval_id}
          className="border-2 border-stamp bg-bill-yellow px-4 py-3 shadow-slip"
        >
          <p className="font-mono text-[11px] font-bold text-stamp uppercase">
            Your assistant wants to order
          </p>
          <h2 className="font-display text-2xl font-extrabold uppercase">
            {request.restaurant_name}
          </h2>
          <ul className="my-2 divide-y divide-dashed divide-ink/30 text-sm">
            {request.items.map((item) => (
              <li
                key={`${item.name}:${item.line_total}`}
                className="flex justify-between gap-3 py-1"
              >
                <span>
                  {item.quantity} × {item.name}
                </span>
                <span className="font-mono tabular-nums">{rupee(item.line_total)}</span>
              </li>
            ))}
          </ul>
          <p className="font-mono text-xs font-bold">
            Total {rupee(request.total)} · cash on delivery · {request.delivery_address}
          </p>
          <div className="mt-3 flex gap-2">
            <Button onClick={() => void answer(request.approval_id, 'approve')}>Approve</Button>
            <Button variant="outline" onClick={() => void answer(request.approval_id, 'reject')}>
              Reject
            </Button>
          </div>
        </div>
      ))}
      {note && (
        <p
          role="status"
          className="border border-ink/40 bg-thermal px-4 py-2 font-mono text-xs font-bold"
        >
          {note}
        </p>
      )}
    </section>
  );
}
