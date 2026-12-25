const INDIA_OFFSET_MINUTES = 5 * 60 + 30;
const DAY = 24 * 60;

export function parseClock(value: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) throw new Error(`Expected a time as HH:MM, got "${value}"`);
  return Number(match[1]) * 60 + Number(match[2]);
}

export function parseOpenHours(value: string): { opensAt: number; closesAt: number } {
  const [from, to] = value.split('-');
  if (!from || !to) throw new Error(`Expected opening hours as HH:MM-HH:MM, got "${value}"`);
  return { opensAt: parseClock(from), closesAt: parseClock(to) };
}

/** A closing time at or before the opening time means the restaurant closes after midnight. */
export function isWithinHours(opensAt: number, closesAt: number, now: number): boolean {
  return closesAt > opensAt ? now >= opensAt && now < closesAt : now >= opensAt || now < closesAt;
}

export function indiaMinutes(instant: Date): number {
  return (instant.getUTCHours() * 60 + instant.getUTCMinutes() + INDIA_OFFSET_MINUTES) % DAY;
}

/** The clock used for opening hours. A fixed value is an explicit, disclosed setting. */
export function createClock(fixed: string | undefined): () => number {
  if (!fixed) return () => indiaMinutes(new Date());
  const minutes = parseClock(fixed);
  return () => minutes;
}
