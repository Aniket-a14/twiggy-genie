import { describe, expect, it } from 'vitest';
import type { ToolBox } from '../src/application/ports.ts';
import { suggest } from '../src/application/suggest.ts';
import { mealTime } from '../src/domain/suggestions.ts';
import { createWeather } from '../src/infrastructure/weather.ts';

/** A catalog that sells only the named dishes. */
const selling = (...dishes: string[]): ToolBox => ({
  definitions: async () => [],
  call: async (_tool, args) => ({
    ok: true,
    data: {
      restaurants: dishes.includes(String(args.query)) ? [{ matching_dishes: [{}] }] : [],
    },
  }),
});

const moment = { city: 'Pune', budget: null, meal: 'lunch' as const, weather: undefined };

describe('suggestions', () => {
  it('follow the clock', () => {
    expect([6, 12, 17, 20, 2].map(mealTime)).toEqual([
      'breakfast',
      'lunch',
      'snack',
      'dinner',
      'late night',
    ]);
  });

  it('offer only what the search finds', async () => {
    const found = await suggest(selling('Thali', 'Khichdi'), moment);
    expect(found.ideas.map((idea) => idea.message)).toEqual([
      'Get me Thali, for lunch',
      'Get me Khichdi, for lunch',
    ]);
    expect(found.weather).toBeNull();
  });

  it('put one for the weather first', async () => {
    const found = await suggest(selling('Manchurian', 'Vada', 'Thali'), {
      ...moment,
      weather: { temperature: 24.4, raining: true },
    });
    expect(found.ideas.map((idea) => idea.message)).toEqual([
      'Get me Manchurian, something hot for the rain',
      'Get me Thali, for lunch',
    ]);
    expect(found.weather).toEqual({ temperature_c: 24, raining: true });
  });

  it('keep to the budget', async () => {
    const asked: unknown[] = [];
    const toolbox = selling('Thali');
    await suggest(
      {
        ...toolbox,
        call: (tool, args) => {
          asked.push(args.max_total);
          return toolbox.call(tool, args);
        },
      },
      { ...moment, budget: 250 },
    );
    expect(new Set(asked)).toEqual(new Set([250]));
  });
});

describe('the weather', () => {
  const place = { latitude: 18.5116, longitude: 73.8745 };
  const answer = { current: { temperature_2m: 29.6, precipitation: 0, weather_code: 61 } };

  it('is asked for by rough position, once', async () => {
    const asked: string[] = [];
    const read = createWeather('https://weather.test', async (url) => {
      asked.push(String(url));
      return Response.json(answer);
    });
    expect(await read(place)).toEqual({ temperature: 29.6, raining: true });
    await read(place);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toContain('latitude=18.5&longitude=73.9&');
  });

  it('is left out when the service fails or is off', async () => {
    const failing = createWeather('https://weather.test', async () => {
      throw new Error('down');
    });
    expect(await failing(place)).toBeUndefined();
    expect(await createWeather('off')(place)).toBeUndefined();
  });
});
