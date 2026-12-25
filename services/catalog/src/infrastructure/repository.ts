import type { Allergen, City, VegType } from '@twiggy/contracts';
import type { Database } from '@twiggy/service-kit';
import { asc, eq, getTableColumns, inArray } from 'drizzle-orm';
import type { Dish, Restaurant } from '../domain/model.ts';
import { dishes, restaurants } from './schema.ts';

/** Every column except the untrusted description, which therefore never leaves the database. */
const { description: _omitted, ...restaurantColumns } = getTableColumns(restaurants);

export interface CatalogRepository {
  restaurantsIn(city: City): Promise<Restaurant[]>;
  restaurant(id: string): Promise<Restaurant | undefined>;
  dishesOf(restaurantIds: string[]): Promise<Dish[]>;
  dishesById(ids: string[]): Promise<Dish[]>;
}

type DishRow = typeof dishes.$inferSelect;
const toDish = (row: DishRow): Dish => ({
  ...row,
  vegType: row.vegType as VegType,
  allergens: row.allergens as Allergen[],
});

export function createRepository(database: Database): CatalogRepository {
  return {
    async restaurantsIn(city) {
      const rows = await database
        .select(restaurantColumns)
        .from(restaurants)
        .where(eq(restaurants.city, city))
        .orderBy(asc(restaurants.id));
      return rows as Restaurant[];
    },
    async restaurant(id) {
      const [row] = await database
        .select(restaurantColumns)
        .from(restaurants)
        .where(eq(restaurants.id, id));
      return row as Restaurant | undefined;
    },
    async dishesOf(restaurantIds) {
      const rows = await database
        .select()
        .from(dishes)
        .where(inArray(dishes.restaurantId, restaurantIds))
        .orderBy(asc(dishes.id));
      return rows.map(toDish);
    },
    async dishesById(ids) {
      const rows = await database.select().from(dishes).where(inArray(dishes.id, ids));
      return rows.map(toDish);
    },
  };
}
