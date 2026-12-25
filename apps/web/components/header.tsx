'use client';

import { Compass, LogOut, ReceiptText, Sparkles, UserRound } from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/', label: 'Genie', icon: Sparkles },
  { href: '/explore', label: 'Explore', icon: Compass },
  { href: '/orders', label: 'Orders', icon: ReceiptText },
  { href: '/profile', label: 'Profile', icon: UserRound },
] as const;

export function Header() {
  const path = usePathname();

  async function signOut() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/login');
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/90 bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-1.5 px-2.5 sm:h-16 sm:gap-2 sm:px-6">
        <Link
          href="/"
          aria-label="Twiggy Genie home"
          className="group flex shrink-0 items-center gap-2 rounded-full py-1 text-ink sm:gap-2.5 sm:pr-2"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-obsidian text-brass-bright shadow-sm transition-transform duration-300 group-hover:scale-105">
            <Sparkles className="size-4" aria-hidden />
          </span>
          <span className="hidden font-display text-lg font-semibold tracking-tight sm:inline sm:text-xl">
            Twiggy <span className="italic text-brand">Genie</span>
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-1" aria-label="Main">
          {LINKS.map((link) => {
            const active =
              link.href === '/'
                ? path === '/'
                : path === link.href ||
                  path.startsWith(`${link.href}/`) ||
                  (link.href === '/explore' && path.startsWith('/restaurants/'));
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-medium transition-colors sm:px-3.5 sm:py-2 sm:text-sm',
                  active ? 'text-brand-dark' : 'text-muted hover:text-ink',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full border border-brand/20 bg-brand-tint"
                  />
                )}
                <Icon className="hidden size-3.5 sm:block" aria-hidden />
                <span>{link.label}</span>
              </Link>
            );
          })}
          <Button
            variant="ghost"
            size="icon"
            onClick={signOut}
            aria-label="Sign out"
            className="ml-0.5 size-8 text-muted hover:text-ink sm:ml-1 sm:size-9"
          >
            <LogOut className="size-4" aria-hidden />
          </Button>
        </nav>
      </div>
    </header>
  );
}
