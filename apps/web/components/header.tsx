'use client';

import { LogOut } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/', label: 'Genie' },
  { href: '/explore', label: 'Explore' },
  { href: '/orders', label: 'Orders' },
  { href: '/profile', label: 'Profile' },
] as const;

export function Header() {
  const path = usePathname();

  async function signOut() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/login');
  }

  return (
    <header className="sticky top-0 z-40 border-b-2 border-counter-edge bg-counter-deep text-board-text">
      <div className="mx-auto flex max-w-7xl flex-col px-2.5 pt-2 sm:h-14 sm:flex-row sm:items-end sm:justify-between sm:gap-2 sm:px-5 sm:pt-0">
        {/* Brand row (full width on phone with Sign out; left side on sm+) */}
        <div className="flex items-center justify-between gap-2 pb-2 sm:pb-2.5">
          <Link
            href="/"
            aria-label="Twiggy Genie home"
            className="flex shrink-0 items-center gap-1.5 text-board-text sm:gap-2"
          >
            <span className="border border-board-rate bg-stamp px-1.5 py-0.5 font-mono text-[10px] leading-none font-bold text-thermal">
              KOT
            </span>
            <span className="font-display text-xl leading-none font-extrabold tracking-wide uppercase sm:text-2xl">
              Twiggy Genie
            </span>
          </Link>

          <button
            type="button"
            onClick={signOut}
            aria-label="Sign out"
            className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-[2px] border border-counter-line bg-counter px-2 font-mono text-[11px] font-bold text-board-text/90 transition-colors hover:border-board-rate hover:text-board-text sm:hidden"
          >
            <LogOut className="size-3" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>

        {/* Folder-tab navigation */}
        <nav
          className="grid grid-cols-4 items-end gap-1 sm:flex sm:min-w-0 sm:gap-1.5"
          aria-label="Main"
        >
          {LINKS.map((link) => {
            const active =
              link.href === '/'
                ? path === '/'
                : path === link.href ||
                  path.startsWith(`${link.href}/`) ||
                  (link.href === '/explore' && path.startsWith('/restaurants/'));
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative inline-flex items-center justify-center whitespace-nowrap rounded-t-[2px] border border-b-0 px-2 py-2 font-mono text-[11px] font-bold transition-colors sm:px-3.5 sm:text-xs',
                  active
                    ? 'border-ink/40 bg-thermal text-ink shadow-slip-sm'
                    : 'border-counter-line bg-counter text-board-text/85 hover:bg-counter-line/70 hover:text-board-text',
                )}
              >
                {active && (
                  <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-stamp" />
                )}
                <span>{link.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={signOut}
            aria-label="Sign out"
            title="Sign out"
            className="mb-2 ml-1 hidden size-8 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border border-counter-line bg-counter text-board-text/80 transition-colors hover:border-board-rate hover:text-board-text sm:inline-flex"
          >
            <LogOut className="size-3.5" aria-hidden="true" />
          </button>
        </nav>
      </div>
    </header>
  );
}
