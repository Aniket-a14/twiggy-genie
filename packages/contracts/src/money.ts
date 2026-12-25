import { z } from 'zod';

/** Rupees with at most two decimals. Used at every service boundary; services compute in paise. */
export const rupees = z.number().nonnegative().max(10_000_000);

export const toPaise = (value: number): number => Math.round(value * 100);
export const toRupees = (paise: number): number => paise / 100;

/** Orders above this need a second, separate approval. */
export const HIGH_VALUE_THRESHOLD_PAISE = 200_000;
