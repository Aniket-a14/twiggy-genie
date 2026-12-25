/** Offers only what a search for this user returns, so a suggestion is never a dead end. */
import type { Suggestions } from '@twiggy/contracts';
import { type Idea, ideaMessage, ideas, type Meal, type Weather } from '../domain/suggestions.ts';
import type { ToolBox } from './ports.ts';

const OFFERED = 3;
const FROM_WEATHER = 1;

export async function suggest(
  toolbox: ToolBox,
  moment: { city: string; budget: number | null; meal: Meal; weather: Weather | undefined },
): Promise<Suggestions> {
  const { city, budget, meal, weather } = moment;
  const offered: Idea[] = [];

  async function take(candidates: Idea[], upTo: number) {
    for (const idea of candidates) {
      if (offered.length >= upTo) return;
      if (offered.some(({ dish }) => dish === idea.dish)) continue;
      // The same tool and rules as an order: diet, allergies, opening hours and budget.
      const found = await toolbox.call('search_restaurants', {
        query: idea.dish,
        limit: 1,
        ...(budget !== null && { max_total: budget }),
      });
      const matches = found.ok
        ? (found.data as { restaurants: { matching_dishes: unknown[] }[] }).restaurants
        : [];
      if (matches.some((restaurant) => restaurant.matching_dishes.length > 0)) offered.push(idea);
    }
  }

  const [weatherIdeas = [], mealIdeas = []] = ideas(meal, weather);
  await take(weatherIdeas, FROM_WEATHER);
  await take(mealIdeas, OFFERED);

  return {
    city,
    meal,
    weather: weather
      ? { temperature_c: Math.round(weather.temperature), raining: weather.raining }
      : null,
    ideas: offered.map((idea) => ({ message: ideaMessage(idea) })),
  };
}
