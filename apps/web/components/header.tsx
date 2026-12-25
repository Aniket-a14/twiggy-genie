'use client';

import { LogOut, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/', label: 'Genie' },
  { href: '/orders', label: 'Orders' },
  { href: '/profile', label: 'Profile' },
];

export function Header() {
  const path = usePathname();
  async function signOut() {
    await api('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.assign('/login');
  }
  return (
    <header className="flex items-center justify-between border-b border-line bg-card px-4 py-3">
      <Link href="/" className="flex items-center gap-2 font-semibold text-brand">
        <Sparkles className="size-5" aria-hidden />
        <span>Twiggy Genie</span>
      </Link>
      <nav className="flex items-center gap-1" aria-label="Main">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={path === link.href ? 'page' : undefined}
            className={cn(
              'rounded-full px-3 py-1.5 text-sm',
              path === link.href ? 'bg-brand-soft font-medium text-brand' : 'text-muted',
            )}
          >
            {link.label}
          </Link>
        ))}
        <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out">
          <LogOut className="size-4" aria-hidden />
        </Button>
      </nav>
    </header>
  );
}
