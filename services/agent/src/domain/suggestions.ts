/** What to offer before anyone has asked: by the time of day, and by the weather if it is known. */
export type Meal = 'breakfast' | 'lunch' | 'snack' | 'dinner' | 'late night';

export interface Weather {
  temperature: number;
  raining: boolean;
}

/** A dish to look for, and why it suits this moment. */
export interface Idea {
  dish: string;
  why: string;
}

const HOT = 30;
const COOL = 20;

export function mealTime(hour: number): Meal {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 16) return 'lunch';
  if (hour >= 16 && hour < 19) return 'snack';
  if (hour >= 19 && hour < 23) return 'dinner';
  return 'late night';
}

// Longer than what is offered: not every city and diet has every dish.
const FOR_MEAL: Record<Meal, { why: string; dishes: string[] }> = {
  breakfast: { why: 'for breakfast', dishes: ['Dosa', 'Idli', 'Upma', 'Paratha', 'Vada'] },
  lunch: {
    why: 'for lunch',
    dishes: ['Thali', 'Biryani', 'Khichdi', 'Lemon Rice', 'Paneer', 'Dal', 'Dosa'],
  },
  snack: {
    why: 'for an evening snack',
    dishes: ['Vada Pav', 'Pav Bhaji', 'Chaat', 'Pani Puri', 'Dabeli', 'Vada'],
  },
  dinner: { why: 'for dinner', dishes: ['Paneer', 'Dal', 'Biryani', 'Noodles', 'Paratha'] },
  'late night': { why: 'for a late night', dishes: ['Roll', 'Fried Rice', 'Noodles', 'Dosa'] },
};

function forWeather(weather: Weather): { why: string; dishes: string[] } | undefined {
  if (weather.raining) {
    return { why: 'something hot for the rain', dishes: ['Manchurian', 'Vada', 'Noodles'] };
  }
  if (weather.temperature >= HOT) {
    return { why: 'something light in this heat', dishes: ['Salad', 'Custard', 'Idli'] };
  }
  if (weather.temperature <= COOL) {
    return { why: 'something warm for a cool day', dishes: ['Dal Makhani', 'Rogan Josh', 'Upma'] };
  }
  return undefined;
}

/** In order of preference. The first group is the weather's, when the weather says anything. */
export function ideas(meal: Meal, weather: Weather | undefined): Idea[][] {
  const groups = [weather && forWeather(weather), FOR_MEAL[meal]];
  return groups.map((group) => group?.dishes.map((dish) => ({ dish, why: group.why })) ?? []);
}

export const ideaMessage = ({ dish, why }: Idea): string => `Get me ${dish}, ${why}`;

/** One line for the model. Opening hours are checked separately, so this is only about taste. */
export function describeOutside(meal: Meal, city: string, weather: Weather | undefined): string {
  const sky = weather
    ? ` It is ${Math.round(weather.temperature)}°C and ${weather.raining ? 'raining' : 'dry'} in ${city}.`
    : '';
  return `For suggestions only: where the user is, it is actually ${meal} time.${sky}`;
}
