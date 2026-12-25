/** Current weather from Open-Meteo, which needs no key. Genie works without it. */
import { z } from 'zod';
import type { Weather } from '../domain/suggestions.ts';

const TIMEOUT_MS = 3_000;
const FRESH_MS = 15 * 60_000;
const RETRY_MS = 60_000;
/** WMO codes from drizzle upwards are some kind of falling water. */
const WET_CODE = 51;

const answerSchema = z.object({
  current: z.object({
    temperature_2m: z.number(),
    precipitation: z.number(),
    weather_code: z.number(),
  }),
});

export type ReadWeather = (place: {
  latitude: number;
  longitude: number;
}) => Promise<Weather | undefined>;

/** `url` set to "off" turns it off. */
export function createWeather(
  url: string,
  fetcher: typeof fetch = fetch,
  failed: (error: unknown) => void = () => undefined,
): ReadWeather {
  const known = new Map<string, { until: number; weather: Weather | undefined }>();

  return async ({ latitude, longitude }) => {
    if (url === 'off') return undefined;
    // One decimal is about ten kilometres: enough for weather, and not anyone's address.
    const place = `latitude=${latitude.toFixed(1)}&longitude=${longitude.toFixed(1)}`;
    const held = known.get(place);
    if (held && held.until > Date.now()) return held.weather;

    let weather: Weather | undefined;
    try {
      const response = await fetcher(
        `${url}?${place}&current=temperature_2m,precipitation,weather_code`,
        { signal: AbortSignal.timeout(TIMEOUT_MS) },
      );
      const { current } = answerSchema.parse(await response.json());
      weather = {
        temperature: current.temperature_2m,
        raining: current.precipitation > 0 || current.weather_code >= WET_CODE,
      };
    } catch (error) {
      weather = undefined;
      failed(error);
    }
    known.set(place, { until: Date.now() + (weather ? FRESH_MS : RETRY_MS), weather });
    return weather;
  };
}
