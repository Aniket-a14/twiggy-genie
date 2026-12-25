'use client';

import type { GroupLinkResponse } from '@twiggy/contracts';
import { Copy, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { api, message } from '@/lib/api';

const REFRESH_MS = 5_000;

/** The host's side of a group order: make the link, pass it on, watch dishes arrive. */
export function ShareOrder({ onRefresh }: { onRefresh: () => void }) {
  const [link, setLink] = useState<GroupLinkResponse['link']>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  /** Set once the host has tapped, so that the first look cannot undo what they did. */
  const acted = useRef(false);

  useEffect(() => {
    api<GroupLinkResponse>('/api/twiggy/cart/group')
      .then((found) => {
        if (!acted.current) setLink(found.link);
      })
      .catch(() => undefined);
  }, []);

  // Friends add from their own screens, so the bill is read again while a link is open.
  useEffect(() => {
    if (!link) return;
    const timer = window.setInterval(onRefresh, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [link, onRefresh]);

  async function change(method: 'POST' | 'DELETE') {
    acted.current = true;
    setError('');
    setCopied(false);
    try {
      const answer = await api<GroupLinkResponse>('/api/twiggy/cart/group', { method });
      setLink(answer.link);
    } catch (failure) {
      setError(message(failure));
    }
  }

  const url = link ? `${window.location.origin}/join/${link.code}` : '';

  return (
    <div className="space-y-2 border border-ink/35 bg-thermal/80 p-2.5 font-mono text-[11px] text-ink">
      {link ? (
        <>
          <p className="font-bold uppercase">Friends can add to this bill</p>
          <p className="text-ink/80">
            Each person's own diet and allergies are checked. You pay and confirm.
          </p>
          <input
            readOnly
            value={url}
            aria-label="Shared order link"
            onFocus={(event) => event.target.select()}
            className="w-full border border-ink/40 bg-thermal px-2 py-1"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="small"
              variant="outline"
              onClick={() => {
                void navigator.clipboard.writeText(url).then(() => setCopied(true));
              }}
            >
              <Copy className="size-3" aria-hidden="true" />
              {copied ? 'Copied' : 'Copy link'}
            </Button>
            <Button size="small" variant="outline" onClick={() => void change('DELETE')}>
              Stop sharing
            </Button>
          </div>
        </>
      ) : (
        <Button
          size="small"
          variant="outline"
          className="w-full"
          onClick={() => void change('POST')}
        >
          <Users className="size-3.5" aria-hidden="true" />
          Order with friends
        </Button>
      )}
      {error && (
        <p role="alert" className="font-bold text-nonveg">
          {error}
        </p>
      )}
    </div>
  );
}
