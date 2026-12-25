import { cn } from '@/lib/utils';

export interface SigilOption {
  id: string;
  name: string;
  meaning: string;
  bg: string;
  fg: string;
}

const FALLBACK_SIGIL: SigilOption = {
  id: 'lotus',
  name: 'Brass Lotus',
  meaning: 'Calm spice balance',
  bg: '#1f1915',
  fg: '#e0b263',
};

export const SIGILS: readonly SigilOption[] = [
  FALLBACK_SIGIL,
  {
    id: 'flame',
    name: 'Tandoor Flame',
    meaning: 'Smoky heat seeker',
    bg: '#7c2108',
    fg: '#f6d198',
  },
  {
    id: 'handi',
    name: 'Copper Handi',
    meaning: 'Slow-cooked biryani craft',
    bg: '#4f2614',
    fg: '#f0b67f',
  },
  {
    id: 'cardamom',
    name: 'Cardamom Pod',
    meaning: 'Aromatic & herb-forward',
    bg: '#143d26',
    fg: '#b8e0b2',
  },
  { id: 'star', name: 'Star Anise', meaning: 'Eight-spice explorer', bg: '#2c1f30', fg: '#e8b97e' },
  {
    id: 'sun',
    name: 'Saffron Crest',
    meaning: 'Royal feast connoisseur',
    bg: '#6e4512',
    fg: '#fff1d0',
  },
] as const;

export function defaultSigilFor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return SIGILS[hash % SIGILS.length]?.id ?? 'lotus';
}

export function CulinaryAvatar({
  sigilId,
  name,
  size = 'md',
  className,
}: {
  sigilId: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sigil = SIGILS.find((item) => item.id === sigilId) ?? FALLBACK_SIGIL;
  const dims = size === 'sm' ? 'size-8' : size === 'lg' ? 'size-16' : 'size-11';
  const label = name ? `${name}'s ${sigil.name} emblem` : `${sigil.name} emblem`;

  return (
    <span
      role="img"
      aria-label={label}
      style={{ backgroundColor: sigil.bg, color: sigil.fg }}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full border border-brass-bright/40 shadow-sm',
        dims,
        className,
      )}
    >
      <svg viewBox="0 0 40 40" className="size-[68%]" fill="none" aria-hidden>
        {sigil.id === 'lotus' && (
          <>
            <path
              d="M20 7C17 13 17 20 20 26C23 20 23 13 20 7Z"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M20 26C13 24 9 19 8 13C13 14 17 18 20 26Z"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="M20 26C27 24 31 19 32 13C27 14 23 18 20 26Z"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path d="M11 30H29" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}
        {sigil.id === 'flame' && (
          <>
            <path
              d="M20 6C24 12 29 17 29 24C29 29 25 33 20 33C15 33 11 29 11 24C11 19 14 15 16 12C16 15 18 17 20 17C19 13 19 9 20 6Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="20" cy="25" r="3" fill="currentColor" />
          </>
        )}
        {sigil.id === 'handi' && (
          <>
            <path
              d="M12 15H28M14 15C10 19 10 28 15 31H25C30 28 30 19 26 15"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M16 11C16 9 18 9 18 7M22 11C22 9 24 9 24 7"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </>
        )}
        {sigil.id === 'cardamom' && (
          <>
            <path
              d="M20 7C26 11 28 21 20 33C12 21 14 11 20 7Z"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path d="M20 8V32" stroke="currentColor" strokeWidth="1.5" />
            <path d="M15 17L20 20L25 17" stroke="currentColor" strokeWidth="1.5" />
          </>
        )}
        {sigil.id === 'star' && (
          <>
            <path
              d="M20 6L23 15L32 12L25 20L32 28L23 25L20 34L17 25L8 28L15 20L8 12L17 15L20 6Z"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <circle cx="20" cy="20" r="2.5" fill="currentColor" />
          </>
        )}
        {sigil.id === 'sun' && (
          <>
            <circle cx="20" cy="20" r="6.5" stroke="currentColor" strokeWidth="1.8" />
            <path
              d="M20 6V10M20 30V34M6 20H10M30 20H34M10 10L13 13M27 27L30 30M30 10L27 13M13 27L10 30"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </>
        )}
      </svg>
    </span>
  );
}
