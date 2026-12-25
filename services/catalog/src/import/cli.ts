import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { connect, migrate } from '@twiggy/service-kit';
import { migrationsDirectory } from '../app.ts';
import { readDataset } from './dataset.ts';
import { writeDataset } from './write.ts';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const source = process.env.DATASET_DIR ?? 'data/raw';
const output = process.env.REPORT_DIR ?? 'data/validation-reports';

const dataset = await readDataset(source);
const database = connect(url, 2);
try {
  await migrate(database, migrationsDirectory);
  const report = await writeDataset(database, dataset);
  await mkdir(output, { recursive: true });
  await writeFile(join(output, 'import-report.json'), `${JSON.stringify(report, null, 2)}\n`);
  console.error(
    `Imported ${report.restaurants} restaurants and ${report.dishes} dishes; ` +
      `${report.rejected.length} rejected; ` +
      `changed ${report.rows_inserted_or_updated.restaurants} and ${report.rows_inserted_or_updated.dishes} rows.`,
  );
  if (report.rejected.length > 0) process.exitCode = 1;
} finally {
  await database.$client.end();
}
