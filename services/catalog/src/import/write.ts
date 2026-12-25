/** Upserts by original id in one transaction, so re-running changes nothing. */
import { toPaise } from '@twiggy/contracts';
import type { Database } from '@twiggy/service-kit';
import { getTableColumns, type SQL, sql } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import { parseOpenHours } from '../domain/hours.ts';
import { dishes, importRuns, restaurants } from '../infrastructure/schema.ts';
import type { readDataset } from './dataset.ts';

const BATCH = 500;

/** Updates a row only when a value differs, so the returned rows are the real changes. */
function onDifference(table: PgTable) {
  const set: Record<string, SQL> = {};
  for (const [key, column] of Object.entries(getTableColumns(table))) {
    if (column.name !== 'id') set[key] = sql`excluded.${sql.identifier(column.name)}`;
  }
  return { set, setWhere: sql`(${table}.*) is distinct from (excluded.*)` };
}

export async function writeDataset(
  database: Database,
  dataset: Awaited<ReturnType<typeof readDataset>>,
) {
  const restaurantRows = dataset.restaurants.map(
    ({ lat, lng, price_band, open_hours, is_open, ...r }) => ({
      ...r,
      latitude: lat,
      longitude: lng,
      priceBand: price_band,
      openHours: open_hours,
      ...parseOpenHours(open_hours),
      isOpen: is_open,
    }),
  );
  const dishRows = dataset.dishes.map((d) => ({
    id: d.id,
    restaurantId: d.restaurant_id,
    name: d.name,
    vegType: d.veg_type,
    jainFriendly: d.jain_friendly,
    spiceLevel: d.spice_level,
    allergens: d.allergens,
    pricePaise: toPaise(d.price),
    prepMinutes: d.prep_minutes,
    rating: d.rating,
  }));

  return database.transaction(async (tx) => {
    const changed = { restaurants: 0, dishes: 0 };
    for (let start = 0; start < restaurantRows.length; start += BATCH) {
      const { set, setWhere } = onDifference(restaurants);
      const rows = await tx
        .insert(restaurants)
        .values(restaurantRows.slice(start, start + BATCH))
        .onConflictDoUpdate({ target: restaurants.id, set, setWhere })
        .returning({ id: restaurants.id });
      changed.restaurants += rows.length;
    }
    for (let start = 0; start < dishRows.length; start += BATCH) {
      const { set, setWhere } = onDifference(dishes);
      const rows = await tx
        .insert(dishes)
        .values(dishRows.slice(start, start + BATCH))
        .onConflictDoUpdate({ target: dishes.id, set, setWhere })
        .returning({ id: dishes.id });
      changed.dishes += rows.length;
    }
    const report = { ...dataset.report, rows_inserted_or_updated: changed };
    await tx.insert(importRuns).values({ sourceSha256: dataset.checksums, report });
    return report;
  });
}
