'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { api, message } from '@/lib/api';

/** Makes the token a user gives to an outside assistant such as Claude or Cursor. */
export function ConnectAssistant() {
  const [command, setCommand] = useState('');
  const [status, setStatus] = useState('');

  async function create() {
    setStatus('');
    try {
      const { token } = await api<{ token: string }>('/api/twiggy/profile/assistant-token', {
        method: 'POST',
      });
      setCommand(
        `claude mcp add --transport http twiggy ${window.location.origin}/mcp --header "Authorization: Bearer ${token}"`,
      );
    } catch (failure) {
      setStatus(message(failure));
    }
  }

  async function disconnect() {
    try {
      await api('/api/twiggy/profile/assistant-token', { method: 'DELETE' });
      setCommand('');
      setStatus('All assistants are disconnected.');
    } catch (failure) {
      setStatus(message(failure));
    }
  }

  return (
    <section
      aria-labelledby="assistant-heading"
      className="border border-ink/30 bg-thermal px-5 py-4 shadow-slip"
    >
      <h2 id="assistant-heading" className="font-display text-2xl font-extrabold uppercase">
        Connect an assistant
      </h2>
      <p className="mt-1 text-sm text-muted">
        Let Claude, Cursor or another MCP client order for you. It can search and build a cart, but
        every order waits for your approval on the Orders page.
      </p>
      {command && (
        <div className="mt-3">
          <p className="font-mono text-[11px] font-bold uppercase">
            Shown once. For Claude Code, run:
          </p>
          <textarea
            readOnly
            aria-label="Connection command"
            value={command}
            rows={4}
            onFocus={(event) => event.target.select()}
            className="mt-1 w-full border border-ink/40 bg-thermal-deep p-2 font-mono text-xs break-all"
          />
          <p className="mt-1 text-xs text-muted">
            Works for seven days. Other clients use the same address and token.
          </p>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => void create()}>Create a connection token</Button>
        <Button variant="outline" onClick={() => void disconnect()}>
          Disconnect assistants
        </Button>
      </div>
      {status && (
        <p role="status" className="mt-2 font-mono text-xs font-bold">
          {status}
        </p>
      )}
    </section>
  );
}
