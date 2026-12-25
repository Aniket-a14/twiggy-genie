/** Maps Twiggy dataset dishes and cuisines to bespoke Blender 3D studio renders. */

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

export const HERO_FEAST_IMAGE = '/art/hero-feast.webp';

export const CUISINE_META: Record<string, { tagline: string; accent: string }> = {
  'South Indian': {
    tagline: 'Crisp fermented crepes, brass katoris & curry leaf',
    accent: '#b8863b',
  },
  'North Indian': {
    tagline: 'Copper kadais, velvety makhani & charred tandoor',
    accent: '#c84316',
  },
  Biryani: { tagline: 'Saffron dum handis sealed with caramelized birista', accent: '#a85a14' },
  Chinese: { tagline: 'Smoky wok-tossed noodles, chili glaze & scallion', accent: '#9f2618' },
  'Street Food': { tagline: 'Crisp puris, butter-toasted pav & tangy tamarind', accent: '#c25210' },
  Seafood: { tagline: 'Coastal coconut curries & masala-crusted tawa catch', accent: '#1e6b62' },
  Healthy: { tagline: 'Warm millet khichdi, charred tikka & fresh bowls', accent: '#2f6f3e' },
  Desserts: { tagline: 'Saffron rasmalai, rose-syrup jamun & fudge', accent: '#8f4720' },
};

export const FEATURED_SHOWCASE_DISHES = [
  {
    name: 'Mysore Masala Dosa',
    cuisine: 'South Indian',
    note: 'Crisp fermented crepe · garlic-chili chutney',
  },
  {
    name: 'Hyderabadi Chicken Biryani',
    cuisine: 'Biryani',
    note: 'Saffron basmati · copper handi · birista',
  },
  {
    name: 'Butter Chicken',
    cuisine: 'North Indian',
    note: 'Velvety makhani · kasuri methi · cream swirl',
  },
  {
    name: 'Pani Puri',
    cuisine: 'Street Food',
    note: 'Six crisp puris · chilled mint-coriander pani',
  },
  { name: 'Prawn Curry', cuisine: 'Seafood', note: 'Coastal spiced gravy · tamarind · curry leaf' },
  {
    name: 'Gulab Jamun',
    cuisine: 'Desserts',
    note: 'Warm caramelized khoya · rose-cardamom syrup',
  },
  {
    name: 'Veg Hakka Noodles',
    cuisine: 'Chinese',
    note: 'Smoky wok-tossed · julienned greens · soy',
  },
  {
    name: 'Paneer Tikka Salad',
    cuisine: 'Healthy',
    note: 'Charred tandoori paneer · crisp herb greens',
  },
];
