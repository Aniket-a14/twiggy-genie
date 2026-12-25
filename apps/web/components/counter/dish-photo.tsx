'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { MaskingTape } from '@/components/counter/paper-primitives';
import { cn } from '@/lib/utils';

interface DishPhotoProps {
  src: string;
  dishName: string;
  alt?: string;
  caption?: string;
  taped?: boolean;
  tapeRotate?: string;
  aspectClass?: string;
  className?: string;
  compact?: boolean;
}

/**
 * Printed photograph taped or clipped onto counter paper.
 * Falls back gracefully to a hand-lettered dish name on kraft paper if the file is missing.
 */
export function DishPhoto({
  src,
  dishName,
  alt,
  caption,
  taped = false,
  tapeRotate = '-3deg',
  aspectClass = 'aspect-[4/3]',
  className,
  compact = false,
}: DishPhotoProps) {
  const [failed, setFailed] = useState(false);

  // Reset error state if src changes
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset fallback whenever image src changes.
  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className={cn(
        'relative border border-ink/25 bg-[#fafaf6] shadow-slip-sm',
        compact ? 'p-0.5' : 'p-1.5',
        className,
      )}
    >
      {taped && (
        <MaskingTape
          rotate={tapeRotate}
          className="absolute -top-2 left-1/2 z-10 -translate-x-1/2"
        />
      )}

      <div className={cn('relative w-full overflow-hidden bg-kraft', aspectClass)}>
        {failed ? (
          <div
            role="img"
            aria-label={alt || dishName}
            className={cn(
              'kraft-paper flex h-full w-full flex-col items-center justify-center border border-dashed border-kraft-dark/60 text-center text-ink',
              compact ? 'p-1' : 'p-3',
            )}
          >
            <span
              className={cn(
                'font-hand leading-tight font-bold text-ink',
                compact ? 'line-clamp-2 text-[10px]' : 'text-lg sm:text-xl',
              )}
            >
              {dishName}
            </span>
            {!compact && (
              <span className="mt-1 border-t border-ink/30 pt-0.5 font-mono text-[10px] text-ink/75">
                COUNTER PRINT
              </span>
            )}
          </div>
        ) : (
          <Image
            src={src}
            alt={alt ?? dishName}
            fill
            unoptimized
            onError={() => setFailed(true)}
            className="object-cover"
          />
        )}
      </div>

      {caption && !compact && (
        <p className="mt-1.5 truncate font-hand text-xs leading-tight text-ballpoint">{caption}</p>
      )}
    </div>
  );
}
