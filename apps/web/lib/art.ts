/** Maps Twiggy dataset dishes and cuisines to photographs under public/art. */

const DISH_SLUGS = new Set([
  'aloo-paratha',
  'bhel-puri',
  'butter-chicken',
  'chettinad-chicken',
  'chicken-kathi-roll',
  'chilli-paneer',
  'chocolate-brownie',
  'chole-bhature',
  'crab-masala',
  'dabeli',
  'dal-makhani',
  'egg-biryani',
  'egg-fried-rice',
  'fish-fry',
  'fruit-custard',
  'grilled-chicken-bowl',
  'gulab-jamun',
  'hyderabadi-chicken-biryani',
  'idli-sambar',
  'jeera-rice',
  'kadai-paneer',
  'kung-pao-chicken',
  'lemon-rice',
  'masala-dosa',
  'medu-vada',
  'millet-khichdi',
  'mutton-biryani',
  'mysore-masala-dosa',
  'paneer-biryani',
  'paneer-butter-masala',
  'paneer-tikka-salad',
  'pani-puri',
  'pav-bhaji',
  'peanut-chikki',
  'prawn-curry',
  'quinoa-salad',
  'rasmalai',
  'rava-upma',
  'rogan-josh',
  'schezwan-fried-rice',
  'sprouts-chaat',
  'vada-pav',
  'veg-dum-biryani',
  'veg-hakka-noodles',
  'veg-manchurian',
  'veg-thali',
]);

const CUISINE_SLUGS = new Set([
  'biryani',
  'chinese',
  'desserts',
  'healthy',
  'north-indian',
  'seafood',
  'south-indian',
  'street-food',
]);

export function slugify(value: string): string {
  return value
    .replace(/\s*\([^)]*\)\s*$/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function dishImage(dishName: string): string {
  const slug = slugify(dishName);
  return DISH_SLUGS.has(slug) ? `/art/dishes/${slug}.webp` : '/art/dishes/default.webp';
}

export function cuisineImage(cuisine: string): string {
  const slug = slugify(cuisine);
  return CUISINE_SLUGS.has(slug) ? `/art/cuisines/${slug}.webp` : '/art/dishes/default.webp';
}

/** fromRate is the cheapest dish price in the dataset for that cuisine. */
export const CUISINE_META: Record<string, { tagline: string; fromRate: number }> = {
  'South Indian': {
    tagline: 'Dosa, idli, vada & filter-hot sambar',
    fromRate: 184,
  },
  'North Indian': {
    tagline: 'Dal makhani, paneer, parathas & butter chicken',
    fromRate: 184,
  },
  Biryani: { tagline: 'Dum handis, raita & mirchi ka salan', fromRate: 184 },
  'Street Food': { tagline: 'Pani puri, vada pav, pav bhaji & chaat', fromRate: 92 },
  Chinese: { tagline: 'Wok noodles, fried rice & chilli paneer', fromRate: 184 },
  Seafood: { tagline: 'Coastal prawn curry, tawa fish fry & crab', fromRate: 319 },
  Healthy: { tagline: 'Millet khichdi, sprouts chaat & tikka bowls', fromRate: 218 },
  Desserts: { tagline: 'Rasmalai, warm gulab jamun & chikki', fromRate: 100 },
};
